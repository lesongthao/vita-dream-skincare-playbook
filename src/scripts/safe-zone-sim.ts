/**
 * Mô phỏng vùng an toàn (Safe-Zone Simulator) đọc trực tiếp thông số pixel từ
 * `sku_truth_pack.json` cho TT 9:16, META_REELS 9:16, META_FEED 4:5 và SHOPEE_MALL 1:1.
 */

interface ChannelSpec {
  code: string;
  label: string;
  aspect_ratio: string;
  px_size: string;
  max_file_kb: number;
  policy_notes: string;
  safe_zone: {
    top_px: number;
    bottom_px: number;
    left_px: number;
    right_px: number;
    right_ui_stack_px?: number;
    right_ui_start_y_px?: number;
    product_min_coverage_pct?: number;
    background_hex?: string;
    note: string;
  };
}

interface ShadeImageSpec {
  shade_key: string;
  label: string;
  packshot: string;
  swatch: string;
}

interface ZoneElements {
  top: HTMLElement | null;
  bottom: HTMLElement | null;
  left: HTMLElement | null;
  right: HTMLElement | null;
  rightUi: HTMLElement | null;
  safeBox: HTMLElement | null;
  productBox: HTMLElement | null;
}

function parsePxSize(pxSize: string): { w: number; h: number } {
  const [wStr, hStr] = pxSize.toLowerCase().split("x");
  return { w: Number(wStr) || 1080, h: Number(hStr) || 1080 };
}

function setRect(
  el: HTMLElement | null,
  rect: { top: string; left: string; width: string; height: string; display: string },
) {
  if (!el) return;
  el.style.top = rect.top;
  el.style.left = rect.left;
  el.style.width = rect.width;
  el.style.height = rect.height;
  el.style.display = rect.display;
}

/** Tính toán và cập nhật vị trí phần trăm các lớp vùng cấm và vùng chủ thể an toàn. */
function updateZoneOverlays(zones: ZoneElements, channel: ChannelSpec, img: HTMLImageElement) {
  const { w, h } = parsePxSize(channel.px_size);
  const sz = channel.safe_zone;
  const topPct = (sz.top_px / h) * 100;
  const bottomPct = (sz.bottom_px / h) * 100;
  const leftPct = (sz.left_px / w) * 100;
  const rightPct = (sz.right_px / w) * 100;

  setRect(zones.top, { top: "0%", left: "0%", width: "100%", height: `${topPct}%`, display: sz.top_px > 0 ? "flex" : "none" });
  if (zones.top) zones.top.dataset.label = `Trên ${sz.top_px}px (${topPct.toFixed(1)}%)`;

  setRect(zones.bottom, { top: `${100 - bottomPct}%`, left: "0%", width: "100%", height: `${bottomPct}%`, display: sz.bottom_px > 0 ? "flex" : "none" });
  if (zones.bottom) zones.bottom.dataset.label = `Dưới ${sz.bottom_px}px (${bottomPct.toFixed(1)}%)`;

  const midH = `${100 - topPct - bottomPct}%`;
  setRect(zones.left, { top: `${topPct}%`, left: "0%", width: `${leftPct}%`, height: midH, display: sz.left_px > 0 ? "flex" : "none" });
  if (zones.left) {
    zones.left.dataset.label = `${sz.left_px}px`;
    zones.left.classList.toggle("sz-narrow", leftPct < 14);
  }

  setRect(zones.right, { top: `${topPct}%`, left: `${100 - rightPct}%`, width: `${rightPct}%`, height: midH, display: sz.right_px > 0 ? "flex" : "none" });
  if (zones.right) {
    zones.right.dataset.label = `${sz.right_px}px`;
    zones.right.classList.toggle("sz-narrow", rightPct < 14);
  }

  if (sz.right_ui_stack_px && sz.right_ui_start_y_px) {
    const uiW = (sz.right_ui_stack_px / w) * 100;
    const uiTop = (sz.right_ui_start_y_px / h) * 100;
    setRect(zones.rightUi, { top: `${uiTop}%`, left: `${100 - uiW}%`, width: `${uiW}%`, height: `${Math.max(0, 100 - bottomPct - uiTop)}%`, display: "flex" });
    if (zones.rightUi) zones.rightUi.dataset.label = `Nút ${sz.right_ui_stack_px}px\ny=${sz.right_ui_start_y_px}`;
  } else {
    setRect(zones.rightUi, { top: "0", left: "0", width: "0", height: "0", display: "none" });
  }

  setRect(zones.safeBox, { top: `${topPct}%`, left: `${leftPct}%`, width: `${100 - leftPct - rightPct}%`, height: midH, display: "block" });

  if (channel.code === "SHOPEE_MALL") {
    const sidePct = Math.sqrt(0.65) * 100;
    const offset = (100 - sidePct) / 2;
    setRect(zones.productBox, { top: `${offset}%`, left: `${offset}%`, width: `${sidePct}%`, height: `${sidePct}%`, display: "flex" });
    if (zones.productBox) zones.productBox.dataset.label = "Khung sản phẩm 60% đến 70% diện tích";
    img.className = "h-[78%] w-[78%] object-contain";
  } else {
    setRect(zones.productBox, { top: "0", left: "0", width: "0", height: "0", display: "none" });
    img.className = "h-full w-full object-cover";
  }
}

function updateMetaPanel(channel: ChannelSpec) {
  const sz = channel.safe_zone;
  const titleEl = document.getElementById("sz-meta-title");
  const sizeEl = document.getElementById("sz-meta-size");
  const insetsEl = document.getElementById("sz-meta-insets");
  const noteEl = document.getElementById("sz-meta-note");
  const policyEl = document.getElementById("sz-meta-policy");

  if (titleEl) titleEl.textContent = channel.label;
  if (sizeEl) sizeEl.textContent = `${channel.aspect_ratio} · ${channel.px_size} px · <= ${channel.max_file_kb} KB`;
  if (insetsEl) {
    insetsEl.textContent = sz.right_ui_stack_px
      ? `Trên ${sz.top_px}, Dưới ${sz.bottom_px}, Trái/Phải ${sz.left_px}, Cột nút phải ${sz.right_ui_stack_px} (y=${sz.right_ui_start_y_px})`
      : `Trên ${sz.top_px}, Dưới ${sz.bottom_px}, Trái ${sz.left_px}, Phải ${sz.right_px}`;
  }
  if (noteEl) noteEl.textContent = sz.note;
  if (policyEl) policyEl.textContent = channel.policy_notes;
}

function syncToggleButtons(activeChannel: string, activeKind: "packshot" | "swatch") {
  document.querySelectorAll<HTMLButtonElement>("[data-sz-channel]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.szChannel === activeChannel));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-sz-kind]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.szKind === activeKind));
  });
}

function collectZoneElements(): ZoneElements {
  return {
    top: document.getElementById("sz-zone-top"),
    bottom: document.getElementById("sz-zone-bottom"),
    left: document.getElementById("sz-zone-left"),
    right: document.getElementById("sz-zone-right"),
    rightUi: document.getElementById("sz-zone-right-ui"),
    safeBox: document.getElementById("sz-zone-safe-box"),
    productBox: document.getElementById("sz-zone-product-box"),
  };
}

/** Khởi tạo mô phỏng vùng an toàn và đồng bộ nút chuyển kênh, loại ảnh. */
function initSafeZoneSim() {
  const channelsEl = document.getElementById("sz-channels-data");
  const shadesEl = document.getElementById("sz-shades-data");
  const frame = document.getElementById("sz-canvas-frame");
  const img = document.getElementById("sz-preview-img") as HTMLImageElement | null;
  const overlayLayer = document.getElementById("sz-overlay-layer");
  const toggleOverlay = document.getElementById("sz-toggle-overlay") as HTMLInputElement | null;
  const toggleLabels = document.getElementById("sz-toggle-labels") as HTMLInputElement | null;
  const shadeSelect = document.getElementById("sz-shade-select") as HTMLSelectElement | null;

  if (!channelsEl || !shadesEl || !frame || !img || !overlayLayer) return;

  const channels = JSON.parse(channelsEl.textContent ?? "[]") as ChannelSpec[];
  const shades = JSON.parse(shadesEl.textContent ?? "[]") as ShadeImageSpec[];
  const zones = collectZoneElements();
  let activeChannelCode = channels[0]?.code ?? "TT";
  let activeKind: "packshot" | "swatch" = "packshot";

  const render = () => {
    const channel = channels.find((c) => c.code === activeChannelCode) ?? channels[0];
    const shade = shades.find((s) => s.shade_key === shadeSelect?.value) ?? shades[0];
    if (!channel || !shade) return;

    const { w, h } = parsePxSize(channel.px_size);
    frame.style.aspectRatio = `${w} / ${h}`;
    frame.style.maxWidth = w < h ? "310px" : w === h ? "380px" : "360px";
    frame.style.backgroundColor = "#FFFFFF";
    img.src = activeKind === "packshot" ? shade.packshot : shade.swatch;
    img.alt = `${shade.label} (${activeKind === "packshot" ? "Thỏi son" : "Thử màu môi"})`;

    overlayLayer.classList.toggle("hidden", !(toggleOverlay?.checked ?? true));
    overlayLayer.classList.toggle("sz-hide-labels", !(toggleLabels?.checked ?? true));

    updateZoneOverlays(zones, channel, img);
    updateMetaPanel(channel);
    syncToggleButtons(activeChannelCode, activeKind);
  };

  document.querySelectorAll<HTMLButtonElement>("[data-sz-channel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeChannelCode = btn.dataset.szChannel ?? activeChannelCode;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-sz-kind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeKind = btn.dataset.szKind === "swatch" ? "swatch" : "packshot";
      render();
    });
  });

  shadeSelect?.addEventListener("change", render);
  toggleOverlay?.addEventListener("change", render);
  toggleLabels?.addEventListener("change", render);
  render();
}

initSafeZoneSim();
