"""Bộ rà soát tuân thủ quảng cáo mỹ phẩm Việt Nam cho nội dung son rom&nd.

Quét song song mẫu regex có dấu (`pattern_vi`) và không dấu (`pattern_ascii`)
sau khi chuẩn hóa Unicode NFD và chuyển `đ/Đ -> d/D`, giúp chặn cả biến thể
gõ không dấu trước khi tốn chi phí render trên Vita Dream.
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections.abc import Sequence
from pathlib import Path
from typing import Any


def _normalize_with_char_map(text: str) -> tuple[str, list[int]]:
    """Bỏ dấu tiếng Việt và lưu ánh xạ chỉ số ký tự về chuỗi gốc."""
    normalized_chars: list[str] = []
    char_map: list[int] = []
    for idx, ch in enumerate(text):
        if ch == "đ":
            mapped = "d"
        elif ch == "Đ":
            mapped = "D"
        else:
            decomposed = unicodedata.normalize("NFD", ch)
            mapped = "".join(c for c in decomposed if unicodedata.category(c) != "Mn")
        for out_ch in mapped:
            normalized_chars.append(out_ch)
            char_map.append(idx)
    return ("".join(normalized_chars), char_map)


def strip_vietnamese_accents(text: str) -> str:
    """Chuyển chuỗi tiếng Việt có dấu sang dạng ASCII không dấu (đ/Đ -> d/D)."""
    ascii_text, _ = _normalize_with_char_map(text)
    return ascii_text


def load_compliance_rules(rules_path: Path | str) -> list[dict[str, Any]]:
    """Đọc danh sách quy tắc từ tệp JSON `compliance_rules.json`."""
    path = Path(rules_path)
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Tệp quy tắc không đúng định dạng JSON ({path}): {exc}") from exc

    rules = payload.get("rules") if isinstance(payload, dict) else payload
    if not isinstance(rules, list):
        raise ValueError(f"Khóa 'rules' trong {path} phải là danh sách object.")
    for item in rules:
        if not isinstance(item, dict) or not item.get("id"):
            raise ValueError(f"Quy tắc thiếu khóa 'id' hợp lệ trong {path}: {item!r}")
    return rules


def _compile_pattern(raw_pattern: Any, rule_id: str, field_name: str) -> re.Pattern[str] | None:
    """Biên dịch regex quy tắc an toàn, báo rõ quy tắc lỗi nếu có."""
    if not raw_pattern:
        return None
    if not isinstance(raw_pattern, str):
        raise ValueError(f"Trường {field_name} của rule {rule_id} phải là chuỗi regex.")
    try:
        return re.compile(raw_pattern, re.IGNORECASE)
    except re.error as exc:
        raise ValueError(f"Regex không hợp lệ ở rule {rule_id}.{field_name}: {exc}") from exc


def _overlaps(span_a: tuple[int, int], span_b: tuple[int, int]) -> bool:
    """Kiểm tra hai đoạn chỉ số nửa mở [start, end) có giao nhau không."""
    return span_a[0] < span_b[1] and span_b[0] < span_a[1]


def _collect_mode_matches(
    matches: list[dict[str, Any]],
    seen_spans: list[tuple[int, int]],
    span: tuple[int, int],
    matched_text: str,
    mode: str,
    meta: dict[str, str],
) -> None:
    """Thêm finding nếu đoạn khớp hợp lệ và không trùng lặp với mẫu đã bắt."""
    if span[0] == span[1] or any(_overlaps(span, prev) for prev in seen_spans):
        return
    seen_spans.append(span)
    matches.append({**meta, "matched_text": matched_text, "span": [span[0], span[1]], "match_mode": mode})


def _match_rule_in_text(
    text: str,
    ascii_text: str,
    char_map: list[int],
    rule: dict[str, Any],
) -> list[dict[str, Any]]:
    """Tìm toàn bộ vi phạm của một rule theo cả mẫu có dấu và không dấu."""
    rule_id = str(rule["id"])
    meta = {
        "rule_id": rule_id,
        "severity": str(rule.get("severity", "WARN")).upper(),
        "category": str(rule.get("category", "")),
        "legal_ref": str(rule.get("legal_ref", "")),
        "rewrite_guidance": str(rule.get("rewrite_guidance", "")),
    }
    found: list[dict[str, Any]] = []
    seen_spans: list[tuple[int, int]] = []

    pat_vi = _compile_pattern(rule.get("pattern_vi"), rule_id, "pattern_vi")
    if pat_vi is not None:
        for match in pat_vi.finditer(text):
            _collect_mode_matches(found, seen_spans, (match.start(), match.end()), match.group(0), "vi", meta)

    pat_ascii = _compile_pattern(rule.get("pattern_ascii"), rule_id, "pattern_ascii")
    if pat_ascii is not None and char_map:
        for match in pat_ascii.finditer(ascii_text):
            if match.start() == match.end():
                continue
            orig_start = char_map[match.start()]
            orig_end = char_map[match.end() - 1] + 1
            # Tránh đếm trùng cùng một cụm từ đã khớp ở mẫu có dấu
            _collect_mode_matches(found, seen_spans, (orig_start, orig_end), text[orig_start:orig_end], "ascii", meta)
    return found


def lint_copy(text: str, rules: Sequence[dict[str, Any]]) -> dict[str, Any]:
    """Kiểm tra một đoạn văn bản quảng cáo và trả về verdict + danh sách finding."""
    if not isinstance(text, str):
        raise ValueError(f"text phải là chuỗi, nhận {type(text).__name__}.")
    ascii_text, char_map = _normalize_with_char_map(text)
    findings: list[dict[str, Any]] = []
    for rule in rules:
        findings.extend(_match_rule_in_text(text, ascii_text, char_map, rule))

    block_ids = sorted({f["rule_id"] for f in findings if f["severity"] in {"BLOCK", "FAIL", "ERROR"}})
    warn_ids = sorted({f["rule_id"] for f in findings if f["severity"] not in {"BLOCK", "FAIL", "ERROR"}})

    if block_ids:
        status = "FAIL"
        token = f"FAIL:{','.join(block_ids)}"
    elif warn_ids:
        status = "WARN"
        token = f"WARN:{','.join(warn_ids)}"
    else:
        status = "PASS"
        token = "PASS"

    return {
        "status": status,
        "token": token,
        "findings": findings,
    }


def _extract_vo_text(item: dict[str, Any]) -> str:
    """Lấy nội dung kịch bản thoại từ object `vo_scripts` theo các khóa phổ biến."""
    for key in ("script", "script_text", "text", "prompt", "body"):
        if item.get(key) is not None:
            return str(item[key])
    raise ValueError(f"Mục vo_scripts thiếu trường nội dung ('script'): {item!r}")


def _extract_vo_entries(vo_scripts: Any) -> list[tuple[str, str]]:
    """Chuẩn hóa `vo_scripts` dạng list hoặc dict thành cặp (script_id, content)."""
    entries: list[tuple[str, str]] = []
    if isinstance(vo_scripts, dict):
        for key, val in vo_scripts.items():
            text = val if isinstance(val, str) else _extract_vo_text(val)
            entries.append((str(key), text))
    elif isinstance(vo_scripts, list):
        for idx, item in enumerate(vo_scripts, start=1):
            if isinstance(item, dict):
                sid = str(item.get("script_id") or item.get("id") or f"VO_{idx:02d}")
                entries.append((sid, _extract_vo_text(item)))
            elif isinstance(item, str):
                entries.append((f"VO_{idx:02d}", item))
    return entries


def _combine_status(statuses: Sequence[str]) -> str:
    """Hợp nhất nhiều trạng thái theo nguyên tắc fail-closed (FAIL > WARN > PASS)."""
    if "FAIL" in statuses:
        return "FAIL"
    if "WARN" in statuses:
        return "WARN"
    return "PASS"


def lint_creative_slots(
    slots_payload: dict[str, Any],
    rules: Sequence[dict[str, Any]],
) -> dict[str, Any]:
    """Quét toàn bộ `slots` (hook_text, cta_text) và `vo_scripts`."""
    raw_slots = slots_payload.get("slots", [])
    if not isinstance(raw_slots, list):
        raise ValueError("Trường 'slots' trong creative_slots.json phải là danh sách.")

    slot_results: list[dict[str, Any]] = []
    for idx, slot in enumerate(raw_slots, start=1):
        asset_id = str(slot.get("asset_id") or f"SLOT_{idx:02d}")
        hook_res = lint_copy(str(slot.get("hook_text", "")), rules)
        cta_res = lint_copy(str(slot.get("cta_text", "")), rules)
        combined_findings = hook_res["findings"] + cta_res["findings"]
        overall_status = _combine_status([hook_res["status"], cta_res["status"]])
        rule_ids = sorted({f["rule_id"] for f in combined_findings})
        token = "PASS" if overall_status == "PASS" else f"{overall_status}:{','.join(rule_ids)}"
        slot_results.append(
            {
                "asset_id": asset_id,
                "status": overall_status,
                "token": token,
                "hook_result": hook_res,
                "cta_result": cta_res,
                "findings": combined_findings,
            }
        )

    vo_results: list[dict[str, Any]] = []
    for script_id, script_text in _extract_vo_entries(slots_payload.get("vo_scripts", [])):
        res = lint_copy(script_text, rules)
        vo_results.append({"script_id": script_id, **res})

    summary = {
        "slots_total": len(slot_results),
        "slots_pass": sum(1 for r in slot_results if r["status"] == "PASS"),
        "slots_warn": sum(1 for r in slot_results if r["status"] == "WARN"),
        "slots_fail": sum(1 for r in slot_results if r["status"] == "FAIL"),
        "vo_total": len(vo_results),
        "vo_pass": sum(1 for r in vo_results if r["status"] == "PASS"),
        "vo_warn": sum(1 for r in vo_results if r["status"] == "WARN"),
        "vo_fail": sum(1 for r in vo_results if r["status"] == "FAIL"),
    }
    return {
        "summary": summary,
        "slot_results": slot_results,
        "vo_results": vo_results,
    }
