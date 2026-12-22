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

interface FilterState {
  shade: string;
  angle: string;
  channel: string;
  query: string;
}

const ANGLE_LABELS: Record<string, string> = {
  SWATCH: "Thử màu",
  TEXTURE: "Chất son",
  ROUTINE: "Ứng dụng",
  DEAL: "Ưu đãi",
};

const CHANNEL_LABELS: Record<string, string> = {
  TT: "TikTok",
  META_FEED: "Meta Feed",
  SHOPEE_MALL: "Shopee Mall",
};

const SKIN_TONE_LABELS: Record<string, string> = {
  VN_FAIR: "Da sáng",
  VN_MEDIUM: "Da trung bình",
  VN_TAN: "Da ngăm",
};

function cleanDisplayDash(text: string): string {
  return text.replace(/\s*\u2014\s*/g, ": ");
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
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function exportCsv28Cols(rows: SlotRecord[], columns: string[]) {
  const lines: string[] = [columns.map(csvEscape).join(",")];
  for (const row of rows) {
    const rec = row as unknown as Record<string, unknown>;
    lines.push(columns.map((col) => csvEscape(rec[col])).join(","));
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `romand_manifest_filtered_${rows.length}slots.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function matchesFilter(s: SlotRecord, filter: FilterState): boolean {
  if (filter.shade && s.shade_key !== filter.shade) return false;
  if (filter.angle && s.creative_angle !== filter.angle) return false;
  if (filter.channel && s.channel !== filter.channel) return false;
  if (!filter.query) return true;
  const hay = normalizeText(
    `${s.asset_id} ${s.shade_name} ${s.shade_number_new} ${s.shade_number_legacy} ${s.creative_angle} ${ANGLE_LABELS[s.creative_angle] ?? ""} ${s.channel} ${CHANNEL_LABELS[s.channel] ?? ""} ${SKIN_TONE_LABELS[s.target_skin_tone] ?? ""} ${s.hook_text} ${s.cta_text} ${s.utm_campaign}`,
  );
  return hay.includes(filter.query);
}

function makeStatusPill(toneClass: string, label: string): HTMLElement {
  const badge = document.createElement("span");
  badge.className = `sc-pill ${toneClass} font-medium whitespace-nowrap`;
  const dot = document.createElement("span");
  dot.className = "sc-pill-dot";
  const txt = document.createElement("span");
  txt.textContent = label;
  badge.append(dot, txt);
  return badge;
}

function makeTextBlock(label: string, text: string, isCode = false): HTMLElement {
  const wrap = document.createElement("div");
  const h = document.createElement("div");
  h.className = "text-muted-foreground mb-1 text-xs font-semibold";
  h.textContent = label;
  const p = document.createElement("p");
  p.className = isCode
    ? "sc-panel-inset sc-code text-foreground m-0 px-3 py-2 text-xs leading-relaxed [overflow-wrap:anywhere]"
    : "text-foreground m-0 text-sm leading-relaxed [overflow-wrap:anywhere]";
  p.textContent = text;
  wrap.append(h, p);
  return wrap;
}

function openSlotDetail(
  slot: SlotRecord,
  dialog: HTMLDialogElement,
  titleEl: HTMLElement,
  subEl: HTMLElement,
  bodyEl: HTMLElement,
) {
  const angleLabel = ANGLE_LABELS[slot.creative_angle] ?? slot.creative_angle;
  const channelLabel = CHANNEL_LABELS[slot.channel] ?? slot.channel;
  titleEl.textContent = `${slot.shade_number_new} ${slot.shade_name} (${angleLabel}, ${channelLabel})`;
  subEl.textContent = slot.asset_id;
  bodyEl.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "grid gap-5 md:grid-cols-[200px_1fr]";

  const mediaCol = document.createElement("div");
  mediaCol.className = "space-y-3";
  const well = document.createElement("div");
  well.className = "sc-studio-well p-3";
  const img = document.createElement("img");
  img.src = slot.anchor_packshot_url;
  img.alt = `${slot.shade_name} ${slot.shade_number_new}`;
  img.className = "aspect-square w-full object-contain";
  well.append(img);

  const imgCap = document.createElement("p");
  imgCap.className = "text-muted-foreground m-0 text-xs leading-relaxed";
  imgCap.textContent = `Ảnh mẫu (${slot.sku_version}). Chờ ảnh chụp RAW D65.`;
  mediaCol.append(well, imgCap);

  const infoCol = document.createElement("div");
  infoCol.className = "min-w-0 space-y-3.5";
  infoCol.append(
    makeTextBlock("Câu mở đầu (hook)", slot.hook_text),
    makeTextBlock("Nội dung chính", slot.primary_copy),
    makeTextBlock("Nút kêu gọi hành động", slot.cta_text),
    makeTextBlock("Khuyến cáo minh bạch", slot.disclaimer_text),
    makeTextBlock("Chuỗi theo dõi UTM", slot.utm_campaign, true),
    makeTextBlock("Đường dẫn tệp dự kiến", slot.asset_path, true),
    makeTextBlock("Hồ sơ công bố mỹ phẩm VN", slot.legal_doc_ref, true),
    makeTextBlock("Ghi chú vận hành", slot.notes),
  );

  grid.append(mediaCol, infoCol);
  bodyEl.append(grid);
  dialog.showModal();
}

function makeTwoLineCell(top: string, sub: string, topClass: string, subClass: string): HTMLTableCellElement {
  const td = document.createElement("td");
  td.className = "whitespace-nowrap";
  const t = document.createElement("div");
  t.className = topClass;
  t.textContent = top;
  const s = document.createElement("div");
  s.className = subClass;
  s.textContent = sub;
  td.append(t, s);
  return td;
}

function makeIdentityCell(slot: SlotRecord): HTMLTableCellElement {
  const td = document.createElement("td");
  const wrap = document.createElement("div");
  wrap.className = "flex items-start gap-3";
  const well = document.createElement("div");
  well.className = "sc-studio-well h-11 w-11 shrink-0 rounded-[12px] p-1";
  const thumb = document.createElement("img");
  thumb.src = slot.anchor_packshot_url;
  thumb.alt = "";
  thumb.loading = "eager";
  thumb.decoding = "async";
  thumb.className = "h-full w-full object-contain";
  well.append(thumb);

  const textWrap = document.createElement("div");
  textWrap.className = "min-w-0 max-w-[330px]";
  const idDiv = document.createElement("div");
  idDiv.className = "sc-num text-foreground text-xs font-semibold [overflow-wrap:anywhere]";
  idDiv.textContent = slot.asset_id;
  const hookDiv = document.createElement("div");
  hookDiv.className = "text-muted-foreground mt-0.5 text-xs leading-snug";
  hookDiv.textContent = cleanDisplayDash(slot.hook_text);
  textWrap.append(idDiv, hookDiv);
  wrap.append(well, textWrap);
  td.append(wrap);
  return td;
}

function buildSlotRow(slot: SlotRecord, onOpen: (s: SlotRecord) => void): HTMLTableRowElement {
  const tr = document.createElement("tr");
  const tdId = makeIdentityCell(slot);
  const tdShade = makeTwoLineCell(
    `${slot.shade_number_new} ${slot.shade_name}`,
    `Cũ ${slot.shade_number_legacy} · ${SKIN_TONE_LABELS[slot.target_skin_tone] ?? slot.target_skin_tone}`,
    "sc-num text-foreground text-xs font-semibold",
    "text-muted-foreground mt-0.5 text-[11.5px]",
  );

  const tdAngle = document.createElement("td");
  tdAngle.className = "whitespace-nowrap";
  const angleChip = document.createElement("span");
  angleChip.className = "sc-tag-code";
  angleChip.textContent = ANGLE_LABELS[slot.creative_angle] ?? slot.creative_angle;
  tdAngle.append(angleChip);

  const tdCh = makeTwoLineCell(
    CHANNEL_LABELS[slot.channel] ?? slot.channel,
    `${slot.aspect_ratio} (${slot.px_size})`,
    "text-foreground text-xs font-semibold",
    "sc-num text-muted-foreground mt-0.5 text-[11.5px]",
  );

  const tdPre = document.createElement("td");
  tdPre.className = "whitespace-nowrap";
  tdPre.append(
    makeStatusPill(
      slot.pregen_policy_status === "PASS" ? "sc-pill-pass" : "sc-pill-warn",
      slot.pregen_policy_status === "PASS" ? "Đạt" : slot.pregen_policy_status,
    ),
  );

  const tdDe = document.createElement("td");
  tdDe.className = "whitespace-nowrap";
  tdDe.append(
    makeStatusPill("sc-pill-pending", slot.delta_e00 === null ? "Chờ D65" : String(slot.delta_e00)),
  );

  const tdAct = document.createElement("td");
  tdAct.className = "text-right whitespace-nowrap";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sc-btn sc-btn-sm";
  btn.textContent = "Chi tiết";
  btn.addEventListener("click", () => onOpen(slot));
  tdAct.append(btn);

  tr.append(tdId, tdShade, tdAngle, tdCh, tdPre, tdDe, tdAct);
  return tr;
}

function renderTableBody(
  tbody: HTMLElement,
  rows: SlotRecord[],
  onOpen: (s: SlotRecord) => void,
) {
  tbody.innerHTML = "";
  if (rows.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "text-muted-foreground py-12 text-center text-sm";
    td.textContent = "Không có mẫu khớp bộ lọc hiện tại.";
    tr.append(td);
    tbody.append(tr);
    return;
  }
  const frag = document.createDocumentFragment();
  for (const slot of rows) frag.append(buildSlotRow(slot, onOpen));
  tbody.append(frag);
}

/** Khởi tạo bộ lọc, bảng dữ liệu, hộp thoại chi tiết và nút xuất CSV 28 cột. */
function initLibraryManager() {
  const slotsEl = document.getElementById("library-slots-data");
  const colsEl = document.getElementById("library-columns-data");
  const tbody = document.getElementById("library-table-body");
  if (!slotsEl || !colsEl || !tbody) return;

  const shadeFilter = document.getElementById("lib-filter-shade") as HTMLSelectElement | null;
  const angleFilter = document.getElementById("lib-filter-angle") as HTMLSelectElement | null;
  const channelFilter = document.getElementById("lib-filter-channel") as HTMLSelectElement | null;
  const searchInput = document.getElementById("lib-filter-search") as HTMLInputElement | null;
  const countEl = document.getElementById("library-result-count");
  const dialog = document.getElementById("slot-detail-dialog") as HTMLDialogElement | null;
  const detailTitle = document.getElementById("slot-detail-title");
  const detailSub = document.getElementById("slot-detail-subtitle");
  const detailBody = document.getElementById("slot-detail-body");

  const allSlots = JSON.parse(slotsEl.textContent ?? "[]") as SlotRecord[];
  const columns = JSON.parse(colsEl.textContent ?? "[]") as string[];
  let filteredSlots: SlotRecord[] = [...allSlots];

  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery && searchInput) searchInput.value = initialQuery;

  const onOpen = (slot: SlotRecord) => {
    if (dialog && detailTitle && detailSub && detailBody) {
      openSlotDetail(slot, dialog, detailTitle, detailSub, detailBody);
    }
  };

  const renderRows = () => {
    const filter: FilterState = {
      shade: shadeFilter?.value ?? "",
      angle: angleFilter?.value ?? "",
      channel: channelFilter?.value ?? "",
      query: normalizeText(searchInput?.value ?? ""),
    };
    filteredSlots = allSlots.filter((s) => matchesFilter(s, filter));
    if (countEl) countEl.textContent = `${filteredSlots.length} / ${allSlots.length} mẫu`;
    renderTableBody(tbody, filteredSlots, onOpen);
  };

  [shadeFilter, angleFilter, channelFilter].forEach((el) => el?.addEventListener("change", renderRows));
  searchInput?.addEventListener("input", renderRows);
  document.getElementById("lib-reset-btn")?.addEventListener("click", () => {
    [shadeFilter, angleFilter, channelFilter, searchInput].forEach((el) => { if (el) el.value = ""; });
    renderRows();
  });
  document.getElementById("lib-export-csv")?.addEventListener("click", () => exportCsv28Cols(filteredSlots, columns));
  document.getElementById("slot-detail-close")?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  renderRows();
}

initLibraryManager();
