"""Giao diện dòng lệnh (CLI) chạy toàn bộ kiểm định gói `romand_qc`."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .color_metrics import verify_ciede2000_vectors
from .compliance_linter import lint_creative_slots, load_compliance_rules
from .export_manifest import MANIFEST_COLUMNS, build_channel_index, export_manifest_csv
from .spec_and_router import check_asset_spec, route_qc_tier2
from .workflow_validator import validate_workflow_file


def _find_repo_root() -> Path:
    """Tự động suy ra thư mục gốc `day1-skincare-playbook` từ vị trí tệp CLI."""
    return Path(__file__).resolve().parents[2]


def _load_json(path: Path) -> dict[str, Any]:
    """Đọc tệp JSON UTF-8 và kiểm tra cấu trúc gốc là object."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Lỗi cú pháp JSON tại {path}: {exc}") from exc
    if not isinstance(data, dict):
        raise ValueError(f"Nội dung JSON gốc phải là object: {path}")
    return data


def _build_router_checks() -> dict[str, dict[str, Any]]:
    """Kiểm chứng logic Circuit Breaker & trạng thái chờ của `route_qc_tier2`."""
    return {
        "pending_asset_hold": route_qc_tier2("image", 300.0, "PENDING_VITA_RUN", attempt_index=1),
        "tier1_fail_retry": route_qc_tier2(
            "image", 300.0, "FAIL", failed_items=("delta_e00",), attempt_index=1, max_auto_retries=2
        ),
        "tier1_fail_breaker_hitl": route_qc_tier2(
            "image", 300.0, "FAIL", failed_items=("delta_e00",), attempt_index=2, max_auto_retries=2
        ),
        "tier1_pass_strict_judge": route_qc_tier2(
            "image", 300.0, "PASS", attempt_index=1, max_auto_retries=2, strict_compliance=True
        ),
    }


def _evaluate_slots_specs(
    root: Path,
    slots: list[dict[str, Any]],
    sku_pack: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, int]]:
    """Kiểm định thông số kênh cho toàn bộ slot, giữ trung thực trạng thái chờ render."""
    channels = build_channel_index(sku_pack)
    results: list[dict[str, Any]] = []
    counts: dict[str, int] = {"PASS": 0, "WARN": 0, "FAIL": 0, "PENDING_VITA_RUN": 0}
    for slot in slots:
        channel = str(slot.get("channel", "")).upper()
        rel_path = str(slot.get("asset_path") or "").strip()
        file_path = (root / rel_path) if rel_path else None
        spec_res = check_asset_spec(slot, channels.get(channel), file_path=file_path)
        st = str(spec_res["status"])
        counts[st] = counts.get(st, 0) + 1
        results.append({"asset_id": str(slot.get("asset_id", "")), **spec_res})
    return (results, counts)


def _rel_posix(path: Path, root: Path) -> str:
    """Chuyển đường dẫn sang tương đối dạng POSIX theo `root` để tránh lộ đường dẫn máy cục bộ."""
    try:
        return path.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return path.name


def _assemble_report(
    root: Path,
    slots_payload: dict[str, Any],
    workflow_res: dict[str, Any],
    ciede_res: dict[str, Any],
    lint_res: dict[str, Any],
    spec_results: list[dict[str, Any]],
    spec_counts: dict[str, int],
    manifest_path: Path,
) -> tuple[dict[str, Any], int]:
    """Lắp ráp JSON báo cáo chuẩn hóa và tính mã thoát kiểm định."""
    vo_by_id = {row["script_id"]: row["status"] for row in lint_res["vo_results"]}
    risky_blocked = any("RISKY" in k.upper() and v == "FAIL" for k, v in vo_by_id.items())
    clean_vos_pass = all(v == "PASS" for k, v in vo_by_id.items() if "RISKY" not in k.upper())
    slots_all_pass = lint_res["summary"]["slots_fail"] == 0 and lint_res["summary"]["slots_warn"] == 0
    slots = slots_payload.get("slots", [])
    safe_workflow_res = dict(workflow_res)
    if "file" in safe_workflow_res:
        safe_workflow_res["file"] = _rel_posix(Path(str(safe_workflow_res["file"])), root)

    report: dict[str, Any] = {
        "schema_version": "romand-qc-report/v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "run_status": str(slots_payload.get("run_status", "PENDING_VITA_RUN")),
        "workflow_validation": safe_workflow_res,
        "ciede2000_vector_check": ciede_res,
        "compliance_lint": {
            "summary": lint_res["summary"],
            "clean_slots_all_pass": slots_all_pass,
            "clean_vos_pass": clean_vos_pass,
            "risky_demo_blocked": risky_blocked,
            "vo_results": lint_res["vo_results"],
            "slot_results": lint_res["slot_results"],
        },
        "asset_spec_check": {
            "counts": spec_counts,
            "status": "PENDING_VITA_RUN" if spec_counts.get("PENDING_VITA_RUN", 0) > 0 else "CHECKED",
            "results": spec_results,
        },
        "router_circuit_breaker_checks": _build_router_checks(),
        "manifest_export": {
            "path": _rel_posix(manifest_path, root),
            "column_count": len(MANIFEST_COLUMNS),
            "row_count": len(slots),
            "encoding": "utf-8-sig",
        },
    }
    gates_ok = (
        workflow_res["status"] == "PASS"
        and ciede_res["status"] == "PASS"
        and slots_all_pass
        and clean_vos_pass
        and risky_blocked
    )
    return (report, 0 if gates_ok else 1)


def run_check_all(root: Path, out_dir: Path | None = None) -> tuple[dict[str, Any], int]:
    """Chạy đầy đủ quy trình kiểm định, xuất `manifest_template.csv` và `qc_report.json`."""
    target_dir = out_dir or (root / "data" / "romand")
    target_dir.mkdir(parents=True, exist_ok=True)
    workflow_res = validate_workflow_file(root / "assets" / "romand" / "romand-tjlt-workflow.json")
    rules = load_compliance_rules(root / "data" / "romand" / "compliance_rules.json")
    slots_payload = _load_json(root / "data" / "romand" / "creative_slots.json")
    sku_pack = _load_json(root / "data" / "romand" / "sku_truth_pack.json")
    ciede_res = verify_ciede2000_vectors()
    lint_res = lint_creative_slots(slots_payload, rules)

    slots = slots_payload.get("slots", [])
    lint_map = {row["asset_id"]: row["token"] for row in lint_res["slot_results"]}
    spec_results, spec_counts = _evaluate_slots_specs(root, slots, sku_pack)
    manifest_path = export_manifest_csv(
        slots, sku_pack, target_dir / "manifest_template.csv",
        lint_map=lint_map, run_id=str(slots_payload.get("run_id", "RUN01")),
    )
    report, exit_code = _assemble_report(
        root, slots_payload, workflow_res, ciede_res, lint_res, spec_results, spec_counts, manifest_path
    )
    (target_dir / "qc_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return (report, exit_code)


def _print_summary(report: dict[str, Any]) -> None:
    """In bản tóm tắt gọn kết quả `--check-all` ra stdout."""
    wf = report["workflow_validation"]
    lint = report["compliance_lint"]
    ciede = report["ciede2000_vector_check"]
    spec = report["asset_spec_check"]
    manifest = report["manifest_export"]
    print(f"Workflow: {wf['status']} ({wf['stats']['node_count']} nodes, {wf['stats']['edge_count']} edges, errors={wf['stats']['error_count']})")
    print(f"CIEDE2000: {ciede['status']} (vectors={ciede['vector_count']}, max_err={ciede['max_abs_error']})")
    print(
        f"Compliance: slots_pass={lint['summary']['slots_pass']}/{lint['summary']['slots_total']}, "
        f"clean_vos_pass={lint['clean_vos_pass']}, risky_demo_blocked={lint['risky_demo_blocked']}"
    )
    print(f"Asset Spec: {spec['status']} ({spec['counts']})")
    print(f"Manifest: {manifest['row_count']} rows x {manifest['column_count']} cols -> {manifest['path']}")


def _build_parser() -> argparse.ArgumentParser:
    """Khởi tạo bộ phân tích tham số dòng lệnh."""
    parser = argparse.ArgumentParser(description="Công cụ kiểm định romand_qc (Tầng 0 & Tầng 1).")
    parser.add_argument("--root", type=Path, default=_find_repo_root(), help="Thư mục gốc day1-skincare-playbook.")
    parser.add_argument("--out-dir", type=Path, default=None, help="Thư mục xuất manifest/report (mặc định <root>/data/romand).")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--check-all", action="store_true", help="Chạy kiểm định toàn diện và xuất manifest/qc_report.")
    group.add_argument("--validate-workflow", type=Path, help="Chỉ kiểm định một tệp workflow JSON.")
    return parser


def main(argv: list[str] | None = None) -> int:
    """Điểm vào chính của CLI `python -m scripts.romand_qc.cli`."""
    args = _build_parser().parse_args(argv)
    try:
        if args.validate_workflow is not None:
            result = validate_workflow_file(args.validate_workflow)
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return 0 if result["status"] == "PASS" else 1
        report, exit_code = run_check_all(args.root.resolve(), out_dir=args.out_dir.resolve() if args.out_dir else None)
        _print_summary(report)
        return exit_code
    except (OSError, ValueError) as exc:
        print(f"[romand_qc] LỖI: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
