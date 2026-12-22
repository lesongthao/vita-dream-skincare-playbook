/**
 * Ngăn hiển thị chi tiết bước đang chọn trên trang `/workflow/`
 * (loại bước, cấu hình, nguồn/trường/vòng lặp, tham chiếu, liên kết và câu lệnh đầy đủ).
 */

import type { WorkflowEdge, WorkflowNode, WorkflowSpec } from "@/utils/loadPlaybookData";
import { findStageForNode, getTypeMeta, type StageDef } from "@/scripts/workflow-style";

function appendKvRow(dl: HTMLElement, key: string, value: string) {
  const dt = document.createElement("dt");
  dt.className = "text-muted-foreground text-xs font-medium";
  dt.textContent = key;
  const dd = document.createElement("dd");
  dd.className = "sc-code text-foreground text-xs font-semibold break-all";
  dd.textContent = value;
  dl.append(dt, dd);
}

function createSectionTitle(text: string): HTMLElement {
  const h = document.createElement("h4");
  h.className = "border-border text-foreground mt-4 border-t pt-3.5 pb-2 text-xs font-bold";
  h.textContent = text;
  return h;
}

function extractConfigRows(node: WorkflowNode): Array<[string, string]> {
  const cfg = node.config ?? {};
  const rows: Array<[string, string]> = [];
  if (node.parentId) rows.push(["Thuộc vòng lặp", node.parentId]);
  if (typeof cfg.aspectRatio === "string") rows.push(["Tỷ lệ khung", cfg.aspectRatio]);
  if (typeof cfg.durationSeconds === "number") rows.push(["Thời lượng", `${cfg.durationSeconds} giây`]);
  if (typeof cfg.count === "number") rows.push(["Số lượng tạo", String(cfg.count)]);
  if (typeof cfg.op === "string") rows.push(["Điều kiện", `${cfg.op} == "${String(cfg.value ?? "")}"`]);
  if (typeof cfg.ref === "string") rows.push(["Biến đối chiếu", cfg.ref]);
  if (typeof cfg.instructions === "string") rows.push(["Chỉ dẫn giọng", cfg.instructions]);
  return rows;
}

function appendConfigCollections(container: HTMLElement, cfg: Record<string, unknown>) {
  if (Array.isArray(cfg.sources) && cfg.sources.length > 0) {
    container.append(createSectionTitle("Nguồn tệp đầu vào"));
    const ul = document.createElement("ul");
    ul.className = "space-y-1.5 text-xs leading-relaxed";
    for (const src of cfg.sources) {
      const li = document.createElement("li");
      li.className = "sc-panel-inset sc-code px-2.5 py-1.5 text-[11px] break-words";
      li.textContent = String(src);
      ul.append(li);
    }
    container.append(ul);
  }

  if (Array.isArray(cfg.fields) && cfg.fields.length > 0) {
    container.append(createSectionTitle("5 trường biểu mẫu đầu vào"));
    const ul = document.createElement("ul");
    ul.className = "space-y-2 text-xs";
    for (const item of cfg.fields as Array<{ key?: string; question?: string; required?: boolean }>) {
      const li = document.createElement("li");
      li.className = "sc-panel-inset p-2.5";
      const k = document.createElement("div");
      k.className = "sc-code text-foreground text-[11px] font-bold";
      k.textContent = `${item.key ?? ""}${item.required ? " (bắt buộc)" : ""}`;
      const q = document.createElement("div");
      q.className = "text-muted-foreground mt-0.5 leading-relaxed";
      q.textContent = item.question ?? "";
      li.append(k, q);
      ul.append(li);
    }
    container.append(ul);
  }

  if (Array.isArray(cfg.over) && cfg.over.length > 0) {
    container.append(createSectionTitle("Danh sách phần tử lặp"));
    const ul = document.createElement("ul");
    ul.className = "list-disc space-y-1 pl-4 text-xs leading-relaxed";
    for (const item of cfg.over) {
      const li = document.createElement("li");
      li.textContent = String(item).replace(/\s*\u00b7\s*/g, " - ");
      ul.append(li);
    }
    container.append(ul);
  }
}

function appendEdgeList(
  container: HTMLElement,
  edges: WorkflowEdge[],
  currentId: string,
  nodesMap: Map<string, WorkflowNode>,
  onJumpToNode: (id: string) => void,
) {
  const incoming = edges.filter((e) => e.target === currentId);
  const outgoing = edges.filter((e) => e.source === currentId);
  container.append(createSectionTitle(`Liên kết đồ thị (vào ${incoming.length}, ra ${outgoing.length})`));

  const wrap = document.createElement("div");
  wrap.className = "space-y-1.5";
  for (const e of [...incoming, ...outgoing]) {
    const isIn = e.target === currentId;
    const peerId = isIn ? e.source : e.target;
    const peer = nodesMap.get(peerId);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "sc-panel-inset hover:border-accent flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors";

    const labelSpan = document.createElement("span");
    labelSpan.className = "text-foreground font-medium";
    const cleanPeer = (peer?.label ?? peerId).replace(/\s*\u00b7\s*/g, ": ");
    labelSpan.textContent = `${isIn ? "Nhận từ: " : "Chuyển tới: "}${cleanPeer}`;

    const portBadge = document.createElement("span");
    if (e.port === "then") {
      portBadge.className = "sc-pill sc-pill-pass shrink-0";
      portBadge.textContent = "nhánh đạt";
    } else if (e.port === "else") {
      portBadge.className = "sc-pill sc-pill-fail shrink-0";
      portBadge.textContent = "nhánh chặn";
    } else {
      portBadge.className = "text-muted-foreground sc-code shrink-0 text-[10.5px]";
      portBadge.textContent = isIn ? "đầu vào" : "đầu ra";
    }

    btn.append(labelSpan, portBadge);
    btn.addEventListener("click", () => onJumpToNode(peerId));
    wrap.append(btn);
  }
  container.append(wrap);
}

export function renderNodeInspector(
  container: HTMLElement,
  node: WorkflowNode,
  spec: WorkflowSpec,
  stages: StageDef[],
  onJumpToNode: (id: string) => void,
) {
  const nodesMap = new Map(spec.workflow.graph.nodes.map((n) => [n.id, n]));
  const stage = findStageForNode(node.id, stages);
  const meta = getTypeMeta(node.type);
  const cfg = node.config ?? {};

  container.innerHTML = "";

  const header = document.createElement("div");
  header.className = "space-y-2";

  const badges = document.createElement("div");
  badges.className = "flex flex-wrap items-center gap-2";

  const typeBadge = document.createElement("span");
  typeBadge.className = "sc-pill sc-pill-info";
  typeBadge.textContent = meta.short;
  badges.append(typeBadge);

  if (stage) {
    const stageBadge = document.createElement("span");
    stageBadge.className = "sc-pill";
    stageBadge.textContent = stage.shortLabel;
    badges.append(stageBadge);
  }

  const title = document.createElement("h3");
  title.className = "sc-display text-foreground m-0 text-lg font-extrabold leading-snug";
  title.textContent = node.label.replace(/\s*\u00b7\s*/g, ": ");

  const idText = document.createElement("p");
  idText.className = "sc-code text-muted-foreground m-0 text-xs";
  idText.textContent = `Mã bước: ${node.id}`;

  header.append(badges, title, idText);
  container.append(header);

  const metaRows = extractConfigRows(node);
  if (metaRows.length > 0) {
    container.append(createSectionTitle("Thông số cấu hình"));
    const dl = document.createElement("dl");
    dl.className = "grid grid-cols-[118px_1fr] gap-x-3 gap-y-2";
    for (const [k, v] of metaRows) appendKvRow(dl, k, v);
    container.append(dl);
  }

  appendConfigCollections(container, cfg);

  if (Array.isArray(cfg.refs) && cfg.refs.length > 0) {
    container.append(createSectionTitle(`Tham chiếu đầu vào (${cfg.refs.length})`));
    const wrap = document.createElement("div");
    wrap.className = "flex flex-col gap-1.5";
    for (const r of cfg.refs as Array<{ ref?: string; role?: string; caption?: string }>) {
      const refId = (r.ref ?? "").replace(/^step:/, "");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "sc-panel-inset hover:border-accent px-2.5 py-2 text-left text-xs transition-colors";
      const top = document.createElement("div");
      top.className = "sc-code text-foreground text-[11px] font-bold";
      top.textContent = `${r.ref ?? ""} (${r.role ?? "Reference"})`;
      const cap = document.createElement("div");
      cap.className = "text-muted-foreground mt-0.5 leading-snug";
      cap.textContent = r.caption ?? "";
      btn.append(top, cap);
      if (nodesMap.has(refId)) {
        btn.addEventListener("click", () => onJumpToNode(refId));
      }
      wrap.append(btn);
    }
    container.append(wrap);
  }

  appendEdgeList(container, spec.workflow.graph.edges, node.id, nodesMap, onJumpToNode);

  if (typeof cfg.prompt === "string" && cfg.prompt.trim().length > 0) {
    container.append(createSectionTitle("Câu lệnh chi tiết (prompt)"));
    const pre = document.createElement("pre");
    pre.className =
      "sc-panel-inset text-foreground m-0 p-3 text-xs leading-relaxed whitespace-pre-wrap break-words";
    pre.textContent = cfg.prompt;
    container.append(pre);
  }
}
