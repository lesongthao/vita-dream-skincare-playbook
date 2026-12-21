/**
 * Dock 4: Kiến trúc & Playbook — Sơ đồ 18-Node DAG phóng to + 5 làn tương tác từ sola-lab-master-dag.json,
 * trình đọc PLAYBOOK.md chuẩn Inputs -> Steps -> Outputs, và Bộ lọc từ cấm Meta/TikTok.
 */
import {
  escapeHtml,
  icon,
  copyToClipboard,
  downloadTextFile,
  renderSimpleMarkdown,
} from "./utils.js";
import { renderComplianceLinter } from "./linter.js";

const ARCH_LAYERS = [
  {
    step: "Tầng 01",
    title: "Digital Twin",
    brief: "2 ảnh khóa gốc cố định hình dáng chai và kết cấu gel",
    detail: "Tạo và lưu vĩnh viễn Anchor 01 (packshot chai trụ trắng sứ, vòng cổ hổ phách, 3 dòng nhãn SOLA LAB) và Anchor 02 (vệt gel nước trong suốt) trong Thư viện Vita Dream trước khi phân nhánh.",
    specs: ["Seedream 5.5 · 1024×1024", "Khóa 15/15 ảnh và clip", "855,4 credits"],
  },
  {
    step: "Tầng 02",
    title: "18-Node Master DAG",
    brief: "5 làn xử lý tự động có cổng kiểm duyệt chính sách",
    detail: "Sơ đồ 18 nút và 27 luồng kết nối trên Vita Dream /workflows: tiếp nhận brief, sinh chiến lược 4 góc JSON, quét từ cấm mỹ phẩm và chặn tại nhánh if-1 trước khi rẽ nhánh ảnh, video, âm thanh.",
    specs: ["18 nút / 27 luồng", "Revision 102", "Cổng duyệt if-1 PASS/FIX"],
  },
  {
    step: "Tầng 03",
    title: "20 Ấn phẩm thật",
    brief: "Ảnh 1:1 / 4:5 / 9:16, 3 Video 4s, 2 Voice VN, 1 BGM",
    detail: "Tách hoàn toàn chữ quảng cáo khỏi ảnh AI để tránh lỗi dấu tiếng Việt và dễ thử nghiệm nhiều Hook khác nhau. Toàn bộ clip dọc 9:16 dài 4 giây dùng làm 3 giây đầu giữ chân người xem.",
    specs: ["12 ảnh Ads + 2 Anchor", "3 clip Veo 3.1 Lite 4s", "Eleven v4 + Lyria 3"],
  },
  {
    step: "Tầng 04",
    title: "Kiểm định Python QC",
    brief: "Đo tỉ lệ, độ thoáng vùng Hook, Safe-Zone và đỉnh âm lượng",
    detail: "Tập lệnh scripts/audit_batch.py kiểm tra tự động toàn bộ 20 tệp media thật: kích thước pixel, độ thoáng vùng đặt Hook, hài hòa màu thương hiệu, mép phải 9:16 TikTok và đỉnh dB âm thanh.",
    specs: ["19/20 PASS · 1 WARN", "Điểm QC TB 91,5/100", "28,49 MB tổng media"],
  },
  {
    step: "Tầng 05",
    title: "Trung tâm điều hành",
    brief: "Mô phỏng Shopee, Meta, TikTok và xuất CSV chạy Ads",
    detail: "Media Buyer đối chiếu đồng nhất sản phẩm cạnh Anchor 01, bật lưới Safe-Zone 9:16, ghép thử giọng đọc tiếng Việt với video 4s và tải bảng chiến dịch CSV UTF-8 BOM nạp Ads Manager.",
    specs: ["3 giả lập nền tảng thật", "Ghép thoại + Video 4s", "CSV UTF-8 BOM"],
  },
];

export const DAG_LANES = [
  { id: "lane1", label: "Làn 1 · Tiếp nhận & Anchor", nodeIds: ["ask-1", "media-1", "media-2"] },
  { id: "lane2", label: "Làn 2 · Chiến lược & Luật", nodeIds: ["text-1", "text-2", "if-1"] },
  { id: "lane3", label: "Làn 3 · Xưởng ảnh đa tỉ lệ", nodeIds: ["foreach-1", "image-1", "image-2", "image-3", "image-4", "foreach-2"] },
  { id: "lane4", label: "Làn 4 · Video & Âm thanh", nodeIds: ["video-1", "video-2", "speech-1", "music-1"] },
  { id: "lane5", label: "Làn 5 · QC & Xuất CSV", nodeIds: ["agent-1", "text-3"] },
];

const NODE_TYPE_LABELS = {
  ask: "Đầu vào Brief",
  media: "Thư viện Anchor",
  text: "LLM Văn bản",
  if: "Cổng điều kiện",
  foreach: "Vòng lặp Batch",
  image: "Sinh ảnh AI",
  video: "Sinh Video AI",
  speech: "Giọng đọc TTS",
  music: "Nhạc nền AI",
  agent: "Tác tử đóng gói",
};

let pendingHighlightNodeId = "";
let playbookRawMode = false;

export function setHighlightedDagNode(nodeId) {
  pendingHighlightNodeId = nodeId || "";
}

function summarizeNodeConfig(node) {
  const cfg = node.config || {};
  if (cfg.prompt) return cfg.prompt;
  if (Array.isArray(cfg.fields) && cfg.fields.length) {
    return `Biểu mẫu tiếp nhận bắt buộc: ${cfg.fields.map((f) => f.question).join("; ")}`;
  }
  if (Array.isArray(cfg.over) && cfg.over.length) {
    return `Lặp qua ${cfg.over.length} nhánh đầu ra: ${cfg.over.join(" | ")}`;
  }
  if (cfg.op && cfg.ref) {
    return `Điều kiện rẽ nhánh: ${cfg.ref} ${cfg.op} "${cfg.value}" (chỉ mở luồng sinh media khi đạt chuẩn).`;
  }
  return "Nguồn tài sản khóa cố định nạp từ Thư viện ảnh Vita Dream.";
}

function openDagFullscreenModal() {
  const dialog = document.getElementById("app-dialog");
  if (!dialog) return;
  dialog.dataset.size = "full";
  dialog.innerHTML = `
    <div class="dialog-frame">
      <header class="dialog-head">
        <span class="dialog-emblem" aria-hidden="true">${icon("workflow")}</span>
        <div class="dialog-heading">
          <h2 id="dag-full-title" tabindex="-1">Toàn cảnh Master Workflow DAG (18 nút / 27 luồng)</h2>
          <p>Ảnh chụp thật luồng tự động hóa SOLA LAB trên Vita Dream (/workflows, Revision 102)</p>
        </div>
        <button type="button" class="icon-btn dialog-close" data-dialog-close aria-label="Đóng cửa sổ">
          ${icon("close")}
        </button>
      </header>
      <div class="dialog-body" style="text-align:center">
        <img src="./assets/workflow_master_dag.png" alt="Sơ đồ toàn cảnh 18 nút Master Workflow DAG trên Vita Dream" style="max-width:100%;height:auto;border-radius:14px">
      </div>
      <footer class="dialog-footer">
        <div class="dialog-actions">
          <button type="button" class="btn btn-primary" data-dialog-close>Đóng</button>
        </div>
      </footer>
    </div>
  `;
  dialog.querySelectorAll("[data-dialog-close]").forEach((b) => b.addEventListener("click", () => dialog.close()));
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("#dag-full-title")?.focus({ preventScroll: true });
}

function renderDagView(host, ctx) {
  const dag = ctx.dag || {};
  const nodes = dag.draft?.nodes || [];
  const edges = dag.draft?.edges || [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  let activeArchIdx = 0;
  let zoom = 1;
  let activeLaneId = DAG_LANES[0].id;

  if (pendingHighlightNodeId) {
    const lane = DAG_LANES.find((l) => l.nodeIds.includes(pendingHighlightNodeId));
    if (lane) activeLaneId = lane.id;
  }

  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Sơ đồ 18-Node Master DAG</h2>
        <p>${escapeHtml(dag.name || "SOLA LAB Performance Ad Factory")} · ${dag.nodeCount || 18} nút, ${dag.edgeCount || 27} luồng · Revision ${dag.revision || 102}</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn" id="btn-dag-open-playbook">${icon("document")}Xem Playbook</button>
        <button type="button" class="btn btn-primary" id="btn-download-dag-json">${icon("download")}Tải sola-lab-master-dag.json</button>
      </div>
    </header>

    <div class="arch-strip" id="arch-strip" role="tablist" aria-label="Kiến trúc 5 tầng SOLA LAB"></div>
    <div class="arch-detail-bar" id="arch-detail-bar"></div>

    <section class="glass-card" style="margin-bottom:18px">
      <header class="panel-heading">
        <div>
          <h3>Ảnh chụp thực tế Workflow DAG trên Vita Dream</h3>
          <p>Phóng to trực tiếp hoặc mở toàn màn hình để kiểm tra từng kết nối giữa 5 làn xử lý.</p>
        </div>
        <div class="row-actions">
          <button type="button" class="icon-btn" id="btn-dag-zoom-out" title="Thu nhỏ" aria-label="Thu nhỏ sơ đồ">${icon("minus")}</button>
          <span class="badge slate num" id="dag-zoom-label">100%</span>
          <button type="button" class="icon-btn" id="btn-dag-zoom-in" title="Phóng to" aria-label="Phóng to sơ đồ">${icon("plus")}</button>
          <button type="button" class="btn btn-sm" id="btn-dag-zoom-reset">Đặt lại</button>
          <button type="button" class="btn btn-sm" id="btn-dag-fullscreen">${icon("expand")}Toàn màn hình</button>
        </div>
      </header>
      <div class="dag-viewport">
        <div class="dag-stage" id="dag-stage">
          <img src="./assets/workflow_master_dag.png" alt="Sơ đồ 18 nút Master DAG trên Vita Dream">
        </div>
      </div>
    </section>

    <section class="glass-card">
      <header class="panel-heading">
        <div>
          <h3>Khám phá 18 nút theo 5 làn xử lý</h3>
          <p>Đọc trực tiếp cấu trúc thực từ tệp assets/sola-lab-master-dag.json.</p>
        </div>
      </header>
      <div class="view-tabs" id="dag-lane-tabs" role="tablist" aria-label="5 làn quy trình DAG"></div>
      <div class="dag-nodes-grid" id="dag-lane-nodes"></div>
    </section>
  `;

  const paintArch = () => {
    const strip = host.querySelector("#arch-strip");
    const detail = host.querySelector("#arch-detail-bar");
    strip.innerHTML = ARCH_LAYERS.map(
      (layer, idx) => `
      <button type="button" class="arch-node" role="tab" aria-selected="${idx === activeArchIdx}" data-arch-idx="${idx}">
        <span class="arch-step">${escapeHtml(layer.step)}</span>
        <strong>${escapeHtml(layer.title)}</strong>
        <small>${escapeHtml(layer.brief)}</small>
      </button>`
    ).join("");
    const active = ARCH_LAYERS[activeArchIdx];
    detail.innerHTML = `
      <div>
        <strong>${escapeHtml(active.step)}: ${escapeHtml(active.title)}</strong>
        <p>${escapeHtml(active.detail)}</p>
      </div>
      <div class="arch-specs">
        ${active.specs.map((s) => `<span class="badge blue">${escapeHtml(s)}</span>`).join("")}
      </div>
    `;
  };

  const paintLane = () => {
    const tabsEl = host.querySelector("#dag-lane-tabs");
    const listEl = host.querySelector("#dag-lane-nodes");
    tabsEl.innerHTML = DAG_LANES.map((lane) => {
      const count = lane.nodeIds.filter((id) => nodeMap.has(id)).length;
      return `
        <button type="button" class="view-tab" role="tab" aria-selected="${lane.id === activeLaneId}" data-lane-id="${lane.id}">
          ${escapeHtml(lane.label)}<span class="num">${count}</span>
        </button>`;
    }).join("");

    const activeLane = DAG_LANES.find((l) => l.id === activeLaneId) || DAG_LANES[0];
    const laneNodes = activeLane.nodeIds.map((id) => nodeMap.get(id)).filter(Boolean);
    listEl.innerHTML = laneNodes
      .map((node) => {
        const inCount = edges.filter((e) => e.target === node.id).length;
        const outCount = edges.filter((e) => e.source === node.id).length;
        const typeText = NODE_TYPE_LABELS[node.type] || node.type;
        const isHi = pendingHighlightNodeId && node.id === pendingHighlightNodeId;
        const extras = [];
        if (node.config?.aspectRatio) extras.push(`Tỉ lệ mẫu: ${node.config.aspectRatio}`);
        if (node.config?.durationSeconds) extras.push(`Thời lượng config: ${node.config.durationSeconds}s`);
        return `
          <article class="dag-node-card${isHi ? " is-highlighted" : ""}" data-dag-node="${escapeHtml(node.id)}">
            <div class="dag-node-top">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                <code>${escapeHtml(node.id)}</code>
                <span class="badge blue">${escapeHtml(typeText)}</span>
              </div>
              <span class="badge slate num">${inCount} vào / ${outCount} ra</span>
            </div>
            <div class="dag-node-title">${escapeHtml(node.label)}</div>
            <p class="dag-node-prompt">${escapeHtml(summarizeNodeConfig(node))}</p>
            ${extras.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${extras.map((x) => `<span class="badge amber">${escapeHtml(x)}</span>`).join("")}</div>` : ""}
          </article>`;
      })
      .join("");

    if (pendingHighlightNodeId) {
      const targetEl = listEl.querySelector(`[data-dag-node="${CSS.escape(pendingHighlightNodeId)}"]`);
      targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      pendingHighlightNodeId = "";
    }
  };

  const applyZoom = () => {
    const stage = host.querySelector("#dag-stage");
    const lbl = host.querySelector("#dag-zoom-label");
    if (stage) stage.style.width = `${Math.round(zoom * 100)}%`;
    if (lbl) lbl.textContent = `${Math.round(zoom * 100)}%`;
  };

  host.querySelector("#arch-strip").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-arch-idx]");
    if (!btn) return;
    activeArchIdx = Number(btn.dataset.archIdx);
    paintArch();
  });

  host.querySelector("#dag-lane-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lane-id]");
    if (!btn) return;
    activeLaneId = btn.dataset.laneId;
    paintLane();
  });

  host.querySelector("#btn-dag-zoom-in").addEventListener("click", () => { zoom = Math.min(2.4, +(zoom + 0.25).toFixed(2)); applyZoom(); });
  host.querySelector("#btn-dag-zoom-out").addEventListener("click", () => { zoom = Math.max(0.75, +(zoom - 0.25).toFixed(2)); applyZoom(); });
  host.querySelector("#btn-dag-zoom-reset").addEventListener("click", () => { zoom = 1; applyZoom(); });
  host.querySelector("#btn-dag-fullscreen").addEventListener("click", openDagFullscreenModal);
  host.querySelector("#btn-dag-open-playbook").addEventListener("click", () => ctx.navigate("architecture", "Playbook (Inputs → Outputs)"));
  host.querySelector("#btn-download-dag-json").addEventListener("click", () => {
    downloadTextFile("sola-lab-master-dag.json", JSON.stringify(dag, null, 2), "application/json;charset=utf-8");
  });

  paintArch();
  paintLane();
}

function renderPlaybookView(host, ctx) {
  const md = ctx.playbookMd || "";

  const paintBody = () => {
    const body = host.querySelector("#playbook-reader-body");
    const btnToggle = host.querySelector("#btn-pb-toggle-raw");
    if (!body) return;
    if (playbookRawMode) {
      body.innerHTML = `<pre class="playbook-raw">${escapeHtml(md)}</pre>`;
      if (btnToggle) btnToggle.innerHTML = `${icon("eye")}Xem bản định dạng`;
    } else {
      body.innerHTML = `<div class="playbook-rendered">${renderSimpleMarkdown(md)}</div>`;
      if (btnToggle) btnToggle.innerHTML = `${icon("document")}Xem mã Markdown`;
    }
  };

  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Playbook SOLA LAB (Inputs → Outputs)</h2>
        <p>Tài liệu chuẩn hóa quy trình sản xuất nội dung hiệu năng cho ngành Skincare D2C trên Vita Dream.</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn" id="btn-pb-toggle-raw">${icon("document")}Xem mã Markdown</button>
        <button type="button" class="btn" id="btn-pb-copy">${icon("copy")}Sao chép</button>
        <button type="button" class="btn btn-primary" id="btn-pb-download">${icon("download")}Tải PLAYBOOK.md</button>
      </div>
    </header>

    <div class="iso-summary-grid">
      <article class="glass-card iso-card">
        <header class="panel-heading" style="margin-bottom:6px">
          <div><h3>1. Inputs đầu vào</h3><p>Khóa tài sản trước khi chạy</p></div>
          <span class="badge violet">5 thành phần</span>
        </header>
        <ul>
          <li>SKU Brief và chân dung tệp khách hàng</li>
          <li>Anchor 01 — ảnh chai gốc chuẩn studio</li>
          <li>Anchor 02 — ảnh macro kết cấu gel nước</li>
          <li>Brand DNA bảng màu và ánh sáng</li>
          <li>Bộ 12 từ cấm mỹ phẩm Meta/TikTok</li>
        </ul>
      </article>
      <article class="glass-card iso-card">
        <header class="panel-heading" style="margin-bottom:6px">
          <div><h3>2. Steps thực thi</h3><p>5 làn / 18 nút trên Vita Dream</p></div>
          <span class="badge blue">27 kết nối</span>
        </header>
        <ul>
          <li>Chiến lược JSON 4 góc TOFU, MOFU, BOFU</li>
          <li>Cổng kiểm duyệt chính sách if-1 (PASS/FIX)</li>
          <li>Tách chữ khỏi ảnh AI, khóa Safe-Zone 9:16</li>
          <li>Sinh 3 Video 4s, 2 Voiceover và 1 BGM</li>
        </ul>
      </article>
      <article class="glass-card iso-card">
        <header class="panel-heading" style="margin-bottom:6px">
          <div><h3>3. Outputs bàn giao</h3><p>20 ấn phẩm thật + dữ liệu QC</p></div>
          <span class="badge green">19/20 PASS</span>
        </header>
        <ul>
          <li>01 Master DAG JSON + ảnh chụp sơ đồ</li>
          <li>02 Anchor + 12 Ảnh Ads (1:1, 4:5, 9:16)</li>
          <li>03 Video Veo 4s + 02 Voice VN + 01 BGM</li>
          <li>Báo cáo Python QC và bảng CSV Ads Manager</li>
        </ul>
      </article>
    </div>

    <section class="glass-card">
      <div id="playbook-reader-body"></div>
    </section>
  `;

  host.querySelector("#btn-pb-toggle-raw").addEventListener("click", () => {
    playbookRawMode = !playbookRawMode;
    paintBody();
  });
  host.querySelector("#btn-pb-copy").addEventListener("click", () => {
    copyToClipboard(md, "Đã sao chép toàn bộ nội dung PLAYBOOK.md");
  });
  host.querySelector("#btn-pb-download").addEventListener("click", () => {
    downloadTextFile("PLAYBOOK.md", md, "text/markdown;charset=utf-8");
  });

  paintBody();
}

export function renderArchitectureView(host, ctx, subview) {
  if (subview === "Playbook (Inputs → Outputs)") renderPlaybookView(host, ctx);
  else if (subview === "Bộ lọc từ cấm Meta/TikTok") renderComplianceLinter(host);
  else renderDagView(host, ctx);
}
