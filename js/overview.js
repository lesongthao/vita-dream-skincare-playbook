/**
 * Mục 1: Tổng quan bài tập ngày 1 hướng A (thương hiệu giả định SOLA LAB trên Vita Dream).
 * Trưng bày nổi bật ảnh mẫu chai và sản phẩm ở đầu trang, ghi rõ 20 sản phẩm cộng 1 sơ đồ quy trình,
 * phân biệt rõ ảnh tham chiếu AI và biến thể quảng cáo AI với nhãn tương phản cao không che sản phẩm.
 */
import { escapeHtml, icon } from "./utils.js";
import { getCreativeInfo } from "./catalog.js";

const FEATURED_IDS = [
  "ANCHOR_01",
  "ANCHOR_02",
  "SL_TOFU_A1_1x1",
  "SL_BOFU_A4_1x1",
  "SL_MOFU_A2_4x5",
  "SL_MOFU_A3_4x5",
  "SL_BOFU_A4_4x5",
  "SL_VID_01_TEXTURE",
];

function renderFeaturedCard(item) {
  const info = getCreativeInfo(item);
  const mediaHtml =
    item.modality === "video"
      ? `<video src="./${escapeHtml(item.asset_path)}#t=0.1" muted loop playsinline preload="metadata"></video>`
      : `<img src="./${escapeHtml(item.asset_path)}" alt="${escapeHtml(info.title)}" loading="lazy">`;

  return `
    <article class="gallery-card" data-open-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="Xem ${escapeHtml(info.title)}, ${escapeHtml(info.originBadge)}, ${escapeHtml(info.cornerTag)}">
      <div class="gallery-frame">
        <div class="gallery-media" data-ratio="${escapeHtml(item.ratio)}">
          ${mediaHtml}
        </div>
      </div>
      <div class="gallery-meta">
        <div class="media-line"><span>${escapeHtml(info.originBadge)}</span><span>${escapeHtml(info.cornerTag)}</span></div>
        <h3>${escapeHtml(info.title)}</h3>
      </div>
    </article>`;
}

function renderHeroSection() {
  return `
    <section class="hero-band">
      <div class="container hero-grid">
        <div class="hero-text">
          <p class="kicker">Vita Dream / Ngày 1 / Phương án A</p>
          <h1 class="hero-heading">Invisible Air <em>UV Gel</em></h1>
          <p class="hero-lead">Bốn ý tưởng quảng cáo mùa hè cho dòng kem chống nắng giả định của SOLA LAB.</p>
          <p class="hero-inventory">14 ảnh, 3 video và 3 tệp âm thanh</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" data-go-view="creatives">Xem 20 sản phẩm ${icon("arrowRight")}</button>
            <button type="button" class="text-link-btn" data-go-view="playbook">Đọc quy trình</button>
          </div>
          <p class="hero-disclosure">Chỉ số trên nhãn và công dụng trong lời quảng cáo chưa được kiểm chứng.</p>
        </div>
        <figure class="hero-collage">
          ${heroPhoto("SL_TOFU_A1_4x5", "Nắng trên mặt nước", "4:5")}
          ${heroPhoto("SL_MOFU_A2_9x16", "Kết cấu gel", "9:16")}
          <figcaption>Toàn bộ ảnh, video và âm thanh đều do AI tạo.</figcaption>
        </figure>
      </div>
    </section>`;
}

function heroPhoto(id, title, ratio) {
  return `<button type="button" class="collage-tile" data-open-id="${id}">
    <img src="./assets/${id}.png" alt="${title}">
    <span class="media-line"><span>${title}</span><span>${ratio}</span></span>
  </button>`;
}

export function renderOverviewView(host, ctx) {
  const items = ctx.creatives.items || [];
  const featured = FEATURED_IDS.map((id) => items.find((x) => x.id === id)).filter(Boolean);

  host.innerHTML = `
    ${renderHeroSection()}

    <section class="page-section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Từ ảnh mẫu đến quảng cáo</h2>
            <p>Chọn ảnh hoặc video để xem bản gốc và lời quảng cáo mẫu.</p>
          </div>
          <button type="button" class="text-link-btn" data-go-view="creatives">
            <span>Xem tất cả</span>
            ${icon("arrowRight")}
          </button>
        </div>
        <div class="editorial-grid">
          ${featured.map(renderFeaturedCard).join("")}
        </div>
      </div>
    </section>

    <section class="page-section section-border-top">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Quy trình trên Vita Dream</h2>
          </div>
          <div class="section-actions">
            <button type="button" class="text-link-btn" data-go-view="playbook">So sánh hai phiên bản ${icon("arrowRight")}</button>
          </div>
        </div>
        <div class="three-col-grid">
          <article class="clean-card">
            <h3>Đầu vào</h3>
            <p>Đề bài SOLA LAB, hai ảnh tham chiếu và chín nhóm cụm từ cần rà khi viết lời quảng cáo.</p>
          </article>
          <article class="clean-card">
            <h3>Sơ đồ ban đầu và bản nháp</h3>
            <p>Sơ đồ ban đầu có 18 bước. Bản nháp bổ sung 5 bước con và chưa có lượt chạy trong lịch sử được ghi nhận.</p>
          </article>
          <article class="clean-card">
            <h3>Thư viện có sẵn</h3>
            <p>20 tệp được lưu riêng. Chưa có nhật ký liên kết bộ tệp với một lượt chạy của hai sơ đồ.</p>
            <button type="button" class="text-link-btn" data-go-view="preview">Xem thử bố cục ${icon("arrowRight")}</button>
          </article>
        </div>
      </div>
    </section>
  `;

  host.querySelectorAll("[data-go-view]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.navigate(btn.dataset.goView));
  });

  host.querySelectorAll("[data-open-id]").forEach((el) => {
    el.addEventListener("click", () => ctx.openInspector(el.dataset.openId));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        ctx.openInspector(el.dataset.openId);
      }
    });
  });

  host.querySelectorAll(".gallery-card video").forEach((v) => {
    const card = v.closest(".gallery-card");
    card?.addEventListener("mouseenter", () => v.play().catch(() => {}));
    card?.addEventListener("mouseleave", () => {
      v.pause();
      v.currentTime = 0;
    });
  });
}
