"""Kiểm thử tuân thủ quảng cáo VN, định tuyến QC Tầng 2, spec kênh và manifest CSV."""

from __future__ import annotations

import csv
import re
from pathlib import Path
from typing import Any

import numpy as np
import pytest
from PIL import Image

from scripts.romand_qc import (
    MANIFEST_COLUMNS,
    check_asset_spec,
    lint_copy,
    lint_creative_slots,
    route_qc_tier2,
)
from scripts.romand_qc.export_manifest import build_channel_index

NAMING_REGEX = re.compile(
    r"^RMND_TJLT_R35_(NUCADAMIA|BARE_GRAPE|EAT_DOTORI)_(VNFAIR|VNMED|VNTAN)_"
    r"(SWATCH|TEXTURE|ROUTINE|DEAL)_(TT|META_FEED|SHOPEE_MALL)_(9x16|4x5|1x1)_"
    r"\d{8}_RUN01_v01\.(png|mp4)$"
)


@pytest.mark.parametrize(
    ("text", "expected_rule"),
    [
        ("trị thâm môi", "CR02"),
        ("tri tham moi", "CR02"),
        ("li 24h", "CR05"),
        ("lì 24h", "CR05"),
        ("nhu tiem filler", "CR04"),
        ("như tiêm filler", "CR04"),
        ("100% hợp mọi tông da", "CR01"),
        ("100% hop moi tong da", "CR01"),
        ("bác sĩ khuyên dùng", "CR03"),
        ("bac si khuyen dung", "CR03"),
    ],
)
def test_lint_copy_blocks_vietnamese_and_ascii_variants(
    compliance_rules: list[dict[str, Any]],
    text: str,
    expected_rule: str,
) -> None:
    """Cả mẫu có dấu lẫn không dấu phải bị FAIL và khớp đúng mã rule."""
    result = lint_copy(text, compliance_rules)
    matched_ids = {f["rule_id"] for f in result["findings"]}
    assert result["status"] == "FAIL", f"{text!r} trả về {result['status']} ({result['token']})"
    assert expected_rule in matched_ids


def test_lint_copy_catches_cr13_ascii_hash_variant(
    compliance_rules: list[dict[str, Any]],
) -> None:
    """Biến thể không dấu chứa '#23 ban Renewed' vẫn phải kích hoạt cảnh báo CR13."""
    result = lint_copy("Chon ngay #23 ban Renewed de duoc vo moi", compliance_rules)
    matched_ids = {f["rule_id"] for f in result["findings"]}
    assert result["status"] == "WARN", f"Trả về {result['status']} ({result['token']})"
    assert "CR13" in matched_ids


def test_lint_all_36_slots_and_vo_scripts(
    creative_slots_payload: dict[str, Any],
    compliance_rules: list[dict[str, Any]],
) -> None:
    """36/36 slot và 2 VO sạch phải PASS; VO_RISKY_DEMO phải khớp 14/14 rule."""
    result = lint_creative_slots(creative_slots_payload, compliance_rules)
    summary = result["summary"]

    assert summary["slots_total"] == 36
    assert summary["slots_pass"] == 36
    assert summary["slots_warn"] == 0
    assert summary["slots_fail"] == 0

    vo_by_id = {row["script_id"]: row for row in result["vo_results"]}
    assert vo_by_id["VO_UGC_01"]["status"] == "PASS"
    assert vo_by_id["VO_EXPERT_01"]["status"] == "PASS"
    assert vo_by_id["VO_RISKY_DEMO"]["status"] == "FAIL"

    risky_meta = next(v for v in creative_slots_payload["vo_scripts"] if v["id"] == "VO_RISKY_DEMO")
    expected_ids = set(risky_meta["expected_rule_ids"])
    actual_ids = {f["rule_id"] for f in vo_by_id["VO_RISKY_DEMO"]["findings"]}
    assert len(expected_ids) == 14
    assert actual_ids == expected_ids


def test_route_qc_tier2_retry_and_circuit_breaker() -> None:
    """Đảm bảo retry khi attempt < max_auto_retries và ngắt mạch HITL khi >= 2."""
    retry = route_qc_tier2(
        "image", 300.0, "FAIL", failed_items=("delta_e00",), attempt_index=1, max_auto_retries=2
    )
    assert retry["invoke_vlm_or_stt"] is False
    assert retry["decision_node_branch"] == "retry"
    assert retry["action"] == "RETRY_WITH_STRUCTURED_FEEDBACK"

    breaker_2 = route_qc_tier2(
        "image", 300.0, "FAIL", failed_items=("delta_e00",), attempt_index=2, max_auto_retries=2
    )
    assert breaker_2["invoke_vlm_or_stt"] is False
    assert breaker_2["decision_node_branch"] == "hitl_review"
    assert breaker_2["action"] == "ESCALATE_HITL_CIRCUIT_BREAKER"

    breaker_3 = route_qc_tier2(
        "image", 300.0, "FAIL", failed_items=("logo_ocr",), attempt_index=3, max_auto_retries=2
    )
    assert breaker_3["decision_node_branch"] == "hitl_review"

    pending = route_qc_tier2("image", 300.0, "PENDING_VITA_RUN", attempt_index=1)
    assert pending["decision_node_branch"] == "pending"
    assert pending["invoke_vlm_or_stt"] is False


def test_check_asset_spec_pending_fail_and_pass(
    tmp_path: Path,
    sku_truth_pack: dict[str, Any],
) -> None:
    """Kiểm định thiếu tệp, Shopee quá 2048 KB, sai tỉ lệ và đúng thông số."""
    shopee_cfg = build_channel_index(sku_truth_pack)["SHOPEE_MALL"]
    base_slot = {"channel": "SHOPEE_MALL", "aspect_ratio": "1:1", "px_size": "1024x1024"}

    missing_res = check_asset_spec(base_slot, shopee_cfg, file_path=tmp_path / "missing.png")
    assert missing_res["status"] == "PENDING_VITA_RUN"
    assert missing_res["file_size_kb"] is None

    # Sinh ảnh nhiễu 1024x1024 để PNG chắc chắn vượt trần 2048 KB của Shopee Mall
    rng = np.random.default_rng(42)
    noisy = rng.integers(0, 256, size=(1024, 1024, 3), dtype=np.uint8)
    oversize_path = tmp_path / "shopee_oversize.png"
    Image.fromarray(noisy, mode="RGB").save(oversize_path)
    assert oversize_path.stat().st_size / 1024.0 > 2048
    oversize_res = check_asset_spec(
        base_slot, shopee_cfg, file_path=oversize_path, safe_zone_box=(100, 100, 900, 900)
    )
    assert oversize_res["status"] == "FAIL"
    assert any("Dung lượng" in msg for msg in oversize_res["issues"])

    # Ảnh sai tỉ lệ (9:16 thay vì 1:1)
    wrong_ratio_path = tmp_path / "shopee_wrong_ratio.png"
    Image.new("RGB", (540, 960), (255, 255, 255)).save(wrong_ratio_path)
    ratio_res = check_asset_spec(
        base_slot, shopee_cfg, file_path=wrong_ratio_path, safe_zone_box=(80, 80, 460, 880)
    )
    assert ratio_res["status"] == "FAIL"
    assert any("Tỉ lệ" in msg for msg in ratio_res["issues"])

    # Ảnh chuẩn 1024x1024, nhẹ < 2048 KB, nằm gọn trong safe-zone
    valid_path = tmp_path / "shopee_valid.png"
    Image.new("RGB", (1024, 1024), (255, 255, 255)).save(valid_path)
    pass_res = check_asset_spec(
        base_slot, shopee_cfg, file_path=valid_path, safe_zone_box=(100, 100, 900, 900)
    )
    assert pass_res["status"] == "PASS"
    assert pass_res["safe_zone_status"] == "PASS"
    assert pass_res["issues"] == []


def test_manifest_template_csv_schema_and_naming(playbook_root: Path) -> None:
    """`manifest_template.csv` phải là UTF-8-SIG, 36 dòng x 28 cột và đúng regex tên tệp."""
    csv_path = playbook_root / "data" / "romand" / "manifest_template.csv"
    raw = csv_path.read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf"), "manifest_template.csv phải có BOM UTF-8-SIG."

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        columns = tuple(reader.fieldnames or ())
        rows = list(reader)

    assert len(columns) == 28
    assert columns == MANIFEST_COLUMNS
    assert len(rows) == 36

    for row in rows:
        filename = Path(row["asset_path"]).name
        assert NAMING_REGEX.match(filename), f"Tên tệp không khớp quy chuẩn: {filename}"
        assert row["delta_e00"] == ""
        assert row["file_size_kb"] == ""
        assert row["logo_check_status"] == "PENDING_VITA_RUN"
        assert row["safe_zone_status"] == "PENDING_VITA_RUN"
        assert row["human_qa_status"] == "PENDING_HUMAN"
        assert row["legal_doc_ref"] == "PENDING_VN_COSMETIC_NOTIFICATION_NUMBER"
