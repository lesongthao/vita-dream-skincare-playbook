/**
 * Mục 4: Khung mô phỏng bố cục hiển thị trên TikTok/Reels (9:16), Facebook (4:5) và Shopee (1:1).
 * Cân bằng chiều cao hai cột (cột trái ghim dính + thanh thông số tệp gốc & lưu ý mô phỏng, cột phải gọn 4 cột mẫu),
 * phân biệt rõ khung dựng giả lập với hiển thị thật, bỏ nhãn "Chính hãng" và số tương tác giả lập gây hiểu nhầm.
 */
import { copyToClipboard, escapeHtml, icon, pauseExternalMedia, showToast } from "./utils.js";
import { getCreativeInfo } from "./catalog.js";
import { mountVideoThumbnails } from "./video-thumbnails.js";

const PLATFORMS = [
  { id: "tiktok", label: "TikTok / Reels 9:16" },
  { id: "meta", label: "Facebook 4:5" },
  { id: "shopee", label: "Shopee 1:1" },
];

const sim = {
  platform: "tiktok",
  selected: { tiktok: "SL_VID_01_TEXTURE", meta: "SL_TOFU_A1_4x5", shopee: "SL_TOFU_A1_1x1" },
  showTikTokUi: true,
  showSafeZone: false,
  showMetaCopy: true,
  showShopeeFrame: true,
  audioId: "SL_VO_01_UGC",
  volume: 0.9,
};

function getPools(items) {
  return {
    tiktok: [
      ...items.filter((i) => i.modality === "video"),
      ...items.filter((i) => i.modality === "image" && i.ratio === "9:16"),
    ],
    meta: items.filter((i) => i.modality === "image" && i.ratio === "4:5"),
    shopee: items.filter((i) => i.modality === "image" && i.ratio === "1:1"),
    audio: items.filter((i) => i.modality === "audio" || i.modality === "music"),
  };
}

export function selectSimulatorTargetForItem(item, items) {
  const pools = getPools(items);
  if (item.modality === "audio" || item.modality === "music") {
    sim.audioId = item.id;
    sim.platform = "tiktok";
    return "tiktok";
  }
  if (item.modality === "video" || item.ratio === "9:16") {
    sim.platform = "tiktok";
    sim.selected.tiktok = item.id;
    return "tiktok";
  }
  if (item.ratio === "4:5") {
    sim.platform = "meta";
    sim.selected.meta = item.id;
    return "meta";
  }
  if (pools.shopee.some((x) => x.id === item.id)) {
    sim.platform = "shopee";
    sim.selected.shopee = item.id;
    return "shopee";
  }
  sim.platform = "tiktok";
  return "tiktok";
}

function renderTikTokStage(item, audioItem) {
  const info = getCreativeInfo(item);
  const audioTitle = audioItem ? getCreativeInfo(audioItem).title : "Chưa chọn tệp âm thanh";
  const mediaHtml =
    item.modality === "video"
      ? `<video id="sim-video" src="./${escapeHtml(item.asset_path)}" autoplay loop muted playsinline></video>`
      : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}">`;

  return `
    <div class="phone-wrap">
      <div class="phone-frame">
        ${mediaHtml}
        <div class="tt-ui-layer" id="tt-ui-layer" ${sim.showTikTokUi ? "" : "hidden"}>
          <div class="tt-top-bar">Khung mô phỏng</div>
          <div class="tt-right-rail" aria-hidden="true">
            ${icon("heart")}${icon("message")}${icon("bookmark")}${icon("share")}
          </div>
          <div class="tt-bottom-info">
            <strong>SOLA LAB</strong>
            <p class="tt-caption">${escapeHtml(info.shortTitle)}</p>
            <div class="tt-audio-ticker" id="tt-audio-ticker">${escapeHtml(audioTitle)}</div>
          </div>
        </div>

        <div class="safezone-layer" id="tt-safezone-layer" ${sim.showSafeZone ? "" : "hidden"} aria-hidden="true">
          <div class="sz-band sz-top"><span>Vùng trên 20%</span></div>
          <div class="sz-band sz-bottom"><span>Vùng dưới 25%</span></div>
          <div class="sz-band sz-right"><span>18%</span></div>
          <div class="sz-safe-frame"><span>Vùng ước lượng</span></div>
        </div>
      </div>

      ${
        item.modality === "video"
          ? `<div class="video-bar">
              <button type="button" class="btn btn-outline btn-xs" id="btn-vid-play">${icon("pause")}<span>Tạm dừng</span></button>
              <button type="button" class="btn btn-outline btn-xs" id="btn-vid-mute">${icon("volume")}<span>Bật âm gốc</span></button>
            </div>`
          : ""
      }
    </div>`;
}

function renderMetaStage(item) {
  const info = getCreativeInfo(item);
  return `
    <div class="fb-card">
      <div class="fb-head">
        <span class="fb-avatar">SL</span>
        <div>
          <strong>SOLA LAB</strong>
          <small>Bài đăng mô phỏng</small>
        </div>
      </div>
      <div class="fb-copy" id="fb-copy-block" ${sim.showMetaCopy ? "" : "hidden"}>
        <p>${escapeHtml(info.caption)}</p>
      </div>
      <div class="fb-media">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}">
      </div>
      <div class="fb-foot">
        <div>
          <small>Tiêu đề mẫu</small>
          <strong>${escapeHtml(info.shortTitle)}</strong>
        </div>
        <span class="btn btn-primary btn-xs">${escapeHtml(info.cta)}</span>
      </div>
    </div>`;
}

function renderShopeeStage(item) {
  const info = getCreativeInfo(item);
  return `
    <div class="shopee-card">
      <div class="shopee-media">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}">
        <div class="shopee-overlay" id="shopee-overlay" ${sim.showShopeeFrame ? "" : "hidden"}>
          <span class="shopee-sim-tag">Nhãn góc trái</span>
          <span class="shopee-promo-tag">Nhãn góc phải</span>
        </div>
      </div>
      <div class="shopee-body">
        <strong>SOLA LAB / Gel chống nắng giả định</strong>
        <p>${escapeHtml(info.caption)}</p>
        <div class="shopee-note">Nét đứt mô phỏng vị trí nhãn trên gian hàng.</div>
      </div>
    </div>`;
}

function renderStageFooterHtml(active, info) {
  const resText =
    active.modality === "video"
      ? `720 × 1280 px (${active.duration_s || 4} giây)`
      : `${active.qc?.width || 1024} × ${active.qc?.height || 1024} px`;
  return `
    <div class="stage-meta-bar">
      <div class="stage-meta-copy">
        <strong>${escapeHtml(info.title)}</strong>
        <span>${escapeHtml(resText)}</span>
      </div>
      <div class="stage-meta-actions">
        <button type="button" class="btn btn-outline btn-xs" id="btn-stage-inspect">${icon("expand")}<span>Xem chi tiết</span></button>
        <a class="btn btn-outline btn-xs" href="./${escapeHtml(active.asset_path)}" target="_blank" rel="noopener">${icon("external")}<span>Mở tệp gốc</span></a>
      </div>
    </div>
    <div class="sim-disclaimer">
      Giao diện và nhãn góc minh họa những vị trí có thể che nội dung.
    </div>`;
}

export function renderPreviewView(host, ctx) {
  const items = ctx.creatives.items || [];
  const pools = getPools(items);
  const pool = pools[sim.platform] || pools.tiktok;
  const active = pool.find((x) => x.id === sim.selected[sim.platform]) || pool[0];
  if (active) sim.selected[sim.platform] = active.id;
  const audioItem = pools.audio.find((a) => a.id === sim.audioId) || pools.audio[0];
  const info = getCreativeInfo(active);

  host.innerHTML = `
    <section class="page-section preview-page">
      <div class="container">
        <div class="view-header">
          <div>
            <h1>Xem thử bố cục</h1>
            <p>Vùng chừa trên khung mô phỏng chỉ là ước lượng.</p>
          </div>
          <div class="segmented-tabs" role="tablist" aria-label="Chọn khung tỷ lệ mô phỏng">
            ${PLATFORMS.map(
              (p) => `<button type="button" class="seg-tab" role="tab" aria-selected="${p.id === sim.platform}" data-platform="${p.id}">${escapeHtml(p.label)}</button>`
            ).join("")}
          </div>
        </div>

        <div class="preview-layout">
          <div class="preview-stage-col">
            <div class="preview-stage-card" id="preview-stage" tabindex="-1" aria-label="Khung xem thử">
              <div class="stage-byline" aria-live="polite">
                <strong>${escapeHtml(info.originBadge)}</strong>
                <span>${escapeHtml(active.ratio)}</span>
              </div>
              ${
                sim.platform === "tiktok"
                  ? renderTikTokStage(active, audioItem)
                  : sim.platform === "meta"
                    ? renderMetaStage(active)
                    : renderShopeeStage(active)
              }
            </div>
            ${renderStageFooterHtml(active, info)}
          </div>

          <div class="preview-sidebar">
            <div class="clean-card">
              <div class="card-top-row">
                <h3>Chọn ảnh hoặc video</h3>
                <span class="subtle-badge">${pool.length} tệp</span>
              </div>
              <div class="thumb-grid" id="sim-thumbs">
                ${pool
                  .map((it) => {
                    const t = getCreativeInfo(it);
                    const thumbMedia =
                      it.modality === "video"
                        ? `<canvas data-video-frame="./${escapeHtml(it.asset_path)}" width="180" height="320"></canvas>`
                        : `<img src="./${escapeHtml(it.asset_path)}" alt="${escapeHtml(t.title)}" loading="lazy">`;
                    return `
                      <button type="button" class="thumb-btn${it.id === active.id ? " is-active" : ""}" aria-pressed="${it.id === active.id}" data-pick-id="${escapeHtml(it.id)}">
                        <span class="thumb-frame" aria-hidden="true">${thumbMedia}</span>
                        <strong>${escapeHtml(t.shortTitle)}</strong>
                      </button>`;
                  })
                  .join("")}
              </div>
            </div>

            <div class="clean-card" id="sim-options-card">
              <h3>Hiển thị</h3>
              ${
                sim.platform === "tiktok"
                  ? `
                <label class="switch-row">
                  <span>Mô phỏng giao diện ứng dụng</span>
                  <input type="checkbox" class="ui-switch" id="sw-tt-ui" ${sim.showTikTokUi ? "checked" : ""}>
                </label>
                <label class="switch-row">
                  <span>Vùng chừa ước lượng (trên 20%, dưới 25%, phải 18%)</span>
                  <input type="checkbox" class="ui-switch" id="sw-tt-sz" ${sim.showSafeZone ? "checked" : ""}>
                </label>
                <div class="mixer-box">
                  <label for="sel-audio" class="mixer-label">Nghe thử âm thanh rời</label>
                  <select id="sel-audio" class="ui-select">
                    ${pools.audio.map((a) => `<option value="${escapeHtml(a.id)}" ${a.id === sim.audioId ? "selected" : ""}>${escapeHtml(getCreativeInfo(a).title)}</option>`).join("")}
                  </select>
                  <audio id="sim-audio" src="./${escapeHtml(audioItem?.asset_path || "")}" controls preload="metadata"></audio>
                  <p class="mixer-hint">${escapeHtml(audioItem ? getCreativeInfo(audioItem).auditNote : "")}</p>
                  <div class="mixer-actions">
                    <button type="button" class="btn btn-primary btn-xs" id="btn-sync-av">${icon("play")}<span>${active.modality === "video" ? "Phát cùng video và tắt âm gốc" : "Phát thử tệp âm thanh rời"}</span></button>
                  </div>
                </div>`
                  : sim.platform === "meta"
                    ? `
                <label class="switch-row">
                  <span>Hiện chú thích phía trên ảnh</span>
                  <input type="checkbox" class="ui-switch" id="sw-meta-copy" ${sim.showMetaCopy ? "checked" : ""}>
                </label>`
                    : `
                <label class="switch-row">
                  <span>Hiển thị 2 khung vị trí nhãn góc giả lập</span>
                  <input type="checkbox" class="ui-switch" id="sw-shopee-frame" ${sim.showShopeeFrame ? "checked" : ""}>
                </label>`
              }
            </div>

            <div class="clean-card">
              <h3>${escapeHtml(info.copyHeading)}</h3>
              <p class="hook-line">${escapeHtml(info.hook)}</p>
              <p class="body-line">${escapeHtml(info.copy)}</p>
              <p class="body-line">Nút mẫu “${escapeHtml(info.cta)}”</p>
              ${info.auditNote ? `<p class="inline-audit-line">${escapeHtml(info.auditNote)}</p>` : ""}
              <div class="section-actions card-foot-actions">
                <button type="button" class="btn btn-outline btn-sm" id="btn-sim-copy">${icon("copy")}<span>Sao chép văn bản mẫu</span></button>
                <button type="button" class="btn btn-primary btn-sm" id="btn-sim-detail">${icon("eye")}<span>Xem chi tiết</span></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  mountVideoThumbnails(host);
  wireSimulatorEvents(host, ctx, active, info, pools);
}

export function revealPreview(host, audio = false) {
  const stage = host.querySelector(audio ? "#sel-audio" : "#preview-stage");
  if (!stage) return;
  stage.focus({ preventScroll: true });
  stage.scrollIntoView({ block: "start", behavior: "instant" });
}

function wireSimulatorEvents(host, ctx, active, info, pools) {
  host.querySelectorAll("[data-platform]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pauseExternalMedia();
      sim.platform = btn.dataset.platform;
      renderPreviewView(host, ctx);
    });
  });
  host.querySelectorAll("[data-pick-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pauseExternalMedia();
      sim.selected[sim.platform] = btn.dataset.pickId;
      renderPreviewView(host, ctx);
      revealPreview(host);
    });
  });

  host.querySelector("#btn-sim-copy")?.addEventListener("click", () => {
    copyToClipboard(`Minh họa AI cho thương hiệu giả định SOLA LAB.\n\n${info.hook}\n\n${info.copy}\n\n${info.auditNote}`, "Đã sao chép văn bản mẫu và lưu ý");
  });
  host.querySelector("#btn-sim-detail")?.addEventListener("click", () => ctx.openInspector(active.id));
  host.querySelector("#btn-stage-inspect")?.addEventListener("click", () => ctx.openInspector(active.id));

  const vid = host.querySelector("#sim-video");
  const aud = host.querySelector("#sim-audio");
  const playBtn = host.querySelector("#btn-vid-play");
  const muteBtn = host.querySelector("#btn-vid-mute");

  let resumeAudio = false;
  const syncVideoBtns = () => {
    if (!vid) return;
    if (playBtn) playBtn.innerHTML = vid.paused ? `${icon("play")}<span>Phát tiếp</span>` : `${icon("pause")}<span>Tạm dừng</span>`;
    if (muteBtn) muteBtn.innerHTML = `${icon("volume")}<span>${vid.muted ? "Bật âm gốc" : "Tắt âm gốc"}</span>`;
  };

  if (vid) {
    syncVideoBtns();
    vid.addEventListener("play", syncVideoBtns);
    vid.addEventListener("pause", syncVideoBtns);
    vid.addEventListener("volumechange", syncVideoBtns);
    playBtn?.addEventListener("click", () => {
      if (vid.paused) {
        vid.play().catch(() => showToast("Không phát được video. Thử mở tệp gốc.", true));
        if (resumeAudio && vid.muted && aud) {
          aud.play().catch(() => showToast("Nhấn phát trên thanh âm thanh để nghe tiếp.", true));
        }
        resumeAudio = false;
      } else {
        resumeAudio = Boolean(aud && !aud.paused);
        vid.pause();
        aud?.pause();
      }
    });
    aud?.addEventListener("play", () => {
      resumeAudio = false;
      vid.muted = true;
    });
    aud?.addEventListener("ended", () => { resumeAudio = false; });
    muteBtn?.addEventListener("click", () => {
      resumeAudio = false;
      vid.muted = !vid.muted;
      if (!vid.muted && aud && !aud.paused) aud.pause();
      syncVideoBtns();
    });
  }

  host.querySelector("#sw-tt-ui")?.addEventListener("change", (e) => {
    sim.showTikTokUi = e.target.checked;
    const layer = host.querySelector("#tt-ui-layer");
    if (layer) layer.hidden = !sim.showTikTokUi;
  });
  host.querySelector("#sw-tt-sz")?.addEventListener("change", (e) => {
    sim.showSafeZone = e.target.checked;
    const layer = host.querySelector("#tt-safezone-layer");
    if (layer) layer.hidden = !sim.showSafeZone;
  });
  host.querySelector("#sw-meta-copy")?.addEventListener("change", (e) => {
    sim.showMetaCopy = e.target.checked;
    const el = host.querySelector("#fb-copy-block");
    if (el) el.hidden = !sim.showMetaCopy;
  });
  host.querySelector("#sw-shopee-frame")?.addEventListener("change", (e) => {
    sim.showShopeeFrame = e.target.checked;
    const el = host.querySelector("#shopee-overlay");
    if (el) el.hidden = !sim.showShopeeFrame;
  });

  host.querySelector("#sel-audio")?.addEventListener("change", (e) => {
    resumeAudio = false;
    sim.audioId = e.target.value;
    const chosen = pools.audio.find((a) => a.id === sim.audioId);
    if (aud && chosen) {
      aud.pause();
      aud.src = `./${chosen.asset_path}`;
      aud.load();
    }
    const chosenInfo = chosen ? getCreativeInfo(chosen) : null;
    const ticker = host.querySelector("#tt-audio-ticker");
    if (ticker && chosenInfo) ticker.textContent = `${chosenInfo.title}`;
    const hint = host.querySelector(".mixer-hint");
    if (hint && chosenInfo) hint.textContent = chosenInfo.auditNote;
  });

  host.querySelector("#btn-sync-av")?.addEventListener("click", () => {
    pauseExternalMedia(host.querySelector(".preview-layout"));
    if (vid) {
      vid.muted = true;
      vid.currentTime = 0;
      vid.play().catch(() => showToast("Không phát được video. Thử mở tệp gốc.", true));
      syncVideoBtns();
    }
    if (aud) {
      aud.volume = sim.volume;
      aud.currentTime = 0;
      aud.play().catch(() => showToast("Nhấn nút phát trên thanh âm thanh để nghe.", true));
    }
  });
}
