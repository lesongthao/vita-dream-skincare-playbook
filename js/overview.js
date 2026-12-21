/**
 * Dock 1: Tổng quan chiến dịch (Dial SoftUI + 3 chỉ số nổi + Render vs Overhead + Digital Twin),
 * Kinh tế đơn vị (So sánh Studio vs Vita Dream) và Ghi chú thực chiến.
 */
import { escapeHtml, icon, formatCredits, formatVnNumber, exportCampaignCsv } from "./utils.js";

const FIELD_NOTES = [
  {
    tag: "Hiệu quả cao",
    tone: "green",
    title: "Khóa 100% nhận diện chai xuyên suốt 15 đầu ra ảnh và video",
    body: "Lưu cố định Anchor 01 (packshot chai) và Anchor 02 (vệt gel nước) vào Thư viện Vita Dream trước khi rẽ nhánh giúp 12 ảnh quảng cáo và 3 video Veo giữ đúng thân trụ trắng sứ, nắp kính mờ, vòng cổ hổ phách và 3 dòng chữ nhãn SOLA LAB. Tách hoàn toàn chữ quảng cáo khỏi ảnh AI giúp đổi Hook linh hoạt mà không gặp lỗi dấu tiếng Việt.",
    refs: ["ANCHOR_01", "ANCHOR_02", "SL_TOFU_A1_9x16"],
  },
  {
    tag: "Quan sát âm thanh",
    tone: "amber",
    title: "Đỉnh âm lượng Video chênh lệch lớn (0,0 dB so với -46,0 dB)",
    body: "Kiểm định từ audit_batch.py cho thấy SL_VID_01_TEXTURE.mp4 có đỉnh âm thanh chạm 0,0 dB, dễ gây méo tiếng nếu trộn trực tiếp với giọng đọc. Trong khi đó SL_VID_02_SUNLIGHT.mp4 ở mức -33,0 dB và SL_VID_03_ROUTINE.mp4 rất êm ở -46,0 dB. Khi đưa vào hậu kỳ tự động cần chuẩn hóa nền video về -14 LUFS và hạ đỉnh tối thiểu -1,5 dB trước khi ghép thoại.",
    refs: ["SL_VID_01_TEXTURE", "SL_VID_03_ROUTINE"],
  },
  {
    tag: "Giới hạn 720p",
    tone: "amber",
    title: "Chữ phụ trên nhãn hơi mềm nét ở Video 720p khi máy xoay",
    body: "Trên 12 ảnh tĩnh Seedream 5.5 (720 đến 1024 px), cả 3 dòng nhãn đều sắc nét. Riêng trên clip Veo 3.1 Lite 720p khi góc quay chuyển động, logo chính SOLA LAB giữ rõ nhưng 2 dòng thông số nhỏ bên dưới hơi mềm. Đây là đặc thù chung của video AI 720p; thực tế nên dùng clip làm 3 giây đầu giữ chân người xem rồi chuyển sang khung kết tĩnh độ phân giải cao.",
    refs: ["SL_VID_02_SUNLIGHT", "SL_BOFU_A4_9x16"],
  },
  {
    tag: "Chi phí hạ tầng",
    tone: "blue",
    title: "Chi phí điều phối (Agent Overhead) cao ở tác vụ thoại ngắn",
    body: "Tổng chi phí điều phối cả lô chiếm 35,9% (4.855,5 trên 13.516,5 cr). Đáng chú ý nhất là 2 tệp Voiceover Eleven v4: tiền render thật chỉ 16 đến 17 cr nhưng overhead điều phối lên tới 42,1 đến 54,1 cr (gấp 2,5 đến 3,4 lần tiền sinh). Gom nhiều câu thoại trong một phiên batch hoặc gọi thẳng nút TTS trong Workflow sẽ cắt đáng kể khoản phí này.",
    refs: ["SL_VO_01_UGC", "SL_VO_02_EXPERT", "SL_BGM_SUMMER"],
  },
];

let dialMode = "qc";

function computeModalityGroups(items, totalCr) {
  const defs = [
    { label: "12 Ảnh Performance Ads (Seedream 5.5)", tone: "ocean", iconName: "image", filter: (i) => i.modality === "image" && i.funnel !== "ANCHOR" },
    { label: "3 Video Motion Hook 4s (Veo 3.1 Lite)", tone: "mint", iconName: "video", filter: (i) => i.modality === "video" },
    { label: "2 Ảnh Master Anchor (Digital Twin)", tone: "violet", iconName: "layers", filter: (i) => i.funnel === "ANCHOR" },
    { label: "2 Voiceover VN + 1 BGM (Eleven v4 & Lyria 3)", tone: "amber", iconName: "volume", filter: (i) => i.modality === "audio" || i.modality === "music" },
  ];
  return defs.map((d) => {
    const groupItems = items.filter(d.filter);
    const render = groupItems.reduce((acc, it) => acc + Number(it.render_credits || 0), 0);
    const overhead = groupItems.reduce((acc, it) => acc + Number(it.overhead_credits || 0), 0);
    const total = render + overhead;
    return {
      ...d,
      count: groupItems.length,
      render,
      overhead,
      total,
      pctOfAll: totalCr ? (total / totalCr) * 100 : 0,
      renderShare: total ? (render / total) * 100 : 0,
      overheadShare: total ? (overhead / total) * 100 : 0,
    };
  });
}

function renderModalityBreakdown(summary, items) {
  const credits = summary.credits || {};
  const totalCr = Number(credits.total || 1);
  const renderCr = Number(credits.render || 0);
  const overheadCr = Number(credits.overhead || 0);
  const renderPct = (renderCr / totalCr) * 100;
  const overheadPct = (overheadCr / totalCr) * 100;
  const groups = computeModalityGroups(items, totalCr);

  return `
    <div class="stacked-summary">
      <div class="stacked-summary-top">
        <span>Render mô hình so với Agent Overhead</span>
        <strong class="num">${formatCredits(totalCr)} cr</strong>
      </div>
      <div class="stacked-bar" role="img" aria-label="Render ${formatVnNumber(renderPct, 1)}% và Overhead ${formatVnNumber(overheadPct, 1)}%">
        <div class="seg-render" style="width:${renderPct.toFixed(1)}%"></div>
        <div class="seg-overhead" style="width:${overheadPct.toFixed(1)}%"></div>
      </div>
      <div class="legend-row">
        <span class="legend-item">
          <span class="legend-dot is-render" aria-hidden="true"></span>
          <span>Render: <strong class="num">${formatCredits(renderCr)} cr (${formatVnNumber(renderPct, 1)}%)</strong></span>
        </span>
        <span class="legend-item">
          <span class="legend-dot is-overhead" aria-hidden="true"></span>
          <span>Overhead: <strong class="num">${formatCredits(overheadCr)} cr (${formatVnNumber(overheadPct, 1)}%)</strong></span>
        </span>
      </div>
    </div>
    <div class="channel-breakdown">
      ${groups
        .map(
          (g) => `
        <article class="channel-row channel-${g.tone}">
          <div class="channel-heading">
            <span class="channel-icon">${icon(g.iconName)}</span>
            <span class="channel-name">${escapeHtml(g.label)}</span>
            <strong class="channel-amount num">${formatCredits(g.total)} cr</strong>
          </div>
          <div class="progress channel-track" role="progressbar" aria-label="${escapeHtml(g.label)}: Render ${formatVnNumber(g.renderShare, 1)}% và Overhead ${formatVnNumber(g.overheadShare, 1)}%" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.renderShare.toFixed(1)}">
            <span class="seg-render" style="width:${g.renderShare.toFixed(1)}%"></span>
            <span class="seg-overhead" style="width:${g.overheadShare.toFixed(1)}%"></span>
          </div>
          <div class="channel-meta num">
            <span>Render ${formatCredits(g.render)} cr (${formatVnNumber(g.renderShare, 1)}%) · Overhead ${formatCredits(g.overhead)} cr (${formatVnNumber(g.overheadShare, 1)}%)</span>
            <span>${formatVnNumber(g.pctOfAll, 1)}% tổng lô</span>
          </div>
        </article>`
        )
        .join("")}
    </div>
  `;
}

function renderCampaignOverview(host, ctx) {
  const { creatives } = ctx;
  const summary = creatives.summary || {};
  const items = creatives.items || [];
  const qc = summary.qc_summary || {};
  const credits = summary.credits || {};
  const renderPct = credits.total ? (credits.render / credits.total) * 100 : 64.1;
  const overheadPct = credits.total ? (credits.overhead / credits.total) * 100 : 35.9;
  const anchor01 = items.find((i) => i.id === "ANCHOR_01");
  const anchor02 = items.find((i) => i.id === "ANCHOR_02");

  const getDialConfig = (mode) =>
    mode === "qc"
      ? {
          label: "Điểm QC trung bình",
          value: `${formatVnNumber(qc.avg_score, 1)} / 100`,
          comparison: `${qc.pass_count}/${summary.total_artifacts} PASS · ${qc.warn_count} WARN (SL_BOFU_A4_9x16)`,
        }
      : {
          label: "Tổng chi phí lô",
          value: `${formatCredits(credits.total)} cr`,
          comparison: `$${formatVnNumber(credits.est_usd_commercial, 2)} thương mại · $${formatVnNumber(credits.est_usd_vingroup, 2)} Vingroup`,
        };
  const dialConfig = getDialConfig(dialMode);

  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Tổng quan SOLA LAB</h2>
        <p>Invisible Air UV Gel SPF50+ PA++++ · Số liệu thực đo Vita Dream &amp; Python QC</p>
      </div>
      <div class="head-actions">
        <button class="btn" type="button" data-ov-nav="matrix">
          ${icon("grid")}Ma trận 20 ấn phẩm
        </button>
        <button class="btn btn-primary" type="button" data-ov-export-csv>
          ${icon("download")}Xuất CSV chiến dịch
        </button>
      </div>
    </header>

    <section class="overview-kpis" aria-label="Chỉ số tổng quan lô sản xuất">
      <div class="overview-total">
        <div class="overview-dial" id="overview-hero-dial">
          <span id="overview-dial-label">${escapeHtml(dialConfig.label)}</span>
          <strong class="num" id="overview-dial-value">${escapeHtml(dialConfig.value)}</strong>
        </div>
        <p class="overview-comparison num" id="overview-dial-comp">${escapeHtml(dialConfig.comparison)}</p>
        <div class="dial-switch" role="group" aria-label="Chuyển chỉ số đồng hồ trung tâm">
          <button type="button" data-dial-mode="qc" aria-pressed="${dialMode === "qc"}">Điểm QC</button>
          <button type="button" data-dial-mode="credits" aria-pressed="${dialMode === "credits"}">Chi phí lô</button>
        </div>
      </div>

      <dl class="overview-stats">
        <div class="overview-stat">
          <dt><span class="metric-icon">${icon("grid")}</span>Sản lượng thực tế</dt>
          <dd>
            <strong class="num">${summary.total_artifacts} ấn phẩm thật</strong>
            <small>2 Anchor, 12 Ảnh, 3 Video, 2 Voice, 1 BGM</small>
          </dd>
        </div>
        <div class="overview-stat">
          <dt><span class="metric-icon">${icon("workflow")}</span>Kiến trúc quy trình</dt>
          <dd>
            <strong class="num">${summary.workflow_nodes} nút / ${summary.workflow_edges} luồng DAG</strong>
            <small>5 làn tự động trên Vita Dream</small>
          </dd>
        </div>
        <div class="overview-stat">
          <dt><span class="metric-icon">${icon("chart")}</span>Dung lượng media</dt>
          <dd>
            <strong class="num">${formatVnNumber(qc.total_media_mb, 2)} MB media gốc</strong>
            <small>Render ${formatVnNumber(renderPct, 1)}% · Overhead ${formatVnNumber(overheadPct, 1)}%</small>
          </dd>
        </div>
      </dl>
    </section>

    <div class="workspace-split">
      <section class="glass-card">
        <header class="panel-heading">
          <div>
            <h3>Phân bổ Render so với Overhead</h3>
            <p>Chi phí thực đo theo 4 nhóm định dạng đa phương thức.</p>
          </div>
          <button class="btn btn-sm" type="button" data-ov-nav="economics">
            ${icon("chart")}Chi tiết
          </button>
        </header>
        ${renderModalityBreakdown(summary, items)}
      </section>

      <section class="glass-card anchor-feature-card">
        <header class="panel-heading">
          <div>
            <h3>Digital Twin Product Anchors</h3>
            <p>Khóa 100% dáng chai trụ trắng sứ, vòng cổ hổ phách và vệt gel nước.</p>
          </div>
          <span class="badge green"><i class="status-dot" aria-hidden="true"></i>Khóa 15/15 đầu ra</span>
        </header>

        <div class="anchor-pair-grid">
          ${[anchor01, anchor02]
            .filter(Boolean)
            .map(
              (a) => `
            <button type="button" class="anchor-tile" data-ov-inspect="${escapeHtml(a.id)}">
              <span class="anchor-tile-media">
                <img src="./${escapeHtml(a.asset_path)}" alt="${escapeHtml(a.id)}">
              </span>
              <strong>${escapeHtml(a.id)}</strong>
              <small>${escapeHtml(a.channel)} · QC ${escapeHtml(a.qc?.qc_score)}</small>
            </button>`
            )
            .join("")}
        </div>

        <div class="anchor-feature-actions">
          <button class="btn btn-primary" type="button" data-ov-nav="simulator">
            ${icon("phone")}Mô phỏng Ads
          </button>
          <button class="btn" type="button" data-ov-nav="matrix">
            ${icon("grid")}Ma trận 20 ấn phẩm
          </button>
        </div>
      </section>
    </div>
  `;

  const dialBtns = [...host.querySelectorAll("[data-dial-mode]")];
  const dialLabelEl = host.querySelector("#overview-dial-label");
  const dialValueEl = host.querySelector("#overview-dial-value");
  const dialCompEl = host.querySelector("#overview-dial-comp");

  dialBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (dialMode === btn.dataset.dialMode) return;
      dialMode = btn.dataset.dialMode;
      const nextCfg = getDialConfig(dialMode);
      if (dialLabelEl) dialLabelEl.textContent = nextCfg.label;
      if (dialValueEl) {
        dialValueEl.style.setProperty("--dial-amount-scale", "1");
        dialValueEl.textContent = nextCfg.value;
      }
      if (dialCompEl) dialCompEl.textContent = nextCfg.comparison;
      dialBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dialMode === dialMode)));
      ctx.fitDial();
    });
  });

  host.querySelectorAll("[data-ov-inspect]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.openInspector(btn.dataset.ovInspect));
  });

  host.querySelectorAll("[data-ov-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.ovNav;
      if (target === "matrix") ctx.navigate("matrix", "Tất cả (20)");
      else if (target === "simulator") ctx.navigate("simulator", "TikTok / Reels (9:16 & Video 4s)");
      else if (target === "economics") ctx.navigate("overview", "Kinh tế đơn vị");
    });
  });

  host.querySelector("[data-ov-export-csv]")?.addEventListener("click", () => {
    exportCampaignCsv(items.filter((i) => i.funnel !== "ANCHOR" && i.modality !== "audio" && i.modality !== "music"));
  });

  ctx.fitDial();
}

function renderUnitEconomics(host, ctx) {
  const { creatives } = ctx;
  const summary = creatives.summary || {};
  const items = creatives.items || [];
  const credits = summary.credits || {};
  const totalLatencyMin = Math.round(items.reduce((acc, i) => acc + Number(i.latency_s || 0), 0) / 60);
  const vingroupPerItem = (credits.est_usd_vingroup || 0) / (summary.total_artifacts || 20);
  const groups = computeModalityGroups(items, Number(credits.total || 1));

  const compareRows = [
    [
      "Tổng sản lượng bàn giao",
      `${summary.total_artifacts} ấn phẩm đa phương thức (2 Anchor, 12 Ảnh, 3 Video 4s, 2 Voice, 1 BGM)`,
      "Cần thuê riêng ekip chụp ảnh, quay motion và phòng thu thoại",
    ],
    [
      "Thời gian thực thi",
      `Khoảng 1 buổi làm việc (tổng latency render ~${totalLatencyMin} phút)`,
      "5 đến 10 ngày làm việc (chụp, retouch, cắt dựng)",
    ],
    [
      "Chi phí gói thương mại",
      `$${formatVnNumber(credits.est_usd_commercial, 2)} (${formatCredits(credits.total)} cr · $${formatVnNumber(credits.usd_per_artifact_commercial, 2)}/ấn phẩm)`,
      "$1.500 đến $3.500 mỗi đợt sản xuất chiến dịch",
    ],
    [
      "Chi phí nội bộ Vingroup",
      `$${formatVnNumber(credits.est_usd_vingroup, 2)} (~$${formatVnNumber(vingroupPerItem, 2)}/ấn phẩm)`,
      "Chi phí cố định nhân sự và studio cao",
    ],
    [
      "Xoay vòng chống Creative Fatigue",
      "Tái chạy DAG đổi góc đánh mới trong vài chục phút",
      "Khó tái sản xuất theo chu kỳ 5 đến 7 ngày mỗi tuần",
    ],
  ];

  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Kinh tế đơn vị (Unit Economics)</h2>
        <p>Đối chiếu chi phí thực đo trên Vita Dream với quy trình sản xuất studio truyền thống.</p>
      </div>
      <div class="head-actions">
        <button class="btn" type="button" data-econ-nav="kit">${icon("receipt")}Xem Bảng chiến dịch</button>
      </div>
    </header>

    <div class="metric-grid">
      <article class="glass-card metric">
        <div class="metric-label">Tổng chi phí cả lô<span class="metric-icon">${icon("wallet")}</span></div>
        <strong class="num">${formatCredits(credits.total)} cr</strong>
        <small>Render ${formatCredits(credits.render)} cr / Overhead ${formatCredits(credits.overhead)} cr</small>
      </article>
      <article class="glass-card metric">
        <div class="metric-label">Ước tính thương mại<span class="metric-icon">${icon("chart")}</span></div>
        <strong class="num">$${formatVnNumber(credits.est_usd_commercial, 2)}</strong>
        <small>$${formatVnNumber(credits.usd_per_artifact_commercial, 2)} trung bình mỗi ấn phẩm</small>
      </article>
      <article class="glass-card metric">
        <div class="metric-label">Ước tính nội bộ Vingroup<span class="metric-icon">${icon("shield")}</span></div>
        <strong class="num">$${formatVnNumber(credits.est_usd_vingroup, 2)}</strong>
        <small>$${formatVnNumber(vingroupPerItem, 2)} trung bình mỗi ấn phẩm</small>
      </article>
      <article class="glass-card metric">
        <div class="metric-label">Tổng thời gian render<span class="metric-icon">${icon("clock")}</span></div>
        <strong class="num">~${totalLatencyMin} phút</strong>
        <small>Tổng latency cộng dồn của 20 phiên sinh</small>
      </article>
    </div>

    <section class="glass-card table-shell" style="margin-bottom:18px">
      <div style="padding:18px 20px 10px">
        <header class="panel-heading" style="margin-bottom:0">
          <div>
            <h3>So sánh Vita Dream Playbook và Studio truyền thống</h3>
            <p>Số liệu thực đo cho 20 ấn phẩm SOLA LAB Invisible Air UV Gel.</p>
          </div>
        </header>
      </div>
      <div class="table-scroll">
        <table class="data-table econ-compare-table">
          <thead>
            <tr>
              <th scope="col">Tiêu chí</th>
              <th scope="col">Vita Dream Playbook (Thực đo)</th>
              <th scope="col">Quy trình Studio truyền thống</th>
            </tr>
          </thead>
          <tbody>
            ${compareRows
              .map(
                ([k, a, b]) => `
              <tr>
                <td><strong>${escapeHtml(k)}</strong></td>
                <td class="num">${escapeHtml(a)}</td>
                <td>${escapeHtml(b)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>

    <div class="workspace-split">
      <section class="glass-card">
        <header class="panel-heading">
          <div>
            <h3>Cấu trúc chi phí theo loại định dạng</h3>
            <p>Tách rõ chi phí sinh trực tiếp (Render) và phí điều phối (Agent Overhead).</p>
          </div>
        </header>
        ${renderModalityBreakdown(summary, items)}
      </section>

      <section class="glass-card table-shell">
        <div style="padding:18px 20px 10px">
          <header class="panel-heading" style="margin-bottom:0">
            <div>
              <h3>Bảng chi tiết theo nhóm ấn phẩm</h3>
              <p>Phát hiện điểm tối ưu Agent Overhead cao nhất ở nhóm thoại ngắn.</p>
            </div>
          </header>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Nhóm ấn phẩm</th>
                <th scope="col">SL</th>
                <th scope="col">Render</th>
                <th scope="col">Overhead</th>
                <th scope="col">Tỉ lệ OH</th>
              </tr>
            </thead>
            <tbody class="num">
              ${groups
                .map(
                  (g) => `
                <tr>
                  <td><strong>${escapeHtml(g.label.split(" (")[0])}</strong></td>
                  <td>${g.count}</td>
                  <td>${formatCredits(g.render)} cr</td>
                  <td>${formatCredits(g.overhead)} cr</td>
                  <td><span class="badge ${g.overheadShare > 50 ? "amber" : "blue"}">${formatVnNumber(g.overheadShare, 1)}%</span></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  host.querySelector("[data-econ-nav='kit']")?.addEventListener("click", () => {
    ctx.navigate("kit", "Bảng chiến dịch (CSV)");
  });
}

function renderFieldNotes(host, ctx) {
  host.innerHTML = `
    <header class="page-head">
      <div>
        <h2>Ghi chú thực chiến</h2>
        <p>Đánh giá thẳng thắn các điểm hiệu quả, giới hạn kỹ thuật và gợi ý tối ưu sau khi sản xuất 20 ấn phẩm thật.</p>
      </div>
      <div class="head-actions">
        <button class="btn" type="button" data-note-audit>${icon("check")}Mở Báo cáo QC Audit</button>
      </div>
    </header>

    <div class="notes-grid">
      ${FIELD_NOTES.map(
        (n) => `
        <article class="glass-card note-card">
          <div class="note-card-head">
            <h3>${escapeHtml(n.title)}</h3>
            <span class="badge ${n.tone}"><i class="status-dot" aria-hidden="true"></i>${escapeHtml(n.tag)}</span>
          </div>
          <p>${escapeHtml(n.body)}</p>
          <div class="note-card-foot">
            ${n.refs
              .map(
                (id) => `<button type="button" class="btn btn-sm" data-note-inspect="${escapeHtml(id)}">${icon("eye")}${escapeHtml(id)}</button>`
              )
              .join("")}
          </div>
        </article>`
      ).join("")}
    </div>
  `;

  host.querySelectorAll("[data-note-inspect]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.openInspector(btn.dataset.noteInspect));
  });
  host.querySelector("[data-note-audit]")?.addEventListener("click", () => {
    ctx.navigate("kit", "Báo cáo QC Audit");
  });
}

export function renderOverviewView(host, ctx, subview) {
  if (subview === "Kinh tế đơn vị") renderUnitEconomics(host, ctx);
  else if (subview === "Ghi chú thực chiến") renderFieldNotes(host, ctx);
  else renderCampaignOverview(host, ctx);
}
