/**
 * Tầng 4: Trình mô phỏng quảng cáo 3 nền tảng thật (Shopee Mall 1:1, Meta Feed 4:5, TikTok/Reels 9:16 & Video 4s)
 * kèm bật/tắt lưới Safe-Zone 9:16 và Bộ ghép âm thanh Voiceover / BGM trực tiếp.
 */
import { escapeHtml, copyToClipboard, formatCredits, showToast, pauseExternalMedia } from "./utils.js";

function qcBadgeClass(status) {
  if (status === "PASS") return "badge-pass";
  if (status === "WARN") return "badge-warn";
  return "badge-fix";
}

function renderShopeeStage(item, showFlashFrame) {
  return `
    <div class="shopee-card">
      <div class="shopee-img-wrap">
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" />
        <span class="shopee-mall-tag">Shopee Mall</span>
        <span class="shopee-discount-tag">-15%</span>
        ${
          showFlashFrame
            ? `
          <div class="shopee-flash-frame">
            <div class="shopee-flash-ribbon">
              <span>FLASH SALE MÙA HÈ</span>
              <span>FREESHIP XTRA</span>
            </div>
          </div>
        `
            : ""
        }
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

function renderMetaStage(item, showHeadlineOverlay) {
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
        <img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" />
        ${
          showHeadlineOverlay
            ? `<div class="meta-headline-overlay">${escapeHtml(item.hook)}</div>`
            : ""
        }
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

function renderTikTokStage(item, { showUiOverlay, showSafeZone, selectedAudioItem }) {
  const isVideo = item.modality === "video";
  const mediaHtml = isVideo
    ? `<video id="sim-tiktok-video" class="phone-media" src="./${escapeHtml(item.asset_path)}" loop playsinline muted autoplay></video>`
    : `<img class="phone-media" src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" />`;

  const audioTicker = selectedAudioItem
    ? `Âm thanh ghép thử: ${selectedAudioItem.id} (${selectedAudioItem.model})`
    : `Nhạc gốc · SOLA LAB Invisible Air UV Gel`;

  return `
    <div class="phone-shell">
      <div class="phone-screen">
        ${mediaHtml}

        <div class="tt-ui-layer" id="sim-tt-ui-layer" ${showUiOverlay ? "" : "hidden"}>
          <div class="tt-top-bar">
            <span class="tt-top-muted">Đang follow</span>
            <span class="tt-top-active">Dành cho bạn</span>
          </div>

          <div class="tt-right-rail" aria-hidden="true">
            <div class="tt-rail-item">
              <span class="tt-rail-circle">SL</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 16.5s-6-3.8-6-8.2A3.4 3.4 0 0 1 10 6a3.4 3.4 0 0 1 6 2.3c0 4.4-6 8.2-6 8.2Z"/></svg>
              </span>
              <span>18,4K</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4.5 14.5 3.5 17l3.2-.8A6.5 6.5 0 1 0 4.5 14.5Z"/></svg>
              </span>
              <span>412</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5.5 4h9v12.5L10 13.5l-4.5 3V4Z"/></svg>
              </span>
              <span>1,9K</span>
            </div>
            <div class="tt-rail-item">
              <span class="tt-rail-circle">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 5l5 4.5-5 4.5v-3c-4 0-6.5 1.5-8 4 1-4.5 3.5-7 8-7V5Z"/></svg>
              </span>
              <span>620</span>
            </div>
          </div>

          <div class="tt-bottom-info">
            <div class="tt-shop-pill">
              <span class="tt-shop-dot"></span>
              <span>${escapeHtml(item.cta)} · 389k</span>
            </div>
            <div class="tt-handle">@solalab.official · Tài trợ</div>
            <div class="tt-caption">${escapeHtml(item.hook)}</div>
            <div class="tt-audio-ticker" id="sim-tt-audio-ticker">${escapeHtml(audioTicker)}</div>
          </div>
        </div>

        <div class="safezone-layer" id="sim-tt-safezone-layer" aria-label="Lưới vùng an toàn TikTok 9:16" ${showSafeZone ? "" : "hidden"}>
          <div class="sz-band sz-top"><span class="sz-band-pill">Top 20%</span></div>
          <div class="sz-band sz-right"><span class="sz-band-pill">18%</span></div>
          <div class="sz-band sz-bottom"><span class="sz-band-pill">Bottom 25%</span></div>
          <div class="sz-safe-frame">
            <span class="sz-safe-tag">Vùng an toàn (Safe-Zone)</span>
          </div>
        </div>
      </div>
    </div>
    ${
      isVideo
        ? `
      <div class="phone-playback-bar">
        <button type="button" class="btn btn-secondary btn-xs" id="btn-sim-play-toggle">Tạm dừng Video</button>
        <button type="button" class="btn btn-ghost btn-xs" id="btn-sim-mute-toggle">Bật âm thanh gốc video</button>
      </div>
    `
        : ""
    }
  `;
}

export function initAdSimulator(items) {
  const tabsEl = document.getElementById("sim-platform-tabs");
  const stageEl = document.getElementById("sim-stage");
  const selectorEl = document.getElementById("sim-creative-selector");
  const selectorTitle = document.getElementById("sim-selector-title");
  const selectorCount = document.getElementById("sim-selector-count");
  const overlayCard = document.getElementById("sim-overlay-card");
  const specCard = document.getElementById("sim-spec-card");
  if (!tabsEl || !stageEl || !selectorEl || !overlayCard || !specCard) return null;

  const pools = {
    shopee: items.filter((i) => i.modality === "image" && i.ratio === "1:1"),
    meta: items.filter((i) => i.modality === "image" && i.ratio === "4:5"),
    tiktok: [
      ...items.filter((i) => i.modality === "video"),
      ...items.filter((i) => i.modality === "image" && i.ratio === "9:16"),
    ],
  };

  const audioTracks = items.filter((i) => i.modality === "audio" || i.modality === "music");

  const state = {
    platform: "tiktok",
    selectedIdByPlatform: {
      shopee: pools.shopee.find((i) => i.funnel === "TOFU")?.id || pools.shopee[0]?.id,
      meta: pools.meta[0]?.id,
      tiktok: pools.tiktok[0]?.id,
    },
    shopeeFlashFrame: true,
    metaHeadlineOverlay: true,
    tiktokUiOverlay: true,
    tiktokSafeZone: true,
    selectedAudioId: audioTracks[0]?.id || "",
    audioVolume: 0.85,
  };

  const stopActiveMedia = () => {
    stageEl.querySelectorAll("video").forEach((v) => v.pause());
    overlayCard.querySelectorAll("audio").forEach((a) => a.pause());
  };

  const getCurrentItem = () => {
    const pool = pools[state.platform] || [];
    const targetId = state.selectedIdByPlatform[state.platform];
    return pool.find((i) => i.id === targetId) || pool[0];
  };

  const syncTabs = () => {
    tabsEl.querySelectorAll("[data-platform]").forEach((btn) => {
      const isActive = btn.dataset.platform === state.platform;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
  };

  const renderSelector = () => {
    const pool = pools[state.platform] || [];
    const activeItem = getCurrentItem();
    const titles = {
      shopee: "Chọn biến thể Shopee Mall (1:1)",
      meta: "Chọn biến thể Meta Feed (4:5)",
      tiktok: "Chọn biến thể TikTok / Reels (Video 4s & Ảnh 9:16)",
    };
    if (selectorTitle) selectorTitle.textContent = titles[state.platform];
    if (selectorCount) selectorCount.textContent = `${pool.length} biến thể`;

    selectorEl.innerHTML = pool
      .map((item) => {
        const isActive = activeItem && item.id === activeItem.id;
        const thumbMedia =
          item.modality === "video"
            ? `<video src="./${escapeHtml(item.asset_path)}" preload="metadata" muted playsinline></video>`
            : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(item.id)}" />`;
        return `
          <button type="button" class="sim-thumb-btn ${isActive ? "active" : ""}" data-sim-id="${escapeHtml(item.id)}">
            <div class="sim-thumb-media">
              ${thumbMedia}
            </div>
            <span class="sim-thumb-code">${escapeHtml(item.id)}</span>
            <span class="sim-thumb-sub">${item.modality === "video" ? "Video 4s" : item.ratio} · QC ${escapeHtml(item.qc?.qc_score)}</span>
          </button>
        `;
      })
      .join("");
  };

  const renderStage = () => {
    const item = getCurrentItem();
    if (!item) return;

    if (state.platform === "shopee") {
      stageEl.innerHTML = renderShopeeStage(item, state.shopeeFlashFrame);
    } else if (state.platform === "meta") {
      stageEl.innerHTML = renderMetaStage(item, state.metaHeadlineOverlay);
    } else {
      const selectedAudio = audioTracks.find((a) => a.id === state.selectedAudioId) || null;
      stageEl.innerHTML = renderTikTokStage(item, {
        showUiOverlay: state.tiktokUiOverlay,
        showSafeZone: state.tiktokSafeZone,
        selectedAudioItem: selectedAudio,
      });

      const videoEl = document.getElementById("sim-tiktok-video");
      const btnPlay = document.getElementById("btn-sim-play-toggle");
      const btnMute = document.getElementById("btn-sim-mute-toggle");

      const syncVideoButtons = () => {
        if (!videoEl) return;
        if (btnPlay) {
          btnPlay.textContent = videoEl.paused ? "Phát tiếp Video" : "Tạm dừng Video";
        }
        if (btnMute) {
          btnMute.textContent = videoEl.muted ? "Bật âm thanh gốc video" : "Tắt âm thanh gốc video";
        }
      };

      videoEl?.addEventListener("play", syncVideoButtons);
      videoEl?.addEventListener("pause", syncVideoButtons);
      videoEl?.addEventListener("volumechange", syncVideoButtons);

      btnPlay?.addEventListener("click", () => {
        if (!videoEl) return;
        if (videoEl.paused) {
          videoEl.play().catch(() => {});
        } else {
          videoEl.pause();
        }
        syncVideoButtons();
      });

      btnMute?.addEventListener("click", () => {
        if (!videoEl) return;
        videoEl.muted = !videoEl.muted;
        syncVideoButtons();
      });

      syncVideoButtons();
    }
  };

  const renderOverlayControls = () => {
    if (state.platform === "shopee") {
      overlayCard.innerHTML = `
        <h3 class="card-title" style="margin-bottom:8px">Lớp kiểm tra hiển thị Shopee</h3>
        <label class="toggle-row">
          <span>Bật khung Flash Sale &amp; Freeship Xtra (kiểm tra che nhãn)</span>
          <input type="checkbox" id="chk-shopee-flash" ${state.shopeeFlashFrame ? "checked" : ""} />
        </label>
      `;
      document.getElementById("chk-shopee-flash")?.addEventListener("change", (e) => {
        state.shopeeFlashFrame = e.target.checked;
        renderStage();
      });
      return;
    }

    if (state.platform === "meta") {
      overlayCard.innerHTML = `
        <h3 class="card-title" style="margin-bottom:8px">Lớp kiểm tra hiển thị Meta Feed</h3>
        <label class="toggle-row">
          <span>Chèn lớp dòng Hook tiếng Việt trên ảnh gốc không chữ</span>
          <input type="checkbox" id="chk-meta-headline" ${state.metaHeadlineOverlay ? "checked" : ""} />
        </label>
      `;
      document.getElementById("chk-meta-headline")?.addEventListener("change", (e) => {
        state.metaHeadlineOverlay = e.target.checked;
        renderStage();
      });
      return;
    }

    const currentItem = getCurrentItem();
    const isVideoItem = currentItem?.modality === "video";
    const selectedAudio = audioTracks.find((a) => a.id === state.selectedAudioId) || null;
    const syncLabel = isVideoItem ? "Phát đồng bộ Video + Audio" : "Phát âm thanh cùng khung 9:16";
    overlayCard.innerHTML = `
      <h3 class="card-title" style="margin-bottom:8px">Safe-Zone 9:16 &amp; Bộ ghép âm thanh</h3>
      <label class="toggle-row">
        <span>Lớp giao diện TikTok thật (Like / Comment / Shop)</span>
        <input type="checkbox" id="chk-tt-ui" ${state.tiktokUiOverlay ? "checked" : ""} />
      </label>
      <label class="toggle-row">
        <span>Lưới vùng nguy hiểm Safe-Zone (20% trên / 25% dưới / 18% phải)</span>
        <input type="checkbox" id="chk-tt-sz" ${state.tiktokSafeZone ? "checked" : ""} />
      </label>
      <div class="mixer-box">
        <label for="sel-tt-audio" class="field-label" style="margin-bottom:0">Chọn bản Voiceover / BGM ghép thử cùng khung 9:16:</label>
        <select id="sel-tt-audio" class="mixer-select">
          <option value="">Tắt lớp âm thanh bổ sung</option>
          ${audioTracks
            .map(
              (t) =>
                `<option value="${escapeHtml(t.id)}" ${t.id === state.selectedAudioId ? "selected" : ""}>${escapeHtml(t.id)} — ${escapeHtml(t.angle_label)}</option>`
            )
            .join("")}
        </select>
        ${
          selectedAudio
            ? `
          <audio id="sim-mixer-audio" class="mixer-audio-el" src="./${escapeHtml(selectedAudio.asset_path)}" controls preload="metadata"></audio>
          <div class="mixer-actions">
            <button type="button" class="btn btn-primary btn-xs" id="btn-sync-av">${escapeHtml(syncLabel)}</button>
            <label class="toggle-inline">
              <span>Âm lượng</span>
              <input type="range" id="rng-audio-vol" min="0" max="1" step="0.05" value="${state.audioVolume}" style="width:92px" />
            </label>
          </div>
          <p class="card-sub" style="margin:0"><strong>Kịch bản thoại/nhạc:</strong> ${escapeHtml(selectedAudio.primary_copy)}</p>
        `
            : `<p class="card-sub" style="margin:0">Chọn một bản Voiceover Eleven v4 hoặc nhạc nền Lyria 3 để nghe thử cùng khung dọc 9:16.</p>`
        }
      </div>
    `;

    document.getElementById("chk-tt-ui")?.addEventListener("change", (e) => {
      state.tiktokUiOverlay = e.target.checked;
      const uiLayer = document.getElementById("sim-tt-ui-layer");
      if (uiLayer) {
        uiLayer.hidden = !state.tiktokUiOverlay;
      } else {
        renderStage();
      }
    });
    document.getElementById("chk-tt-sz")?.addEventListener("change", (e) => {
      state.tiktokSafeZone = e.target.checked;
      const szLayer = document.getElementById("sim-tt-safezone-layer");
      if (szLayer) {
        szLayer.hidden = !state.tiktokSafeZone;
      } else {
        renderStage();
      }
    });
    document.getElementById("sel-tt-audio")?.addEventListener("change", (e) => {
      overlayCard.querySelectorAll("audio").forEach((a) => a.pause());
      state.selectedAudioId = e.target.value;
      const nextAudio = audioTracks.find((a) => a.id === state.selectedAudioId) || null;
      const ticker = document.getElementById("sim-tt-audio-ticker");
      if (ticker) {
        ticker.textContent = nextAudio
          ? `Âm thanh ghép thử: ${nextAudio.id} (${nextAudio.model})`
          : "Nhạc gốc · SOLA LAB Invisible Air UV Gel";
      }
      renderOverlayControls();
    });

    const audioEl = document.getElementById("sim-mixer-audio");
    if (audioEl) audioEl.volume = state.audioVolume;

    document.getElementById("rng-audio-vol")?.addEventListener("input", (e) => {
      state.audioVolume = Number(e.target.value);
      if (audioEl) audioEl.volume = state.audioVolume;
    });

    document.getElementById("btn-sync-av")?.addEventListener("click", () => {
      pauseExternalMedia(document.getElementById("simulator"));
      const videoEl = document.getElementById("sim-tiktok-video");
      if (videoEl) {
        videoEl.currentTime = 0;
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      }
      if (audioEl) {
        audioEl.currentTime = 0;
        audioEl.volume = state.audioVolume;
        audioEl.play().catch(() => {});
      }
      showToast(
        videoEl
          ? "Đang phát đồng bộ video 4s cùng lớp âm thanh đã chọn"
          : "Đang phát bản âm thanh cùng khung dọc 9:16"
      );
    });
  };

  const renderSpecCard = () => {
    const item = getCurrentItem();
    if (!item) return;
    const flags = item.qc?.qc_flags || [];

    specCard.innerHTML = `
      <div class="card-bar" style="margin-bottom:12px">
        <div>
          <h3 class="card-title">${escapeHtml(item.id)}</h3>
          <p class="card-sub">${escapeHtml(item.angle_label)}</p>
        </div>
        <span class="badge ${qcBadgeClass(item.qc?.qc_status)}">QC ${escapeHtml(item.qc?.qc_score)}/100 · ${escapeHtml(item.qc?.qc_status)}</span>
      </div>
      <dl class="spec-dl">
        <div><dt>Tầng phễu</dt><dd>${escapeHtml(item.funnel)}</dd></div>
        <div><dt>Mô hình &amp; Tỉ lệ</dt><dd>${escapeHtml(item.model)} · ${escapeHtml(item.ratio)}</dd></div>
        <div><dt>Chi phí thực đo</dt><dd class="num">${formatCredits(item.total_credits)} cr (${escapeHtml(item.latency_s)}s)</dd></div>
        <div><dt>CTA đề xuất</dt><dd>${escapeHtml(item.cta)}</dd></div>
      </dl>
      <div class="spec-copy-block">
        <strong>Ghi chú kiểm định:</strong>
        <p>${escapeHtml(item.note)}</p>
        ${flags.length ? `<ul class="flag-list">${flags.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>` : ""}
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-ghost btn-xs" id="btn-sim-copy-brief">Sao chép Hook + Copy</button>
      </div>
    `;

    document.getElementById("btn-sim-copy-brief")?.addEventListener("click", () => {
      const bundle = `[${item.id}] Hook: ${item.hook}\nPrimary Copy: ${item.primary_copy}\nCTA: ${item.cta}`;
      copyToClipboard(bundle, `Đã sao chép nội dung quảng cáo ${item.id}`);
    });
  };

  const paintAll = () => {
    syncTabs();
    renderSelector();
    renderStage();
    renderOverlayControls();
    renderSpecCard();
  };

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-platform]");
    if (!btn) return;
    stopActiveMedia();
    state.platform = btn.dataset.platform;
    paintAll();
  });

  selectorEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sim-id]");
    if (!btn) return;
    stopActiveMedia();
    state.selectedIdByPlatform[state.platform] = btn.dataset.simId;
    paintAll();
  });

  const openItemInSimulator = (item) => {
    stopActiveMedia();
    if (item.modality === "audio" || item.modality === "music") {
      state.platform = "tiktok";
      state.selectedAudioId = item.id;
    } else if (item.modality === "video" || item.ratio === "9:16") {
      state.platform = "tiktok";
      state.selectedIdByPlatform.tiktok = item.id;
    } else if (item.ratio === "4:5") {
      state.platform = "meta";
      state.selectedIdByPlatform.meta = item.id;
    } else {
      state.platform = "shopee";
      if (pools.shopee.some((p) => p.id === item.id)) {
        state.selectedIdByPlatform.shopee = item.id;
      }
    }
    paintAll();
    document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth" });
  };

  paintAll();
  return { openItemInSimulator };
}
