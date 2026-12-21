/**
 * Tầng 3: Ma trận 20 ấn phẩm Full-Funnel, bộ lọc đa chiều và Hộp kiểm định chi tiết (kèm đối chiếu Anchor 01).
 */
import {
  escapeHtml,
  formatCredits,
  formatVnNumber,
  copyToClipboard,
  syncModalBodyLock,
  pauseExternalMedia,
} from "./utils.js";

const FUNNEL_OPTIONS = [
  { id: "ALL_FILTER", label: "Tất cả" },
  { id: "ANCHOR", label: "ANCHOR" },
  { id: "TOFU", label: "TOFU" },
  { id: "MOFU", label: "MOFU" },
  { id: "BOFU", label: "BOFU" },
  { id: "ALL", label: "Dùng chung" },
];

const ANGLE_OPTIONS = [
  { id: "ALL_ANGLE", label: "Tất cả góc" },
  { id: "pain_38c", label: "Góc 1 · Nỗi đau 38°C" },
  { id: "texture_proof", label: "Góc 2 · Kết cấu gel" },
  { id: "office_routine", label: "Góc 3 · Văn phòng" },
  { id: "bofu_convert", label: "Góc 4 · Bộ đôi & So sánh" },
];

const FORMAT_OPTIONS = [
  { id: "ALL_FMT", label: "Tất cả định dạng" },
  { id: "1:1", label: "Ảnh 1:1" },
  { id: "4:5", label: "Ảnh 4:5" },
  { id: "9:16", label: "Ảnh 9:16" },
  { id: "video", label: "Video 4s" },
  { id: "audio", label: "Voiceover & BGM" },
];

function matchesFormat(item, fmt) {
  if (fmt === "ALL_FMT") return true;
  if (fmt === "video") return item.modality === "video";
  if (fmt === "audio") return item.modality === "audio" || item.modality === "music";
  return item.modality === "image" && item.ratio === fmt;
}

function qcBadgeClass(status) {
  if (status === "PASS") return "badge-pass";
  if (status === "WARN") return "badge-warn";
  return "badge-fix";
}

function buildAudioBarsHtml(seed) {
  const heights = [36, 62, 48, 84, 54, 92, 66, 44, 78, 58, 88, 42, 70, 50, 82, 46];
  return heights
    .map((h, i) => {
      const shifted = ((h + seed * 13 + i * 7) % 68) + 22;
      return `<span class="audio-bar" style="height:${shifted}%"></span>`;
    })
    .join("");
}

function renderCardMedia(item, index) {
  if (item.modality === "image") {
    return `
      <div class="creative-media" data-inspect-id="${escapeHtml(item.id)}" role="button" tabindex="0" aria-label="Xem chi tiết ${escapeHtml(item.id)}">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)} — ${escapeHtml(item.angle_label)}" loading="lazy" />
        <div class="media-corner-badges">
          <span class="corner-tag">${escapeHtml(item.ratio)}</span>
          <span class="badge ${qcBadgeClass(item.qc?.qc_status)}">QC ${escapeHtml(item.qc?.qc_score)} · ${escapeHtml(item.qc?.qc_status)}</span>
        </div>
      </div>
    `;
  }
  if (item.modality === "video") {
    return `
      <div class="creative-media">
        <video src="./${escapeHtml(item.asset_path)}" preload="metadata" controls playsinline muted aria-label="Video ${escapeHtml(item.id)}"></video>
        <div class="media-corner-badges">
          <span class="corner-tag">Video ${escapeHtml(item.duration_s || 4)}s · 9:16</span>
          <span class="badge ${qcBadgeClass(item.qc?.qc_status)}">QC ${escapeHtml(item.qc?.qc_score)} · ${escapeHtml(item.qc?.qc_status)}</span>
        </div>
      </div>
    `;
  }
  const typeLabel = item.modality === "music" ? "BGM 30s" : `Voice ${item.duration_s || 10}s`;
  return `
    <div class="creative-media is-audio">
      <div class="creative-top-row" style="width:100%">
        <span class="pill pill-amber">${escapeHtml(typeLabel)}</span>
        <span class="badge ${qcBadgeClass(item.qc?.qc_status)}">QC ${escapeHtml(item.qc?.qc_score)} · ${escapeHtml(item.qc?.qc_status)}</span>
      </div>
      <div class="audio-visual-bars" aria-hidden="true">
        ${buildAudioBarsHtml(index + 1)}
      </div>
      <audio src="./${escapeHtml(item.asset_path)}" preload="metadata" controls class="audio-card-player" aria-label="Nghe thử ${escapeHtml(item.id)}"></audio>
    </div>
  `;
}

function renderCreativeCard(item, index) {
  return `
    <article class="creative-card" data-item-id="${escapeHtml(item.id)}">
      ${renderCardMedia(item, index)}
      <div class="creative-body">
        <div class="creative-top-row">
          <button type="button" class="creative-sku-btn" data-inspect-id="${escapeHtml(item.id)}">${escapeHtml(item.id)}</button>
          <span class="pill pill-neutral">${escapeHtml(item.funnel === "ALL" ? "Dùng chung" : item.funnel)}</span>
        </div>
        <div class="creative-meta-row">
          <span class="meta-chip">${escapeHtml(item.model)}</span>
          <span class="meta-chip">${escapeHtml(item.channel)}</span>
        </div>
        <p class="creative-hook">${escapeHtml(item.hook)}</p>
        <div class="creative-footer">
          <span class="num">${formatCredits(item.total_credits)} cr · ${escapeHtml(item.latency_s)}s</span>
          <button type="button" class="btn btn-ghost btn-xs" data-inspect-id="${escapeHtml(item.id)}">
            Kiểm định
          </button>
        </div>
      </div>
    </article>
  `;
}

function buildQcMetricsHtml(item) {
  const qc = item.qc || {};
  const rows = [];

  if (item.modality === "image") {
    rows.push({ label: "Kích thước gốc", val: `${qc.width} × ${qc.height} px` });
    rows.push({ label: "Dung lượng tệp", val: `${formatVnNumber(qc.file_size_kb, 1)} KB` });
    rows.push({ label: "Độ thoáng vùng Hook", val: `${formatVnNumber(qc.headline_zone_calmness, 1)}%` });
    rows.push({ label: "Độ sáng vùng trên", val: formatVnNumber(qc.headline_zone_luminance, 3) });
    rows.push({ label: "Hài hòa màu thương hiệu", val: `${formatVnNumber(qc.brand_harmony_pct, 1)}%` });
    rows.push({
      label: "An toàn mép phải 9:16",
      val: qc.safe_zone_right_clear ? "Đạt (Thoáng)" : "Cần lưu ý (Có chi tiết)",
    });
  } else if (item.modality === "video") {
    rows.push({ label: "Độ phân giải", val: qc.resolution || item.resolution || "720×1280" });
    rows.push({ label: "Thời lượng", val: `${formatVnNumber(qc.duration_s || item.duration_s, 1)} giây` });
    rows.push({ label: "Dung lượng tệp", val: `${formatVnNumber(qc.file_size_kb, 1)} KB` });
    rows.push({
      label: "Đỉnh âm lượng (Audio Peak)",
      val: item.audio_peak_db !== undefined ? `${formatVnNumber(item.audio_peak_db, 1)} dB` : "Không rõ",
    });
  } else {
    rows.push({ label: "Định dạng", val: qc.resolution || "MP3 Audio" });
    rows.push({ label: "Thời lượng", val: `${formatVnNumber(qc.duration_s || item.duration_s, 1)} giây` });
    rows.push({ label: "Dung lượng tệp", val: `${formatVnNumber(qc.file_size_kb, 1)} KB` });
    rows.push({
      label: "Render / Overhead",
      val: `${formatCredits(item.render_credits)} / ${formatCredits(item.overhead_credits)} cr`,
    });
  }

  rows.push({
    label: "Tổng chi phí / Độ trễ",
    val: `${formatCredits(item.total_credits)} cr · ${item.latency_s}s`,
  });
  rows.push({ label: "Mô hình sinh tạo", val: item.model });

  const flags = Array.isArray(qc.qc_flags) ? qc.qc_flags : [];
  const flagsHtml = flags.length
    ? `<ul class="flag-list">${flags.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`
    : `<p style="margin:10px 0 0;font-size:12.5px;color:var(--pass);font-weight:600">Không có cờ cảnh báo kỹ thuật từ audit_batch.py.</p>`;

  return `
    <div class="qc-metrics-grid">
      ${rows
        .map(
          (r) => `
        <div class="qc-metric">
          <span class="qc-metric-label">${escapeHtml(r.label)}</span>
          <span class="qc-metric-val num">${escapeHtml(r.val)}</span>
        </div>
      `
        )
        .join("")}
    </div>
    ${flagsHtml}
  `;
}

export function initCreativeMatrix(items, { onOpenInSimulator }) {
  const funnelEl = document.getElementById("filter-funnel");
  const angleEl = document.getElementById("filter-angle");
  const formatEl = document.getElementById("filter-format");
  const gridEl = document.getElementById("creative-grid");
  const emptyEl = document.getElementById("matrix-empty");
  const counterEl = document.getElementById("matrix-counter");
  const btnReset = document.getElementById("btn-reset-filters");
  const btnEmptyReset = document.getElementById("btn-empty-reset");

  const modal = document.getElementById("inspector-modal");
  const modalTitle = document.getElementById("inspector-title");
  const modalBadges = document.getElementById("inspector-badges");
  const modalBody = document.getElementById("inspector-body");
  const btnCompare = document.getElementById("btn-toggle-compare");
  const btnOpenSim = document.getElementById("btn-open-in-sim");
  const btnClose = document.getElementById("btn-close-inspector");

  const anchor01 = items.find((it) => it.id === "ANCHOR_01");

  const state = {
    funnel: "ALL_FILTER",
    angle: "ALL_ANGLE",
    format: "ALL_FMT",
    inspected: null,
    compareAnchor: false,
  };

  const renderFilterRow = (el, options, current, dataAttr) => {
    if (!el) return;
    el.innerHTML = options
      .map(
        (opt) => `
      <button type="button" class="chip-btn ${opt.id === current ? "active" : ""}" ${dataAttr}="${opt.id}">
        ${escapeHtml(opt.label)}
      </button>
    `
      )
      .join("");
  };

  const paintGrid = () => {
    renderFilterRow(funnelEl, FUNNEL_OPTIONS, state.funnel, "data-funnel");
    renderFilterRow(angleEl, ANGLE_OPTIONS, state.angle, "data-angle");
    renderFilterRow(formatEl, FORMAT_OPTIONS, state.format, "data-format");

    const filtered = items.filter((item) => {
      const okFunnel = state.funnel === "ALL_FILTER" || item.funnel === state.funnel;
      const okAngle = state.angle === "ALL_ANGLE" || item.angle_id === state.angle;
      const okFormat = matchesFormat(item, state.format);
      return okFunnel && okAngle && okFormat;
    });

    if (counterEl) {
      counterEl.textContent = `Đang hiển thị ${filtered.length} / ${items.length} ấn phẩm`;
    }
    if (gridEl) {
      gridEl.innerHTML = filtered.map((item, idx) => renderCreativeCard(item, idx)).join("");
    }
    if (emptyEl) {
      emptyEl.hidden = filtered.length > 0;
    }
  };

  const pauseModalMedia = () => {
    modalBody?.querySelectorAll("video, audio").forEach((el) => {
      el.pause();
    });
  };

  const renderInspectorContent = () => {
    const item = state.inspected;
    if (!item || !modalBody || !modalTitle || !modalBadges) return;

    const canCompare =
      anchor01 && item.id !== "ANCHOR_01" && (item.modality === "image" || item.modality === "video");

    if (btnCompare) {
      btnCompare.hidden = !canCompare;
      btnCompare.textContent = state.compareAnchor
        ? "Đóng chế độ đối chiếu"
        : "So sánh với Anchor 01";
    }

    modalTitle.textContent = `${item.id} — ${item.angle_label}`;
    modalBadges.innerHTML = `
      <span class="pill pill-neutral">${escapeHtml(item.funnel)}</span>
      <span class="pill pill-aqua">${escapeHtml(item.ratio)}</span>
      <span class="pill pill-amber">${escapeHtml(item.model)}</span>
      <span class="badge ${qcBadgeClass(item.qc?.qc_status)}">QC ${escapeHtml(item.qc?.qc_score)}/100 · ${escapeHtml(item.qc?.qc_status)}</span>
    `;

    let mediaMarkup = "";
    if (item.modality === "image" || item.modality === "video") {
      const targetMedia =
        item.modality === "image"
          ? `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" />`
          : `<video src="./${escapeHtml(item.asset_path)}" controls playsinline loop autoplay muted></video>`;

      if (state.compareAnchor && canCompare) {
        mediaMarkup = `
          <div class="compare-grid">
            <div class="compare-pane">
              <span class="compare-pane-label">Anchor 01 · Chai gốc chuẩn (QC 100)</span>
              <img src="./${escapeHtml(anchor01.asset_path)}" alt="Anchor 01" />
            </div>
            <div class="compare-pane">
              <span class="compare-pane-label">${escapeHtml(item.id)} (${escapeHtml(item.ratio)})</span>
              ${targetMedia}
            </div>
          </div>
          <p class="card-sub" style="text-align:center">
            Đối chiếu trực tiếp dáng chai trụ trắng sứ, nắp kính mờ, vòng cổ hổ phách và 3 dòng chữ nhãn SOLA LAB.
          </p>
        `;
      } else {
        mediaMarkup = targetMedia;
      }
    } else {
      mediaMarkup = `
        <div class="audio-visual-bars" style="height:120px" aria-hidden="true">${buildAudioBarsHtml(5)}</div>
        <audio src="./${escapeHtml(item.asset_path)}" controls style="width:100%"></audio>
        <p class="card-sub">${escapeHtml(item.primary_copy)}</p>
      `;
    }

    modalBody.innerHTML = `
      <div class="inspector-grid">
        <div class="inspector-media-box">
          ${mediaMarkup}
        </div>
        <div class="inspector-details">
          <div class="detail-panel">
            <h4>Thông điệp &amp; Bản tin Media Buyer</h4>
            <p style="margin:0 0 6px"><strong>Hook:</strong> ${escapeHtml(item.hook)}</p>
            <p style="margin:0 0 6px;color:var(--ink-secondary);font-size:13.5px"><strong>Primary Copy:</strong> ${escapeHtml(item.primary_copy)}</p>
            <p style="margin:0 0 6px;font-size:13.5px"><strong>CTA:</strong> <span class="pill pill-amber">${escapeHtml(item.cta)}</span></p>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--ink-muted)"><strong>Ghi chú kiểm duyệt:</strong> ${escapeHtml(item.note)}</p>
          </div>

          <div class="detail-panel">
            <h4>Chỉ số kiểm định đo thật (Python audit_batch.py)</h4>
            ${buildQcMetricsHtml(item)}
          </div>

          <div class="detail-panel">
            <h4>Prompt gốc &amp; Truy vết Vita Dream</h4>
            <pre class="prompt-pre">${escapeHtml(item.prompt)}</pre>
            <div class="session-row">
              <span>Session ID: <code>${escapeHtml(item.session_id)}</code></span>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-copy-session">Sao chép Session ID</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btn-copy-session")?.addEventListener("click", () => {
      copyToClipboard(item.session_id, "Đã sao chép Vita Dream Session ID");
    });
  };

  const openInspector = (itemId) => {
    const found = items.find((i) => i.id === itemId);
    if (!found || !modal) return;
    pauseExternalMedia(modal);
    state.inspected = found;
    state.compareAnchor = false;
    renderInspectorContent();
    modal.hidden = false;
    syncModalBodyLock();
  };

  const closeInspector = () => {
    pauseModalMedia();
    if (modal) modal.hidden = true;
    syncModalBodyLock();
  };

  funnelEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-funnel]");
    if (!btn) return;
    state.funnel = btn.dataset.funnel;
    paintGrid();
  });

  angleEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-angle]");
    if (!btn) return;
    state.angle = btn.dataset.angle;
    paintGrid();
  });

  formatEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-format]");
    if (!btn) return;
    state.format = btn.dataset.format;
    paintGrid();
  });

  const resetFilters = () => {
    state.funnel = "ALL_FILTER";
    state.angle = "ALL_ANGLE";
    state.format = "ALL_FMT";
    paintGrid();
  };
  btnReset?.addEventListener("click", resetFilters);
  btnEmptyReset?.addEventListener("click", resetFilters);

  gridEl?.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-inspect-id]");
    if (!trigger) return;
    openInspector(trigger.dataset.inspectId);
  });

  gridEl?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const trigger = e.target.closest("[data-inspect-id]");
    if (!trigger) return;
    e.preventDefault();
    openInspector(trigger.dataset.inspectId);
  });

  btnCompare?.addEventListener("click", () => {
    pauseModalMedia();
    state.compareAnchor = !state.compareAnchor;
    renderInspectorContent();
  });

  btnOpenSim?.addEventListener("click", () => {
    const current = state.inspected;
    closeInspector();
    if (current && onOpenInSimulator) {
      onOpenInSimulator(current);
    }
  });

  btnClose?.addEventListener("click", closeInspector);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeInspector();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeInspector();
  });

  paintGrid();

  return { openInspector };
}
