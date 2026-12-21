/**
 * Mục 3: Bộ 20 sản phẩm truyền thông (2 ảnh tham chiếu + 12 ảnh quảng cáo + 3 video + 3 tệp âm thanh rời).
 * Modal chi tiết cân đối không để trống lớn với ảnh 9:16, hỗ trợ phóng lớn 100%, bật thử vùng an toàn 9:16,
 * mở tệp gốc, nhãn AI rõ nét không che sản phẩm, và đối chiếu đúng ngữ cảnh (ẩn so sánh chai trên ảnh mẫu gel).
 */
import { downloadTextFile, escapeHtml, foldVietnamese, formatCredits, icon, openAppDialog, pauseExternalMedia } from "./utils.js";
import { CREATIVE_GROUPS, getCreativeInfo } from "./catalog.js";

const FORMAT_FILTERS = [
  { key: "all", label: "Mọi định dạng" },
  { key: "1:1", label: "Ảnh 1:1" },
  { key: "4:5", label: "Ảnh 4:5" },
  { key: "9:16", label: "Ảnh 9:16" },
  { key: "video", label: "Video 4 giây" },
  { key: "audio", label: "Âm thanh rời" },
];

const state = { group: "all", format: "all", query: "" };

function matchesFormat(item, format) {
  if (format === "all") return true;
  if (format === "video") return item.modality === "video";
  if (format === "audio") return item.modality === "audio" || item.modality === "music";
  return item.modality === "image" && item.ratio === format;
}

function describeFilteredGuide(filtered, totalCount) {
  return `${filtered.length} trên ${totalCount} tệp. Ảnh, video và âm thanh đều do AI tạo cho thương hiệu giả định.`;
}

function adSetName(item) {
  if (item.funnel === "ANCHOR") return "SOLA_Master_Digital_Twin";
  if (["audio", "music"].includes(item.modality)) return `SOLA_Audio_${item.funnel}`;
  return `SOLA_${item.funnel}_${item.angle_id}_${item.modality === "video" ? "Motion4s" : "Static"}`;
}

function exportLibrary(items, metadataSource) {
  const scope = `Minh họa AI cho thương hiệu giả định. Chưa có bằng chứng về công dụng. ${metadataSource} Điểm chỉ dùng để rà ảnh nội bộ.`;
  const rows = items.map(item => [
    "SOLA_LAB_Summer_UV_Gel_FullFunnel", adSetName(item), item.id, item.funnel, item.angle_label,
    item.channel, item.ratio, item.modality, item.model, item.hook, item.primary_copy, item.cta,
    item.qc.qc_score, item.qc.qc_status, item.total_credits, item.asset_path, scope, getCreativeInfo(item).auditNote,
  ]);
  rows.unshift(["campaign_name", "ad_set", "ad_name", "funnel", "angle", "placement", "ratio", "modality",
    "model", "hook", "primary_copy", "cta", "qc_score", "qc_status", "credits_total", "asset_file", "scope", "note"]);
  const quote = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const csv = rows.map(row => row.map(quote).join(",")).join("\r\n");
  downloadTextFile("SOLA_LAB_Media_Buying_Kit.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
}

function renderSafeZoneOverlayHtml() {
  return `
    <div class="safezone-layer" aria-hidden="true">
      <div class="sz-band sz-top"><span>Vùng trên 20%</span></div>
      <div class="sz-band sz-bottom"><span>Vùng dưới 25%</span></div>
      <div class="sz-band sz-right"><span>18%</span></div>
      <div class="sz-safe-frame"><span>Vùng ước lượng</span></div>
    </div>`;
}

function renderImageReview(item) {
  if (item.modality !== "image") return "";
  const { qc_score: score, qc_status: status, qc_flags: flags } = item.qc;
  const review = status === "cần_xem";
  const details = flags.map((flag) => `<p>${escapeHtml(flag)}.</p>`).join("");
  return `
    <details class="image-review" ${review ? "open" : ""}>
      <summary>${review ? "Cần xem lại ảnh" : "Chỉ báo ảnh nội bộ"} (${score}/100)</summary>
      ${details}
      <p>Ngưỡng rà lại là 85 điểm. Phép đo dựa trên tỉ lệ, độ sáng và màu sắc. Chưa kiểm tra tự động chữ bị che hay dáng chai.</p>
    </details>`;
}

function buildCompareExplain(anchorId) {
  if (anchorId === "ANCHOR_02") {
    return "Đối chiếu trực tiếp độ trong suốt và ánh khúc xạ của vệt gel với Ảnh mẫu kết cấu gel tham chiếu.";
  }
  return "Đối chiếu trực tiếp dáng chai trụ trắng, nắp mờ, vòng cổ hổ phách và 3 dòng chữ nhãn với Ảnh mẫu chai tham chiếu.";
}

export function openItemInspector(itemId, ctx) {
  const items = ctx.creatives.items || [];
  const item = items.find((x) => x.id === itemId);
  if (!item) return;

  const info = getCreativeInfo(item);
  const compareIds = info.compareTargets || [];
  const canCompare = compareIds.length > 0;
  const isVertical916 = item.ratio === "9:16" || item.modality === "video";
  const isImage = item.modality === "image";

  let compareMode = false;
  let activeAnchorId = compareIds[0] || "ANCHOR_01";
  let zoom100 = false;
  let showSafeZone = false;

  const sizeLabel =
    item.modality === "image"
      ? `${item.qc?.width || 1024} x ${item.qc?.height || 1024} px (tỷ lệ ${item.ratio})`
      : item.modality === "video"
        ? `720 x 1280 px (${item.duration_s || 4} giây, tỷ lệ 9:16)`
        : `MP3 / ${info.cornerTag}`;

  const renderStageHtml = () => {
    if (item.modality === "audio" || item.modality === "music") {
      return `
        <div class="inspector-audio-box">
          <audio src="./${escapeHtml(item.asset_path)}" controls preload="metadata"></audio>
        </div>`;
    }

    if (compareMode && canCompare) {
      const refItem = items.find((x) => x.id === activeAnchorId) || items.find((x) => x.id === "ANCHOR_01");
      const refInfo = getCreativeInfo(refItem);
      const targetEl =
        item.modality === "video"
          ? `<video src="./${escapeHtml(item.asset_path)}" controls playsinline muted loop></video>`
          : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}">`;
      const switcherHtml =
        compareIds.length > 1
          ? `<div class="compare-target-bar">
              <span>Mẫu đối chiếu:</span>
              ${compareIds
                .map((cid) => {
                  const label = cid === "ANCHOR_02" ? "Mẫu kết cấu gel" : "Mẫu chai gốc";
                  return `<button type="button" class="filter-chip" aria-pressed="${cid === activeAnchorId}" data-cmp-ref="${cid}">${label}</button>`;
                })
                .join("")}
            </div>`
          : "";
      return `
        ${switcherHtml}
        <div class="compare-grid">
          <figure class="compare-pane">
            <figcaption>${escapeHtml(refInfo.title)} (${escapeHtml(refItem.ratio)})</figcaption>
            <div class="compare-frame"><img src="./${escapeHtml(refItem.asset_path)}" alt="${escapeHtml(refInfo.title)}"></div>
          </figure>
          <figure class="compare-pane">
            <figcaption>${escapeHtml(info.title)} (${escapeHtml(item.ratio)})</figcaption>
            <div class="compare-frame">${targetEl}</div>
          </figure>
        </div>
        <p class="compare-note">${escapeHtml(buildCompareExplain(activeAnchorId))}</p>`;
    }

    const mediaCore =
      item.modality === "video"
        ? `<video src="./${escapeHtml(item.asset_path)}" controls playsinline preload="metadata"></video>`
        : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}">`;

    return `
      <div class="inspector-stage-toolbar">
        <div class="stage-tool-btns">
          ${isImage ? `<button type="button" class="btn btn-outline btn-xs" id="btn-stage-zoom">${icon(zoom100 ? "zoomOut" : "zoomIn")}<span>${zoom100 ? "Thu vừa khung" : "Phóng 100%"}</span></button>` : ""}
          ${isVertical916 ? `<button type="button" class="btn btn-outline btn-xs" id="btn-stage-sz" aria-pressed="${showSafeZone}"><span>${showSafeZone ? "Ẩn vùng ước lượng" : "Vùng ước lượng"}</span></button>` : ""}
        </div>
      </div>
      <div class="inspector-media-box${zoom100 ? " is-zoomed" : ""}${isVertical916 ? " is-vertical" : ""}">
        <div class="media-ratio-stage" ${isImage && !zoom100 ? 'title="Nhấn vào ảnh để phóng chi tiết 100%"' : ""}>
          ${mediaCore}
          ${isVertical916 && showSafeZone && !zoom100 ? renderSafeZoneOverlayHtml() : ""}
        </div>
      </div>`;
  };

  const layoutKind = item.modality === "audio" || item.modality === "music" ? "audio" : isVertical916 ? "portrait" : "standard";

  openAppDialog({
    title: info.title,
    subtitle: `${info.originBadge} (${info.cornerTag})`,
    size: "wide",
    bodyHtml: `
      <div class="inspector-grid" data-layout="${layoutKind}" id="insp-grid">
        <div class="inspector-media-col" id="insp-media-slot">${renderStageHtml()}</div>
        <div class="inspector-info">
          <div class="info-block">
            <h4>${escapeHtml(info.copyHeading)}</h4>
            <p class="hook-line">${escapeHtml(info.hook)}</p>
            <p class="body-line">${escapeHtml(info.copy)}</p>
          </div>
          ${
            info.auditNote
              ? `<div class="audit-note-box">
                  <div class="audit-note-title">${icon("info")}<strong>Lưu ý</strong></div>
                  <p>${escapeHtml(info.auditNote)}</p>
                </div>`
              : ""
          }
          ${renderImageReview(item)}
          <dl class="spec-grid">
            <div><dt>Phân loại tệp</dt><dd>${escapeHtml(info.roleLabel)}</dd></div>
            <div><dt>Mô hình khai báo</dt><dd>${escapeHtml(item.model)}</dd></div>
            <div><dt>Kích thước hoặc thời lượng</dt><dd class="tabular">${escapeHtml(sizeLabel)}</dd></div>
            <div><dt>Credit chưa đối soát</dt><dd class="tabular">${formatCredits(item.total_credits)} credit</dd></div>
          </dl>
          <p class="metadata-source">${escapeHtml(ctx.creatives.summary.metadata_source)}</p>
        </div>
      </div>
    `,
    footHtml: `
      <a class="btn btn-outline btn-sm" href="./${escapeHtml(item.asset_path)}" target="_blank" rel="noopener">${icon("external")}<span>Mở tệp gốc</span></a>
      ${canCompare ? `<button type="button" class="btn btn-outline btn-sm" id="btn-insp-compare">${icon("compare")}<span>Đối chiếu</span></button>` : ""}
      <button type="button" class="btn btn-primary btn-sm" id="btn-insp-preview">${icon("phone")}<span>Xem thử</span></button>
    `,
    onMount({ dialog, bodyEl, footEl }) {
      const grid = bodyEl.querySelector("#insp-grid");
      const slot = bodyEl.querySelector("#insp-media-slot");
      const cmpBtn = footEl.querySelector("#btn-insp-compare");

      const bindStageEvents = () => {
        slot.querySelector("#btn-stage-zoom")?.addEventListener("click", () => {
          zoom100 = !zoom100;
          if (zoom100) showSafeZone = false;
          refreshStage();
        });
        slot.querySelector("#btn-stage-sz")?.addEventListener("click", () => {
          showSafeZone = !showSafeZone;
          if (showSafeZone) zoom100 = false;
          refreshStage();
        });
        if (isImage && !compareMode) {
          slot.querySelector(".media-ratio-stage img")?.addEventListener("click", () => {
            zoom100 = !zoom100;
            if (zoom100) showSafeZone = false;
            refreshStage();
          });
        }
        slot.querySelectorAll("[data-cmp-ref]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeAnchorId = btn.dataset.cmpRef;
            refreshStage();
          });
        });
      };

      const refreshStage = () => {
        pauseExternalMedia();
        grid.dataset.layout = compareMode ? "compare" : layoutKind;
        slot.innerHTML = renderStageHtml();
        if (cmpBtn) {
          cmpBtn.innerHTML = `${icon("compare")}<span>${compareMode ? "Xem đơn" : "Đối chiếu"}</span>`;
        }
        bindStageEvents();
      };

      cmpBtn?.addEventListener("click", () => {
        compareMode = !compareMode;
        zoom100 = false;
        refreshStage();
      });
      footEl.querySelector("#btn-insp-preview")?.addEventListener("click", () => {
        dialog.close();
        ctx.openInSimulator(item);
      });
      bindStageEvents();
    },
  });
}

function renderCard(item) {
  const info = getCreativeInfo(item);
  const canCompare = info.compareTargets.length > 0;
  const actionLabel = item.qc.qc_status === "cần_xem" ? "Xem lý do cần rà ảnh" : canCompare ? "Xem và đối chiếu" : "Xem chi tiết";

  if (item.modality === "audio" || item.modality === "music") {
    return `
      <article class="gallery-card audio-gallery-card">
        <div class="gallery-meta">
          <button type="button" class="gallery-title-btn" data-open-id="${escapeHtml(item.id)}">${escapeHtml(info.title)}</button>
          <div class="media-line"><span>${escapeHtml(info.caption)}</span><span>${info.cornerTag}</span></div>
        </div>
        <audio src="./${escapeHtml(item.asset_path)}" controls preload="metadata"></audio>
        <button type="button" class="inline-detail-btn" data-open-id="${escapeHtml(item.id)}">Chi tiết</button>
      </article>`;
  }

  const mediaHtml =
    item.modality === "video"
      ? `<video src="./${escapeHtml(item.asset_path)}#t=0.1" controls muted loop playsinline preload="metadata"></video>`
      : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}" loading="lazy">`;

  return `
    <article class="gallery-card">
      <div class="gallery-frame">
        <div data-ratio="${escapeHtml(item.ratio)}" class="gallery-media${item.modality === "image" ? " is-clickable" : ""}" ${item.modality === "image" ? `data-open-id="${escapeHtml(item.id)}" role="button" tabindex="0" aria-label="Xem chi tiết ${escapeHtml(info.title)}"` : ""}>
          ${mediaHtml}
        </div>
      </div>
      <div class="gallery-meta">
        <div class="media-line"><span>${escapeHtml(info.originBadge)}</span><span>${escapeHtml(info.cornerTag)}</span></div>
        <button type="button" class="gallery-title-btn" data-open-id="${escapeHtml(item.id)}">${escapeHtml(info.title)}</button>
        <p>${escapeHtml(info.caption)}</p>
        <div class="gallery-foot tabular">
          <button type="button" class="inline-detail-btn" data-open-id="${escapeHtml(item.id)}">${actionLabel}</button>
        </div>
      </div>
    </article>`;
}

export function renderCreativesView(host, ctx) {
  const allItems = ctx.creatives.items || [];

  host.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="view-header">
          <div>
            <h1>Thư viện SOLA LAB</h1>
            <p id="creatives-count"></p>
          </div>
          <div class="section-actions">
          <a href="./data/qc_audit.json" download class="text-link-btn">Chỉ báo nội bộ (JSON)</a>
          <button type="button" class="btn btn-outline btn-sm" id="btn-csv">Tải CSV</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-go-preview">${icon("phone")}<span>Xem thử</span></button></div>
        </div>

        <div class="filter-bar">
          <div class="pill-tabs" id="group-filter-row" role="tablist" aria-label="Lọc theo nhóm">
            ${CREATIVE_GROUPS.map(
              (g) => `<button type="button" class="pill-tab" role="tab" aria-selected="${g.key === state.group}" data-group="${g.key}">${escapeHtml(g.label)}</button>`
            ).join("")}
          </div>

          <div class="subfilter-row">
            <div class="chip-group" id="format-filter-row" role="group" aria-label="Lọc theo định dạng">
              ${FORMAT_FILTERS.map(
                (f) => `<button type="button" class="filter-chip" aria-pressed="${f.key === state.format}" data-format="${f.key}">${escapeHtml(f.label)}</button>`
              ).join("")}
            </div>
            <label class="inline-search" for="creatives-search">
              ${icon("search")}
              <input id="creatives-search" type="search" value="${escapeHtml(state.query)}" aria-label="Tìm theo tên, tỉ lệ hoặc nội dung" placeholder="Tìm tên hoặc tỉ lệ…" autocomplete="off">
            </label>
          </div>
        </div>

        <div class="editorial-grid" id="creatives-grid"></div>
      </div>
    </section>
  `;

  const gridEl = host.querySelector("#creatives-grid");
  const countEl = host.querySelector("#creatives-count");
  const searchInput = host.querySelector("#creatives-search");

  const syncButtons = () => {
    host.querySelectorAll("[data-group]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.group === state.group)));
    host.querySelectorAll("[data-format]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.format === state.format)));
  };

  const drawGrid = () => {
    gridEl.querySelectorAll("video, audio").forEach((media) => media.pause());
    const q = foldVietnamese(state.query.trim());
    const filtered = allItems.filter((item) => {
      const info = getCreativeInfo(item);
      if (state.group !== "all" && info.group !== state.group) return false;
      if (!matchesFormat(item, state.format)) return false;
      if (q) {
        const hay = foldVietnamese(`${info.title} ${info.roleLabel} ${info.groupLabel} ${info.caption} ${info.hook} ${info.copy} ${info.channel} ${item.id} ${item.file} ${item.model} ${item.ratio}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const csv = host.querySelector("#btn-csv");
    csv.disabled = !filtered.length;
    csv.onclick = () => exportLibrary(filtered, ctx.creatives.summary.metadata_source);
    countEl.textContent = describeFilteredGuide(filtered, allItems.length);

    if (!filtered.length) {
      gridEl.innerHTML = `
        <div class="empty-box">
          <p>Không có sản phẩm nào khớp với bộ lọc hiện tại.</p>
          <button type="button" class="btn btn-outline btn-sm" id="btn-reset-filters">Hiển thị lại cả 20 sản phẩm</button>
        </div>`;
      gridEl.querySelector("#btn-reset-filters")?.addEventListener("click", () => {
        state.group = "all";
        state.format = "all";
        state.query = "";
        searchInput.value = "";
        syncButtons();
        drawGrid();
      });
      return;
    }

    gridEl.innerHTML = filtered.map(renderCard).join("");
    gridEl.querySelectorAll("video, audio").forEach((m) => {
      m.addEventListener("play", () => pauseExternalMedia(m.closest(".gallery-card")));
    });
  };

  host.querySelector("#btn-go-preview")?.addEventListener("click", () => ctx.navigate("preview"));
  host.querySelector("#group-filter-row")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-group]");
    if (!btn) return;
    state.group = btn.dataset.group;
    syncButtons();
    drawGrid();
  });
  host.querySelector("#format-filter-row")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-format]");
    if (!btn) return;
    state.format = btn.dataset.format;
    syncButtons();
    drawGrid();
  });
  searchInput?.addEventListener("input", () => {
    state.query = searchInput.value;
    drawGrid();
  });
  gridEl.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-id]");
    if (trigger) ctx.openInspector(trigger.dataset.openId);
  });
  gridEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const trigger = e.target.closest("[data-open-id]");
    if (trigger) { e.preventDefault(); ctx.openInspector(trigger.dataset.openId); }
  });

  drawGrid();
}
