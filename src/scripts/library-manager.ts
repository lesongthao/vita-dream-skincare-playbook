/**
 * Quản lý bảng Thư viện 36 kịch bản sáng tạo: lọc theo màu, góc tiếp cận, kênh, tìm kiếm
 * tiếng Việt có dấu/không dấu, xem hộp thoại chi tiết và xuất CSV 28 cột UTF-8-SIG.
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

  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery && searchInput) {
    searchInput.value = initialQuery;
  }

  function openDetail(slot: SlotRecord) {
    if (!dialog || !detailBody || !detailTitle || !detailSubtitle) return;
    detailTitle.textContent = `${slot.shade_number_new} ${slot.shade_name} (${slot.creative_angle}, ${slot.channel})`;
    detailSubtitle.textContent = slot.asset_id;
    detailBody.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "grid gap-5 md:grid-cols-[200px_1fr]";

    const mediaCol = document.createElement("div");
    mediaCol.className = "space-y-3";
    const well = document.createElement("div");
    well.className = "sc-studio-well p-2.5";
    const img = document.createElement("img");
    img.src = slot.anchor_packshot_url;
    img.alt = `${slot.shade_name} ${slot.shade_number_new}`;
    img.className = "aspect-square w-full object-contain";
    well.append(img);

    const imgCap = document.createElement("p");
    imgCap.className = "text-muted-foreground m-0 text-xs leading-snug";
    imgCap.textContent = `Ảnh mẫu tham chiếu (${slot.sku_version}). Lô 36 kịch bản đang chờ ảnh chụp RAW chuẩn D65.`;
    mediaCol.append(well, imgCap);

    const infoCol = document.createElement("div");
    infoCol.className = "space-y-3.5";

    const addTextBlock = (label: string, text: string, isCode = false) => {
      const wrap = document.createElement("div");
      const h = document.createElement("div");
      h.className = "text-muted-foreground mb-1 text-xs font-bold";
      h.textContent = label;
      const p = document.createElement("p");
      p.className = isCode
        ? "sc-panel-inset sc-code text-foreground m-0 px-3 py-2 text-xs break-all"
        : "text-foreground m-0 text-sm leading-relaxed";
      p.textContent = text;
      wrap.append(h, p);
      infoCol.append(wrap);
    };

    addTextBlock("Câu mở đầu (hook)", slot.hook_text);
    addTextBlock("Nội dung chính", slot.primary_copy);
    addTextBlock("Nút kêu gọi hành động", slot.cta_text);
    addTextBlock("Khuyến cáo minh bạch", slot.disclaimer_text);
    addTextBlock("Chuỗi theo dõi UTM", slot.utm_campaign, true);
    addTextBlock("Đường dẫn tệp dự kiến", slot.asset_path, true);
    addTextBlock("Hồ sơ công bố mỹ phẩm VN", slot.legal_doc_ref, true);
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
      countEl.textContent = `Đang hiển thị ${filteredSlots.length} trên ${allSlots.length} kịch bản`;
    }

    if (filteredSlots.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "text-muted-foreground py-10 text-center text-sm";
      td.textContent = "Không có kịch bản nào khớp điều kiện lọc hiện tại.";
      tr.append(td);
      tbody.append(tr);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const slot of filteredSlots) {
      const tr = document.createElement("tr");

      // 1. Ảnh thu nhỏ + Mã định danh
      const tdId = document.createElement("td");
      const cellWrap = document.createElement("div");
      cellWrap.className = "flex items-center gap-3";
      const thumbWell = document.createElement("div");
      thumbWell.className = "sc-studio-well h-10 w-10 shrink-0 p-0.5";
      const thumb = document.createElement("img");
      thumb.src = slot.anchor_packshot_url;
      thumb.alt = "";
      thumb.loading = "eager";
      thumb.decoding = "async";
      thumb.className = "h-full w-full object-contain";
      thumbWell.append(thumb);

      const textWrap = document.createElement("div");
      textWrap.className = "min-w-0";
      const idDiv = document.createElement("div");
      idDiv.className = "sc-code text-foreground text-[11.5px] font-bold break-all";
      idDiv.textContent = slot.asset_id;
      const hookDiv = document.createElement("div");
      hookDiv.className = "text-muted-foreground mt-0.5 line-clamp-1 max-w-[330px] text-xs";
      hookDiv.textContent = slot.hook_text;
      textWrap.append(idDiv, hookDiv);
      cellWrap.append(thumbWell, textWrap);
      tdId.append(cellWrap);

      // 2. Màu son & tông da
      const tdShade = document.createElement("td");
      tdShade.className = "whitespace-nowrap";
      const sTop = document.createElement("div");
      sTop.className = "sc-num text-foreground text-xs font-bold";
      sTop.textContent = `${slot.shade_number_new} ${slot.shade_name}`;
      const sSub = document.createElement("div");
      sSub.className = "text-muted-foreground text-[11px]";
      sSub.textContent = `Mã cũ ${slot.shade_number_legacy}, ${slot.target_skin_tone}`;
      tdShade.append(sTop, sSub);

      // 3. Góc tiếp cận
      const tdAngle = document.createElement("td");
      tdAngle.className = "whitespace-nowrap";
      const angleTag = document.createElement("span");
      angleTag.className = "sc-tag-code";
      angleTag.textContent = slot.creative_angle;
      tdAngle.append(angleTag);

      // 4. Kênh & kích thước
      const tdCh = document.createElement("td");
      tdCh.className = "whitespace-nowrap";
      const cTop = document.createElement("div");
      cTop.className = "text-foreground text-xs font-semibold";
      cTop.textContent = slot.channel;
      const cSub = document.createElement("div");
      cSub.className = "sc-num text-muted-foreground text-[11px]";
      cSub.textContent = `${slot.aspect_ratio} (${slot.px_size})`;
      tdCh.append(cTop, cSub);

      // 5. Tiền kiểm
      const tdPre = document.createElement("td");
      tdPre.className = "whitespace-nowrap";
      const badge = document.createElement("span");
      badge.className =
        slot.pregen_policy_status === "PASS"
          ? "sc-pill sc-pill-pass font-medium"
          : "sc-pill sc-pill-warn font-medium";
      const preDot = document.createElement("span");
      preDot.className = "sc-pill-dot";
      const preTxt = document.createElement("span");
      preTxt.textContent = slot.pregen_policy_status === "PASS" ? "Đạt" : slot.pregen_policy_status;
      badge.append(preDot, preTxt);
      tdPre.append(badge);

      // 6. Delta E00
      const tdDe = document.createElement("td");
      tdDe.className = "whitespace-nowrap";
      const deStatus = document.createElement("span");
      deStatus.className = "sc-pill sc-pill-pending font-medium";
      const deDot = document.createElement("span");
      deDot.className = "sc-pill-dot";
      const deTxt = document.createElement("span");
      deTxt.textContent = slot.delta_e00 === null ? "Chờ đo D65" : String(slot.delta_e00);
      deStatus.append(deDot, deTxt);
      tdDe.append(deStatus);

      // 7. Thao tác
      const tdAct = document.createElement("td");
      tdAct.className = "text-right whitespace-nowrap";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sc-btn sc-btn-sm";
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
