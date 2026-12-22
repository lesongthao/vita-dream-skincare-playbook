"""Kiểm định thông số kỹ thuật kênh quảng cáo và định tuyến QC Tầng 2.

Kế thừa kiến trúc Circuit Breaker (`max_auto_retries=2`) từ `poc/qc_router.py`.
Nguyên tắc trung thực: khi tệp đầu ra chưa tồn tại trên đĩa thì trả về
`PENDING_VITA_RUN`, tuyệt đối không giả lập PASS.
"""

from __future__ import annotations

from collections.abc import Sequence
from pathlib import Path
from typing import Any

from PIL import Image, UnidentifiedImageError

# Ngưỡng vùng an toàn mặc định (lề top/bottom/left/right theo px) khi config kênh thiếu chi tiết
DEFAULT_SAFE_ZONES: dict[str, dict[str, Any]] = {
    "TT": {
        "aspect_ratio": "9:16",
        "px_size": "1080x1920",
        "max_file_kb": 512000,
        "safe_zone": {"top_px": 150, "bottom_px": 380, "left_px": 60, "right_px": 140},
    },
    "META_REELS": {
        "aspect_ratio": "9:16",
        "px_size": "1080x1920",
        "max_file_kb": 409600,
        "safe_zone": {"top_px": 250, "bottom_px": 420, "left_px": 65, "right_px": 65},
    },
    "META_FEED": {
        "aspect_ratio": "4:5",
        "px_size": "1080x1350",
        "max_file_kb": 30720,
        "safe_zone": {"top_px": 60, "bottom_px": 80, "left_px": 60, "right_px": 60},
    },
    "SHOPEE_MALL": {
        "aspect_ratio": "1:1",
        "px_size": "1024x1024",
        "max_file_kb": 2048,
        "safe_zone": {"top_px": 50, "bottom_px": 50, "left_px": 50, "right_px": 50},
    },
}

IMAGE_SUFFIXES: frozenset[str] = frozenset({".png", ".jpg", ".jpeg", ".webp"})


def _parse_px_size(px_size: str) -> tuple[int, int] | None:
    """Chuyển chuỗi kích thước dạng '1080x1920' thành (width, height)."""
    cleaned = str(px_size or "").lower().replace("×", "x").replace(" ", "")
    if "x" not in cleaned:
        return None
    parts = cleaned.split("x", maxsplit=1)
    try:
        w, h = int(parts[0]), int(parts[1])
    except ValueError:
        return None
    return (w, h) if w > 0 and h > 0 else None


def _parse_ratio(ratio: str) -> float | None:
    """Chuyển chuỗi tỉ lệ dạng '9:16' thành số thực width/height."""
    parts = str(ratio or "").strip().split(":")
    if len(parts) != 2:
        return None
    try:
        w, h = float(parts[0]), float(parts[1])
    except ValueError:
        return None
    return w / h if w > 0 and h > 0 else None


def _evaluate_safe_zone(
    safe_zone_box: tuple[int, int, int, int] | None,
    width: int,
    height: int,
    safe_zone_cfg: dict[str, Any],
) -> tuple[str, str]:
    """Kiểm tra bounding box chủ thể/chữ có lấn vùng giao diện bị che của kênh."""
    if safe_zone_box is None:
        return ("PENDING_HUMAN", "Chưa có bounding box chữ/SKU để đo lấn lề tự động.")
    x1, y1, x2, y2 = safe_zone_box
    top_m = int(safe_zone_cfg.get("top_px", 0))
    bot_m = int(safe_zone_cfg.get("bottom_px", 0))
    left_m = int(safe_zone_cfg.get("left_px", 0))
    right_m = int(safe_zone_cfg.get("right_px", 0))

    violations: list[str] = []
    if y1 < top_m:
        violations.append(f"top({y1}<{top_m})")
    if y2 > height - bot_m:
        violations.append(f"bottom({y2}>{height - bot_m})")
    if x1 < left_m:
        violations.append(f"left({x1}<{left_m})")
    if x2 > width - right_m:
        violations.append(f"right({x2}>{width - right_m})")
    if violations:
        return ("FAIL", f"Nội dung lấn vùng UI bị che: {', '.join(violations)}.")
    return ("PASS", "Bounding box nằm trọn trong vùng an toàn của kênh.")


def _check_spec_metadata(spec_row: dict[str, Any], cfg: dict[str, Any]) -> list[str]:
    """Đối chiếu tỉ lệ và kích thước khai báo trong slot với cấu hình kênh."""
    issues: list[str] = []
    expected_ratio = str(cfg.get("aspect_ratio", "")).strip()
    actual_ratio = str(spec_row.get("aspect_ratio", "")).strip()
    if expected_ratio and actual_ratio and actual_ratio != expected_ratio:
        issues.append(f"Lệch tỉ lệ khai báo: {actual_ratio} != {expected_ratio}.")
    expected_px = _parse_px_size(str(cfg.get("px_size", "")))
    actual_px = _parse_px_size(str(spec_row.get("px_size", "")))
    if expected_px and actual_px and actual_px != expected_px:
        issues.append(f"Lệch px_size khai báo: {spec_row.get('px_size')} != {cfg.get('px_size')}.")
    return issues


def check_asset_spec(
    spec_row: dict[str, Any],
    channel_cfg: dict[str, Any] | None = None,
    file_path: Path | str | None = None,
    safe_zone_box: tuple[int, int, int, int] | None = None,
) -> dict[str, Any]:
    """Kiểm định thông số tệp đầu ra theo kênh; trả `PENDING_VITA_RUN` nếu chưa có tệp."""
    channel = str(spec_row.get("channel", "")).upper()
    cfg = {**DEFAULT_SAFE_ZONES.get(channel, {}), **(channel_cfg or {})}
    meta_issues = _check_spec_metadata(spec_row, cfg)

    path_obj = Path(file_path) if file_path is not None else None
    if path_obj is None or not path_obj.exists():
        return {
            "channel": channel,
            "status": "PENDING_VITA_RUN",
            "safe_zone_status": "PENDING_VITA_RUN",
            "file_size_kb": None,
            "actual_px_size": None,
            "issues": meta_issues,
            "detail": "Chưa có tệp render từ Vita Dream để đo kích thước/dung lượng thực tế.",
        }

    issues = list(meta_issues)
    file_size_kb = round(path_obj.stat().st_size / 1024.0, 2)
    max_kb = float(cfg.get("max_file_kb", 0) or 0)
    if max_kb > 0 and file_size_kb > max_kb:
        issues.append(f"Dung lượng vượt ngưỡng kênh {channel}: {file_size_kb} KB > {max_kb:g} KB.")

    actual_px_str: str | None = None
    safe_zone_status = "PENDING_FRAME_CHECK"
    if path_obj.suffix.lower() in IMAGE_SUFFIXES:
        try:
            with Image.open(path_obj) as img:
                width, height = img.size
        except (OSError, UnidentifiedImageError) as exc:
            raise ValueError(f"Không thể đọc kích thước ảnh {path_obj}: {exc}") from exc
        actual_px_str = f"{width}x{height}"
        expected_px = _parse_px_size(str(cfg.get("px_size", "")))
        if expected_px and (width, height) != expected_px:
            issues.append(f"Kích thước ảnh thực tế {actual_px_str} khác chuẩn {expected_px[0]}x{expected_px[1]}.")
        expected_ratio_val = _parse_ratio(str(cfg.get("aspect_ratio", "")))
        if expected_ratio_val and abs((width / max(height, 1)) - expected_ratio_val) / expected_ratio_val > 0.02:
            issues.append(f"Tỉ lệ ảnh thực tế lệch > 2% so với chuẩn {cfg.get('aspect_ratio')}.")
        sz_cfg = cfg.get("safe_zone") if isinstance(cfg.get("safe_zone"), dict) else {}
        safe_zone_status, sz_detail = _evaluate_safe_zone(safe_zone_box, width, height, sz_cfg)
        if safe_zone_status == "FAIL":
            issues.append(sz_detail)

    overall = "FAIL" if issues else ("PASS" if safe_zone_status == "PASS" else "WARN")
    return {
        "channel": channel,
        "status": overall,
        "safe_zone_status": safe_zone_status,
        "file_size_kb": file_size_kb,
        "actual_px_size": actual_px_str,
        "issues": issues,
        "detail": "; ".join(issues) if issues else "Thông số tệp khớp quy chuẩn kênh.",
    }


def _router_decision(
    invoke_judge: bool,
    branch: str,
    action: str,
    reason: str,
    attempt_index: int,
    max_auto_retries: int,
) -> dict[str, Any]:
    """Đóng gói quyết định định tuyến QC Tầng 2 theo định dạng thống nhất."""
    return {
        "stage": "tier2_router",
        "invoke_vlm_or_stt": invoke_judge,
        "decision_node_branch": branch,
        "action": action,
        "reason": reason,
        "attempt": f"{attempt_index}/{max_auto_retries}",
    }


def route_qc_tier2(
    modality: str,
    render_credits: float,
    tier1_status: str,
    failed_items: Sequence[str] = (),
    attempt_index: int = 1,
    max_auto_retries: int = 2,
    strict_compliance: bool = True,
) -> dict[str, Any]:
    """Định tuyến gọi Judge Tầng 2 với Circuit Breaker `max_auto_retries`."""
    status_norm = tier1_status.strip().upper()
    if status_norm == "PENDING_VITA_RUN":
        return _router_decision(
            False, "pending", "HOLD_PENDING_ASSET",
            "Tài sản chưa chạy render trên Vita Dream; giữ trạng thái chờ.",
            attempt_index, max_auto_retries,
        )

    if status_norm == "FAIL":
        reason_items = ", ".join(failed_items) if failed_items else "unspecified_tier1_fail"
        if attempt_index < max_auto_retries:
            return _router_decision(
                False, "retry", "RETRY_WITH_STRUCTURED_FEEDBACK",
                f"Tầng 1 chặn sớm ({reason_items}); không tốn credit gọi VLM/STT.",
                attempt_index, max_auto_retries,
            )
        return _router_decision(
            False, "hitl_review", "ESCALATE_HITL_CIRCUIT_BREAKER",
            f"Vượt trần {max_auto_retries} vòng tự sửa ({reason_items}); đẩy sang duyệt người HITL.",
            attempt_index, max_auto_retries,
        )

    # Chính sách kinh tế học chi phí: ước tính VLM ảnh/video ~30 cr, STT audio ~60 cr
    estimated_judge_cost = 60.0 if modality.strip().lower() == "audio" else 30.0
    cost_ratio = estimated_judge_cost / max(float(render_credits), 0.1)
    if not strict_compliance and cost_ratio > 0.25:
        reason = (
            f"Tầng 1 {status_norm}; bỏ qua Judge Tầng 2 vì chi phí QC ước tính "
            f"({estimated_judge_cost:.0f} cr) bằng {cost_ratio * 100:.0f}% chi phí render ({render_credits:.1f} cr)."
        )
        return _router_decision(
            False, "approve", "SKIP_EXPENSIVE_JUDGE_BY_COST_POLICY",
            reason, attempt_index, max_auto_retries,
        )

    return _router_decision(
        True, "semantic_judge", "RUN_TARGETED_VLM_JUDGE",
        "Tầng 1 đạt hoặc bật strict_compliance; gọi Judge Tầng 2 kiểm tra ngữ nghĩa/logo/finish.",
        attempt_index, max_auto_retries,
    )
