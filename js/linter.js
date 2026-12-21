/**
 * Công cụ rà cụm từ mẫu quảng cáo mỹ phẩm (tiếng Việt thuần, gọn nhẹ cho người chấm bài thử nhanh).
 */
import { escapeHtml, icon } from "./utils.js";

const COMPLIANCE_RULES = [
  {
    id: "block_100",
    pattern:
      /chong nang\s*100\s*%(?:\s*(?:tuyet doi|tia\s*uv))?|chong nang\s*tuyet doi(?:\s*100\s*%)?|100\s*%\s*(?:chong nang(?:\s*tuyet doi)?|tia\s*uv)/gi,
    label: "Chống nắng tuyệt đối 100%",
    reason: "Chưa có phép thử chứng minh mức bảo vệ tuyệt đối.",
    advice: "Bỏ mức bảo vệ tuyệt đối.",
  },
  {
    id: "never_burn",
    pattern: /cam ket\s*khong bao gio\s*(?:bat nang|sam da|chay nang)|khong bao gio\s*(?:bat nang|sam da|chay nang)/gi,
    label: "Cam kết không bao giờ bắt nắng",
    reason: "Đề bài chưa có dữ liệu cho cam kết này.",
    advice: "Bỏ cam kết về tình trạng da sau khi ra nắng.",
  },
  {
    id: "all_day_no_reapply",
    pattern: /ca ngay\s*khong can\s*(?:thoa|boi)\s*lai|khong can\s*(?:thoa|boi)\s*lai\s*ca ngay/gi,
    label: "Cả ngày không cần thoa lại",
    reason: "Cần đối chiếu với hướng dẫn sử dụng của sản phẩm.",
    advice: "Chỉ nêu cách dùng khi có hướng dẫn đã xác minh.",
  },
  {
    id: "treat_acne",
    pattern: /(?:(?:dac\s*)?tri|chua|dut diem|khoi|het)\s*mun(?:\s*(?:tan goc|hoan toan|vinh vien))?/gi,
    label: "Tuyên bố trị mụn",
    reason: "Đề bài không có bằng chứng điều trị mụn.",
    advice: "Bỏ lời hứa điều trị mụn.",
  },
  {
    id: "treat_melasma",
    pattern: /(?:(?:dac\s*)?tri|chua|dut diem|xoa\s*sach)\s*nam(?:\s*(?:tan goc|hoan toan|vinh vien))?/gi,
    label: "Tuyên bố trị nám",
    reason: "Chưa có bằng chứng cho tác dụng trị nám.",
    advice: "Bỏ lời hứa điều trị nám.",
  },
  {
    id: "cure_dermatitis",
    pattern: /(?:chua|tri|dut diem)\s*viem da(?:\s*(?:khoi han|tan goc|hoan toan))?|khoi\s*han/gi,
    label: "Từ ngữ chữa bệnh da liễu",
    reason: "Cụm từ này gợi ý tác dụng điều trị chưa được xác minh.",
    advice: "Bỏ tuyên bố chữa bệnh.",
  },
  {
    id: "instant_whitening",
    pattern:
      /(?:trang\s*(?:da\s*)?)?bat\s*tong(?:\s*(?:cap toc|tuc thi|ngay lap tuc))?(?:\s*sau\s*\d+\s*ngay(?:\s*su dung)?)?|trang(?:\s*da)?\s*(?:cap toc|tuc thi|ngay lap tuc|sieu toc)(?:\s*sau\s*\d+\s*ngay(?:\s*su dung)?)?|trang(?:\s*da)?\s*sau\s*\d+\s*ngay(?:\s*su dung)?/gi,
    label: "Hứa hẹn trắng cấp tốc",
    reason: "Đề bài chưa có thử nghiệm theo mốc thời gian này.",
    advice: "Bỏ thời hạn và lời hứa làm trắng.",
  },
  {
    id: "permanent",
    pattern: /(?:hieu qua|bao ve)\s*vinh vien/gi,
    label: "Hiệu quả vĩnh viễn",
    reason: "Chưa có dữ liệu chứng minh hiệu quả kéo dài vĩnh viễn.",
    advice: "Bỏ cam kết hiệu quả lâu dài.",
  },
  {
    id: "medical_grade",
    pattern: /bac si\s*cam ket\s*khoi|thuoc\s*chong nang|chung nhan\s*chua\s*benh/gi,
    label: "Gắn mác thuốc chữa bệnh",
    reason: "Đề bài không có hồ sơ thuốc hay xác nhận của bác sĩ.",
    advice: "Bỏ lời chứng thực y tế chưa có căn cứ.",
  },
];

// Các cụm trong hai kịch bản giọng AI được rà riêng với chín nhóm ví dụ.
const VOICE_CHECKS = [
  [/thoang\s*nhe|mong\s*nhe/gi, "Cảm giác trên da"],
  [/tham\s*(?:nhanh\s*)?(?:trong\s*)?(?:5|nam)\s*giay|tiep\s*da\s*nhanh/gi, "Tốc độ thấm hoặc tiệp da"],
  [/khong\s*(?:de\s*lai\s*)?vet\s*trang/gi, "Vệt trắng trên da"],
  [/khong\s*bi\s*rit/gi, "Cảm giác bí rít"],
  [/spf\s*(?:50\s*\+?|nam\s*muoi\s*cong)|pa\s*(?:\+{4}|bon\s*cong)/gi, "Chỉ số trên nhãn giả định"],
  [/phu\s*hop\s*(?:voi\s*)?khi\s*hau\s*nong\s*am/gi, "Sự phù hợp với khí hậu"],
].map(([pattern, label]) => ({
  pattern, label,
  reason: label + " chưa được kiểm chứng trong bài tập.",
  advice: "",
}));

const LINTER_PRESETS = [
  {
    id: "bad_1",
    label: "Cam kết tuyệt đối",
    text: "SOLA LAB chống nắng 100%, cả ngày không cần thoa lại, cam kết không bao giờ bắt nắng dù đi ngoài trời nắng 38°C.",
    draft: "Nắng hè 38°C. Xem bộ ảnh SOLA LAB bên mặt nước.",
  },
  {
    id: "bad_2",
    label: "Lời hứa điều trị",
    text: "Gel chống nắng SOLA LAB trị mụn, trị nám tận gốc và giúp trắng cấp tốc sau 3 ngày, hiệu quả vĩnh viễn.",
    draft: "Nhìn gần dải gel trong cạnh chai SOLA LAB trên mặt kính.",
  },
  {
    id: "good_1",
    label: "Mô tả hình ảnh",
    text: "Nắng qua rèm, ly trà xanh và chai SOLA LAB trên bàn trước giờ đi làm.",
  },
];

function voiceExamples(items) {
  return items.filter((item) => item.modality === "audio").map((item) => ({
    id: item.id,
    label: item.id === "SL_VO_01_UGC" ? "Giọng AI chia sẻ" : "Giọng AI thuyết minh",
    text: item.primary_copy,
    note: item.note,
    draft: "SOLA LAB Invisible Air UV Gel. Cùng xem chai mẫu và chất gel trong bộ ảnh mùa hè.",
  }));
}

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
  for (const rule of [...COMPLIANCE_RULES, ...VOICE_CHECKS]) {
    const regex = new RegExp(rule.pattern.source, "gi");
    let match;
    while ((match = regex.exec(norm)) !== null) {
      if (!match[0].length) break;
      if (/[a-z0-9]/.test(norm[match.index - 1] || "") || /[a-z0-9]/.test(norm[regex.lastIndex] || "")) continue;
      const origStart = starts[match.index];
      const origEnd = ends[match.index + match[0].length - 1];
      rawSpans.push({ start: origStart, end: origEnd, matched: text.slice(origStart, origEnd), rule });
    }
  }
  rawSpans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged = [];
  for (const s of rawSpans) {
    const prev = merged[merged.length - 1];
    if (!prev || s.start >= prev.end) merged.push(s);
  }
  return { spans: merged, findings: merged.map((s) => ({ matched: s.matched, rule: s.rule })) };
}

function buildHighlightedHtml(text, spans) {
  let cursor = 0;
  let html = "";
  for (const s of spans) {
    html += escapeHtml(text.slice(cursor, s.start));
    html += `<mark class="lint-mark" title="${escapeHtml(s.rule.label)}">${escapeHtml(text.slice(s.start, s.end))}</mark>`;
    cursor = s.end;
  }
  return html + escapeHtml(text.slice(cursor));
}

function buildAutoRewrite(text, examples) {
  const preset = examples.find((p) => p.text === text);
  if (preset?.draft) return preset.draft;
  const { spans } = analyzeText(text);
  let draft = text;
  for (const span of spans.reverse()) {
    draft = draft.slice(0, span.start) + "[cần viết lại]" + draft.slice(span.end);
  }
  return draft;
}

function renderFindingsHtml(text, findings) {
  if (!text.trim()) {
    return `
      <div class="lint-finding-card">
        <div class="lint-finding-head"><strong>Chưa có nội dung kiểm tra</strong></div>
        <p class="lint-reason">Chọn một ví dụ hoặc nhập nội dung vào ô soạn thảo.</p>
      </div>`;
  }
  if (!findings.length) {
    return `
      <div class="lint-finding-card is-clean">
        <div class="lint-finding-head">
          <strong>${text.includes("[cần viết lại]") ? "Còn chỗ cần viết lại" : "Không phát hiện cụm trong danh sách"}</strong>
        </div>
        <p class="lint-reason">Cần đọc lại toàn câu và kiểm tra bằng chứng trước khi dùng.</p>
      </div>`;
  }
  return findings
    .map(
      (f) => `
      <div class="lint-finding-card">
        <div class="lint-finding-head">
          <strong>“${escapeHtml(f.matched)}”</strong>
        </div>
        <p class="lint-reason">${escapeHtml(f.rule.reason)}</p>
        ${f.rule.advice ? `<p class="lint-rewrite">${escapeHtml(f.rule.advice)}</p>` : ""}
      </div>`
    )
    .join("");
}

export function mountComplianceLinter(host, items) {
  const examples = [...LINTER_PRESETS, ...voiceExamples(items)];
  let activePresetId = examples[0].id;
  let original = null;

  host.innerHTML = `
    <div class="linter-shell">
      <div class="pill-tabs" id="linter-presets" role="group" aria-label="Chọn câu thử nhanh">
        ${examples.map(
          (p) => `
          <button type="button" class="pill-tab" data-preset-id="${p.id}" aria-pressed="${p.id === activePresetId}">
            ${escapeHtml(p.label)}
          </button>`
        ).join("")}
      </div>

      <div class="linter-grid">
        <section class="clean-card">
          <div class="card-top-row">
            <div>
              <h3>Câu quảng cáo cần đối chiếu</h3>
              <p class="card-sub">Chọn một ví dụ hoặc nhập câu cần rà.</p>
            </div>
            <div id="linter-status-badge" role="status"></div>
          </div>
          <p id="lint-source" hidden></p>
          <label class="sr-only" for="linter-textarea">Nhập câu quảng cáo cần đối chiếu</label>
          <textarea id="linter-textarea" class="lint-textarea" rows="4" placeholder="Nhập câu quảng cáo mỹ phẩm cần đối chiếu..."></textarea>
          <div class="lint-preview" id="linter-highlight-output" aria-live="polite"></div>
          <div class="lint-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-linter-autofix" hidden>
              ${icon("check")}<span>Thay nhanh theo gợi ý mẫu</span>
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-linter-undo" hidden>Khôi phục câu gốc</button>
            <span id="lint-feedback" role="status"></span>
          </div>
        </section>

        <section class="clean-card">
          <div class="card-top-row">
            <div>
              <h3>Kết quả đối chiếu danh sách mẫu</h3>
              <p class="card-sub">Rà chín nhóm từ mẫu và các công dụng trong hai lời đọc AI. Kết quả không xác nhận hiệu quả sản phẩm hay việc duyệt quảng cáo.</p>
            </div>
          </div>
          <div class="lint-findings" id="linter-findings"></div>
        </section>
      </div>
    </div>
  `;

  const presetsEl = host.querySelector("#linter-presets");
  const textarea = host.querySelector("#linter-textarea");
  const highlightEl = host.querySelector("#linter-highlight-output");
  const statusEl = host.querySelector("#linter-status-badge");
  const findingsEl = host.querySelector("#linter-findings");
  const btnAutofix = host.querySelector("#btn-linter-autofix");

  const undo = host.querySelector("#btn-linter-undo");
  const source = host.querySelector("#lint-source");
  const syncPresetStates = () => {
    const preset = examples.find((p) => p.id === activePresetId);
    source.textContent = preset?.note || "";
    source.hidden = !source.textContent;
    undo.hidden = !original;
    host.querySelector("#lint-feedback").textContent = original ? "Đã sửa bản nháp trong ô này. Tệp gốc vẫn giữ nguyên." : "";
    presetsEl.querySelectorAll("[data-preset-id]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.presetId === activePresetId));
    });
  };

  const evaluate = () => {
    const text = textarea.value;
    const example = examples.find((p) => p.text === text);
    btnAutofix.querySelector("span").textContent = example?.draft
      ? "Thử bản viết lại" : "Đánh dấu chỗ cần viết lại";
    const { spans, findings } = analyzeText(text);
    highlightEl.hidden = !spans.length;
    highlightEl.innerHTML = spans.length ? buildHighlightedHtml(text, spans) : "";
    findingsEl.innerHTML = renderFindingsHtml(text, findings);

    if (!text.trim()) {
      statusEl.innerHTML = '<span class="status-pill is-neutral">Chờ nhập chữ</span>';
      btnAutofix.hidden = true;
    } else if (!findings.length && text.includes("[cần viết lại]")) {
      statusEl.innerHTML = '<span class="status-pill is-warn">Đang biên tập</span>';
      btnAutofix.hidden = true;
    } else if (!findings.length) {
      statusEl.innerHTML = '<span class="status-pill is-ok">Không phát hiện cụm trong danh sách</span>';
      btnAutofix.hidden = true;
    } else {
      statusEl.innerHTML = `<span class="status-pill is-warn tabular">Trùng danh sách (${findings.length})</span>`;
      btnAutofix.hidden = false;
    }
  };

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset-id]");
    if (!btn) return;
    const found = examples.find((p) => p.id === btn.dataset.presetId);
    if (!found) return;
    original = null;
    activePresetId = found.id;
    textarea.value = found.text;
    syncPresetStates();
    evaluate();
  });

  textarea.addEventListener("input", () => {
    activePresetId = "";
    syncPresetStates();
    evaluate();
  });

  btnAutofix.addEventListener("click", () => {
    original ??= { text: textarea.value, id: activePresetId };
    textarea.value = buildAutoRewrite(textarea.value, examples);
    activePresetId = "";
    syncPresetStates();
    evaluate();
    undo.focus({ preventScroll: true });
  });

  undo.addEventListener("click", () => {
    if (!original) return;
    textarea.value = original.text;
    activePresetId = original.id;
    original = null;
    syncPresetStates();
    evaluate();
    textarea.focus({ preventScroll: true });
  });

  textarea.value = LINTER_PRESETS[0].text;
  syncPresetStates();
  evaluate();
}
