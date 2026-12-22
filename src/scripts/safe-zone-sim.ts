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

function parsePxSize(pxSize: string): { w: number; h: number } {
  const [wStr, hStr] = pxSize.toLowerCase().split("x");
  return { w: Number(wStr) || 1080, h: Number(hStr) || 1080 };
}

function setOverlayRect(
  el: HTMLElement | null,
  styles: { top: string; left: string; width: string; height: string; display: string },
) {
  if (!el) return;
  el.style.top = styles.top;
  el.style.left = styles.left;
  el.style.width = styles.width;
  el.style.height = styles.height;
  el.style.display = styles.display;
}

function initSafeZoneSim() {
  const channelsEl = document.getElementById("sz-channels-data");
  const shadesEl = document.getElementById("sz-shades-data");
  const frame = document.getElementById("sz-canvas-frame");
  const img = document.getElementById("sz-preview-img") as HTMLImageElement | null;
  const overlayLayer = document.getElementById("sz-overlay-layer");
  const toggleOverlay = document.getElementById("sz-toggle-overlay") as HTMLInputElement | null;
  const toggleLabels = document.getElementById("sz-toggle-labels") as HTMLInputElement | null;
  const shadeSelect = document.getElementById("sz-shade-select") as HTMLSelectElement | null;

  const zoneTop = document.getElementById("sz-zone-top");
  const zoneBottom = document.getElementById("sz-zone-bottom");
  const zoneLeft = document.getElementById("sz-zone-left");
  const zoneRight = document.getElementById("sz-zone-right");
  const zoneRightUi = document.getElementById("sz-zone-right-ui");
  const zoneSafeBox = document.getElementById("sz-zone-safe-box");
  const zoneProductBox = document.getElementById("sz-zone-product-box");

  const metaTitle = document.getElementById("sz-meta-title");
  const metaSize = document.getElementById("sz-meta-size");
  const metaInsets = document.getElementById("sz-meta-insets");
  const metaNote = document.getElementById("sz-meta-note");
  const metaPolicy = document.getElementById("sz-meta-policy");

  if (!channelsEl || !shadesEl || !frame || !img || !overlayLayer) return;

  const channels = JSON.parse(channelsEl.textContent ?? "[]") as ChannelSpec[];
  const shades = JSON.parse(shadesEl.textContent ?? "[]") as ShadeImageSpec[];

  let activeChannelCode = channels[0]?.code ?? "TT";
  let activeImageKind: "packshot" | "swatch" = "packshot";

  function render() {
    const channel = channels.find((c) => c.code === activeChannelCode) ?? channels[0];
    const shade = shades.find((s) => s.shade_key === shadeSelect?.value) ?? shades[0];
    if (!channel || !shade || !frame || !img || !overlayLayer) return;

    const { w, h } = parsePxSize(channel.px_size);
    const sz = channel.safe_zone;

    // Tỉ lệ khung xem trước chuẩn trên màn hình
    frame.style.aspectRatio = `${w} / ${h}`;
    frame.style.maxWidth = w < h ? "340px" : w === h ? "420px" : "390px";
    frame.style.backgroundColor = channel.code === "SHOPEE_MALL" ? "#FFFFFF" : "#F3EEE8";

    img.src = activeImageKind === "packshot" ? shade.packshot : shade.swatch;
    img.alt = `${shade.label} (${activeImageKind === "packshot" ? "Packshot" : "Swatch"})`;

    // Quy đổi pixel -> phần trăm chính xác
    const topPct = (sz.top_px / h) * 100;
    const bottomPct = (sz.bottom_px / h) * 100;
    const leftPct = (sz.left_px / w) * 100;
    const rightPct = (sz.right_px / w) * 100;

    overlayLayer.classList.toggle("hidden", !(toggleOverlay?.checked ?? true));
    overlayLayer.classList.toggle("sz-hide-labels", !(toggleLabels?.checked ?? true));

    setOverlayRect(zoneTop, {
      top: "0%",
      left: "0%",
      width: "100%",
      height: `${topPct}%`,
      display: sz.top_px > 0 ? "flex" : "none",
    });
    if (zoneTop) zoneTop.dataset.label = `Trên ${sz.top_px}px (${topPct.toFixed(1)}%)`;

    setOverlayRect(zoneBottom, {
      top: `${100 - bottomPct}%`,
      left: "0%",
      width: "100%",
      height: `${bottomPct}%`,
      display: sz.bottom_px > 0 ? "flex" : "none",
    });
    if (zoneBottom) zoneBottom.dataset.label = `Dưới ${sz.bottom_px}px (${bottomPct.toFixed(1)}%)`;

    setOverlayRect(zoneLeft, {
      top: `${topPct}%`,
      left: "0%",
      width: `${leftPct}%`,
      height: `${100 - topPct - bottomPct}%`,
      display: sz.left_px > 0 ? "flex" : "none",
    });
    if (zoneLeft) {
      zoneLeft.dataset.label = `${sz.left_px}px`;
      zoneLeft.classList.toggle("sz-narrow", leftPct < 14);
    }

    setOverlayRect(zoneRight, {
      top: `${topPct}%`,
      left: `${100 - rightPct}%`,
      width: `${rightPct}%`,
      height: `${100 - topPct - bottomPct}%`,
      display: sz.right_px > 0 ? "flex" : "none",
    });
    if (zoneRight) {
      zoneRight.dataset.label = `${sz.right_px}px`;
      zoneRight.classList.toggle("sz-narrow", rightPct < 14);
    }

    // Cột nút tương tác TikTok bên phải (300px từ y=840px)
    if (sz.right_ui_stack_px && sz.right_ui_start_y_px) {
      const uiW = (sz.right_ui_stack_px / w) * 100;
      const uiTop = (sz.right_ui_start_y_px / h) * 100;
      const uiH = Math.max(0, 100 - bottomPct - uiTop);
      setOverlayRect(zoneRightUi, {
        top: `${uiTop}%`,
        left: `${100 - uiW}%`,
        width: `${uiW}%`,
        height: `${uiH}%`,
        display: "flex",
      });
      if (zoneRightUi) {
        zoneRightUi.dataset.label = `UI phải ${sz.right_ui_stack_px}px (y≥${sz.right_ui_start_y_px})`;
      }
    } else {
      setOverlayRect(zoneRightUi, { top: "0", left: "0", width: "0", height: "0", display: "none" });
    }

    // Khung an toàn trung tâm
    setOverlayRect(zoneSafeBox, {
      top: `${topPct}%`,
      left: `${leftPct}%`,
      width: `${100 - leftPct - rightPct}%`,
      height: `${100 - topPct - bottomPct}%`,
      display: "block",
    });

    // Khung sản phẩm 60–70% diện tích cho Shopee Mall (cạnh ≈ √0.65 ≈ 80.6%)
    if (channel.code === "SHOPEE_MALL") {
      const sidePct = Math.sqrt(0.65) * 100;
      const offset = (100 - sidePct) / 2;
      setOverlayRect(zoneProductBox, {
        top: `${offset}%`,
        left: `${offset}%`,
        width: `${sidePct}%`,
        height: `${sidePct}%`,
        display: "flex",
      });
      if (zoneProductBox) {
        zoneProductBox.dataset.label = "Khung sản phẩm 60–70% diện tích";
      }
      // Thu nhỏ ảnh trong khung để nhìn rõ nền trắng thuần #FFFFFF
      img.className = "h-[78%] w-[78%] object-contain";
    } else {
      setOverlayRect(zoneProductBox, { top: "0", left: "0", width: "0", height: "0", display: "none" });
      img.className = "h-full w-full object-cover";
    }

    if (metaTitle) metaTitle.textContent = channel.label;
    if (metaSize) metaSize.textContent = `${channel.aspect_ratio} · ${channel.px_size} px · ≤ ${channel.max_file_kb} KB`;
    if (metaInsets) {
      metaInsets.textContent = sz.right_ui_stack_px
        ? `Trên ${sz.top_px} / Dưới ${sz.bottom_px} / Trái-Phải ${sz.left_px} / Cột nút phải ${sz.right_ui_stack_px}px (từ y=${sz.right_ui_start_y_px}px)`
        : `Trên ${sz.top_px} / Dưới ${sz.bottom_px} / Trái ${sz.left_px} / Phải ${sz.right_px} px`;
    }
    if (metaNote) metaNote.textContent = sz.note;
    if (metaPolicy) metaPolicy.textContent = channel.policy_notes;

    // Cập nhật trạng thái nút chọn kênh
    document.querySelectorAll<HTMLButtonElement>("[data-sz-channel]").forEach((btn) => {
      const active = btn.dataset.szChannel === activeChannelCode;
      btn.setAttribute("aria-pressed", String(active));
      btn.className = active
        ? "border-accent bg-accent text-accent-foreground rounded-sm border px-3 py-1.5 text-xs font-medium whitespace-nowrap"
        : "border-border bg-surface text-foreground hover:border-border-strong rounded-sm border px-3 py-1.5 text-xs font-medium whitespace-nowrap";
    });

    document.querySelectorAll<HTMLButtonElement>("[data-sz-kind]").forEach((btn) => {
      const active = btn.dataset.szKind === activeImageKind;
      btn.setAttribute("aria-pressed", String(active));
      btn.className = active
        ? "border-accent bg-accent-soft text-accent rounded-sm border px-2.5 py-1 text-xs font-medium"
        : "border-border bg-surface text-muted-foreground hover:text-foreground rounded-sm border px-2.5 py-1 text-xs font-medium";
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-sz-channel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeChannelCode = btn.dataset.szChannel ?? activeChannelCode;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-sz-kind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeImageKind = btn.dataset.szKind === "swatch" ? "swatch" : "packshot";
      render();
    });
  });

  shadeSelect?.addEventListener("change", render);
  toggleOverlay?.addEventListener("change", render);
  toggleLabels?.addEventListener("change", render);
  render();
}

initSafeZoneSim();
