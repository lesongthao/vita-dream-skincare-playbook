/**
 * Bộ kiểm tra tuân thủ chính sách quảng cáo mỹ phẩm Meta & TikTok Ads theo thời gian thực.
 */
import { escapeHtml, showToast } from "./utils.js";

const COMPLIANCE_RULES = [
  {
    id: "block_100",
    pattern: /chong nang\s*100%(?:\s*tuyet doi)?|chong nang\s*tuyet doi(?:\s*100%)?|100%\s*(?:chong nang|tia\s*uv|uv\s*block)/gi,
    label: "Tuyên bố chống nắng tuyệt đối 100%",
    reason: "Meta & TikTok cấm khẳng định hiệu quả bảo vệ tuyệt đối 100% không có cơ sở lâm sàng.",
    rewrite: "hỗ trợ bảo vệ da trước tia UVA/UVB mỗi ngày (SPF50+ PA++++)",
  },
  {
    id: "never_burn",
    pattern: /cam ket\s*khong bao gio\s*(?:bat nang|sam da|chay nang)|khong bao gio\s*(?:bat nang|sam da|chay nang)/gi,
    label: "Cam kết không bao giờ bắt nắng",
    reason: "Từ ngữ cam kết tuyệt đối dễ khiến bài quảng cáo mỹ phẩm bị từ chối duyệt tự động.",
    rewrite: "đồng hành cùng chu trình chống nắng hàng ngày dưới nắng hè",
  },
  {
    id: "all_day_no_reapply",
    pattern: /ca ngay\s*khong can\s*(?:thoa|boi)\s*lai|khong can\s*(?:thoa|boi)\s*lai\s*ca ngay/gi,
    label: "Khẳng định cả ngày không cần thoa lại",
    reason: "Sai khuyến nghị sử dụng kem chống nắng thực tế, dễ bị gắn cờ phóng đại công dụng.",
    rewrite: "cảm giác thoáng nhẹ, dễ dàng thoa lại nhiều lần không vón cục",
  },
  {
    id: "treat_acne",
    pattern: /(?:dac\s*)?tri\s*mun(?:\s*tan goc)?|chua\s*mun|treats?\s*acne|cures?\s*acne/gi,
    label: "Tuyên bố điều trị y tế (trị mụn)",
    reason: "Mỹ phẩm chống nắng không được quảng cáo công dụng điều trị bệnh lý da liễu.",
    rewrite: "mỏng nhẹ, thoáng da, phù hợp cả làn da dễ bí bách ngày nóng",
  },
  {
    id: "treat_melasma",
    pattern: /(?:dac\s*)?tri\s*nam(?:\s*tan goc)?|xoa\s*sach\s*nam|treats?\s*melasma/gi,
    label: "Tuyên bố điều trị y tế (trị nám)",
    reason: "Cụm từ trị nám / xóa sạch nám thuộc nhóm cấm nghiêm ngặt trên Meta Beauty Policy.",
    rewrite: "hỗ trợ bảo vệ làn da đều màu trước tác động tia UV",
  },
  {
    id: "cure_dermatitis",
    pattern: /(?:chua|tri)\s*viem da(?:\s*khoi han)?|khoi\s*han|dermatologist\s*cure|cures?\s*dermatitis/gi,
    label: "Từ ngữ chữa bệnh da liễu",
    reason: "Sử dụng động từ chữa / khỏi hẳn khiến hệ thống xếp vào nhóm thuốc không phép.",
    rewrite: "dịu nhẹ, mang lại cảm giác dễ chịu trên bề mặt da mỗi ngày",
  },
  {
    id: "instant_whitening",
    pattern: /(?:trang\s*)?bat\s*tong(?:\s*cap toc)?(?:\s*sau\s*\d+\s*ngay(?:\s*su dung)?)?/gi,
    label: "Hứa hẹn trắng bật tông cấp tốc",
    reason: "TikTok & Meta hạn chế cam kết thay đổi sắc tố da kèm mốc thời gian cấp tốc.",
    rewrite: "tiệp da tự nhiên, trong suốt, không để lại vệt trắng",
  },
  {
    id: "permanent",
    pattern: /(?:hieu qua|bao ve)\s*vinh vien|permanent\s*(?:protection|whitening)/gi,
    label: "Khẳng định hiệu quả vĩnh viễn",
    reason: "Mọi khẳng định kết quả vĩnh viễn đều vi phạm quy định chống phóng đại quảng cáo.",
    rewrite: "giữ bề mặt da khô thoáng, êm mịn suốt chu trình chăm sóc ban ngày",
  },
  {
    id: "medical_grade",
    pattern: /bac si\s*cam ket\s*khoi|thuoc\s*chong nang|chung nhan\s*chua\s*benh/gi,
    label: "Gắn mác thuốc / cam kết y khoa",
    reason: "Không được mô tả sản phẩm mỹ phẩm như dược phẩm điều trị.",
    rewrite: "công thức gel nước mỏng nhẹ thiết kế cho nhu cầu chống nắng hàng ngày",
  },
];

const LINTER_PRESETS = [
  {
    id: "bad_1",
    label: "Mẫu vi phạm 1 (Tuyệt đối)",
    text: "SOLA LAB chống nắng 100% tuyệt đối, cả ngày không cần thoa lại, cam kết không bao giờ bắt nắng dù đi ngoài trời nắng gắt 38°C!",
  },
  {
    id: "bad_2",
    label: "Mẫu vi phạm 2 (Y tế & bật tông)",
    text: "Gel chống nắng SOLA LAB trị mụn, trị nám tận gốc và giúp trắng bật tông cấp tốc sau 3 ngày sử dụng, hiệu quả vĩnh viễn.",
  },
  {
    id: "good_1",
    label: "Mẫu đạt chuẩn Playbook",
    text: "Nắng 38°C ngoài đường nhưng da vẫn thoáng nhẹ. SOLA LAB Invisible Air UV Gel SPF50+ PA++++ hỗ trợ bảo vệ da trước tia UVA/UVB mỗi ngày, kết cấu gel nước trong suốt tiệp da tự nhiên, không để lại vệt trắng.",
  },
];

/**
 * Chuẩn hóa chuỗi bỏ dấu tiếng Việt nhưng giữ ánh xạ chính xác vị trí ký tự gốc.
 */
function buildNormalizedIndex(text) {
  let norm = "";
  const starts = [];
  const ends = [];
  let i = 0;
  while (i < text.length) {
    let j = i + 1;
    while (j < text.length && /[\u0300-\u036f]/.test(text[j])) j++;
    const stripped = text
      .slice(i, j)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase();
    for (let k = 0; k < stripped.length; k++) {
      norm += stripped[k];
      starts.push(i);
      ends.push(j);
    }
    i = j;
  }
  return { norm, starts, ends };
}

function analyzeText(text) {
  const { norm, starts, ends } = buildNormalizedIndex(text);
  const rawSpans = [];

  for (const rule of COMPLIANCE_RULES) {
    const regex = new RegExp(rule.pattern.source, "gi");
    let match;
    while ((match = regex.exec(norm)) !== null) {
      if (match[0].length === 0) break;
      const origStart = starts[match.index];
      const origEnd = ends[match.index + match[0].length - 1];
      rawSpans.push({
        start: origStart,
        end: origEnd,
        matched: text.slice(origStart, origEnd),
        rule,
      });
    }
  }

  rawSpans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged = [];
  for (const s of rawSpans) {
    const prev = merged[merged.length - 1];
    if (!prev || s.start >= prev.end) {
      merged.push(s);
    }
  }

  const findings = merged.map((s) => ({ matched: s.matched, rule: s.rule }));
  return { spans: merged, findings };
}

function buildHighlightedHtml(text, spans) {
  if (!text.trim()) {
    return '<span class="muted">Nhập nội dung quảng cáo phía trên để quét từ cấm theo thời gian thực…</span>';
  }
  if (spans.length === 0) {
    return escapeHtml(text);
  }
  let cursor = 0;
  let html = "";
  for (const s of spans) {
    html += escapeHtml(text.slice(cursor, s.start));
    html += `<mark class="lint-mark" title="${escapeHtml(s.rule.label)}">${escapeHtml(text.slice(s.start, s.end))}</mark>`;
    cursor = s.end;
  }
  html += escapeHtml(text.slice(cursor));
  return html;
}

function buildAutoRewrite(text) {
  const { spans } = analyzeText(text);
  if (spans.length === 0) return text;
  let result = text;
  for (let idx = spans.length - 1; idx >= 0; idx--) {
    const s = spans[idx];
    result = result.slice(0, s.start) + s.rule.rewrite + result.slice(s.end);
  }
  return result.replace(/\s{2,}/g, " ").trim();
}

export function initComplianceLinter() {
  const presetsEl = document.getElementById("linter-presets");
  const textarea = document.getElementById("linter-textarea");
  const highlightEl = document.getElementById("linter-highlight-output");
  const statusEl = document.getElementById("linter-status-badge");
  const findingsEl = document.getElementById("linter-findings");
  const btnAutofix = document.getElementById("btn-linter-autofix");
  if (!presetsEl || !textarea || !highlightEl || !statusEl || !findingsEl) return;

  let activePresetId = LINTER_PRESETS[0].id;

  const paintPresets = () => {
    presetsEl.innerHTML = LINTER_PRESETS.map(
      (p) => `
      <button type="button" class="chip-btn ${p.id === activePresetId ? "active" : ""}" data-preset-id="${p.id}">
        ${escapeHtml(p.label)}
      </button>
    `
    ).join("");
  };

  const evaluate = () => {
    const text = textarea.value;
    const { spans, findings } = analyzeText(text);
    highlightEl.innerHTML = buildHighlightedHtml(text, spans);

    if (!text.trim()) {
      statusEl.innerHTML = '<span class="badge badge-aqua">Chờ nhập nội dung</span>';
      findingsEl.innerHTML =
        '<div class="finding-item finding-ok"><div class="finding-top"><span class="finding-term">Chưa có văn bản cần kiểm tra</span></div><p class="finding-reason">Chọn một mẫu thử nhanh hoặc dán câu Hook của bạn vào khung bên trái.</p></div>';
      if (btnAutofix) btnAutofix.hidden = true;
      return;
    }

    if (findings.length === 0) {
      statusEl.innerHTML = '<span class="badge badge-pass">PASS · Đạt chuẩn Meta &amp; TikTok</span>';
      findingsEl.innerHTML = `
        <div class="finding-item finding-ok">
          <div class="finding-top">
            <span class="finding-term">Không phát hiện cụm từ cấm mỹ phẩm</span>
            <span class="badge badge-pass">0 lỗi</span>
          </div>
          <p class="finding-reason">
            Nội dung phù hợp nguyên tắc diễn đạt trung thực của Playbook SOLA LAB (tập trung trải nghiệm kết cấu gel nước và chỉ số SPF50+ PA++++).
          </p>
        </div>
      `;
      if (btnAutofix) btnAutofix.hidden = true;
      return;
    }

    statusEl.innerHTML = `<span class="badge badge-fix">FIX · Phát hiện ${findings.length} cụm từ rủi ro</span>`;
    if (btnAutofix) btnAutofix.hidden = false;

    findingsEl.innerHTML = findings
      .map(
        (f) => `
        <div class="finding-item">
          <div class="finding-top">
            <span class="finding-term">Phát hiện: "${escapeHtml(f.matched)}"</span>
            <span class="badge badge-fix">Cần sửa</span>
          </div>
          <p class="finding-reason">${escapeHtml(f.rule.reason)}</p>
          <p class="finding-rewrite"><strong>Gợi ý thay thế:</strong> ${escapeHtml(f.rule.rewrite)}</p>
        </div>
      `
      )
      .join("");
  };

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset-id]");
    if (!btn) return;
    const found = LINTER_PRESETS.find((p) => p.id === btn.dataset.presetId);
    if (!found) return;
    activePresetId = found.id;
    textarea.value = found.text;
    paintPresets();
    evaluate();
  });

  textarea.addEventListener("input", () => {
    activePresetId = "";
    paintPresets();
    evaluate();
  });

  btnAutofix?.addEventListener("click", () => {
    textarea.value = buildAutoRewrite(textarea.value);
    activePresetId = "";
    paintPresets();
    evaluate();
    showToast("Đã chuẩn hóa câu chữ theo Playbook SOLA LAB (PASS)");
  });

  textarea.value = LINTER_PRESETS[0].text;
  paintPresets();
  evaluate();
}
