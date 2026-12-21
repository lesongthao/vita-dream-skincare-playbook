/** Sắp xếp lại hai cấu hình để đọc trên màn hình. Mã, nhãn gốc và quan hệ lấy từ JSON. */
import { escapeHtml } from "./utils.js";
import { WORKFLOW_GROUPS, WORKFLOW_NODE_META } from "./catalog.js";
import { renderConnections } from "./dag-routing.js";

const W = 212, H = 78, DX = 302, DY = 128;
const columnX = col => 44 + col * DX;
const rowY = row => 135 + row * DY;
const LANES = {
  g1: ["01", "Đầu vào", "#414b5c"],
  g2: ["02", "Nội dung", "#675378"],
  g3: ["03", "Ảnh và vòng lặp", "#945133"],
  child: ["03b", "Bước con", "#855f24"],
  g4: ["04", "Video và âm thanh", "#4d587e"],
  g5: ["05", "Tổng hợp", "#4f4945"],
};

// Nhãn ngắn cho bản vẽ. Tra cứu nguyên văn bằng mã bước, nhãn và phần chi tiết.
const LABELS = {
  "ask-1": [0, "Đề bài chiến dịch"],
  "media-1": [3, "Mẫu chai"],
  "media-2": [5, "Mẫu chất gel"],
  "text-1": [0, "Bốn ý tưởng"],
  "text-2": [1, "Rà câu chữ"],
  "if-1": [2, "Kiểm tra điều kiện"],
  "foreach-1": [1, "Lặp ảnh vuông"],
  "image-1": [2, "Nắng hè 38°C"],
  "image-2": [3, "Cận cảnh gel"],
  "image-3": [4, "Sáng đi làm"],
  "image-4": [5, "So sánh và bộ đôi"],
  "foreach-2": [6, "Lặp ảnh dọc"],
  "image-5": [1, "Ảnh Shopee 1:1"],
  "safezone-tofu": [4, "Nắng hè 9:16"],
  "safezone-mofu-texture": [5, "Chất gel 9:16"],
  "safezone-mofu-office": [6, "Buổi sáng 9:16"],
  "safezone-bofu": [7, "Bộ đôi 9:16"],
  "speech-1": [0, "Giọng đọc"],
  "music-1": [1, "Nhạc nền"],
  "video-1": [2.5, "Video chất gel"],
  "video-2": [3.5, "Video xoay chai"],
  "agent-1": [2.5, "Rà ảnh và tên tệp"],
  "text-3": [4, "Bảng nội dung CSV"],
};

export function computeDagLayout(dagJson) {
  const {nodes: rawNodes, edges: rawEdges, isRevised} = extractGraphData(dagJson);
  const columns = Object.keys(LANES).filter(k => isRevised || k !== "child");
  const nodes = rawNodes.map(raw => {
    const groupId = getGroupForNode(raw);
    const lane = raw.parentId ? "child" : groupId;
    const col = columns.indexOf(lane);
    const meta = WORKFLOW_NODE_META[raw.id] || { title: raw.label, type: raw.type, desc: "" };
    const [row, short] = LABELS[raw.id] || [rawNodes.indexOf(raw), meta.title];
    return {
      raw, id: raw.id, parentId: raw.parentId || "", groupId, lane, col, row, short,
      x: columnX(col), y: rowY(row) - H / 2, w: W, h: H,
      title: meta.title, typeLabel: meta.type, desc: meta.desc, origLabel: raw.label || raw.id,
    };
  });
  const nodeMap = new Map(nodes.map(node => [node.id, node]));
  const edges = rawEdges.map(e => ({ ...e, src: nodeMap.get(e.source), dst: nodeMap.get(e.target) }));
  const width = columns.length * DX;
  const height = rowY(Math.max(...nodes.map(n => n.row))) + 78;
  return { isRevised, columns, width, height, nodes, edges, nodeMap, rowY };
}

function svgDefinitions() {
  return `<defs>
    <linearGradient id="paper" x2="1" y2="0.32">
      <stop stop-color="#dbdeea"/><stop offset=".46" stop-color="#e9e9ed"/><stop offset="1" stop-color="#ede1d4"/>
    </linearGradient>
    <linearGradient id="porcelain" x2=".12" y2="1">
      <stop stop-color="#fff"/><stop offset=".48" stop-color="#fff"/><stop offset="1" stop-color="#f3f2ef"/>
    </linearGradient>
    <linearGradient id="focus-card" x2=".18" y2="1">
      <stop stop-color="#fffaf1"/><stop offset="1" stop-color="#ffe9c9"/>
    </linearGradient>
    <pattern id="weave" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M10 12h4m-2 -2v4" stroke="#53463c" stroke-width=".9" opacity=".10"/>
    </pattern>
    <filter id="lift" x="-12%" y="-18%" width="124%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0f172a" flood-opacity=".12"/>
    </filter>
    <marker id="arrow" refX="8" refY="5" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 1L9 5L0 9Z" fill="#56616e"/>
    </marker>
    <marker id="arrow-focus" refX="8" refY="5" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 1L9 5L0 9Z" fill="#954609"/>
    </marker>
    <style>
      .dag-svg-node { cursor:pointer }
      .dag-svg-node:hover .face { stroke:#6a3a15; stroke-width:2.2 }
      .dag-svg-node:focus-visible { outline:none }
      .dag-svg-node:focus-visible .face { stroke:#36275c; stroke-width:3 }
    </style>
  </defs>`;
}

function background(layout) {
  const {width, height} = layout;
  const laneMarkup = layout.columns.map((lane, i) => {
    const [number, label, color] = LANES[lane];
    const x = columnX(i);
    return `<g transform="translate(${x} 0)">
      <rect x="-18" y="19" width="${W+36}" height="${height-38}" fill="#ffffff" opacity=".46" rx="12"/>
      <path d="M0 74H${W}" stroke="${color}" stroke-width="2.5"/>
      <text x="0" y="54" fill="${color}" font-size="15" font-weight="bold">${number}</text>
      <text x="37" y="54" fill="#282930" font-size="18" font-weight="bold">${label}</text>
    </g>`;
  });
  return `<g aria-hidden="true">
    <rect width="${width}" height="${height}" fill="url(#paper)"/>
    <rect width="${width}" height="${height}" fill="url(#weave)"/>
    <path d="M0 0 H${width*.21} Q${width*.04} 205 0 620Z" fill="#ffffff" opacity=".46"/>
    <path d="M${width} ${height*.2} Q${width-40} ${height*.76} ${width*.8} ${height} H${width}Z" fill="#fffbee" opacity=".40"/>
    ${laneMarkup.join("")}
  </g>`;
}

function drawNode(n, selected) {
  const on = selected === n.id;
  const color = on ? "#93430d" : LANES[n.lane][2];
  const label = escapeHtml([n.id, n.title, n.origLabel].join(" / "));
  return `<g class="dag-svg-node${on ? " is-selected" : ""}" data-node-id="${escapeHtml(n.id)}"
    transform="translate(${n.x} ${n.y})" tabindex="0" role="button" aria-pressed="${on}" aria-label="${label}">
    <title>${label}</title>
    <rect class="face" width="${W}" height="${H}" rx="9" filter="url(#lift)"
      fill="url(#${on ? "focus-card" : "porcelain"})" stroke="${on ? color : "#777b87"}" stroke-width="${on ? 2.8 : 1.15}"/>
    <path d="M9 2H${W-9}" stroke="white" stroke-width="2" opacity=".85"/>
    <text x="16" y="29" font-size="15" fill="${color}">${escapeHtml(n.id)}</text>
    <text x="16" y="56" font-size="18" font-weight="bold" fill="#20232a">${escapeHtml(n.short)}</text>
  </g>`;
}

export function buildDagSvgMarkup(layout, {selectedNodeId = null} = {}) {
  const label = layout.isRevised ? "Bản nháp 23 bước, chưa có lượt chạy" : "Sơ đồ ban đầu 18 bước";
  const footer = layout.isRevised ? "Nét liền có mũi tên là cạnh trực tiếp. Nét đứt chỉ quan hệ bước con với vòng lặp." : "Mũi tên chỉ cạnh trực tiếp.";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="dag-vector-svg"
    width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}"
    role="group" aria-label="${label}" font-family="Inter, Plus Jakarta Sans, Be Vietnam Pro, Arial, sans-serif" style="font-variant-numeric:tabular-nums;font-feature-settings:&quot;zero&quot; 0">
    <title>${label}</title><desc>${footer}</desc>
    ${svgDefinitions()}
    ${background(layout)}
    ${renderConnections(layout, selectedNodeId)}
    <g class="dag-nodes-layer">${layout.nodes.map(n => drawNode(n, selectedNodeId)).join("")}</g>
    <text x="44" y="${layout.height-12}" font-size="15" fill="#393a40">${label}. ${footer}</text>
  </svg>`;
}


export function extractGraphData(dagJson) {
  if (dagJson?.workflow?.graph) {
    return {
      nodes: dagJson.workflow.graph.nodes || [],
      edges: dagJson.workflow.graph.edges || [],
      isRevised: true,
      exportedAt: dagJson.exportedAt || "",
    };
  }
  return {
    nodes: dagJson?.draft?.nodes || [],
    edges: dagJson?.draft?.edges || [],
    isRevised: false,
    exportedAt: dagJson?.updatedAt || "",
  };
}

function getGroupForNode(node) {
  if (node.parentId === "foreach-1" || node.parentId === "foreach-2") return "g3";
  return WORKFLOW_GROUPS.find((g) => g.nodeIds.includes(node.id))?.id || "g5";
}

export function extractNodeConfigText(rawNode) {
  if (!rawNode?.config) return "Không có tham số cấu hình phụ.";
  const cfg = rawNode.config;
  const parts = [];
  if (cfg.aspectRatio) parts.push(`[Tỷ lệ: ${cfg.aspectRatio}${cfg.durationSeconds ? `, thời lượng: ${cfg.durationSeconds}s` : ""}]`);
  if (Array.isArray(cfg.refs) && cfg.refs.length) {
    parts.push(`[Tham chiếu config.refs: ${cfg.refs.map((r) => r.ref).join(", ")}]`);
  }
  if (Array.isArray(cfg.sources) && cfg.sources.length) {
    parts.push(`Mục nguồn trong cấu hình: ${cfg.sources.join(", ")}`);
  } else if (Array.isArray(cfg.sources)) {
    parts.push("Chưa gắn đường dẫn tệp trong cấu hình này (config.sources rỗng).");
  }
  if (cfg.prompt) parts.push(cfg.prompt);
  if (Array.isArray(cfg.fields) && cfg.fields[0]?.question) parts.push(`Trường hỏi: ${cfg.fields[0].question}`);
  if (Array.isArray(cfg.over)) parts.push(`Danh sách lặp (${cfg.over.length}): ${cfg.over.join(" | ")}`);
  if (cfg.op) parts.push(`Điều kiện: ${cfg.ref || ""} ${cfg.op} "${cfg.value || ""}"`);
  return parts.join("\n") || "Cấu hình mặc định.";
}
