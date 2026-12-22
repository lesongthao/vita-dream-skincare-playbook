"""Bộ kiểm định cấu trúc & logic đồ thị workflow Vita Dream (v1 và v2).

Đọc cả vỏ `pam.workflow` v1 và `draft.{nodes,edges}` cũ của SOLA LAB để kiểm
thử hồi quy âm tính: kiểm tra 10 loại node, cổng `if` đủ 2 nhánh, lách cổng
`GATE_BYPASS`, khớp `refs`-cạnh, `foreach` rỗng, đổi tỉ lệ thừa, xung đột
prompt/config và `@mention` trần.
"""

from __future__ import annotations

import json
import re
from collections import deque
from pathlib import Path
from typing import Any

VALID_NODE_TYPES: frozenset[str] = frozenset(
    {"ask", "media", "text", "if", "foreach", "image", "video", "speech", "music", "agent"}
)
GENERATION_NODE_TYPES: frozenset[str] = frozenset({"image", "video", "speech"})
REFS_CHECKED_TYPES: frozenset[str] = frozenset({"image", "video", "text", "music"})
REQUIRED_CONFIG_KEYS: dict[str, tuple[str, ...]] = {
    "ask": ("fields",),
    "media": ("sources",),
    "text": ("refs", "prompt"),
    "if": ("op", "ref", "value"),
    "foreach": ("over",),
    "image": ("refs", "count", "prompt", "aspectRatio"),
    "video": ("refs", "count", "prompt", "aspectRatio", "durationSeconds"),
    "speech": ("prompt", "instructions"),
    "music": ("refs", "prompt"),
    "agent": ("prompt",),
}

STRUCTURED_MENTION_RE = re.compile(r"@\[[^\]]*\]\(step:([A-Za-z0-9_.:-]+)\)")
STEP_VAR_RE = re.compile(r"@step:([A-Za-z0-9_.:-]+)")
BARE_MENTION_RE = re.compile(r"(?<![\w.])@[A-Za-zÀ-ỹ0-9_][^\s,;:)(\]\}]*")
RATIO_RE = re.compile(r"\b(16:9|9:16|4:5|1:1)\b")
DURATION_RE = re.compile(r"\b(\d+(?:\.\d+)?)\s*(?:-?\s*seconds?|-?\s*sec\b|giây\b|(?<=\d)s\b)", re.I)


def _issue(code: str, node_id: str, message: str) -> dict[str, str]:
    """Tạo bản ghi lỗi hoặc cảnh báo chuẩn hóa."""
    return {"code": code, "node_id": node_id, "message": message}


def _extract_graph(payload: dict[str, Any]) -> tuple[str, list[dict[str, Any]], list[dict[str, Any]]]:
    """Tách danh sách nodes/edges từ vỏ `pam.workflow` v1 hoặc `draft` cũ."""
    wf = payload.get("workflow")
    graph = wf.get("graph") if payload.get("kind") == "pam.workflow" and isinstance(wf, dict) else None
    if isinstance(graph, dict) and isinstance(graph.get("nodes"), list) and isinstance(graph.get("edges"), list):
        return ("pam.workflow.v1", graph["nodes"], graph["edges"])
    draft = payload.get("draft")
    if isinstance(draft, dict) and isinstance(draft.get("nodes"), list) and isinstance(draft.get("edges"), list):
        return ("legacy.draft", draft["nodes"], draft["edges"])
    raise ValueError("Không nhận diện được vỏ workflow (cần 'pam.workflow' hoặc 'draft.{nodes,edges}').")


def _extract_ref_id(ref_item: Any) -> str | None:
    """Rút mã node từ phần tử `refs` dạng 'step:<id>' hoặc dict `{ref: 'step:<id>'}`."""
    raw = ref_item.get("ref") if isinstance(ref_item, dict) else ref_item
    if not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    return cleaned[5:] if cleaned.startswith("step:") else cleaned


def _check_node_schema(node: dict[str, Any]) -> list[dict[str, str]]:
    """Kiểm tra trường bắt buộc và kiểu dữ liệu của 10 loại node Vita Dream."""
    nid = str(node.get("id") or "<unknown>")
    ntype = node.get("type")
    if not node.get("id") or not node.get("label") or ntype not in VALID_NODE_TYPES:
        return [_issue("SCHEMA_NODE_INVALID", nid, f"Thiếu id/label hoặc type không hợp lệ: {ntype!r}.")]
    cfg = node.get("config")
    if not isinstance(cfg, dict):
        return [_issue("SCHEMA_NODE_INVALID", nid, "Trường config phải là object.")]
    missing = [key for key in REQUIRED_CONFIG_KEYS[ntype] if key not in cfg]
    if missing:
        return [_issue("SCHEMA_NODE_INVALID", nid, f"Node '{ntype}' thiếu trường config: {', '.join(missing)}.")]
    if ntype == "ask":
        fields = cfg.get("fields")
        ok = isinstance(fields, list) and bool(fields) and all(
            isinstance(f, dict) and {"key", "question", "required"}.issubset(f) for f in fields
        )
        return [] if ok else [_issue("SCHEMA_NODE_INVALID", nid, "Node 'ask' cần fields đủ key/question/required.")]
    if ntype == "foreach" and (not isinstance(cfg.get("over"), list) or not cfg["over"]):
        return [_issue("SCHEMA_NODE_INVALID", nid, "Node 'foreach' cần mảng 'over' không rỗng.")]
    if ntype == "video" and (not isinstance(cfg.get("durationSeconds"), (int, float)) or cfg["durationSeconds"] <= 0):
        return [_issue("SCHEMA_NODE_INVALID", nid, "Node 'video' cần durationSeconds > 0.")]
    if ntype in {"image", "video"} and (not isinstance(cfg.get("count"), int) or cfg["count"] < 1):
        return [_issue("SCHEMA_NODE_INVALID", nid, f"Node '{ntype}' cần count nguyên >= 1.")]
    return []


def _check_if_branches(
    nodes_by_id: dict[str, dict[str, Any]], outgoing: dict[str, list[dict[str, Any]]]
) -> list[dict[str, str]]:
    """Đảm bảo mọi node cổng `if` có đủ cả nhánh `then` và nhánh `else`."""
    errors: list[dict[str, str]] = []
    for nid, node in nodes_by_id.items():
        if node.get("type") != "if":
            continue
        ports = {str(edge.get("port", "")).lower() for edge in outgoing.get(nid, [])}
        if "then" not in ports:
            errors.append(_issue("IF_MISSING_THEN", nid, f"Cổng '{nid}' thiếu cạnh port='then'."))
        if "else" not in ports:
            errors.append(_issue("IF_MISSING_ELSE", nid, f"Cổng '{nid}' thiếu cạnh port='else' (retry/HITL)."))
    return errors


def _bfs_reachable(starts: list[str], adj: dict[str, list[str]]) -> set[str]:
    """Duyệt BFS tìm tập node đi tới được từ các điểm xuất phát."""
    visited = set(starts)
    queue: deque[str] = deque(starts)
    while queue:
        cur = queue.popleft()
        for nxt in adj.get(cur, []):
            if nxt not in visited:
                visited.add(nxt)
                queue.append(nxt)
    return visited


def _build_gate_graphs(
    nodes_by_id: dict[str, dict[str, Any]],
    edges: list[dict[str, Any]],
    children_map: dict[str, list[str]],
) -> tuple[dict[str, int], dict[str, list[str]], dict[str, list[str]], list[str]]:
    """Dựng đồ thị đủ cạnh và đồ thị đã cắt cạnh `if(then)` để kiểm tra lách cổng."""
    in_degree = {nid: 0 for nid in nodes_by_id}
    adj_no_then: dict[str, list[str]] = {nid: [] for nid in nodes_by_id}
    full_adj: dict[str, list[str]] = {nid: [] for nid in nodes_by_id}
    then_targets: list[str] = []
    for edge in edges:
        src, dst = str(edge.get("source", "")), str(edge.get("target", ""))
        if src not in nodes_by_id or dst not in nodes_by_id:
            continue
        in_degree[dst] += 1
        full_adj[src].append(dst)
        if nodes_by_id[src].get("type") == "if" and str(edge.get("port", "")).lower() == "then":
            then_targets.append(dst)
        else:
            adj_no_then[src].append(dst)
    # Nối cạnh ảo cha foreach -> con để bắt vòng lặp không qua cổng
    for parent_id, kids in children_map.items():
        if parent_id in nodes_by_id:
            adj_no_then[parent_id].extend(kids)
            full_adj[parent_id].extend(kids)
    return (in_degree, adj_no_then, full_adj, then_targets)


def _check_gate_bypass(
    nodes_by_id: dict[str, dict[str, Any]],
    edges: list[dict[str, Any]],
    children_map: dict[str, list[str]],
) -> list[dict[str, str]]:
    """Chứng minh mọi node sinh nội dung đều phải đi qua nhánh `if(port='then')`."""
    in_degree, adj_no_then, full_adj, then_targets = _build_gate_graphs(nodes_by_id, edges, children_map)
    # Node media là tài sản neo thụ động; chỉ duyệt từ các gốc không phải media
    roots = [
        nid for nid, node in nodes_by_id.items()
        if in_degree[nid] == 0 and node.get("type") != "media" and not node.get("parentId")
    ]
    bypass_set = _bfs_reachable(roots, adj_no_then)
    gated_set = _bfs_reachable(then_targets, full_adj)
    errors: list[dict[str, str]] = []
    for nid, node in nodes_by_id.items():
        if node.get("type") not in GENERATION_NODE_TYPES:
            continue
        parent_id = str(node.get("parentId") or "")
        is_gated = nid in gated_set or (bool(parent_id) and parent_id in gated_set)
        if nid in bypass_set:
            errors.append(_issue("GATE_BYPASS", nid, f"Node '{nid}' ({node['type']}) lách cổng if(port='then')."))
        elif not is_gated:
            errors.append(_issue("GATE_BYPASS", nid, f"Node '{nid}' ({node['type']}) không nằm sau cổng if(then)."))
    return errors


def _check_single_node_refs(
    nid: str,
    node: dict[str, Any],
    nodes_by_id: dict[str, dict[str, Any]],
    incoming: dict[str, list[dict[str, Any]]],
) -> list[dict[str, str]]:
    """Kiểm tra `refs` khớp cạnh vào và phát hiện chuyển đổi tỉ lệ thừa trên một node."""
    cfg = node.get("config") if isinstance(node.get("config"), dict) else {}
    parent_id = str(node.get("parentId") or "")
    own_sources = {str(e.get("source")) for e in incoming.get(nid, [])}
    parent_sources = {str(e.get("source")) for e in incoming.get(parent_id, [])} if parent_id else set()
    allowed_sources = own_sources | parent_sources
    # Node con trong foreach chỉ bắt buộc khớp cạnh vào trực tiếp; cạnh vào cha được phép chia sẻ cho từng con
    required_sources = {
        s for s in own_sources if nodes_by_id.get(s, {}).get("type") != "if"
    }
    raw_refs = cfg.get("refs")
    ref_ids = [rid for r in (raw_refs if isinstance(raw_refs, list) else []) if (rid := _extract_ref_id(r))]
    ref_set = set(ref_ids)
    errors: list[dict[str, str]] = []
    # Vita Dream runtime cấm tham chiếu đầu ra từ node điều khiển luồng `if`
    if_refs = sorted(rid for rid in ref_set if nodes_by_id.get(rid, {}).get("type") == "if")
    if if_refs:
        errors.append(_issue("IF_REF_DISALLOWED", nid, f"Vita Dream không cho phép refs trỏ vào node if: {if_refs}."))
    if not ref_ids and required_sources:
        errors.append(_issue("REFS_EDGE_MISMATCH", nid, f"refs rỗng nhưng có cạnh vào: {sorted(required_sources)}."))
    else:
        dangling = sorted(rid for rid in ref_set if rid not in nodes_by_id or rid not in allowed_sources)
        missing = sorted(src for src in required_sources if src not in ref_set)
        if dangling or missing:
            errors.append(_issue("REFS_EDGE_MISMATCH", nid, f"refs lệch cạnh vào (thừa={dangling}, thiếu={missing})."))
    if parent_id and node.get("type") in {"image", "video"} and cfg.get("aspectRatio"):
        target_ratio = str(cfg["aspectRatio"]).strip()
        for rid in ref_ids:
            src_node = nodes_by_id.get(rid, {})
            src_cfg = src_node.get("config") if isinstance(src_node.get("config"), dict) else {}
            if src_node.get("type") in {"image", "video"} and str(src_cfg.get("aspectRatio", "")).strip() == target_ratio:
                msg = f"Node con '{nid}' đổi tỉ lệ trùng nguồn '{rid}' ({target_ratio} -> {target_ratio})."
                errors.append(_issue("REDUNDANT_ASPECT_CONVERSION", nid, msg))
    return errors


def _check_refs_and_foreach(
    nodes_by_id: dict[str, dict[str, Any]],
    incoming: dict[str, list[dict[str, Any]]],
    children_map: dict[str, list[str]],
) -> list[dict[str, str]]:
    """Kiểm tra `foreach` rỗng và độ khớp `refs`-cạnh trên các node cần tham chiếu."""
    errors: list[dict[str, str]] = []
    for nid, node in nodes_by_id.items():
        if node.get("type") == "foreach" and not children_map.get(nid):
            errors.append(_issue("EMPTY_FOREACH", nid, f"foreach '{nid}' không có node con parentId."))
        if node.get("type") in REFS_CHECKED_TYPES:
            errors.extend(_check_single_node_refs(nid, node, nodes_by_id, incoming))
    return errors


def _check_prompt_conflicts(nid: str, node: dict[str, Any], cleaned_prompt: str) -> list[dict[str, str]]:
    """Bắt xung đột aspectRatio và durationSeconds giữa prompt và config."""
    cfg = node.get("config") if isinstance(node.get("config"), dict) else {}
    ntype = node.get("type")
    errors: list[dict[str, str]] = []
    if ntype in {"image", "video"} and cfg.get("aspectRatio"):
        cfg_ratio = str(cfg["aspectRatio"]).strip()
        ratios = list(dict.fromkeys(RATIO_RE.findall(cleaned_prompt)))
        is_conv = bool(re.search(r"(->|→|\bto\b|\bsang\b|\bthành\b)", cleaned_prompt, re.I))
        targets = [ratios[-1]] if (is_conv and len(ratios) >= 2) else ratios
        bad = [r for r in targets if r != cfg_ratio]
        if bad:
            errors.append(_issue("PROMPT_CONFIG_CONFLICT", nid, f"aspectRatio prompt={bad} vs config={cfg_ratio}."))
    if ntype == "video" and isinstance(cfg.get("durationSeconds"), (int, float)):
        cfg_dur = float(cfg["durationSeconds"])
        bad_durs = [float(d) for d in DURATION_RE.findall(cleaned_prompt) if abs(float(d) - cfg_dur) > 1e-6]
        if bad_durs:
            errors.append(_issue("PROMPT_CONFIG_CONFLICT", nid, f"durationSeconds prompt={bad_durs}s vs config={cfg_dur:g}s."))
    return errors


def _check_prompt_and_mentions(
    nodes_by_id: dict[str, dict[str, Any]]
) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    """Kiểm tra xung đột prompt/config và cảnh báo `@mention` trần không hợp lệ."""
    errors: list[dict[str, str]] = []
    warnings: list[dict[str, str]] = []
    for nid, node in nodes_by_id.items():
        cfg = node.get("config") if isinstance(node.get("config"), dict) else {}
        prompt = str(cfg.get("prompt") or "")
        if not prompt:
            continue
        # Loại bỏ token @[Nhãn](step:id) trước khi soi tỉ lệ/thời lượng để tránh bắt nhầm nhãn tham chiếu
        cleaned = STRUCTURED_MENTION_RE.sub(" ", prompt)
        errors.extend(_check_prompt_conflicts(nid, node, cleaned))
        for ref_id in STRUCTURED_MENTION_RE.findall(prompt):
            if ref_id not in nodes_by_id:
                warnings.append(_issue("BARE_MENTION", nid, f"Mention trỏ tới node không tồn tại: step:{ref_id}."))
        for token in BARE_MENTION_RE.findall(STEP_VAR_RE.sub(" ", cleaned)):
            warnings.append(_issue("BARE_MENTION", nid, f"@mention trần không gắn step id: {token}."))
    return (errors, warnings)


def validate_workflow(payload: dict[str, Any]) -> dict[str, Any]:
    """Kiểm định toàn diện một payload workflow Vita Dream và trả báo cáo chuẩn."""
    version_kind, nodes, edges = _extract_graph(payload)
    nodes_by_id: dict[str, dict[str, Any]] = {}
    children_map: dict[str, list[str]] = {}
    errors: list[dict[str, str]] = []
    for node in nodes:
        errors.extend(_check_node_schema(node))
        nid = str(node.get("id") or "")
        if nid:
            nodes_by_id[nid] = node
            if node.get("parentId"):
                children_map.setdefault(str(node["parentId"]), []).append(nid)
    outgoing: dict[str, list[dict[str, Any]]] = {nid: [] for nid in nodes_by_id}
    incoming: dict[str, list[dict[str, Any]]] = {nid: [] for nid in nodes_by_id}
    for edge in edges:
        src, dst = str(edge.get("source", "")), str(edge.get("target", ""))
        if src in nodes_by_id:
            outgoing[src].append(edge)
        if dst in nodes_by_id:
            incoming[dst].append(edge)
    errors.extend(_check_if_branches(nodes_by_id, outgoing))
    errors.extend(_check_gate_bypass(nodes_by_id, edges, children_map))
    errors.extend(_check_refs_and_foreach(nodes_by_id, incoming, children_map))
    prompt_errors, warnings = _check_prompt_and_mentions(nodes_by_id)
    errors.extend(prompt_errors)
    error_counts: dict[str, int] = {}
    for err in errors:
        error_counts[err["code"]] = error_counts.get(err["code"], 0) + 1
    return {
        "status": "PASS" if not errors else "FAIL",
        "version_kind": version_kind,
        "stats": {
            "node_count": len(nodes),
            "edge_count": len(edges),
            "if_count": sum(1 for n in nodes if n.get("type") == "if"),
            "foreach_count": sum(1 for n in nodes if n.get("type") == "foreach"),
            "error_count": len(errors),
            "warning_count": len(warnings),
            "error_by_code": error_counts,
        },
        "errors": errors,
        "warnings": warnings,
    }


def validate_workflow_file(workflow_path: Path | str) -> dict[str, Any]:
    """Đọc tệp JSON workflow và chạy `validate_workflow`."""
    path = Path(workflow_path)
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Tệp workflow không đúng JSON ({path}): {exc}") from exc
    if not isinstance(payload, dict):
        raise ValueError(f"Gốc JSON của workflow phải là object ({path}).")
    result = validate_workflow(payload)
    result["file"] = str(path)
    return result
