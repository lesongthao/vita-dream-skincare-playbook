/**
 * Dock 2: Ma trận 20 ấn phẩm Full-Funnel và Hộp thoại Kiểm định chi tiết (SoftUI Dialog)
 * kèm tính năng đối chiếu song song với Anchor 01 và mở trực tiếp trong Mô phỏng Ads.
 */
import {
  escapeHtml,
  foldVietnamese,
  icon,
  formatCredits,
  formatVnNumber,
  qcBadgeHtml,
  funnelBadgeHtml,
  copyToClipboard,
  pauseExternalMedia,
} from "./utils.js";

const FORMAT_OPTIONS = [
  { id: "ALL_FMT", label: "Tất cả" },
  { id: "1:1", label: "1:1" },
  { id: "4:5", label: "4:5" },
  { id: "9:16", label: "9:16" },
  { id: "video", label: "Video 4s" },
  { id: "audio", label: "Audio" },
];

const matrixState = {
  format: "ALL_FMT",
  search: "",
};

function filterBySubmenu(items, subview) {
  if (subview === "Digital Twin (2)") return items.filter((i) => i.funnel === "ANCHOR");
  if (subview === "TOFU · Nỗi đau 38°C (5)") return items.filter((i) => i.funnel === "TOFU");
  if (subview === "MOFU · Kết cấu & Văn phòng (9)") return items.filter((i) => i.funnel === "MOFU");
  if (subview === "BOFU · Chốt đơn (3)") return items.filter((i) => i.funnel === "BOFU");
  if (subview === "Âm thanh & BGM (3)") return items.filter((i) => i.modality === "audio" || i.modality === "music");
  return items;
}

function matchesFormat(item, fmt) {
  if (fmt === "ALL_FMT") return true;
  if (fmt === "video") return item.modality === "video";
  if (fmt === "audio") return item.modality === "audio" || item.modality === "music";
  return item.modality === "image" && item.ratio === fmt;
}

function buildAudioBarsHtml(seed) {
  const heights = [36, 62, 48, 84, 54, 92, 66, 44, 78, 58, 88, 42, 70, 50, 82, 46];
  return heights
    .map((h, i) => `<span class="audio-bar" style="height:${((h + seed * 13 + i * 7) % 68) + 22}%"></span>`)
    .join("");
}

function renderCardMedia(item, index) {
  if (item.modality === "image") {
    return `
      <div class="creative-media-wrap">
        <button type="button" class="creative-media-btn" data-inspect-id="${escapeHtml(item.id)}" aria-label="Kiểm định ${escapeHtml(item.id)}">
          <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" loading="lazy" decoding="async">
        </button>
        <div class="media-corner-row">
          <span class="corner-tag">${escapeHtml(item.ratio)}</span>
          ${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}
        </div>
      </div>
    `;
  }
  if (item.modality === "video") {
    return `
      <div class="creative-media-wrap">
        <video src="./${escapeHtml(item.asset_path)}" preload="metadata" controls playsinline muted aria-label="Video ${escapeHtml(item.id)}"></video>
        <div class="media-corner-row">
          <span class="corner-tag">Video ${escapeHtml(item.duration_s || 4)}s</span>
          ${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}
        </div>
      </div>
    `;
  }
  const typeLabel = item.modality === "music" ? "BGM 30s" : `Voice ${item.duration_s || 10}s`;
  return `
    <div class="creative-media-wrap is-audio">
      <div class="creative-top-row">
        <span class="badge amber">${escapeHtml(typeLabel)}</span>
        ${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}
      </div>
      <div class="audio-bars" aria-hidden="true">${buildAudioBarsHtml(index + 1)}</div>
      <audio src="./${escapeHtml(item.asset_path)}" preload="metadata" controls class="audio-card-player" aria-label="Nghe thử ${escapeHtml(item.id)}"></audio>
    </div>
  `;
}

function renderCreativeCard(item, index) {
  return `
    <article class="glass-card creative-card">
      ${renderCardMedia(item, index)}
      <div class="creative-body">
        <div class="creative-top-row">
          <button type="button" class="creative-sku-btn" data-inspect-id="${escapeHtml(item.id)}">${escapeHtml(item.id)}</button>
          ${funnelBadgeHtml(item.funnel)}
        </div>
        <div class="creative-sub">
          <span>${escapeHtml(item.model)}</span>
          <span>${escapeHtml(item.channel)}</span>
        </div>
        <p class="creative-hook">${escapeHtml(item.hook)}</p>
        <div class="creative-foot">
          <span class="num">${formatCredits(item.total_credits)} cr · ${escapeHtml(item.latency_s)}s</span>
          <button type="button" class="btn btn-sm" data-inspect-id="${escapeHtml(item.id)}">
            ${icon("eye")}Kiểm định
          </button>
        </div>
      </div>
    </article>
  `;
}

export function renderMatrixView(host, ctx, subview) {
  const allItems = ctx.creatives.items || [];
  const scopedItems = filterBySubmenu(allItems, subview);

  matrixState.format = "ALL_FMT";
  matrixState.search = "";

  const formatTabsHtml = FORMAT_OPTIONS.map((opt) => {
    const count = scopedItems.filter((it) => matchesFormat(it, opt.id)).length;
    return `
      <button type="button" class="view-tab" data-fmt="${opt.id}" aria-pressed="${matrixState.format === opt.id}">
        ${escapeHtml(opt.label)}<span class="num">${count}</span>
      </button>`;
  }).join("");

  // Gắn khung tiêu đề & thanh lọc một lần duy nhất để không phá vỡ bộ gõ tiếng Việt (IME)
  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>${escapeHtml(subview)}</h2>
        <p id="matrix-count-summary"></p>
      </div>
      <div class="head-actions">
        <button class="btn" type="button" data-matrix-sim>${icon("phone")}Mở Mô phỏng Ads</button>
      </div>
    </header>

    <div class="toolbar">
      <label class="field search-field">
        ${icon("search")}
        <input id="matrix-search" type="search" value="" placeholder="Lọc nhanh theo mã SKU, Hook, mô hình AI..." aria-label="Lọc nhanh danh sách ấn phẩm">
      </label>
      <button type="button" class="btn btn-sm" id="btn-matrix-reset" data-matrix-reset hidden>${icon("refresh")}Đặt lại bộ lọc</button>
    </div>

    <div class="view-tabs" id="matrix-format-tabs" role="group" aria-label="Lọc theo định dạng">${formatTabsHtml}</div>
    <div id="matrix-grid-host"></div>
  `;

  const countEl = host.querySelector("#matrix-count-summary");
  const searchInput = host.querySelector("#matrix-search");
  const resetBtn = host.querySelector("#btn-matrix-reset");
  const formatWrap = host.querySelector("#matrix-format-tabs");
  const gridHost = host.querySelector("#matrix-grid-host");

  const updateResults = () => {
    const query = foldVietnamese(matrixState.search.trim());
    const filtered = scopedItems.filter((item) => {
      if (!matchesFormat(item, matrixState.format)) return false;
      if (!query) return true;
      return foldVietnamese(`${item.id} ${item.hook} ${item.model} ${item.channel} ${item.angle_label} ${item.ratio}`).includes(query);
    });

    if (countEl) {
      countEl.innerHTML = `Đang hiển thị <strong class="num">${filtered.length}</strong> / <strong class="num">${scopedItems.length}</strong> ấn phẩm thật trong nhóm · Nhấn vào bất kỳ thẻ nào để kiểm định chi tiết.`;
    }
    if (resetBtn) {
      resetBtn.hidden = !(matrixState.format !== "ALL_FMT" || matrixState.search);
    }
    formatWrap?.querySelectorAll("[data-fmt]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.fmt === matrixState.format));
    });

    if (!gridHost) return;
    gridHost.innerHTML = filtered.length
      ? `<div class="matrix-grid">${filtered.map((item, idx) => renderCreativeCard(item, idx)).join("")}</div>`
      : `<div class="glass-card empty-state">
          ${icon("box")}
          <h3>Không có ấn phẩm phù hợp</h3>
          <p>Nhóm này không có tệp khớp với định dạng hoặc từ khóa đang lọc.</p>
          <button type="button" class="btn btn-primary" data-matrix-reset>${icon("refresh")}Hiển thị toàn bộ nhóm</button>
        </div>`;
  };

  const resetFilters = () => {
    matrixState.format = "ALL_FMT";
    matrixState.search = "";
    if (searchInput) searchInput.value = "";
    updateResults();
  };

  formatWrap?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fmt]");
    if (!btn) return;
    matrixState.format = btn.dataset.fmt;
    updateResults();
  });

  searchInput?.addEventListener("input", (e) => {
    matrixState.search = e.target.value;
    updateResults();
  });

  resetBtn?.addEventListener("click", resetFilters);

  gridHost?.addEventListener("click", (e) => {
    if (e.target.closest("[data-matrix-reset]")) {
      resetFilters();
      return;
    }
    const inspectBtn = e.target.closest("[data-inspect-id]");
    if (inspectBtn) ctx.openInspector(inspectBtn.dataset.inspectId);
  });

  // Chỉ phát một video/audio tại cùng một thời điểm trong Ma trận
  gridHost?.addEventListener(
    "play",
    (e) => {
      if (e.target.matches("video, audio")) pauseExternalMedia(e.target.parentElement);
    },
    true
  );

  host.querySelector("[data-matrix-sim]")?.addEventListener("click", () => {
    ctx.navigate("simulator", "TikTok / Reels (9:16 & Video 4s)");
  });

  updateResults();
}

function buildQcFacts(item) {
  const qc = item.qc || {};
  const rows = [];
  if (item.modality === "image") {
    rows.push(["Kích thước gốc", `${qc.width} × ${qc.height} px`]);
    rows.push(["Dung lượng tệp", `${formatVnNumber(qc.file_size_kb, 1)} KB`]);
    rows.push(["Độ thoáng vùng Hook", `${formatVnNumber(qc.headline_zone_calmness, 1)}%`]);
    rows.push(["Độ sáng vùng trên", formatVnNumber(qc.headline_zone_luminance, 3)]);
    rows.push(["Hài hòa màu thương hiệu", `${formatVnNumber(qc.brand_harmony_pct, 1)}%`]);
    rows.push(["Safe-Zone mép phải", qc.safe_zone_right_clear ? "Đạt (Thoáng)" : "Cần lưu ý"]);
  } else if (item.modality === "video") {
    rows.push(["Độ phân giải", qc.resolution || item.resolution || "720×1280"]);
    rows.push(["Thời lượng", `${formatVnNumber(qc.duration_s || item.duration_s, 1)} giây`]);
    rows.push(["Dung lượng tệp", `${formatVnNumber(qc.file_size_kb, 1)} KB`]);
    rows.push(["Đỉnh âm lượng", item.audio_peak_db !== undefined ? `${formatVnNumber(item.audio_peak_db, 1)} dB` : "Không rõ"]);
  } else {
    rows.push(["Định dạng", qc.resolution || "MP3 Audio"]);
    rows.push(["Thời lượng", `${formatVnNumber(qc.duration_s || item.duration_s, 1)} giây`]);
    rows.push(["Dung lượng tệp", `${formatVnNumber(qc.file_size_kb, 1)} KB`]);
    rows.push(["Render / Overhead", `${formatCredits(item.render_credits)} / ${formatCredits(item.overhead_credits)} cr`]);
  }
  rows.push(["Tổng chi phí / Độ trễ", `${formatCredits(item.total_credits)} cr · ${item.latency_s}s`]);
  rows.push(["Mô hình sinh tạo", item.model]);
  return rows;
}

export function openItemInspector(itemId, ctx) {
  const items = ctx.creatives.items || [];
  const item = items.find((i) => i.id === itemId);
  const dialog = document.getElementById("app-dialog");
  if (!item || !dialog) return;

  const anchor01 = items.find((i) => i.id === "ANCHOR_01");
  const canCompare = Boolean(anchor01 && item.id !== "ANCHOR_01" && (item.modality === "image" || item.modality === "video"));
  let compareMode = false;

  const stopDialogMedia = () => {
    dialog.querySelectorAll("video, audio").forEach((el) => {
      if (!el.paused) el.pause();
    });
  };

  const renderDialog = () => {
    const flags = Array.isArray(item.qc?.qc_flags) ? item.qc.qc_flags : [];
    let mediaMarkup = "";

    if (item.modality === "image" || item.modality === "video") {
      const targetMedia =
        item.modality === "image"
          ? `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}">`
          : `<video src="./${escapeHtml(item.asset_path)}" controls playsinline loop autoplay muted></video>`;

      if (compareMode && canCompare) {
        mediaMarkup = `
          <div class="compare-grid">
            <div class="compare-pane">
              <span class="compare-pane-label">Anchor 01 · Chai gốc chuẩn (QC 100)</span>
              <img src="./${escapeHtml(anchor01.asset_path)}" alt="Anchor 01 chai gốc chuẩn">
            </div>
            <div class="compare-pane">
              <span class="compare-pane-label">${escapeHtml(item.id)} (${escapeHtml(item.ratio)})</span>
              ${targetMedia}
            </div>
          </div>
          <p style="margin:0;font-size:12px;color:var(--muted);text-align:center">
            Đối chiếu trực tiếp dáng chai trụ trắng sứ, nắp kính mờ, vòng cổ hổ phách và 3 dòng chữ nhãn SOLA LAB.
          </p>
        `;
      } else {
        mediaMarkup = targetMedia;
      }
    } else {
      mediaMarkup = `
        <div class="audio-bars" style="height:110px" aria-hidden="true">${buildAudioBarsHtml(5)}</div>
        <audio src="./${escapeHtml(item.asset_path)}" controls style="width:100%"></audio>
        <p style="margin:4px 0 0;font-size:13px;color:var(--muted)">${escapeHtml(item.primary_copy)}</p>
      `;
    }

    const facts = buildQcFacts(item);
    dialog.dataset.size = "wide";
    dialog.innerHTML = `
      <div class="dialog-frame">
        <header class="dialog-head">
          <span class="dialog-emblem" aria-hidden="true">${icon(item.modality === "video" ? "video" : item.modality === "image" ? "image" : "volume")}</span>
          <div class="dialog-heading">
            <h2 id="inspector-dialog-title" tabindex="-1">${escapeHtml(item.id)}</h2>
            <p>${escapeHtml(item.angle_label)}</p>
            <div class="dialog-badges">
              ${funnelBadgeHtml(item.funnel)}
              <span class="badge blue">${escapeHtml(item.ratio)}</span>
              <span class="badge slate">${escapeHtml(item.model)}</span>
              ${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}
            </div>
          </div>
          <button type="button" class="icon-btn dialog-close" data-dialog-close aria-label="Đóng hộp thoại">
            ${icon("close")}
          </button>
        </header>

        <div class="dialog-body">
          <div class="inspector-grid">
            <div class="inspector-stage">${mediaMarkup}</div>
            <div class="inspector-details">
              <section class="detail-sheet">
                <h4>Thông điệp và bản tin Media Buyer</h4>
                <p style="margin:0 0 7px;font-size:13px"><strong>Hook:</strong> ${escapeHtml(item.hook)}</p>
                <p style="margin:0 0 7px;font-size:12.5px;color:var(--muted)"><strong>Primary Copy:</strong> ${escapeHtml(item.primary_copy)}</p>
                <p style="margin:0 0 7px;font-size:12.5px"><strong>CTA:</strong> <span class="badge amber">${escapeHtml(item.cta)}</span></p>
                <p style="margin:0;font-size:12px;color:var(--muted)"><strong>Ghi chú kiểm duyệt:</strong> ${escapeHtml(item.note)}</p>
              </section>

              <section class="detail-sheet">
                <h4>Chỉ số kiểm định thực đo (audit_batch.py)</h4>
                <dl class="detail-facts-grid">
                  ${facts
                    .map(
                      ([k, v]) => `
                    <div class="detail-fact">
                      <dt>${escapeHtml(k)}</dt>
                      <dd class="num">${escapeHtml(v)}</dd>
                    </div>`
                    )
                    .join("")}
                </dl>
                ${
                  flags.length
                    ? `<ul class="flag-list">${flags.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
                    : `<p style="margin:9px 0 0;font-size:12px;color:var(--success-ink);font-weight:600">Không có cờ cảnh báo kỹ thuật từ audit_batch.py.</p>`
                }
              </section>

              <section class="detail-sheet">
                <h4>Prompt gốc và truy vết Vita Dream</h4>
                <pre class="prompt-pre">${escapeHtml(item.prompt)}</pre>
                <div class="session-row">
                  <span>Session: <code>${escapeHtml(item.session_id)}</code></span>
                  <button type="button" class="btn btn-sm" id="btn-copy-session">${icon("copy")}Sao chép Session ID</button>
                </div>
              </section>
            </div>
          </div>
        </div>

        <footer class="dialog-footer">
          <div class="dialog-actions">
            ${
              canCompare
                ? `<button type="button" class="btn btn-push-left" id="btn-toggle-compare">${icon("compare")}${compareMode ? "Đóng đối chiếu" : "So sánh với Anchor 01"}</button>`
                : ""
            }
            <button type="button" class="btn" data-dialog-close>Đóng</button>
            <button type="button" class="btn btn-primary" id="btn-open-in-sim">
              ${icon("phone")}Mở trong Mô phỏng Ads
            </button>
          </div>
        </footer>
      </div>
    `;

    dialog.querySelectorAll("[data-dialog-close]").forEach((b) => {
      b.addEventListener("click", () => dialog.close());
    });

    dialog.querySelector("#btn-toggle-compare")?.addEventListener("click", () => {
      stopDialogMedia();
      compareMode = !compareMode;
      renderDialog();
    });

    dialog.querySelector("#btn-copy-session")?.addEventListener("click", () => {
      copyToClipboard(item.session_id, "Đã sao chép Vita Dream Session ID");
    });

    dialog.querySelector("#btn-open-in-sim")?.addEventListener("click", () => {
      stopDialogMedia();
      dialog.close();
      ctx.openInSimulator(item);
    });
  };

  pauseExternalMedia(dialog);
  renderDialog();
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("#inspector-dialog-title")?.focus({ preventScroll: true });

  dialog.onclose = () => stopDialogMedia();
}
