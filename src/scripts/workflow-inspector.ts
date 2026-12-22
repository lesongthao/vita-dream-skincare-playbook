/**
 * Ngăn hiển thị chi tiết node đang chọn trên trang `/workflow/`
 * (hiển thị loại node, cấu hình, sources/fields/over, refs, cạnh nối và prompt đầy đủ).
 */

import type { WorkflowEdge, WorkflowNode, WorkflowSpec } from "@/utils/loadPlaybookData";
import { findStageForNode, getTypeMeta, type StageDef } from "@/scripts/workflow-style";

function appendKvRow(dl: HTMLElement, key: string, value: string) {
  const dt = document.createElement("dt");
  dt.className = "text-muted-foreground text-[11px] font-medium";
  dt.textContent = key;
  const dd = document.createElement("dd");
  dd.className = "text-foreground font-mono text-xs break-all";
  dd.textContent = value;
  dl.append(dt, dd);
}

function createSectionTitle(text: string): HTMLElement {
  const h = document.createElement("h4");
  h.className = "hairline-label border-border mt-5 border-t pt-4 pb-2";
  h.textContent = text;
  return h;
}

function extractConfigRows(node: WorkflowNode): Array<[string, string]> {
  const cfg = node.config ?? {};
  const rows: Array<[string, string]> = [];
  if (node.parentId) rows.push(["parentId", node.parentId]);
  if (typeof cfg.aspectRatio === "string") rows.push(["aspectRatio", cfg.aspectRatio]);
  if (typeof cfg.durationSeconds === "number") rows.push(["durationSeconds", `${cfg.durationSeconds}s`]);
  if (typeof cfg.count === "number") rows.push(["count", String(cfg.count)]);
  if (typeof cfg.op === "string") rows.push(["condition", `${cfg.op} == "${String(cfg.value ?? "")}"`]);
  if (typeof cfg.ref === "string") rows.push(["ref", cfg.ref]);
  if (typeof cfg.maxRetries === "number") rows.push(["maxRetries", String(cfg.maxRetries)]);
  if (typeof cfg.max_auto_retries === "number") rows.push(["max_auto_retries", String(cfg.max_auto_retries)]);
  return rows;
}

function appendConfigCollections(container: HTMLElement, cfg: Record<string, unknown>) {
  if (Array.isArray(cfg.sources) && cfg.sources.length > 0) {
    container.append(createSectionTitle("Nguồn ảnh / tài liệu đầu vào"));
    const ul = document.createElement("ul");
    ul.className = "space-y-1.5 text-xs leading-relaxed";
    for (const src of cfg.sources) {
      const li = document.createElement("li");
      li.className = "border-border bg-surface-subtle rounded-sm border px-2.5 py-1.5 font-mono text-[11px] break-words";
      li.textContent = String(src);
      ul.append(li);
    }
    container.append(ul);
  }

  if (Array.isArray(cfg.fields) && cfg.fields.length > 0) {
    container.append(createSectionTitle("Trường dữ liệu brief"));
    const ul = document.createElement("ul");
    ul.className = "space-y-2 text-xs";
    for (const item of cfg.fields as Array<{ key?: string; question?: string; required?: boolean }>) {
      const li = document.createElement("li");
      li.className = "border-border bg-surface-subtle rounded-sm border p-2.5";
      const k = document.createElement("div");
      k.className = "font-mono text-[11px] font-semibold";
      k.textContent = `${item.key ?? ""}${item.required ? " *" : ""}`;
      const q = document.createElement("div");
      q.className = "text-muted-foreground mt-0.5 leading-relaxed";
      q.textContent = item.question ?? "";
      li.append(k, q);
      ul.append(li);
    }
    container.append(ul);
  }

  if (Array.isArray(cfg.over) && cfg.over.length > 0) {
    container.append(createSectionTitle("Danh sách lặp (foreach.over)"));
    const ul = document.createElement("ul");
    ul.className = "list-disc space-y-1 pl-4 text-xs leading-relaxed";
    for (const item of cfg.over) {
      const li = document.createElement("li");
      li.textContent = String(item);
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
  container.append(createSectionTitle(`Liên kết (vào ${incoming.length} · ra ${outgoing.length})`));

  const wrap = document.createElement("div");
  wrap.className = "space-y-1.5";
  for (const e of [...incoming, ...outgoing]) {
    const isIn = e.target === currentId;
    const peerId = isIn ? e.source : e.target;
    const peer = nodesMap.get(peerId);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "border-border hover:border-accent flex w-full items-center justify-between gap-2 rounded-sm border bg-surface px-2.5 py-1.5 text-left text-xs transition-colors";

    const labelSpan = document.createElement("span");
    labelSpan.className = "truncate";
    labelSpan.textContent = `${isIn ? "←" : "→"} ${peer?.label ?? peerId}`;

    const portBadge = document.createElement("span");
    if (e.port === "then") {
      portBadge.className = "text-pass bg-pass-bg shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold";
      portBadge.textContent = "then";
    } else if (e.port === "else") {
      portBadge.className = "text-fail bg-fail-bg shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold";
      portBadge.textContent = "else";
    } else {
      portBadge.className = "text-muted-foreground shrink-0 font-mono text-[10px]";
      portBadge.textContent = isIn ? "in" : "out";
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
  typeBadge.className = "rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold";
  typeBadge.style.backgroundColor = meta.badgeBg;
  typeBadge.style.color = meta.badgeText;
  typeBadge.style.borderColor = `${meta.border}55`;
  typeBadge.textContent = meta.short;
  badges.append(typeBadge);

  if (stage) {
    const stageBadge = document.createElement("span");
    stageBadge.className =
      "border-border bg-surface-subtle text-muted-foreground rounded-sm border px-2 py-0.5 text-[10px] font-medium";
    stageBadge.textContent = stage.shortLabel;
    badges.append(stageBadge);
  }

  const title = document.createElement("h3");
  title.className = "font-display text-foreground text-2xl font-semibold leading-snug";
  title.textContent = node.label;

  const idText = document.createElement("p");
  idText.className = "text-muted-foreground font-mono text-xs";
  idText.textContent = `id: ${node.id}`;

  header.append(badges, title, idText);
  container.append(header);

  const metaRows = extractConfigRows(node);
  if (metaRows.length > 0) {
    container.append(createSectionTitle("Thông số cấu hình"));
    const dl = document.createElement("dl");
    dl.className = "grid grid-cols-[120px_1fr] gap-x-3 gap-y-2";
    for (const [k, v] of metaRows) appendKvRow(dl, k, v);
    container.append(dl);
  }

  appendConfigCollections(container, cfg);

  if (Array.isArray(cfg.refs) && cfg.refs.length > 0) {
    container.append(createSectionTitle(`Tham chiếu refs (${cfg.refs.length})`));
    const wrap = document.createElement("div");
    wrap.className = "flex flex-col gap-1.5";
    for (const r of cfg.refs as Array<{ ref?: string; role?: string; caption?: string }>) {
      const refId = (r.ref ?? "").replace(/^step:/, "");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "border-border hover:border-accent hover:text-accent bg-surface rounded-sm border px-2.5 py-2 text-left text-xs transition-colors";
      const top = document.createElement("div");
      top.className = "font-mono text-[11px] font-medium";
      top.textContent = refId;
      const cap = document.createElement("div");
      cap.className = "text-muted-foreground mt-0.5 text-[11px]";
      cap.textContent = r.caption ?? r.role ?? "";
      btn.append(top, cap);
      btn.addEventListener("click", () => onJumpToNode(refId));
      wrap.append(btn);
    }
    container.append(wrap);
  }

  appendEdgeList(container, spec.workflow.graph.edges, node.id, nodesMap, onJumpToNode);

  if (typeof cfg.prompt === "string" && cfg.prompt.trim().length > 0) {
    container.append(createSectionTitle("Prompt đặc tả"));
    const pre = document.createElement("div");
    pre.className =
      "border-border bg-surface-subtle text-foreground rounded-sm border p-3 text-xs leading-relaxed whitespace-pre-wrap";
    pre.textContent = cfg.prompt;
    container.append(pre);
  }

  if (typeof cfg.instructions === "string" && cfg.instructions.trim().length > 0) {
    container.append(createSectionTitle("Chỉ dẫn giọng đọc"));
    const p = document.createElement("p");
    p.className = "text-muted-foreground text-xs leading-relaxed";
    p.textContent = cfg.instructions;
    container.append(p);
  }
}
