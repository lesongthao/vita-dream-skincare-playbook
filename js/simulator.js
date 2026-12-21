/**
 * Dock 3: Trình mô phỏng quảng cáo 3 nền tảng thật (TikTok/Reels 9:16 & Video 4s, Meta Feed 4:5, Shopee Mall 1:1)
 * với công tắc UI / Safe-Zone không tải lại video, nút Play/Mute đồng bộ và Bộ ghép âm thanh Voiceover / BGM.
 */
import {
  escapeHtml,
  icon,
  formatCredits,
  qcBadgeHtml,
  copyToClipboard,
  showToast,
  pauseExternalMedia,
} from "./utils.js";

const PLATFORM_SUBVIEWS = {
  tiktok: "TikTok / Reels (9:16 & Video 4s)",
  meta: "Meta Feed (4:5)",
  shopee: "Shopee Mall (1:1)",
};

const simState = {
  selectedIdByPlatform: {
    shopee: "SL_TOFU_A1_1x1",
    meta: "SL_TOFU_A1_4x5",
    tiktok: "SL_VID_01_TEXTURE",
  },
  shopeeFlashFrame: true,
  metaHeadlineOverlay: true,
  tiktokUiOverlay: true,
  tiktokSafeZone: true,
  selectedAudioId: "SL_VO_01_UGC",
  audioVolume: 0.85,
};

function getPools(items) {
  return {
    shopee: items.filter((i) => i.modality === "image" && i.ratio === "1:1"),
    meta: items.filter((i) => i.modality === "image" && i.ratio === "4:5"),
    tiktok: [
      ...items.filter((i) => i.modality === "video"),
      ...items.filter((i) => i.modality === "image" && i.ratio === "9:16"),
    ],
  };
}

export function selectSimulatorTargetForItem(item, items) {
  const pools = getPools(items);
  if (item.modality === "audio" || item.modality === "music") {
    simState.selectedAudioId = item.id;
    return PLATFORM_SUBVIEWS.tiktok;
  }
  if (item.modality === "video" || item.ratio === "9:16") {
    if (pools.tiktok.some((p) => p.id === item.id)) simState.selectedIdByPlatform.tiktok = item.id;
    return PLATFORM_SUBVIEWS.tiktok;
  }
  if (item.ratio === "4:5") {
    if (pools.meta.some((p) => p.id === item.id)) simState.selectedIdByPlatform.meta = item.id;
    return PLATFORM_SUBVIEWS.meta;
  }
  if (pools.shopee.some((p) => p.id === item.id)) simState.selectedIdByPlatform.shopee = item.id;
  return PLATFORM_SUBVIEWS.shopee;
}

function renderShopeeStage(item) {
  return `
    <div class="shopee-card">
      <div class="shopee-img-wrap">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}">
        <span class="shopee-mall-tag">Shopee Mall</span>
        <span class="shopee-discount-tag">-15%</span>
        <div class="shopee-flash-frame" id="sim-shopee-flash-layer" ${simState.shopeeFlashFrame ? "" : "hidden"}>
          <div class="shopee-flash-ribbon">
            <span>Flash Sale mùa hè</span>
            <span>Freeship Xtra</span>
          </div>
        </div>
      </div>
      <div class="shopee-body">
        <h4 class="shopee-title">[Chính Hãng] Gel Chống Nắng Trong Suốt SOLA LAB Invisible Air UV Gel SPF50+ PA++++ 50ml</h4>
        <div class="shopee-badges">
          <span class="shopee-chip-red">Giảm 25k</span>
          <span class="shopee-chip-aqua">Freeship Xtra</span>
          <span class="shopee-chip-aqua">Trả hàng 15 ngày</span>
        </div>
        <div class="shopee-price-row">
          <div>
            <span class="shopee-price num">389.000đ</span>
            <span class="shopee-old-price num">460.000đ</span>
          </div>
          <span class="shopee-sold num">4,9/5 · Đã bán 2,4k</span>
        </div>
        <div class="shopee-hook-note">
          <strong>Thông điệp thẻ:</strong> ${escapeHtml(item.hook)}
        </div>
      </div>
    </div>
  `;
}

function renderMetaStage(item) {
  return `
    <div class="meta-card">
      <div class="meta-head">
        <div class="meta-avatar">SL</div>
        <div>
          <div class="meta-page-name">SOLA LAB Vietnam</div>
          <div class="meta-sponsored">Được tài trợ · Meta Feed 4:5</div>
        </div>
      </div>
      <p class="meta-copy">${escapeHtml(item.primary_copy)}</p>
      <div class="meta-media">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}">
        <div class="meta-headline-overlay" id="sim-meta-headline-layer" ${simState.metaHeadlineOverlay ? "" : "hidden"}>
          ${escapeHtml(item.hook)}
        </div>
      </div>
      <div class="meta-cta-bar">
        <div>
          <div class="meta-domain">solalab.vn</div>
          <div class="meta-cta-hook">${escapeHtml(item.hook)}</div>
        </div>
        <span class="meta-cta-btn">${escapeHtml(item.cta)}</span>
      </div>
      <div class="meta-actions">
        <span>Thích</span>
        <span>Bình luận</span>
        <span>Chia sẻ</span>
      </div>
    </div>
  `;
}

function renderTikTokStage(item, selectedAudio) {
  const isVideo = item.modality === "video";
  const mediaHtml = isVideo
    ? `<video id="sim-tiktok-video" class="phone-media" src="./${escapeHtml(item.asset_path)}" loop playsinline muted autoplay></video>`
    : `<img class="phone-media" src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}">`;
  const audioTicker = selectedAudio
    ? `Âm thanh ghép thử: ${selectedAudio.id} (${selectedAudio.model})`
    : "Nhạc gốc · SOLA LAB Invisible Air UV Gel";

  return `
    <div class="phone-shell">
      <div class="phone-screen">
        ${mediaHtml}
        <div class="tt-ui-layer" id="sim-tt-ui-layer" ${simState.tiktokUiOverlay ? "" : "hidden"}>
          <div class="tt-top-bar">
            <span class="tt-top-muted">Đang follow</span>
            <span class="tt-top-active">Dành cho bạn</span>
          </div>
          <div class="tt-right-rail" aria-hidden="true">
            <div class="tt-rail-item"><span class="tt-rail-circle">SL</span></div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 16.5s-6-3.8-6-8.2A3.4 3.4 0 0 1 10 6a3.4 3.4 0 0 1 6 2.3c0 4.4-6 8.2-6 8.2Z"/></svg>
              </span>
              <span>18,4K</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4.5 14.5 3.5 17l3.2-.8A6.5 6.5 0 1 0 4.5 14.5Z"/></svg>
              </span>
              <span>412</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5.5 4h9v12.5L10 13.5l-4.5 3V4Z"/></svg>
              </span>
              <span>1,9K</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5l5 4.5-5 4.5v-3c-4 0-6.5 1.5-8 4 1-4.5 3.5-7 8-7V5Z"/></svg>
              </span>
              <span>620</span>
            </div>
          </div>
          <div class="tt-bottom-info">
            <div class="tt-shop-pill">${escapeHtml(item.cta)} · 389k</div>
            <div class="tt-handle">@solalab.official · Tài trợ</div>
            <div class="tt-caption">${escapeHtml(item.hook)}</div>
            <div class="tt-audio-ticker" id="sim-tt-audio-ticker">${escapeHtml(audioTicker)}</div>
          </div>
        </div>
        <div class="safezone-layer" id="sim-tt-safezone-layer" aria-label="Lưới vùng an toàn TikTok 9:16" ${simState.tiktokSafeZone ? "" : "hidden"}>
          <div class="sz-band sz-top"><span class="sz-band-pill">Top 20%</span></div>
          <div class="sz-band sz-right"><span class="sz-band-pill">18%</span></div>
          <div class="sz-band sz-bottom"><span class="sz-band-pill">Bottom 25%</span></div>
          <div class="sz-safe-frame"><span class="sz-safe-tag">Vùng an toàn</span></div>
        </div>
      </div>
    </div>
    ${
      isVideo
        ? `<div class="phone-playback-bar">
            <button type="button" class="btn btn-sm" id="btn-sim-play-toggle">${icon("pause")}<span>Tạm dừng Video</span></button>
            <button type="button" class="btn btn-sm" id="btn-sim-mute-toggle">${icon("volume")}<span>Bật âm thanh gốc</span></button>
          </div>`
        : ""
    }
  `;
}

function resolvePlatform(subview) {
  if (subview === PLATFORM_SUBVIEWS.meta) return "meta";
  if (subview === PLATFORM_SUBVIEWS.shopee) return "shopee";
  return "tiktok";
}

export function renderSimulatorView(host, ctx, subview) {
  const items = ctx.creatives.items || [];
  const pools = getPools(items);
  const audioTracks = items.filter((i) => i.modality === "audio" || i.modality === "music");
  const platform = resolvePlatform(subview);
  const pool = pools[platform] || [];

  const getCurrentItem = () => {
    const id = simState.selectedIdByPlatform[platform];
    return pool.find((i) => i.id === id) || pool[0];
  };

  const renderOverlayPanel = (container, item) => {
    if (platform === "shopee") {
      container.innerHTML = `
        <header class="panel-heading"><div><h3>Lớp kiểm tra Shopee Mall</h3><p>Xác minh khung khuyến mãi không che chữ nhãn SOLA LAB.</p></div></header>
        <label class="toggle-row">
          <span>Bật khung Flash Sale và Freeship Xtra</span>
          <input class="switch" type="checkbox" role="switch" id="chk-shopee-flash" ${simState.shopeeFlashFrame ? "checked" : ""}>
        </label>
      `;
      container.querySelector("#chk-shopee-flash")?.addEventListener("change", (e) => {
        simState.shopeeFlashFrame = e.target.checked;
        const layer = document.getElementById("sim-shopee-flash-layer");
        if (layer) layer.hidden = !simState.shopeeFlashFrame;
      });
      return;
    }

    if (platform === "meta") {
      container.innerHTML = `
        <header class="panel-heading"><div><h3>Lớp kiểm tra Meta Feed</h3><p>Kiểm thử độ tương phản khi chèn dòng Hook tiếng Việt lên ảnh gốc.</p></div></header>
        <label class="toggle-row">
          <span>Hiển thị dòng Hook tiếng Việt trên ảnh gốc không chữ</span>
          <input class="switch" type="checkbox" role="switch" id="chk-meta-headline" ${simState.metaHeadlineOverlay ? "checked" : ""}>
        </label>
      `;
      container.querySelector("#chk-meta-headline")?.addEventListener("change", (e) => {
        simState.metaHeadlineOverlay = e.target.checked;
        const layer = document.getElementById("sim-meta-headline-layer");
        if (layer) layer.hidden = !simState.metaHeadlineOverlay;
      });
      return;
    }

    const selectedAudio = audioTracks.find((a) => a.id === simState.selectedAudioId) || null;
    const syncLabel = item.modality === "video" ? "Phát đồng bộ Video + Audio" : "Phát âm thanh cùng khung 9:16";
    container.innerHTML = `
      <header class="panel-heading"><div><h3>Safe-Zone 9:16 và Bộ ghép âm thanh</h3><p>Bật tắt trực tiếp không làm tải lại luồng phát video.</p></div></header>
      <label class="toggle-row">
        <span>Lớp giao diện TikTok thật (Like, Bình luận, Giỏ hàng)</span>
        <input class="switch" type="checkbox" role="switch" id="chk-tt-ui" ${simState.tiktokUiOverlay ? "checked" : ""}>
      </label>
      <label class="toggle-row">
        <span>Lưới Safe-Zone 9:16 (20% trên, 25% dưới, 18% phải)</span>
        <input class="switch" type="checkbox" role="switch" id="chk-tt-sz" ${simState.tiktokSafeZone ? "checked" : ""}>
      </label>
      <div class="mixer-box">
        <div class="select-field">
          <label for="sel-tt-audio">Audio:</label>
          <select id="sel-tt-audio" aria-label="Chọn bản Voiceover hoặc BGM">
            <option value="">Tắt lớp âm thanh bổ sung</option>
            ${audioTracks
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.id)}" ${t.id === simState.selectedAudioId ? "selected" : ""}>${escapeHtml(t.id)} (${escapeHtml(t.model)})</option>`
              )
              .join("")}
          </select>
        </div>
        ${
          selectedAudio
            ? `
          <audio id="sim-mixer-audio" class="mixer-audio-el" src="./${escapeHtml(selectedAudio.asset_path)}" controls preload="metadata"></audio>
          <div class="mixer-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-sync-av">${icon("play")}${escapeHtml(syncLabel)}</button>
            <label class="mixer-vol-label">
              <span>Âm lượng</span>
              <input type="range" id="rng-audio-vol" min="0" max="1" step="0.05" value="${simState.audioVolume}" style="width:94px">
            </label>
          </div>
          <p style="margin:0;font-size:12px;color:var(--muted);line-height:1.5"><strong>Kịch bản:</strong> ${escapeHtml(selectedAudio.primary_copy)}</p>
        `
            : `<p style="margin:0;font-size:12px;color:var(--muted)">Chọn bản Voiceover Eleven v4 hoặc nhạc nền Lyria 3 để nghe thử cùng khung dọc 9:16.</p>`
        }
      </div>
    `;

    window.GlassSelect?.enhanceAll(container);

    container.querySelector("#chk-tt-ui")?.addEventListener("change", (e) => {
      simState.tiktokUiOverlay = e.target.checked;
      const layer = document.getElementById("sim-tt-ui-layer");
      if (layer) layer.hidden = !simState.tiktokUiOverlay;
    });

    container.querySelector("#chk-tt-sz")?.addEventListener("change", (e) => {
      simState.tiktokSafeZone = e.target.checked;
      const layer = document.getElementById("sim-tt-safezone-layer");
      if (layer) layer.hidden = !simState.tiktokSafeZone;
    });

    container.querySelector("#sel-tt-audio")?.addEventListener("change", (e) => {
      container.querySelectorAll("audio").forEach((a) => a.pause());
      simState.selectedAudioId = e.target.value;
      const nextAudio = audioTracks.find((a) => a.id === simState.selectedAudioId) || null;
      const ticker = document.getElementById("sim-tt-audio-ticker");
      if (ticker) {
        ticker.textContent = nextAudio
          ? `Âm thanh ghép thử: ${nextAudio.id} (${nextAudio.model})`
          : "Nhạc gốc · SOLA LAB Invisible Air UV Gel";
      }
      renderOverlayPanel(container, item);
    });

    const audioEl = container.querySelector("#sim-mixer-audio");
    if (audioEl) {
      audioEl.volume = simState.audioVolume;
      audioEl.addEventListener("play", () => {
        const videoEl = document.getElementById("sim-tiktok-video");
        if (videoEl && !videoEl.muted) videoEl.muted = true;
      });
    }

    container.querySelector("#rng-audio-vol")?.addEventListener("input", (e) => {
      simState.audioVolume = Number(e.target.value);
      if (audioEl) audioEl.volume = simState.audioVolume;
    });

    container.querySelector("#btn-sync-av")?.addEventListener("click", () => {
      pauseExternalMedia(host);
      const videoEl = document.getElementById("sim-tiktok-video");
      if (videoEl) {
        videoEl.dataset.syncedAudio = "true";
        videoEl.currentTime = 0;
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      }
      if (audioEl) {
        audioEl.currentTime = 0;
        audioEl.volume = simState.audioVolume;
        audioEl.play().catch(() => {});
      }
      showToast(videoEl ? "Đang phát đồng bộ video 4s cùng bản âm thanh đã chọn" : "Đang phát âm thanh cùng khung dọc 9:16");
    });
  };

  const paintAll = () => {
    pauseExternalMedia();
    const item = getCurrentItem();
    if (!item) return;
    const selectedAudio = audioTracks.find((a) => a.id === simState.selectedAudioId) || null;
    const flags = item.qc?.qc_flags || [];

    const stageMarkup =
      platform === "shopee"
        ? renderShopeeStage(item)
        : platform === "meta"
          ? renderMetaStage(item)
          : renderTikTokStage(item, selectedAudio);

    host.innerHTML = `
      <header class="page-head">
        <div>
          <h2>${escapeHtml(PLATFORM_SUBVIEWS[platform])}</h2>
          <p>Xem trước ấn phẩm thật đúng bối cảnh hiển thị của người dùng cuối trước khi nạp Ads Manager.</p>
        </div>
        <div class="head-actions">
          <button type="button" class="btn" id="btn-sim-open-inspector">${icon("eye")}Kiểm định ${escapeHtml(item.id)}</button>
        </div>
      </header>

      <div class="sim-layout">
        <section class="glass-card sim-stage-card" id="sim-stage-host">
          ${stageMarkup}
        </section>

        <div class="sim-controls-col">
          <section class="glass-card">
            <header class="panel-heading">
              <div>
                <h3>Chọn biến thể hiển thị</h3>
                <p><strong class="num">${pool.length}</strong> ấn phẩm tương thích khung hình hiện tại.</p>
              </div>
            </header>
            <div class="sim-thumb-grid" id="sim-selector-grid">
              ${pool
                .map((p) => {
                  const active = p.id === item.id;
                  const media =
                    p.modality === "video"
                      ? `<video src="./${escapeHtml(p.asset_path)}" preload="metadata" muted playsinline></video>`
                      : `<img src="./${escapeHtml(p.asset_path)}" alt="${escapeHtml(p.id)}" loading="lazy">`;
                  return `
                    <button type="button" class="sim-thumb-btn" data-sim-pick="${escapeHtml(p.id)}" aria-pressed="${active}">
                      <span class="sim-thumb-media">${media}</span>
                      <span class="sim-thumb-code">${escapeHtml(p.id)}</span>
                      <span class="sim-thumb-sub num">${p.modality === "video" ? "Video 4s" : p.ratio} · QC ${escapeHtml(p.qc?.qc_score)}</span>
                    </button>`;
                })
                .join("")}
            </div>
          </section>

          <section class="glass-card" id="sim-overlay-panel"></section>

          <section class="glass-card">
            <header class="panel-heading">
              <div>
                <h3>${escapeHtml(item.id)}</h3>
                <p>${escapeHtml(item.angle_label)}</p>
              </div>
              ${qcBadgeHtml(item.qc?.qc_status, item.qc?.qc_score)}
            </header>
            <dl class="detail-facts-grid">
              <div class="detail-fact"><dt>Tầng phễu</dt><dd>${escapeHtml(item.funnel)}</dd></div>
              <div class="detail-fact"><dt>Mô hình / Tỉ lệ</dt><dd>${escapeHtml(item.model)} (${escapeHtml(item.ratio)})</dd></div>
              <div class="detail-fact"><dt>Chi phí thực đo</dt><dd class="num">${formatCredits(item.total_credits)} cr (${escapeHtml(item.latency_s)}s)</dd></div>
              <div class="detail-fact"><dt>CTA đề xuất</dt><dd>${escapeHtml(item.cta)}</dd></div>
            </dl>
            <p style="margin:11px 0 0;font-size:12.5px;color:var(--muted)"><strong>Ghi chú:</strong> ${escapeHtml(item.note)}</p>
            ${flags.length ? `<ul class="flag-list">${flags.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>` : ""}
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm" id="btn-sim-copy-copy">${icon("copy")}Sao chép Hook và Copy</button>
            </div>
          </section>
        </div>
      </div>
    `;

    const overlayPanel = host.querySelector("#sim-overlay-panel");
    if (overlayPanel) renderOverlayPanel(overlayPanel, item);

    // Đồng bộ nút phát / tắt tiếng với trạng thái thực của phần tử video
    const videoEl = host.querySelector("#sim-tiktok-video");
    const btnPlay = host.querySelector("#btn-sim-play-toggle");
    const btnMute = host.querySelector("#btn-sim-mute-toggle");
    const syncVideoBtns = () => {
      if (!videoEl) return;
      if (btnPlay) {
        btnPlay.innerHTML = `${icon(videoEl.paused ? "play" : "pause")}<span>${videoEl.paused ? "Phát tiếp Video" : "Tạm dừng Video"}</span>`;
      }
      if (btnMute) {
        btnMute.innerHTML = `${icon("volume")}<span>${videoEl.muted ? "Bật âm thanh gốc" : "Tắt âm thanh gốc"}</span>`;
      }
    };
    videoEl?.addEventListener("play", syncVideoBtns);
    videoEl?.addEventListener("pause", syncVideoBtns);
    videoEl?.addEventListener("volumechange", syncVideoBtns);
    btnPlay?.addEventListener("click", () => {
      if (!videoEl) return;
      const mixerAudio = host.querySelector("#sim-mixer-audio");
      if (videoEl.paused) {
        videoEl.play().catch(() => {});
        if (videoEl.dataset.syncedAudio === "true" && mixerAudio && mixerAudio.paused && !mixerAudio.ended) {
          mixerAudio.play().catch(() => {});
        }
      } else {
        videoEl.pause();
        if (mixerAudio && !mixerAudio.paused) mixerAudio.pause();
      }
      syncVideoBtns();
    });
    btnMute?.addEventListener("click", () => {
      if (!videoEl) return;
      videoEl.muted = !videoEl.muted;
      if (!videoEl.muted) {
        delete videoEl.dataset.syncedAudio;
        const mixerAudio = host.querySelector("#sim-mixer-audio");
        if (mixerAudio && !mixerAudio.paused) mixerAudio.pause();
      }
      syncVideoBtns();
    });
    syncVideoBtns();

    host.querySelectorAll("[data-sim-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (simState.selectedIdByPlatform[platform] === btn.dataset.simPick) return;
        simState.selectedIdByPlatform[platform] = btn.dataset.simPick;
        paintAll();
      });
    });

    host.querySelector("#btn-sim-open-inspector")?.addEventListener("click", () => {
      ctx.openInspector(item.id);
    });

    host.querySelector("#btn-sim-copy-copy")?.addEventListener("click", () => {
      copyToClipboard(
        `[${item.id}] Hook: ${item.hook}\nPrimary Copy: ${item.primary_copy}\nCTA: ${item.cta}`,
        `Đã sao chép nội dung quảng cáo ${item.id}`
      );
    });
  };

  paintAll();
}
