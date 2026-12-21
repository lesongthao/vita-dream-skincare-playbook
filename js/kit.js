/**
 * Tầng 5: Bảng Media Buying Kit, xuất CSV UTF-8 BOM, biểu đồ phân bổ Unit Economics thực đo & Field Notes.
 */
import { escapeHtml, formatCredits, formatVnNumber, downloadCsvWithBom } from "./utils.js";

const FIELD_NOTES = [
  {
    tag: "Điểm hiệu quả cao",
    badgeClass: "badge-pass",
    title: "Khóa 100% nhận diện chai xuyên suốt 15 đầu ra ảnh & video",
    body: "Cơ chế lưu vĩnh viễn Anchor 01 (chai gốc) và Anchor 02 (dải gel) vào Thư viện trước khi phân nhánh giúp cả 12 ảnh quảng cáo lẫn 3 video Veo giữ đúng thân trụ trắng sứ, nắp kính mờ, vòng cổ hổ phách và dòng nhãn SOLA LAB. Tách hoàn toàn chữ quảng cáo khỏi ảnh AI cũng giúp đổi Hook linh hoạt mà không gặp lỗi dấu tiếng Việt.",
  },
  {
    tag: "Quan sát kỹ thuật 01",
    badgeClass: "badge-warn",
    title: "Đỉnh âm lượng Video chênh lệch lớn (0 dB vs -46 dB)",
    body: "Kiểm định thực tế cho thấy SL_VID_01_TEXTURE.mp4 có đỉnh âm thanh chạm 0,0 dB (dễ méo tiếng nếu ghép thêm giọng đọc), trong khi SL_VID_02_SUNLIGHT.mp4 ở -33,0 dB và SL_VID_03_ROUTINE.mp4 rất êm ở -46,0 dB. Khi đưa vào hậu kỳ tự động cần chuẩn hóa âm thanh video nền xuống -14 LUFS và giảm đỉnh tối thiểu -1,5 dB trước khi trộn Voiceover.",
  },
  {
    tag: "Quan sát kỹ thuật 02",
    badgeClass: "badge-warn",
    title: "Chữ phụ trên nhãn hơi mềm nét ở Video 720p khi chuyển động",
    body: "Trên ảnh tĩnh Seedream 5.5 (720–1024px), cả 3 dòng nhãn đều sắc nét. Riêng trên clip Veo 3.1 Lite 720p khi góc máy xoay, logo chính SOLA LAB giữ rõ nhưng 2 dòng chữ nhỏ phía dưới hơi mềm. Đây là giới hạn phổ biến của video AI 720p; nên dùng clip làm 3 giây mở đầu (Motion Hook) rồi chuyển sang end-card tĩnh độ phân giải cao.",
  },
  {
    tag: "Quan sát kỹ thuật 03",
    badgeClass: "badge-aqua",
    title: "Chi phí điều phối (Agent Overhead) cao ở tác vụ thoại ngắn",
    body: "Tổng overhead cả lô chiếm 35,9% (4.855,5 / 13.516,5 cr). Đáng chú ý nhất là 2 tệp Voiceover Eleven v4: tiền render thật chỉ 16–17 cr nhưng overhead điều phối tới 42,1–54,1 cr (gấp 2,5–3,4 lần tiền sinh). Ở góc độ hạ tầng AI, gom nhiều câu thoại vào cùng 1 phiên batch hoặc gọi thẳng nút TTS trong Workflow sẽ tiết kiệm rõ rệt chi phí này.",
  },
];

function qcBadgeClass(status) {
  if (status === "PASS") return "badge-pass";
  if (status === "WARN") return "badge-warn";
  return "badge-fix";
}

function buildAdSetName(item) {
  if (item.funnel === "ANCHOR") return "SOLA_Master_Digital_Twin";
  if (item.modality === "audio" || item.modality === "music") return `SOLA_Audio_${item.funnel}`;
  const tag = item.modality === "video" ? "Motion4s" : "Static";
  return `SOLA_${item.funnel}_${item.angle_id}_${tag}`;
}

export function initMediaKitAndEconomics(data, { onInspectItem }) {
  const items = data.items || [];
  const summary = data.summary || {};

  const tbody = document.getElementById("media-kit-tbody");
  const toggleAll = document.getElementById("toggle-kit-all");
  const btnCsvKit = document.getElementById("btn-export-csv-kit");
  const btnCsvNav = document.getElementById("btn-export-csv-nav");
  const econCompareTbody = document.getElementById("econ-compare-tbody");
  const econBreakdownEl = document.getElementById("econ-breakdown-chart");
  const fieldNotesEl = document.getElementById("field-notes-grid");

  let showAllAssets = false;

  const getActiveRows = () =>
    showAllAssets
      ? items
      : items.filter((i) => i.funnel !== "ANCHOR" && i.modality !== "audio" && i.modality !== "music");

  const renderTable = () => {
    if (!tbody) return;
    const rows = getActiveRows();
    tbody.innerHTML = rows
      .map(
        (item) => `
      <tr>
        <td><code>${escapeHtml(buildAdSetName(item))}</code></td>
        <td>
          <button type="button" class="table-sku-btn" data-kit-inspect="${escapeHtml(item.id)}">
            ${escapeHtml(item.id)}
          </button>
        </td>
        <td>${escapeHtml(item.channel)} (${escapeHtml(item.ratio)})</td>
        <td><span class="pill pill-neutral">${escapeHtml(item.funnel)}</span></td>
        <td>${escapeHtml(item.hook)}</td>
        <td>${escapeHtml(item.cta)}</td>
        <td class="num"><span class="badge ${qcBadgeClass(item.qc?.qc_status)}">${escapeHtml(item.qc?.qc_score)} · ${escapeHtml(item.qc?.qc_status)}</span></td>
        <td class="num">${formatCredits(item.total_credits)}</td>
      </tr>
    `
      )
      .join("");
  };

  const exportCsv = () => {
    const rows = getActiveRows();
    const headers = [
      "campaign_name",
      "ad_set",
      "ad_name",
      "funnel",
      "angle",
      "placement",
      "ratio",
      "modality",
      "model",
      "hook",
      "primary_copy",
      "cta",
      "qc_score",
      "qc_status",
      "credits_total",
      "asset_file",
      "session_id",
    ];
    const dataRows = rows.map((item) => [
      "SOLA_LAB_Summer_UV_Gel_FullFunnel",
      buildAdSetName(item),
      item.id,
      item.funnel,
      item.angle_label,
      item.channel,
      item.ratio,
      item.modality,
      item.model,
      item.hook,
      item.primary_copy,
      item.cta,
      item.qc?.qc_score ?? "",
      item.qc?.qc_status ?? "",
      item.total_credits,
      item.asset_path,
      item.session_id,
    ]);
    downloadCsvWithBom("SOLA_LAB_Media_Buying_Kit.csv", headers, dataRows);
  };

  const renderEconomics = () => {
    const credits = summary.credits || {};
    const totalLatencyMin = Math.round(
      items.reduce((acc, i) => acc + Number(i.latency_s || 0), 0) / 60
    );

    if (econCompareTbody) {
      const compareRows = [
        [
          "Tổng sản lượng bàn giao",
          `${summary.total_artifacts} ấn phẩm đa phương thức (2 Anchor, 12 Ảnh, 3 Video 4s, 2 Voice, 1 BGM)`,
          "Thường phải thuê riêng ekip chụp ảnh, quay motion và phòng thu thoại",
        ],
        [
          "Thời gian thực thi",
          `~1 buổi làm việc (tổng latency render ~${totalLatencyMin} phút)`,
          "5–10 ngày làm việc (casting, chụp, retouch, cắt dựng)",
        ],
        [
          "Chi phí gói thương mại",
          `$${formatVnNumber(credits.est_usd_commercial, 2)} (${formatCredits(credits.total)} cr · $${formatVnNumber(credits.usd_per_artifact_commercial, 2)}/ấn phẩm)`,
          "$1.500 – $3.500 / đợt sản xuất chiến dịch",
        ],
        [
          "Chi phí nội bộ Vingroup",
          `$${formatVnNumber(credits.est_usd_vingroup, 2)} (~$${formatVnNumber((credits.est_usd_vingroup || 0) / (summary.total_artifacts || 20), 2)}/ấn phẩm)`,
          "Chi phí cố định nhân sự & studio cao",
        ],
        [
          "Tốc độ xoay vòng chống Creative Fatigue",
          "Tái chạy DAG đổi góc đánh mới trong vài chục phút",
          "Khó quay lại theo chu kỳ 5–7 ngày/tuần",
        ],
      ];
      econCompareTbody.innerHTML = compareRows
        .map(
          ([k, a, b]) => `
        <tr>
          <td><strong>${escapeHtml(k)}</strong></td>
          <td>${escapeHtml(a)}</td>
          <td style="color:var(--ink-secondary)">${escapeHtml(b)}</td>
        </tr>
      `
        )
        .join("");
    }

    if (econBreakdownEl) {
      const totalCr = Number(credits.total || 1);
      const renderCr = Number(credits.render || 0);
      const overheadCr = Number(credits.overhead || 0);
      const renderPct = (renderCr / totalCr) * 100;
      const overheadPct = (overheadCr / totalCr) * 100;

      const groups = [
        {
          label: "12 Ảnh Performance Ads (Seedream 5.5)",
          items: items.filter((i) => i.modality === "image" && i.funnel !== "ANCHOR"),
        },
        {
          label: "3 Video Motion Hook 4s (Veo 3.1 Lite)",
          items: items.filter((i) => i.modality === "video"),
        },
        {
          label: "2 Ảnh Master Anchor (Digital Twin)",
          items: items.filter((i) => i.funnel === "ANCHOR"),
        },
        {
          label: "2 Voiceover VN + 1 BGM (Eleven v4 & Lyria 3)",
          items: items.filter((i) => i.modality === "audio" || i.modality === "music"),
        },
      ].map((g) => {
        const gRender = g.items.reduce((s, i) => s + Number(i.render_credits || 0), 0);
        const gOver = g.items.reduce((s, i) => s + Number(i.overhead_credits || 0), 0);
        const gTotal = gRender + gOver;
        return {
          label: g.label,
          render: gRender,
          overhead: gOver,
          total: gTotal,
          pct: (gTotal / totalCr) * 100,
          renderShare: gTotal > 0 ? (gRender / gTotal) * 100 : 0,
        };
      });

      econBreakdownEl.innerHTML = `
        <div class="stacked-bar-wrap">
          <div class="modality-top">
            <strong>Tỉ lệ Render trực tiếp vs Chi phí điều phối (Agent Overhead)</strong>
            <span class="num"><strong>${formatCredits(totalCr)} cr</strong></span>
          </div>
          <div class="stacked-bar" role="img" aria-label="Render ${formatVnNumber(renderPct, 1)}% và Overhead ${formatVnNumber(overheadPct, 1)}%">
            <div class="seg-render" style="width:${renderPct.toFixed(1)}%"></div>
            <div class="seg-overhead" style="width:${overheadPct.toFixed(1)}%"></div>
          </div>
          <div class="legend-row">
            <span class="legend-item">
              <span class="legend-swatch seg-render"></span>
              <span>Render mô hình: <strong class="num">${formatCredits(renderCr)} cr (${formatVnNumber(renderPct, 1)}%)</strong></span>
            </span>
            <span class="legend-item">
              <span class="legend-swatch seg-overhead"></span>
              <span>Agent Overhead: <strong class="num">${formatCredits(overheadCr)} cr (${formatVnNumber(overheadPct, 1)}%)</strong></span>
            </span>
          </div>
        </div>

        <div class="modality-list">
          ${groups
            .map(
              (g) => `
            <div class="modality-row">
              <div class="modality-top">
                <span><strong>${escapeHtml(g.label)}</strong></span>
                <span class="num"><strong>${formatCredits(g.total)} cr</strong> (${formatVnNumber(g.pct, 1)}%)</span>
              </div>
              <div class="modality-sub num">
                <span>Render: ${formatCredits(g.render)} cr</span>
                <span>Overhead: ${formatCredits(g.overhead)} cr</span>
              </div>
              <div class="modality-ratio-track" aria-hidden="true">
                <div class="seg-render" style="width:${g.renderShare.toFixed(1)}%"></div>
                <div class="seg-overhead" style="width:${(100 - g.renderShare).toFixed(1)}%"></div>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }
  };

  const renderFieldNotes = () => {
    if (!fieldNotesEl) return;
    fieldNotesEl.innerHTML = FIELD_NOTES.map(
      (n) => `
      <article class="card note-card">
        <div class="note-card-head">
          <h4>${escapeHtml(n.title)}</h4>
          <span class="badge ${n.badgeClass}">${escapeHtml(n.tag)}</span>
        </div>
        <p>${escapeHtml(n.body)}</p>
      </article>
    `
    ).join("");
  };

  toggleAll?.addEventListener("change", (e) => {
    showAllAssets = e.target.checked;
    renderTable();
  });

  tbody?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-kit-inspect]");
    if (!btn || !onInspectItem) return;
    onInspectItem(btn.dataset.kitInspect);
  });

  btnCsvKit?.addEventListener("click", exportCsv);
  btnCsvNav?.addEventListener("click", exportCsv);

  renderTable();
  renderEconomics();
  renderFieldNotes();
}
