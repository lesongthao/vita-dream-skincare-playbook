"""Chuẩn đặt tên tài sản và xuất bảng manifest CSV bàn giao Media Buying.

Tuân thủ chính xác quy ước đặt tên `RMND_..._v{NN}.{ext}` và xuất tệp CSV
UTF-8-SIG gồm đúng 28 cột chuẩn để mở trực tiếp bằng Excel mà không lỗi dấu.
"""

from __future__ import annotations

import csv
import re
from collections.abc import Sequence
from pathlib import Path
from typing import Any

MANIFEST_COLUMNS: tuple[str, ...] = (
    "asset_id",
    "run_id",
    "brand",
    "line",
    "sku_version",
    "shade_number_new",
    "shade_number_legacy",
    "shade_name",
    "undertone",
    "finish",
    "target_skin_tone",
    "channel",
    "aspect_ratio",
    "px_size",
    "file_size_kb",
    "creative_angle",
    "hook_text",
    "cta_text",
    "disclaimer_included",
    "ai_disclosure",
    "pregen_policy_status",
    "delta_e00",
    "logo_check_status",
    "safe_zone_status",
    "human_qa_status",
    "legal_doc_ref",
    "asset_path",
    "utm_campaign",
)


def _slug_token(value: str) -> str:
    """Chuẩn hóa đoạn mã định danh trong tên tệp sang chữ hoa gọn sạch."""
    cleaned = re.sub(r"[^A-Za-z0-9]+", "", str(value).strip())
    return cleaned.upper() or "NA"


def build_naming_convention(
    line_code: str,
    version_code: str,
    shade_key: str,
    skin_tone: str,
    angle: str,
    channel: str,
    ratio: str,
    date_stamp: str,
    run_id: str,
    version_num: int = 1,
    ext: str = "png",
) -> str:
    """Sinh tên tệp theo mẫu chuẩn RMND_{LINE}_{VER}_{SHADE_KEY}_{SKINTONE}_{ANGLE}_{CH}_{RATIO}_{YYYYMMDD}_{RUNID}_v{NN}.{ext}."""
    if version_num < 1:
        raise ValueError(f"version_num phải >= 1, nhận {version_num}.")
    ratio_tok = str(ratio).strip().lower().replace(":", "x").replace("/", "x")
    date_tok = re.sub(r"\D", "", str(date_stamp))
    if len(date_tok) != 8:
        raise ValueError(f"date_stamp phải đúng định dạng YYYYMMDD, nhận {date_stamp!r}.")
    ext_tok = str(ext).strip().lstrip(".").lower() or "png"
    parts = (
        "RMND",
        _slug_token(line_code),
        _slug_token(version_code),
        _slug_token(shade_key),
        _slug_token(skin_tone),
        _slug_token(angle),
        _slug_token(channel),
        ratio_tok,
        date_tok,
        _slug_token(run_id),
        f"v{version_num:02d}",
    )
    return f"{'_'.join(parts)}.{ext_tok}"


def _index_records(records: Any, keys: tuple[str, ...]) -> dict[str, dict[str, Any]]:
    """Chuyển danh sách hoặc dict bản ghi trong `sku_truth_pack` sang bảng tra chữ hoa."""
    index: dict[str, dict[str, Any]] = {}
    if isinstance(records, dict):
        for k, val in records.items():
            if isinstance(val, dict):
                index[str(k).upper()] = val
        return index
    if isinstance(records, list):
        for item in records:
            if not isinstance(item, dict):
                continue
            for key_name in keys:
                if item.get(key_name):
                    index[str(item[key_name]).upper()] = item
    return index


def _build_shade_index(sku_pack: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Tạo bảng tra cứu màu son theo `shade_key` và `shade_name` (hỗ trợ cả list/dict)."""
    return _index_records(sku_pack.get("shades"), ("shade_key", "shade_name"))


def build_channel_index(sku_pack: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Tạo bảng tra cứu cấu hình kênh theo `code` (hỗ trợ cả list và dict)."""
    return _index_records(sku_pack.get("channels"), ("code", "channel"))


def _format_cell(value: Any) -> str:
    """Chuyển giá trị ô sang chuỗi gọn chuẩn hóa (bool -> true/false, None -> rỗng)."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def _normalize_manifest_row(
    slot: dict[str, Any],
    sku_pack: dict[str, Any],
    shade_index: dict[str, dict[str, Any]],
    channel_index: dict[str, dict[str, Any]],
    lint_map: dict[str, str],
    default_run_id: str,
) -> dict[str, str]:
    """Chuẩn hóa một slot sáng tạo thành bản ghi đúng 28 cột manifest."""
    shade_lookup_key = str(slot.get("shade_key") or slot.get("shade_name") or "").upper()
    shade_meta = shade_index.get(shade_lookup_key, {})
    asset_id = str(slot.get("asset_id", ""))
    channel = str(slot.get("channel", ""))
    channel_cfg = channel_index.get(channel.upper(), {})

    row_values: dict[str, Any] = {
        "asset_id": asset_id,
        "run_id": slot.get("run_id") or default_run_id,
        "brand": slot.get("brand") or sku_pack.get("brand", "rom&nd"),
        "line": slot.get("line") or sku_pack.get("line", "The Juicy Lasting Tint"),
        "sku_version": slot.get("sku_version") or sku_pack.get("sku_version", "renewed_3.5g"),
        "shade_number_new": slot.get("shade_number_new") or shade_meta.get("shade_number_new", ""),
        "shade_number_legacy": slot.get("shade_number_legacy") or shade_meta.get("shade_number_legacy", ""),
        "shade_name": slot.get("shade_name") or shade_meta.get("shade_name", ""),
        "undertone": slot.get("undertone") or shade_meta.get("undertone", ""),
        "finish": slot.get("finish") or shade_meta.get("finish", ""),
        "target_skin_tone": slot.get("target_skin_tone", ""),
        "channel": channel,
        "aspect_ratio": slot.get("aspect_ratio") or channel_cfg.get("aspect_ratio", ""),
        "px_size": slot.get("px_size") or channel_cfg.get("px_size", ""),
        "file_size_kb": slot.get("file_size_kb"),
        "creative_angle": slot.get("creative_angle", ""),
        "hook_text": slot.get("hook_text", ""),
        "cta_text": slot.get("cta_text", ""),
        "disclaimer_included": slot.get("disclaimer_included", False),
        "ai_disclosure": slot.get("ai_disclosure", False),
        "pregen_policy_status": lint_map.get(asset_id) or slot.get("pregen_policy_status", "PENDING_CHECK"),
        "delta_e00": slot.get("delta_e00"),
        "logo_check_status": slot.get("logo_check_status", "PENDING_VITA_RUN"),
        "safe_zone_status": slot.get("safe_zone_status", "PENDING_VITA_RUN"),
        "human_qa_status": slot.get("human_qa_status", "PENDING_HUMAN"),
        "legal_doc_ref": slot.get("legal_doc_ref", ""),
        "asset_path": slot.get("asset_path", ""),
        "utm_campaign": slot.get("utm_campaign", ""),
    }
    return {col: _format_cell(row_values[col]) for col in MANIFEST_COLUMNS}


def export_manifest_csv(
    slots: Sequence[dict[str, Any]],
    sku_pack: dict[str, Any],
    out_path: Path | str,
    lint_map: dict[str, str] | None = None,
    run_id: str = "RUN01",
) -> Path:
    """Xuất danh sách slot thành CSV UTF-8-SIG gồm chính xác 28 cột chuẩn."""
    destination = Path(out_path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    shade_index = _build_shade_index(sku_pack)
    channel_index = build_channel_index(sku_pack)
    tokens = lint_map or {}

    with destination.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(MANIFEST_COLUMNS))
        writer.writeheader()
        for slot in slots:
            writer.writerow(_normalize_manifest_row(slot, sku_pack, shade_index, channel_index, tokens, run_id))
    return destination
