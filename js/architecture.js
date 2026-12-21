/**
 * Mục 2: Quy trình Playbook trên Vita Dream.
 * Hai sơ đồ từ JSON, ảnh chụp bản đầu, chi tiết từng bước và bộ đối chiếu từ mẫu.
 */
import { copyToClipboard, downloadTextFile, escapeHtml, icon, openAppDialog, renderSimpleMarkdown } from "./utils.js";
import { WORKFLOW_GROUPS } from "./catalog.js";
import { buildDagSvgMarkup, computeDagLayout, extractNodeConfigText } from "./dag-viewer.js";
import { mountComplianceLinter } from "./linter.js";

const SUBTABS = [
  { id: "summary", label: "Tóm tắt" },
  { id: "diagram", label: "Hai sơ đồ" },
  { id: "linter", label: "Rà câu chữ" },
];

let revisedMode = false;
let activeSubtab = "summary";
let activeGroupId = "g1";
let diagramFocus = "all";
let diagramMode = "vector";
let selectedNodeId = "ask-1";
let vectorZoom = 1;

export function setPlaybookSubtab(subtabId) {
  if (SUBTABS.some((s) => s.id === subtabId)) activeSubtab = subtabId;
}

export function setHighlightedDagNode(nodeId, revised = false) {
  revisedMode = revised;
  vectorZoom = 1;
  selectedNodeId = nodeId;
  activeSubtab = "diagram";
  diagramMode = "vector";
  const grp = WORKFLOW_GROUPS.find((g) => g.nodeIds.includes(nodeId));
  if (grp) {
    activeGroupId = grp.id;
    diagramFocus = grp.id;
  }
}

export function openPlaybookModal(ctx) {
  let rawMode = false;
  openAppDialog({
    title: "Playbook SOLA LAB",
    subtitle: "Đầu vào, hai bản cấu hình và danh mục 20 tệp có sẵn",
    size: "wide",
    bodyHtml: '<div class="playbook-md-wrap" id="pb-md-view"></div>',
    footHtml: `
      <button type="button" class="btn btn-outline btn-sm" id="btn-pb-raw">Xem dạng chữ gốc</button>
      <button type="button" class="btn btn-outline btn-sm" id="btn-pb-copy">${icon("copy")}<span>Sao chép</span></button>
      <button type="button" class="btn btn-primary btn-sm" id="btn-pb-dl">${icon("download")}<span>Tải PLAYBOOK.md</span></button>
    `,
    onMount({ bodyEl, footEl }) {
      const viewEl = bodyEl.querySelector("#pb-md-view");
      const rawBtn = footEl.querySelector("#btn-pb-raw");
      const draw = () => {
        viewEl.innerHTML = rawMode
          ? `<pre class="md-raw">${escapeHtml(ctx.playbookMd || "")}</pre>`
          : renderSimpleMarkdown(ctx.playbookMd || "");
        rawBtn.textContent = rawMode ? "Xem dạng trình bày" : "Xem dạng chữ gốc";
      };
      draw();
      rawBtn.addEventListener("click", () => { rawMode = !rawMode; draw(); });
      footEl.querySelector("#btn-pb-copy").addEventListener("click", () => copyToClipboard(ctx.playbookMd || "", "Đã sao chép tài liệu Playbook"));
      footEl.querySelector("#btn-pb-dl").addEventListener("click", () => downloadTextFile("PLAYBOOK.md", ctx.playbookMd || "", "text/markdown;charset=utf-8"));
    },
  });
}

function renderSummaryTab(pane, ctx) {
  pane.innerHTML = `
    <div class="three-col-grid">
      <article class="clean-card">
        <h3>Đầu vào</h3>
        <p>Đề bài kem chống nắng giả định, ảnh chai, ảnh kết cấu gel và chín nhóm cụm từ cần rà. Bốn hướng hình ảnh gồm nắng hè, chất gel, buổi sáng và so sánh sản phẩm.</p>
      </article>
      <article class="clean-card">
        <h3>Sơ đồ ban đầu</h3>
        <p>18 bước và 27 đường nối. Hai bước ảnh mẫu chưa gắn nguồn, hai vòng lặp còn trống. Hai bước video đặt khung 16:9, dài 6 giây.</p>
      </article>
      <article class="clean-card">
        <h3>Bản nháp đã sửa</h3>
        <p>23 bước và 31 đường nối. Có thêm 5 bước con, tham chiếu ảnh và cấu hình video 9:16 dài 4 giây. Lịch sử được ghi nhận chưa có lượt chạy.</p>
      </article>
    </div>
    <p>Thư viện gồm 2 ảnh tham chiếu, 12 ảnh quảng cáo, 3 video và 3 tệp âm thanh có sẵn. Chưa có nhật ký gắn 20 tệp này với một lượt chạy của hai sơ đồ.</p>
    <section class="principles-block">
      <div class="section-header compact">
        <div>
          <h3>Bốn điểm cần kiểm tra</h3>
          <p>Giữ đồng bộ ngoại quan chai mẫu và hạn chế lỗi bố cục trước khi người phụ trách duyệt thủ công.</p>
        </div>
        <div class="section-actions">
          <button type="button" class="btn btn-outline btn-sm" id="btn-jump-diagram">${icon("workflow")}<span>Xem hai sơ đồ</span></button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-jump-linter">${icon("shield")}<span>Thử đối chiếu từ mẫu</span></button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-open-md">${icon("document")}<span>Đọc PLAYBOOK.md</span></button>
        </div>
      </div>
      <div class="two-col-grid">
        <article class="clean-card compact-card">
          <span class="step-index">01</span>
          <div>
            <h4>Khóa ngoại quan từ ảnh tham chiếu</h4>
            <p>Đối chiếu từng ảnh và video với mẫu chai, nhất là dáng trụ trắng, vòng cổ hổ phách và chữ SOLA LAB.</p>
          </div>
        </article>
        <article class="clean-card compact-card">
          <span class="step-index">02</span>
          <div>
            <h4>Tách lớp chữ khỏi nền hình AI</h4>
            <p>Đặt tiêu đề trên lớp chữ riêng để dễ sửa dấu tiếng Việt và thử nhiều cách trình bày.</p>
          </div>
        </article>
        <article class="clean-card compact-card">
          <span class="step-index">03</span>
          <div>
            <h4>Ước lượng vùng chừa khung dọc</h4>
            <p>Khung thử chừa 20% phía trên, 25% phía dưới và 18% bên phải. Cần kiểm tra lại trên ứng dụng thật.</p>
          </div>
        </article>
        <article class="clean-card compact-card">
          <span class="step-index">04</span>
          <div>
            <h4>Rà sơ bộ cụm từ nhạy cảm</h4>
            <p>Loại sớm các cụm cam kết tuyệt đối hoặc điều trị y tế nằm trong danh sách mẫu; bước này hỗ trợ biên tập, không thay thế kiểm duyệt người thật.</p>
          </div>
        </article>
      </div>
    </section>
  `;

  const root = pane.closest("#page-root");
  pane.querySelector("#btn-jump-diagram")?.addEventListener("click", () => {
    activeSubtab = "diagram";
    renderPlaybookView(root, ctx);
    root.scrollIntoView();
  });
  pane.querySelector("#btn-jump-linter")?.addEventListener("click", () => {
    activeSubtab = "linter";
    renderPlaybookView(root, ctx);
    root.scrollIntoView();
  });
  pane.querySelector("#btn-open-md")?.addEventListener("click", () => openPlaybookModal(ctx));
}

function renderNodeInspectorHtml(layout, nodeId) {
  const item = layout.nodeMap.get(nodeId) || layout.nodes[0];
  if (!item) return "";
  const incoming = layout.edges.filter((e) => e.target === item.id).map((e) => layout.nodeMap.get(e.source)?.title || e.source);
  const outgoing = layout.edges.filter((e) => e.source === item.id).map((e) => layout.nodeMap.get(e.target)?.title || e.target);
  const cfgText = extractNodeConfigText(item.raw);
  const parent = layout.nodeMap.get(item.parentId);
  const membership = item.parentId
    ? `<p class="node-parent">Bước con của <strong>${escapeHtml(item.parentId)}</strong>${parent ? " (" + escapeHtml(parent.title) + ")" : ""}</p>`
    : "";

  return `
    <div class="node-inspector-head">
      <div>
        <span class="subtle-badge">${escapeHtml(item.id)} (${escapeHtml(item.typeLabel)})</span>
        <h4>${escapeHtml(item.title)}</h4>
        <p class="node-orig-line">Nhãn gốc trong JSON Vita Dream: <code>${escapeHtml(item.origLabel)}</code></p>
      </div>
      ${membership}
      <div class="node-io-pills">
        <span>${incoming.length ? "Cạnh vào trực tiếp từ <strong>" + escapeHtml(incoming.join(", ")) + "</strong>" : "Không có cạnh vào trực tiếp"}</span>
        <span>${outgoing.length ? "Cạnh ra trực tiếp tới <strong>" + escapeHtml(outgoing.join(", ")) + "</strong>" : "Không có cạnh ra trực tiếp"}</span>
      </div>
    </div>
    <div class="node-config-box">
      <small>Trích cấu hình ${layout.isRevised ? "bản nháp" : "ban đầu"} (lệnh thiết kế, chưa xác minh đầu ra)</small>
      <p>${escapeHtml(cfgText)}</p>
    </div>`;
}

function renderDiagramTab(pane, ctx) {
  const source = revisedMode ? ctx.revised : ctx.dag;
  const layout = computeDagLayout(source);
  const groups = WORKFLOW_GROUPS.map(g => ({ ...g, nodeIds: g.nodeIds.filter(id => layout.nodeMap.has(id)) }));
  const count = layout.nodes.length;
  const filename = revisedMode ? "sola-lab-revised-draft" : "sola-lab-master-dag";
  if (!layout.nodeMap.has(selectedNodeId) && layout.nodes[0]) selectedNodeId = layout.nodes[0].id;

  pane.innerHTML = `
    <div class="clean-card diagram-card">
      <div class="diagram-bar">
        <div>
          <div class="chip-group" aria-label="Phiên bản">
            <button type="button" class="filter-chip" data-version="initial" aria-pressed="${!revisedMode}">Ban đầu (18 bước)</button>
            <button type="button" class="filter-chip" data-version="revised" aria-pressed="${revisedMode}">Bản nháp (23 bước)</button>
          </div>
          <h3 class="diagram-count">${layout.edges.length} cạnh trực tiếp${revisedMode ? ", 5 bước con trong 2 vòng lặp" : ""}</h3>
          <p class="card-sub">${revisedMode
            ? "<strong>Chưa có lượt chạy trong lịch sử bản nháp.</strong>"
            : "Bố cục được sắp lại từ JSON. Ảnh toàn cảnh chỉ thuộc sơ đồ ban đầu."}</p>
        </div>
        <div class="segmented-tabs" role="tablist" aria-label="Chế độ xem sơ đồ" ${revisedMode ? "hidden" : ""}>
          <button type="button" class="seg-tab" role="tab" aria-selected="${diagramMode === "vector"}" data-dag-mode="vector">Sơ đồ tương tác</button>
          <button type="button" class="seg-tab" role="tab" aria-selected="${diagramMode === "screenshot"}" data-dag-mode="screenshot">Ảnh toàn cảnh</button>
        </div>
      </div>

      <div class="diagram-controls" id="vector-controls" ${diagramMode === "vector" ? "" : "hidden"}>
        <div class="chip-group" id="dag-focus-bar" role="group" aria-label="Chọn khung cận cảnh">
          <button type="button" class="filter-chip" aria-pressed="${diagramFocus === "all"}" data-focus="all">Cỡ gốc</button>
          ${groups.map(
            (g) => `<button type="button" class="filter-chip" aria-pressed="${diagramFocus === g.id}" data-focus="${g.id}">${escapeHtml(g.shortLabel)}</button>`
          ).join("")}
        </div>
        <div class="zoom-bar">
          <button type="button" class="btn btn-outline btn-xs" id="btn-z-out" aria-label="Thu nhỏ sơ đồ">${icon("minus")}</button>
          <span class="zoom-pct tabular" id="zoom-pct">${Math.round(vectorZoom * 100)}%</span>
          <button type="button" class="btn btn-outline btn-xs" id="btn-z-in" aria-label="Phóng to sơ đồ">${icon("plus")}</button>
          <button type="button" class="btn btn-outline btn-xs" id="btn-fit">Vừa khung</button>
          <button type="button" class="btn btn-outline btn-xs" id="btn-dl-svg">${icon("download")}<span>Tải SVG</span></button>
          <button type="button" class="btn btn-primary btn-xs" id="btn-dl-dag">${icon("download")}<span>Tải JSON đã ẩn mã riêng</span></button>
        </div>
      </div>

      <div class="diagram-key" id="diagram-key">
        <span class="edge-key">Cạnh trực tiếp</span>
        ${revisedMode ? '<span class="parent-key">Bước con của vòng lặp (parentId)</span><strong>Nháp chưa chạy</strong>' : ''}
        <span class="pan-note">Cuộn để xem các nhóm. Chọn một bước để đọc chi tiết.</span>
      </div>
      <div class="diagram-viewport" id="diagram-viewport" tabindex="0" aria-label="Sơ đồ có thể cuộn theo hai chiều"></div>
      <div class="node-inspector" id="dag-node-inspector" ${diagramMode === "vector" ? "" : "hidden"}></div>
    </div>

    <div class="clean-card steps-card">
      <div class="section-header compact">
        <div>
          <h3>Giải thích ${count} bước theo 5 nhóm</h3>
          <p>Nhấn vào từng nhóm hoặc từng thẻ bước bên dưới để định vị và xem cấu hình gốc trên sơ đồ.</p>
        </div>
      </div>
      <div class="pill-tabs" id="dag-group-tabs" role="tablist">
        ${groups.map(
          (g) => `<button type="button" class="pill-tab" role="tab" aria-selected="${g.id === activeGroupId}" data-group-id="${g.id}">${escapeHtml(g.label)} (${g.nodeIds.length})</button>`
        ).join("")}
      </div>
      <div class="steps-grid" id="dag-steps-grid"></div>
    </div>
  `;

  pane.querySelectorAll("[data-version]").forEach(btn => btn.addEventListener("click", () => {
    revisedMode = btn.dataset.version === "revised";
    diagramMode = "vector";
    diagramFocus = "all";
    activeGroupId = "g1";
    selectedNodeId = "ask-1";
    vectorZoom = 1;
    renderDiagramTab(pane, ctx);
  }));
  const viewportEl = pane.querySelector("#diagram-viewport");
  const inspectorEl = pane.querySelector("#dag-node-inspector");
  const gridEl = pane.querySelector("#dag-steps-grid");
  const zoomPctEl = pane.querySelector("#zoom-pct");

  const drawStage = () => {
    pane.querySelector("#diagram-key").hidden = diagramMode !== "vector";
    if (diagramMode === "screenshot") {
      viewportEl.innerHTML = `
        <div class="raw-shot-box">
          <div class="raw-shot-note">Ảnh chụp toàn cảnh sơ đồ ban đầu. <a href="./assets/workflow_master_dag.png" target="_blank" rel="noopener">Mở ảnh PNG gốc ở tab mới</a></div>
          <img src="./assets/workflow_master_dag.png" alt="Ảnh chụp toàn cảnh sơ đồ 18 bước trên Vita Dream">
        </div>`;
      return;
    }
    const width = Math.round(layout.width * vectorZoom);
    viewportEl.innerHTML = `<div class="diagram-stage" style="width:${width}px">${buildDagSvgMarkup(layout, { selectedNodeId })}</div>`;
    inspectorEl.innerHTML = renderNodeInspectorHtml(layout, selectedNodeId);
    const selected = viewportEl.querySelector(".is-selected");
    if (selected) {
      const box = selected.getBoundingClientRect();
      const frame = viewportEl.getBoundingClientRect();
      const top = box.top - frame.top + viewportEl.scrollTop;
      viewportEl.scrollBy(box.left - frame.left + (box.width - frame.width) / 2,
        top < frame.height - box.height ? -viewportEl.scrollTop : box.top - frame.top + (box.height - frame.height) / 2);
    }
    viewportEl.querySelectorAll("[data-node-id]").forEach((gEl) => {
      const pick = () => {
        selectedNodeId = gEl.dataset.nodeId;
        const foundGrp = groups.find((g) => g.nodeIds.includes(selectedNodeId));
        if (foundGrp) {
          activeGroupId = foundGrp.id;
          if (diagramFocus !== "all") diagramFocus = foundGrp.id;
        }
        syncAll();
        viewportEl.querySelector(".is-selected")?.focus({ preventScroll: true });
      };
      gEl.addEventListener("click", pick);
      gEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
    });
  };

  const drawStepsGrid = () => {
    const grp = groups.find((g) => g.id === activeGroupId) || groups[0];
    const items = grp.nodeIds.map((id) => layout.nodeMap.get(id)).filter(Boolean);
    gridEl.innerHTML = items
      .map(
        (n) => `
        <article class="step-detail-card${selectedNodeId === n.id ? " is-highlighted" : ""}" data-step-pick="${escapeHtml(n.id)}" tabindex="0" role="button">
          <div class="step-card-head">
            <strong>${escapeHtml(n.title)}</strong>
            <span class="subtle-badge">${escapeHtml(n.id)}</span>
          </div>
          <p>${escapeHtml(n.desc)}</p>
        </article>`
      )
      .join("");
  };

  const syncAll = () => {
    pane.querySelectorAll("[data-dag-mode]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.dagMode === diagramMode)));
    pane.querySelectorAll("[data-focus]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.focus === diagramFocus && vectorZoom === 1)));
    pane.querySelectorAll("[data-group-id]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.groupId === activeGroupId)));
    pane.querySelector("#vector-controls").hidden = diagramMode !== "vector";
    inspectorEl.hidden = diagramMode !== "vector";
    if (zoomPctEl) zoomPctEl.textContent = `${Math.round(vectorZoom * 100)}%`;
    drawStage();
    drawStepsGrid();
  };

  pane.querySelectorAll("[data-dag-mode]").forEach((btn) => {
    btn.addEventListener("click", () => { diagramMode = btn.dataset.dagMode; syncAll(); });
  });
  pane.querySelector("#dag-focus-bar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-focus]");
    if (!btn) return;
    diagramFocus = btn.dataset.focus;
    vectorZoom = 1;
    if (diagramFocus === "all") {
      activeGroupId = "g1";
      selectedNodeId = "ask-1";
    } else {
      activeGroupId = diagramFocus;
      const grp = groups.find((g) => g.id === diagramFocus);
      if (grp && !grp.nodeIds.includes(selectedNodeId)) selectedNodeId = grp.nodeIds[0];
    }
    syncAll();
  });
  pane.querySelector("#btn-fit")?.addEventListener("click", () => {
    diagramFocus = "all";
    vectorZoom = Math.min(1, (viewportEl.clientWidth - 4) / layout.width, (innerHeight * .65 - 6) / layout.height);
    syncAll();
  });
  pane.querySelector("#btn-z-in")?.addEventListener("click", () => { vectorZoom = Math.min(1.8, Number((vectorZoom + 0.2).toFixed(2))); syncAll(); });
  pane.querySelector("#btn-z-out")?.addEventListener("click", () => { vectorZoom = Math.max(Math.min(vectorZoom, 0.4), Number((vectorZoom - 0.2).toFixed(2))); syncAll(); });
  pane.querySelector("#btn-dl-svg")?.addEventListener("click", () => {
    const svgText = buildDagSvgMarkup(layout).trim();
    downloadTextFile(`${filename}.svg`, svgText, "image/svg+xml;charset=utf-8");
  });
  pane.querySelector("#btn-dl-dag")?.addEventListener("click", () => {
    downloadTextFile(`${filename}.json`, JSON.stringify(source, null, 2));
  });
  pane.querySelector("#dag-group-tabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-group-id]");
    if (!btn) return;
    activeGroupId = btn.dataset.groupId;
    const grp = groups.find((g) => g.id === activeGroupId);
    if (grp && grp.nodeIds[0]) selectedNodeId = grp.nodeIds[0];
    diagramFocus = activeGroupId;
    vectorZoom = 1;
    diagramMode = "vector";
    syncAll();
  });
  gridEl.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.target.closest("[data-step-pick]")?.click();
    }
  });
  gridEl.addEventListener("click", (e) => {
    const card = e.target.closest("[data-step-pick]");
    if (!card) return;
    selectedNodeId = card.dataset.stepPick;
    diagramFocus = activeGroupId;
    vectorZoom = 1;
    diagramMode = "vector";
    syncAll();
    inspectorEl.scrollIntoView({ block: "center" });
  });

  syncAll();
}

export function renderPlaybookView(host, ctx) {
  host.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="view-header">
          <div>
            <h1>Quy trình trên Vita Dream</h1>
            <p>So sánh sơ đồ ban đầu với bản nháp chưa chạy và rà lời quảng cáo mẫu.</p>
          </div>
          <div class="segmented-tabs" role="tablist" aria-label="Phần con của Playbook">
            ${SUBTABS.map(
              (t) => `<button type="button" class="seg-tab" role="tab" aria-selected="${t.id === activeSubtab}" data-pb-tab="${t.id}">${escapeHtml(t.label)}</button>`
            ).join("")}
          </div>
        </div>
        <div id="playbook-pane"></div>
      </div>
    </section>
  `;

  const pane = host.querySelector("#playbook-pane");
  const drawPane = () => {
    if (activeSubtab === "diagram") renderDiagramTab(pane, ctx);
    else if (activeSubtab === "linter") mountComplianceLinter(pane, ctx.creatives.items);
    else renderSummaryTab(pane, ctx);
  };

  host.querySelectorAll("[data-pb-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSubtab = btn.dataset.pbTab;
      host.querySelectorAll("[data-pb-tab]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      drawPane();
    });
  });

  drawPane();
}
