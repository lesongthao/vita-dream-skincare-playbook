/**
 * Quản lý bảng Thư viện 36 slot sáng tạo: lọc theo màu, góc nội dung, kênh, tìm kiếm
 * tiếng Việt có dấu/không dấu, xem chi tiết <dialog> và xuất CSV 28 cột UTF-8-SIG.
 */

interface SlotRecord {
  asset_id: string;
  run_id: string;
  brand: string;
  line: string;
  sku_version: string;
  shade_key: string;
  shade_number_new: string;
  shade_number_legacy: string;
  shade_name: string;
  undertone: string;
  finish: string;
  target_skin_tone: string;
  channel: string;
  aspect_ratio: string;
  px_size: string;
  file_size_kb: number | null;
  creative_angle: string;
  hook_text: string;
  primary_copy: string;
  cta_text: string;
  disclaimer_included: boolean;
  ai_disclosure: boolean;
  disclaimer_text: string;
  pregen_policy_status: string;
  delta_e00: number | null;
  logo_check_status: string;
  safe_zone_status: string;
  human_qa_status: string;
  legal_doc_ref: string;
  asset_path: string;
  anchor_packshot_url: string;
  anchor_swatch_url: string;
  utm_campaign: string;
  status: string;
  notes: string;
}

function normalizeText(value: string): string {
  return value
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportCsv28Cols(rows: SlotRecord[], columns: string[]) {
  const lines: string[] = [columns.map(csvEscape).join(",")];
  for (const row of rows) {
    const rec = row as unknown as Record<string, unknown>;
    lines.push(columns.map((col) => csvEscape(rec[col])).join(","));
  }
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `romand_manifest_filtered_${rows.length}slots.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function initLibraryManager() {
  const slotsEl = document.getElementById("library-slots-data");
  const colsEl = document.getElementById("library-columns-data");
  const tbody = document.getElementById("library-table-body");
  const countEl = document.getElementById("library-result-count");
  const shadeFilter = document.getElementById("lib-filter-shade") as HTMLSelectElement | null;
  const angleFilter = document.getElementById("lib-filter-angle") as HTMLSelectElement | null;
  const channelFilter = document.getElementById("lib-filter-channel") as HTMLSelectElement | null;
  const searchInput = document.getElementById("lib-filter-search") as HTMLInputElement | null;
  const resetBtn = document.getElementById("lib-reset-btn");
  const exportBtn = document.getElementById("lib-export-csv");

  const dialog = document.getElementById("slot-detail-dialog") as HTMLDialogElement | null;
  const detailClose = document.getElementById("slot-detail-close");
  const detailBody = document.getElementById("slot-detail-body");
  const detailTitle = document.getElementById("slot-detail-title");
  const detailSubtitle = document.getElementById("slot-detail-subtitle");

  if (!slotsEl || !colsEl || !tbody) return;

  const allSlots = JSON.parse(slotsEl.textContent ?? "[]") as SlotRecord[];
  const columns = JSON.parse(colsEl.textContent ?? "[]") as string[];
  let filteredSlots: SlotRecord[] = [...allSlots];

  // Đọc ?q= từ Quick Search
  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery && searchInput) {
    searchInput.value = initialQuery;
  }

  function openDetail(slot: SlotRecord) {
    if (!dialog || !detailBody || !detailTitle || !detailSubtitle) return;
    detailTitle.textContent = `${slot.shade_number_new} ${slot.shade_name} · ${slot.creative_angle} · ${slot.channel}`;
    detailSubtitle.textContent = slot.asset_id;
    detailBody.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "grid gap-5 md:grid-cols-[180px_1fr]";

    const mediaCol = document.createElement("div");
    mediaCol.className = "space-y-3";
    const img = document.createElement("img");
    img.src = slot.anchor_packshot_url;
    img.alt = `${slot.shade_name} ${slot.shade_number_new}`;
    img.className = "border-border aspect-square w-full rounded-sm border bg-surface object-cover";
    const imgCap = document.createElement("p");
    imgCap.className = "text-muted-foreground text-[11px] leading-snug";
    imgCap.textContent = `Anchor tham chiếu (${slot.sku_version}). Chưa có ảnh render thực tế.`;
    mediaCol.append(img, imgCap);

    const infoCol = document.createElement("div");
    infoCol.className = "space-y-4";

    const addTextBlock = (label: string, text: string, mono = false) => {
      const wrap = document.createElement("div");
      const h = document.createElement("div");
      h.className = "hairline-label mb-1";
      h.textContent = label;
      const p = document.createElement("p");
      p.className = mono
        ? "bg-surface-subtle border-border rounded-sm border px-2.5 py-1.5 font-mono text-[11px] break-all"
        : "text-foreground text-sm leading-relaxed";
      p.textContent = text;
      wrap.append(h, p);
      infoCol.append(wrap);
    };

    addTextBlock("Hook text", slot.hook_text);
    addTextBlock("Primary copy", slot.primary_copy);
    addTextBlock("CTA", slot.cta_text);
    addTextBlock("Disclaimer", slot.disclaimer_text);
    addTextBlock("UTM Campaign", slot.utm_campaign, true);
    addTextBlock("Asset path dự kiến", slot.asset_path, true);
    addTextBlock("Số phiếu công bố VN", slot.legal_doc_ref, true);
    addTextBlock("Ghi chú vận hành", slot.notes);

    grid.append(mediaCol, infoCol);
    detailBody.append(grid);
    dialog.showModal();
  }

  function renderRows() {
    if (!tbody) return;
    const shade = shadeFilter?.value ?? "";
    const angle = angleFilter?.value ?? "";
    const channel = channelFilter?.value ?? "";
    const query = normalizeText(searchInput?.value ?? "");

    filteredSlots = allSlots.filter((s) => {
      if (shade && s.shade_key !== shade) return false;
      if (angle && s.creative_angle !== angle) return false;
      if (channel && s.channel !== channel) return false;
      if (query) {
        const hay = normalizeText(
          `${s.asset_id} ${s.shade_name} ${s.shade_number_new} ${s.shade_number_legacy} ${s.creative_angle} ${s.channel} ${s.hook_text} ${s.cta_text} ${s.utm_campaign}`,
        );
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    tbody.innerHTML = "";
    if (countEl) {
      countEl.textContent = `Hiển thị ${filteredSlots.length} / ${allSlots.length} slot`;
    }

    if (filteredSlots.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "text-muted-foreground py-10 text-center text-sm";
      td.textContent = "Không có slot nào khớp bộ lọc hiện tại.";
      tr.append(td);
      tbody.append(tr);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const slot of filteredSlots) {
      const tr = document.createElement("tr");
      tr.className = "hover:bg-surface-subtle/60 border-border border-b transition-colors last:border-b-0";

      // 1. Thumbnail + Asset ID
      const tdId = document.createElement("td");
      tdId.className = "px-3 py-2.5 align-top";
      const cellWrap = document.createElement("div");
      cellWrap.className = "flex items-center gap-2.5";
      const thumb = document.createElement("img");
      thumb.src = slot.anchor_packshot_url;
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.className = "border-border h-9 w-9 shrink-0 rounded-sm border bg-surface object-cover";
      const textWrap = document.createElement("div");
      textWrap.className = "min-w-0";
      const idDiv = document.createElement("div");
      idDiv.className = "text-foreground font-mono text-[11px] font-medium break-all";
      idDiv.textContent = slot.asset_id;
      const hookDiv = document.createElement("div");
      hookDiv.className = "text-muted-foreground mt-0.5 line-clamp-1 max-w-[320px] text-xs";
      hookDiv.textContent = slot.hook_text;
      textWrap.append(idDiv, hookDiv);
      cellWrap.append(thumb, textWrap);
      tdId.append(cellWrap);

      // 2. Shade
      const tdShade = document.createElement("td");
      tdShade.className = "px-3 py-2.5 align-top text-xs whitespace-nowrap";
      tdShade.innerHTML = `<div class="font-medium text-foreground">${slot.shade_number_new} ${slot.shade_name}</div><div class="text-muted-foreground font-mono text-[10px]">cũ ${slot.shade_number_legacy} · ${slot.target_skin_tone}</div>`;

      // 3. Angle
      const tdAngle = document.createElement("td");
      tdAngle.className = "px-3 py-2.5 align-top font-mono text-[11px] whitespace-nowrap";
      tdAngle.textContent = slot.creative_angle;

      // 4. Channel
      const tdCh = document.createElement("td");
      tdCh.className = "px-3 py-2.5 align-top text-xs whitespace-nowrap";
      tdCh.innerHTML = `<div class="font-medium">${slot.channel}</div><div class="text-muted-foreground font-mono text-[10px]">${slot.aspect_ratio} · ${slot.px_size}</div>`;

      // 5. Pregen
      const tdPre = document.createElement("td");
      tdPre.className = "px-3 py-2.5 align-top whitespace-nowrap";
      const badge = document.createElement("span");
      badge.className =
        slot.pregen_policy_status === "PASS"
          ? "bg-pass-bg text-pass border-pass/25 inline-block rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold"
          : "bg-warn-bg text-warn border-warn/25 inline-block rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold";
      badge.textContent = slot.pregen_policy_status;
      tdPre.append(badge);

      // 6. Delta E00
      const tdDe = document.createElement("td");
      tdDe.className = "text-muted-foreground px-3 py-2.5 align-top font-mono text-[11px] whitespace-nowrap";
      tdDe.textContent = slot.delta_e00 === null ? "PENDING" : String(slot.delta_e00);

      // 7. Action
      const tdAct = document.createElement("td");
      tdAct.className = "px-3 py-2.5 align-top text-right whitespace-nowrap";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "border-border hover:border-accent hover:text-accent rounded-sm border bg-surface px-2.5 py-1 text-xs font-medium transition-colors";
      btn.textContent = "Chi tiết";
      btn.addEventListener("click", () => openDetail(slot));
      tdAct.append(btn);

      tr.append(tdId, tdShade, tdAngle, tdCh, tdPre, tdDe, tdAct);
      frag.append(tr);
    }
    tbody.append(frag);
  }

  shadeFilter?.addEventListener("change", renderRows);
  angleFilter?.addEventListener("change", renderRows);
  channelFilter?.addEventListener("change", renderRows);
  searchInput?.addEventListener("input", renderRows);

  resetBtn?.addEventListener("click", () => {
    if (shadeFilter) shadeFilter.value = "";
    if (angleFilter) angleFilter.value = "";
    if (channelFilter) channelFilter.value = "";
    if (searchInput) searchInput.value = "";
    renderRows();
  });

  exportBtn?.addEventListener("click", () => exportCsv28Cols(filteredSlots, columns));
  detailClose?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  renderRows();
}

initLibraryManager();
