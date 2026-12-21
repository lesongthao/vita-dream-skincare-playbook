/**
 * Tầng 2: Kiến trúc 5 lớp, Trình xem phóng to ảnh DAG thật,
 * Trình khám phá 5 làn nút đọc trực tiếp từ sola-lab-master-dag.json và Modal đọc PLAYBOOK.md.
 */
import { escapeHtml, copyToClipboard, renderSimpleMarkdown, syncModalBodyLock } from "./utils.js";

const ARCH_LAYERS = [
  {
    id: "twin",
    step: "Tầng 01",
    title: "Digital Twin",
    brief: "2 ảnh khóa gốc cố định hình dáng chai & kết cấu gel",
    detail:
      "Trước khi nhân bản quảng cáo, hệ thống tạo và lưu vĩnh viễn Anchor 01 (packshot chai trụ trắng sứ, vòng cổ hổ phách, 3 dòng chữ SOLA LAB) và Anchor 02 (dải gel nước trong suốt) trong Thư viện Vita Dream.",
    specs: ["Seedream 5.5 · 1024×1024", "Khóa 15/15 ảnh & clip", "855,4 credits"],
  },
  {
    id: "dag",
    step: "Tầng 02",
    title: "18-Node Master DAG",
    brief: "5 làn xử lý tự động có cổng kiểm duyệt chính sách",
    detail:
      "Sơ đồ điều phối gồm 18 nút và 27 luồng kết nối trên Vita Dream /workflows: tiếp nhận brief, sinh chiến lược 4 góc JSON, quét từ cấm mỹ phẩm, chặn tại nhánh if-1 trước khi rẽ nhánh ảnh, video và âm thanh.",
    specs: ["18 nút / 27 luồng", "Revision 102", "Cổng duyệt if-1 PASS/FIX"],
  },
  {
    id: "artifacts",
    step: "Tầng 03",
    title: "20 Ấn phẩm thật",
    brief: "Ảnh 1:1 / 4:5 / 9:16, 3 Video 4s, 2 Voice VN, 1 BGM",
    detail:
      "Tách hoàn toàn chữ quảng cáo khỏi ảnh AI (zero overlaid text) để tránh lỗi dấu tiếng Việt và dễ thử nghiệm nhiều Hook khác nhau. Toàn bộ clip dọc 9:16 dài 4 giây dùng làm 3 giây mở đầu giữ chân người xem.",
    specs: ["12 ảnh Ads + 2 Anchor", "3 clip Veo 3.1 Lite 4s", "Eleven v4 + Lyria 3"],
  },
  {
    id: "qc",
    step: "Tầng 04",
    title: "Kiểm định Python QC",
    brief: "Đo tỉ lệ, độ thoáng vùng Hook, Safe-Zone & đỉnh âm lượng",
    detail:
      "Tập lệnh scripts/audit_batch.py kiểm tra tự động toàn bộ 20 tệp media thật: kích thước pixel, độ thoáng vùng đặt Hook, độ hài hòa màu thương hiệu, mép phải 9:16 TikTok và đỉnh dB âm thanh.",
    specs: ["19/20 PASS · 1 WARN", "Điểm QC TB 91,5/100", "28,49 MB tổng media"],
  },
  {
    id: "command",
    step: "Tầng 05",
    title: "Trung tâm điều hành",
    brief: "Mô phỏng Shopee / Meta / TikTok & xuất CSV chạy Ads",
    detail:
      "Media Buyer đối chiếu đồng nhất sản phẩm cạnh Anchor 01, bật lưới Safe-Zone 9:16, ghép thử giọng đọc tiếng Việt với video 4s và tải xuống bảng chiến dịch CSV UTF-8 BOM sẵn sàng nạp Ads Manager.",
    specs: ["3 giả lập nền tảng thật", "Ghép thoại + Video 4s", "CSV UTF-8 BOM cho Excel"],
  },
];

const DAG_LANES = [
  { id: "lane1", label: "Làn 1 · Tiếp nhận & Anchor", nodeIds: ["ask-1", "media-1", "media-2"] },
  { id: "lane2", label: "Làn 2 · Chiến lược & Luật", nodeIds: ["text-1", "text-2", "if-1"] },
  {
    id: "lane3",
    label: "Làn 3 · Xưởng ảnh đa tỉ lệ",
    nodeIds: ["foreach-1", "image-1", "image-2", "image-3", "image-4", "foreach-2"],
  },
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

function renderArchFlow() {
  const flowEl = document.getElementById("arch-flow");
  const detailEl = document.getElementById("arch-detail-bar");
  if (!flowEl || !detailEl) return;

  let activeIdx = 0;

  const paint = () => {
    flowEl.innerHTML = ARCH_LAYERS.map(
      (layer, idx) => `
      <button type="button" class="arch-node ${idx === activeIdx ? "active" : ""}"
        role="tab" aria-selected="${idx === activeIdx}" data-arch-idx="${idx}">
        <span class="arch-step-num">${escapeHtml(layer.step)}</span>
        <h3 class="arch-node-title">${escapeHtml(layer.title)}</h3>
        <p class="arch-node-brief">${escapeHtml(layer.brief)}</p>
      </button>
    `
    ).join("");

    const active = ARCH_LAYERS[activeIdx];
    detailEl.innerHTML = `
      <div class="arch-detail-main">
        <h4>${escapeHtml(active.step)} — ${escapeHtml(active.title)}</h4>
        <p>${escapeHtml(active.detail)}</p>
      </div>
      <div class="arch-detail-specs">
        ${active.specs.map((s) => `<span class="pill pill-neutral">${escapeHtml(s)}</span>`).join("")}
      </div>
    `;
  };

  flowEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-arch-idx]");
    if (!btn) return;
    activeIdx = Number(btn.dataset.archIdx);
    paint();
  });

  paint();
}

function initDagZoomAndLightbox() {
  const stage = document.getElementById("dag-stage");
  const label = document.getElementById("dag-zoom-label");
  const btnIn = document.getElementById("btn-dag-zoom-in");
  const btnOut = document.getElementById("btn-dag-zoom-out");
  const btnReset = document.getElementById("btn-dag-zoom-reset");
  const btnFull = document.getElementById("btn-dag-lightbox");
  const modal = document.getElementById("dag-lightbox-modal");
  const btnClose = document.getElementById("btn-close-dag-lightbox");

  let zoom = 1;
  const applyZoom = () => {
    if (!stage || !label) return;
    stage.style.transform = `scale(${zoom})`;
    label.textContent = `${Math.round(zoom * 100)}%`;
  };

  btnIn?.addEventListener("click", () => {
    zoom = Math.min(2.4, +(zoom + 0.25).toFixed(2));
    applyZoom();
  });
  btnOut?.addEventListener("click", () => {
    zoom = Math.max(0.75, +(zoom - 0.25).toFixed(2));
    applyZoom();
  });
  btnReset?.addEventListener("click", () => {
    zoom = 1;
    applyZoom();
  });

  const closeLightbox = () => {
    if (modal) modal.hidden = true;
    syncModalBodyLock();
  };
  btnFull?.addEventListener("click", () => {
    if (modal) modal.hidden = false;
    syncModalBodyLock();
  });
  btnClose?.addEventListener("click", closeLightbox);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeLightbox();
  });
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

function initDagExplorer(dagData) {
  const metaLine = document.getElementById("dag-meta-line");
  const tabsEl = document.getElementById("dag-lane-tabs");
  const listEl = document.getElementById("dag-lane-nodes");
  if (!tabsEl || !listEl || !dagData?.draft) return;

  const nodes = dagData.draft.nodes || [];
  const edges = dagData.draft.edges || [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  if (metaLine) {
    metaLine.textContent = `${dagData.name} | ${dagData.nodeCount} nút, ${dagData.edgeCount} kết nối | Revision ${dagData.revision}`;
  }

  let activeLaneId = DAG_LANES[0].id;

  const paintLane = () => {
    tabsEl.innerHTML = DAG_LANES.map((lane) => {
      const count = lane.nodeIds.filter((id) => nodeMap.has(id)).length;
      const isActive = lane.id === activeLaneId;
      return `
        <button type="button" class="lane-tab ${isActive ? "active" : ""}"
          role="tab" aria-selected="${isActive}" data-lane-id="${lane.id}">
          ${escapeHtml(lane.label)} (${count})
        </button>
      `;
    }).join("");

    const activeLane = DAG_LANES.find((l) => l.id === activeLaneId) || DAG_LANES[0];
    const laneNodes = activeLane.nodeIds.map((id) => nodeMap.get(id)).filter(Boolean);

    listEl.innerHTML = laneNodes
      .map((node) => {
        const inCount = edges.filter((e) => e.target === node.id).length;
        const outCount = edges.filter((e) => e.source === node.id).length;
        const typeText = NODE_TYPE_LABELS[node.type] || node.type;
        const extra = [];
        if (node.config?.aspectRatio) extra.push(`Tỉ lệ mẫu: ${node.config.aspectRatio}`);
        if (node.config?.durationSeconds) extra.push(`Thời lượng config: ${node.config.durationSeconds}s`);

        return `
          <article class="dag-node-item">
            <div class="dag-node-top">
              <div class="dag-node-id-group">
                <code>${escapeHtml(node.id)}</code>
                <span class="pill pill-aqua">${escapeHtml(typeText)}</span>
                <span class="dag-node-label">${escapeHtml(node.label)}</span>
              </div>
              <span class="dag-node-links num">${inCount} vào / ${outCount} ra</span>
            </div>
            <p class="dag-node-prompt">${escapeHtml(summarizeNodeConfig(node))}</p>
            ${extra.length ? `<div class="creative-meta-row" style="margin-top:8px">${extra.map((x) => `<span class="meta-chip">${escapeHtml(x)}</span>`).join("")}</div>` : ""}
          </article>
        `;
      })
      .join("");
  };

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lane-id]");
    if (!btn) return;
    activeLaneId = btn.dataset.laneId;
    paintLane();
  });

  paintLane();
}

export function initPlaybookModal(playbookMarkdown) {
  const modal = document.getElementById("playbook-modal");
  const body = document.getElementById("playbook-modal-body");
  const btnClose = document.getElementById("btn-close-playbook");
  const btnCopy = document.getElementById("btn-playbook-copy");
  const btnToggleRaw = document.getElementById("btn-playbook-toggle-raw");
  const triggers = [
    document.getElementById("btn-open-playbook-nav"),
    document.getElementById("btn-open-playbook-hero"),
    document.getElementById("btn-open-playbook-arch"),
    document.getElementById("btn-open-playbook-footer"),
  ];

  let showRaw = false;

  const paintBody = () => {
    if (!body) return;
    if (showRaw) {
      body.innerHTML = `<pre class="playbook-raw">${escapeHtml(playbookMarkdown)}</pre>`;
      if (btnToggleRaw) btnToggleRaw.textContent = "Xem bản định dạng";
    } else {
      body.innerHTML = `<div class="playbook-rendered">${renderSimpleMarkdown(playbookMarkdown)}</div>`;
      if (btnToggleRaw) btnToggleRaw.textContent = "Xem mã Markdown";
    }
  };

  const openModal = () => {
    if (!modal) return;
    paintBody();
    modal.hidden = false;
    syncModalBodyLock();
  };
  const closeModal = () => {
    if (modal) modal.hidden = true;
    syncModalBodyLock();
  };

  triggers.forEach((btn) => btn?.addEventListener("click", openModal));
  btnClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  btnToggleRaw?.addEventListener("click", () => {
    showRaw = !showRaw;
    paintBody();
  });

  btnCopy?.addEventListener("click", () => {
    copyToClipboard(playbookMarkdown, "Đã sao chép toàn bộ nội dung PLAYBOOK.md");
  });
}

export function initArchitectureSection(dagData, playbookMarkdown) {
  renderArchFlow();
  initDagZoomAndLightbox();
  initDagExplorer(dagData);
  initPlaybookModal(playbookMarkdown);
}
