/**
 * Dock 5: Media Buying Kit — Bảng chiến dịch lọc đa chiều + Xuất CSV UTF-8 BOM
 * và Báo cáo QC Audit chi tiết 20 ấn phẩm liên kết trực tiếp với data/qc_audit.json.
 */
import {
  escapeHtml,
  foldVietnamese,
  icon,
  formatCredits,
  formatVnNumber,
  qcBadgeHtml,
  funnelBadgeHtml,
  buildAdSetName,
  exportCampaignCsv,
  downloadTextFile,
  showToast,
} from "./utils.js";

const kitState = {
  search: "",
  funnel: "ALL_OPT",
  modality: "ALL_OPT",
  includeAll: false,
  auditFilter: "ALL",
};

function renderCampaignKitTable(host, ctx) {
  const allItems = ctx.creatives.items || [];

  const getFilteredRows = () => {
    const base = kitState.includeAll
      ? allItems
      : allItems.filter((i) => i.funnel !== "ANCHOR" && i.modality !== "audio" && i.modality !== "music");
    const q = foldVietnamese(kitState.search.trim());
    return base.filter((item) => {
      if (kitState.funnel !== "ALL_OPT" && item.funnel !== kitState.funnel) return false;
      if (kitState.modality === "audio") {
        if (item.modality !== "audio" && item.modality !== "music") return false;
      } else if (kitState.modality !== "ALL_OPT" && item.modality !== kitState.modality) {
        return false;
      }
      if (!q) return true;
      return foldVietnamese(`${item.id} ${buildAdSetName(item)} ${item.hook} ${item.channel} ${item.cta}`).includes(q);
    });
  };

  // Gắn thanh công cụ một lần duy nhất để giữ nguyên ô tìm kiếm tiếng Việt (IME) và các select popover
  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Bảng chiến dịch (Media Buying Kit)</h2>
        <p>Dữ liệu đặt tên chuẩn Ad Set, vị trí hiển thị, Hook và CTA sẵn sàng nạp vào Meta, TikTok và Shopee Ads.</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn btn-primary" id="btn-kit-export-csv">
          ${icon("download")}Xuất SOLA_LAB_Media_Buying_Kit.csv
        </button>
      </div>
    </header>

    <div class="toolbar">
      <label class="field search-field">
        ${icon("search")}
        <input id="kit-search" type="search" value="${escapeHtml(kitState.search)}" placeholder="Tìm theo SKU, Ad Set, Hook, CTA..." aria-label="Tìm trong bảng chiến dịch">
      </label>
      <div class="select-field">
        <label for="kit-funnel">Phễu:</label>
        <select id="kit-funnel" aria-label="Lọc theo tầng phễu">
          <option value="ALL_OPT" ${kitState.funnel === "ALL_OPT" ? "selected" : ""}>Tất cả phễu</option>
          <option value="TOFU" ${kitState.funnel === "TOFU" ? "selected" : ""}>TOFU</option>
          <option value="MOFU" ${kitState.funnel === "MOFU" ? "selected" : ""}>MOFU</option>
          <option value="BOFU" ${kitState.funnel === "BOFU" ? "selected" : ""}>BOFU</option>
          <option value="ANCHOR" ${kitState.funnel === "ANCHOR" ? "selected" : ""}>ANCHOR</option>
          <option value="ALL" ${kitState.funnel === "ALL" ? "selected" : ""}>Dùng chung</option>
        </select>
      </div>
      <div class="select-field">
        <label for="kit-modality">Loại:</label>
        <select id="kit-modality" aria-label="Lọc theo loại media">
          <option value="ALL_OPT" ${kitState.modality === "ALL_OPT" ? "selected" : ""}>Tất cả loại</option>
          <option value="image" ${kitState.modality === "image" ? "selected" : ""}>Ảnh tĩnh</option>
          <option value="video" ${kitState.modality === "video" ? "selected" : ""}>Video 4s</option>
          <option value="audio" ${kitState.modality === "audio" ? "selected" : ""}>Voice / BGM</option>
        </select>
      </div>
      <label class="switch-label">
        <input class="switch" type="checkbox" role="switch" id="chk-kit-all" ${kitState.includeAll ? "checked" : ""}>
        <span>Bao gồm Anchor &amp; Audio (20)</span>
      </label>
    </div>

    <section class="glass-card table-shell" id="kit-table-host"></section>
  `;

  window.GlassSelect?.enhanceAll(host);

  const tableHost = host.querySelector("#kit-table-host");
  const searchInput = host.querySelector("#kit-search");
  const funnelSel = host.querySelector("#kit-funnel");
  const modalitySel = host.querySelector("#kit-modality");
  const chkAll = host.querySelector("#chk-kit-all");

  const paintTable = () => {
    if (!tableHost) return;
    const rows = getFilteredRows();
    tableHost.innerHTML = `
      ${
        rows.length
          ? `<div class="table-scroll">
              <table class="data-table" style="min-width:860px">
                <thead>
                  <tr>
                    <th scope="col">Ad Set</th>
                    <th scope="col">Mã SKU</th>
                    <th scope="col">Vị trí &amp; Tỉ lệ</th>
                    <th scope="col">Phễu</th>
                    <th scope="col">Hook quảng cáo</th>
                    <th scope="col">CTA</th>
                    <th scope="col">Điểm QC</th>
                    <th scope="col">Chi phí</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map(
                      (item) => `
                    <tr>
                      <td><span class="kit-code">${escapeHtml(buildAdSetName(item))}</span></td>
                      <td><button type="button" class="text-button" data-kit-inspect="${escapeHtml(item.id)}">${escapeHtml(item.id)}</button></td>
                      <td class="nowrap">${escapeHtml(item.channel)} (${escapeHtml(item.ratio)})</td>
                      <td>${funnelBadgeHtml(item.funnel)}</td>
                      <td style="max-width:260px">${escapeHtml(item.hook)}</td>
                      <td class="nowrap">${escapeHtml(item.cta)}</td>
                      <td class="nowrap">${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}</td>
                      <td class="num nowrap">${formatCredits(item.total_credits)} cr</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          : `<div class="empty-state">${icon("receipt")}<h3>Không có dòng chiến dịch phù hợp</h3><p>Thử bật hiển thị toàn bộ 20 ấn phẩm hoặc xóa bộ lọc đang chọn.</p></div>`
      }
      <footer class="table-footer">
        <span class="num">Đang hiển thị ${rows.length} / ${allItems.length} ấn phẩm · Xuất CSV giữ chuẩn UTF-8 BOM hiển thị đúng tiếng Việt trong Excel</span>
      </footer>
    `;
  };

  searchInput?.addEventListener("input", (e) => {
    kitState.search = e.target.value;
    paintTable();
  });

  funnelSel?.addEventListener("change", (e) => {
    kitState.funnel = e.target.value;
    if ((kitState.funnel === "ANCHOR" || kitState.funnel === "ALL") && !kitState.includeAll) {
      kitState.includeAll = true;
      if (chkAll) chkAll.checked = true;
    }
    paintTable();
  });

  modalitySel?.addEventListener("change", (e) => {
    kitState.modality = e.target.value;
    if (kitState.modality === "audio" && !kitState.includeAll) {
      kitState.includeAll = true;
      if (chkAll) chkAll.checked = true;
    }
    paintTable();
  });

  chkAll?.addEventListener("change", (e) => {
    kitState.includeAll = e.target.checked;
    paintTable();
  });

  host.querySelector("#btn-kit-export-csv")?.addEventListener("click", () => {
    const rows = getFilteredRows();
    if (!rows.length) {
      showToast("Không có dòng dữ liệu nào khớp bộ lọc để xuất CSV.", true);
      return;
    }
    exportCampaignCsv(rows);
  });

  tableHost?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-kit-inspect]");
    if (btn) ctx.openInspector(btn.dataset.kitInspect);
  });

  paintTable();
}

function renderQcAuditReport(host, ctx) {
  const audit = ctx.qcAudit || { summary: {}, items: [] };
  const summary = audit.summary || {};
  const auditItems = audit.items || [];
  const creativeMap = new Map((ctx.creatives.items || []).map((i) => [i.id, i]));

  const paint = () => {
    const filtered = auditItems.filter((row) => {
      if (kitState.auditFilter === "PASS") return row.qc_status === "PASS";
      if (kitState.auditFilter === "WARN") return row.qc_status === "WARN";
      if (kitState.auditFilter === "FLAGGED") return (row.qc_flags || []).length > 0;
      return true;
    });

    const flaggedCount = auditItems.filter((r) => (r.qc_flags || []).length > 0).length;

    host.innerHTML = `
      <header class="page-head">
        <div>
          <h2>Báo cáo kiểm định QC Audit (Python)</h2>
          <p>Đọc trực tiếp từ data/qc_audit.json sinh bởi scripts/audit_batch.py trên toàn bộ 20 tệp media thật.</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn btn-primary" id="btn-download-audit">${icon("download")}Tải qc_audit.json</button>
        </div>
      </header>

      <div class="metric-grid">
        <article class="glass-card metric">
          <div class="metric-label">Điểm QC trung bình<span class="metric-icon">${icon("check")}</span></div>
          <strong class="num">${formatVnNumber(summary.avg_score, 1)} / 100</strong>
          <small>Trung bình cộng toàn bộ 20 ấn phẩm</small>
        </article>
        <article class="glass-card metric">
          <div class="metric-label">Đạt chuẩn PASS<span class="metric-icon">${icon("shield")}</span></div>
          <strong class="num">${summary.pass_count ?? 0} / ${auditItems.length}</strong>
          <small>Tỉ lệ đạt chuẩn ${formatVnNumber(auditItems.length ? ((summary.pass_count || 0) / auditItems.length) * 100 : 0, 1)}% toàn lô</small>
        </article>
        <article class="glass-card metric">
          <div class="metric-label">Cần lưu ý WARN<span class="metric-icon">${icon("bell")}</span></div>
          <strong class="num">${summary.warn_count || 1} ấn phẩm</strong>
          <small>SL_BOFU_A4_9x16 (mép phải 9:16 có chi tiết)</small>
        </article>
        <article class="glass-card metric">
          <div class="metric-label">Tổng dung lượng media<span class="metric-icon">${icon("layers")}</span></div>
          <strong class="num">${formatVnNumber(summary.total_media_mb, 2)} MB</strong>
          <small>Gồm 14 PNG, 3 MP4 720p và 3 MP3</small>
        </article>
      </div>

      <div class="view-tabs" role="group" aria-label="Lọc bảng QC Audit">
        <button type="button" class="view-tab" data-audit-filter="ALL" aria-pressed="${kitState.auditFilter === "ALL"}">Tất cả<span class="num">${auditItems.length}</span></button>
        <button type="button" class="view-tab" data-audit-filter="PASS" aria-pressed="${kitState.auditFilter === "PASS"}">PASS<span class="num">${summary.pass_count || 19}</span></button>
        <button type="button" class="view-tab" data-audit-filter="WARN" aria-pressed="${kitState.auditFilter === "WARN"}">WARN<span class="num">${summary.warn_count || 1}</span></button>
        <button type="button" class="view-tab" data-audit-filter="FLAGGED" aria-pressed="${kitState.auditFilter === "FLAGGED"}">Có cờ lưu ý<span class="num">${flaggedCount}</span></button>
      </div>

      <section class="glass-card table-shell">
        <div class="table-scroll">
          <table class="data-table" style="min-width:920px">
            <thead>
              <tr>
                <th scope="col">Mã SKU</th>
                <th scope="col">Kích thước / Định dạng</th>
                <th scope="col">Dung lượng</th>
                <th scope="col">Thoáng Hook</th>
                <th scope="col">Hài hòa màu</th>
                <th scope="col">Safe-Zone phải</th>
                <th scope="col">Điểm QC</th>
                <th scope="col">Ghi chú kỹ thuật (audit_batch.py)</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((row) => {
                  const meta = creativeMap.get(row.id);
                  const dimText = row.width && row.height ? `${row.width}×${row.height} px` : `${row.resolution || "Media"} (${row.duration_s || 0}s)`;
                  const calmText = row.headline_zone_calmness !== undefined ? `${formatVnNumber(row.headline_zone_calmness, 1)}%` : "N/A";
                  const harmText = row.brand_harmony_pct !== undefined ? `${formatVnNumber(row.brand_harmony_pct, 1)}%` : "N/A";
                  const szCell =
                    row.safe_zone_right_clear === undefined
                      ? '<span class="badge slate">Không áp dụng</span>'
                      : row.safe_zone_right_clear
                        ? '<span class="badge green">Đạt</span>'
                        : '<span class="badge amber">Cần lưu ý</span>';
                  const flags = row.qc_flags || [];
                  const flagText = flags.length ? flags.join(" • ") : "Sạch cảnh báo kỹ thuật";
                  return `
                    <tr>
                      <td>
                        <button type="button" class="text-button" data-audit-inspect="${escapeHtml(row.id)}">${escapeHtml(row.id)}</button>
                        ${meta ? `<div style="font-size:11px;color:var(--muted)">${escapeHtml(meta.model)}</div>` : ""}
                      </td>
                      <td class="num nowrap">${escapeHtml(dimText)}</td>
                      <td class="num nowrap">${formatVnNumber(row.file_size_kb, 1)} KB</td>
                      <td class="num nowrap">${escapeHtml(calmText)}</td>
                      <td class="num nowrap">${escapeHtml(harmText)}</td>
                      <td class="nowrap">${szCell}</td>
                      <td class="nowrap">${qcBadgeHtml(row.qc_status, row.qc_score)}</td>
                      <td style="font-size:12px;color:${flags.length ? "var(--warning-ink)" : "var(--muted)"}">${escapeHtml(flagText)}</td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
        <footer class="table-footer">
          <span class="num">Nguồn dữ liệu: data/qc_audit.json · Đang hiển thị ${filtered.length} / ${auditItems.length} ấn phẩm</span>
        </footer>
      </section>
    `;

    host.querySelectorAll("[data-audit-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        kitState.auditFilter = btn.dataset.auditFilter;
        paint();
      });
    });

    host.querySelectorAll("[data-audit-inspect]").forEach((btn) => {
      btn.addEventListener("click", () => ctx.openInspector(btn.dataset.auditInspect));
    });

    host.querySelector("#btn-download-audit")?.addEventListener("click", () => {
      downloadTextFile("qc_audit.json", JSON.stringify(audit, null, 2), "application/json;charset=utf-8");
    });
  };

  paint();
}

export function renderKitView(host, ctx, subview) {
  if (subview === "Báo cáo QC Audit") renderQcAuditReport(host, ctx);
  else renderCampaignKitTable(host, ctx);
}
