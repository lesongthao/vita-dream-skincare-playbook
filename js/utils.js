/**
 * Tiện ích dùng chung: thoát HTML chống XSS, chuẩn hóa tiếng Việt không dấu,
 * định dạng số mở, biểu tượng SVG nét mảnh, sao chép, tải tệp, hộp thoại và Markdown.
 */

const SVG_PATHS = {
  heart: '<path d="M12 20 3.8 12a5.5 5.5 0 0 1 8.2-7 5.5 5.5 0 0 1 8.2 7Z"/>',
  message: '<path d="M21 11a9 8 0 0 1-9 8H7l-4 2 1-5a9 8 0 1 1 17-5Z"/>',
  bookmark: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5Z"/>',
  share: '<path d="M14 4l8 7-8 7v-4c-5 0-9 1-12 5 1-7 4-10 12-11Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m6.5 6.5 11 11"/>',
  compare: '<rect x="3.5" y="4.5" width="7" height="15" rx="1.5"/><rect x="13.5" y="4.5" width="7" height="15" rx="1.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16"/>',
  expand: '<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  play: '<path d="M7 5.5v13l11-6.5-11-6.5Z"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  volume: '<path d="M4 9.5h4l5-4v13l-5-4H4v-5Z"/><path d="M17 9a4.5 4.5 0 0 1 0 6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18h2"/>',
  workflow: '<rect x="3" y="4" width="6" height="5" rx="1.2"/><rect x="15" y="4" width="6" height="5" rx="1.2"/><rect x="9" y="15" width="6" height="5" rx="1.2"/><path d="M6 9v3h12V9M12 12v3"/>',
  document: '<path d="M6 3.5h8l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20.5v-15A1.5 1.5 0 0 1 6 3.5Z"/><path d="M14 3.5V8h4M8.5 12h7M8.5 15.5h5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.4"/><path d="m20.5 15.5-4.5-4.5-6.5 6.5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-2.8v9.6L16 14"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  arrowRight: '<path d="M5 12h14m0 0-5-5m5 5-5 5"/>',
};

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function foldVietnamese(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

export function icon(name) {
  const path = SVG_PATHS[name] || SVG_PATHS.document;
  return `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

export function formatVnNumber(num, decimals = 0) {
  const n = Number(num);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("vi-VN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCredits(num) {
  const n = Number(num);
  if (!Number.isFinite(n)) return "0";
  const hasFraction = Math.abs(n % 1) > 0.001;
  return formatVnNumber(n, hasFraction ? 1 : 0);
}

export function showToast(message, isError = false) {
  const stack = document.getElementById("toast-stack");
  if (!stack) return;
  while (stack.children.length >= 2) stack.firstElementChild?.remove();
  const el = document.createElement("div");
  el.className = `toast-item${isError ? " is-error" : ""}`;
  el.setAttribute("role", isError ? "alert" : "status");
  el.innerHTML = `${icon(isError ? "ban" : "check")}<span>${escapeHtml(message)}</span>`;
  stack.append(el);
  window.setTimeout(() => el.remove(), 3000);
}

export async function copyToClipboard(text, successMsg = "Đã sao chép vào bộ nhớ tạm") {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    showToast(successMsg);
  } catch {
    showToast("Không thể sao chép tự động, vui lòng bôi đen thủ công.", true);
  }
}

export function downloadTextFile(filename, content, mimeType = "application/json;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Đã tải xuống ${filename}`);
}

export function pauseExternalMedia(exceptContainer = null) {
  document.querySelectorAll("video, audio").forEach((el) => {
    if (exceptContainer && exceptContainer.contains(el)) return;
    if (!el.paused) el.pause();
  });
}

export function openAppDialog({ title, subtitle = "", bodyHtml, footHtml = "", size = "default", onMount }) {
  const dialog = document.getElementById("app-dialog");
  const titleEl = document.getElementById("dialog-title");
  const subEl = document.getElementById("dialog-subtitle");
  const bodyEl = document.getElementById("dialog-body");
  const footEl = document.getElementById("dialog-foot");
  if (!dialog || !titleEl || !bodyEl || !footEl) return null;

  pauseExternalMedia(dialog);
  dialog.dataset.size = size;
  titleEl.textContent = title;
  if (subEl) {
    subEl.textContent = subtitle;
    subEl.hidden = !subtitle;
  }
  bodyEl.innerHTML = bodyHtml;
  footEl.innerHTML = footHtml;
  footEl.hidden = !footHtml;

  if (!dialog.open) dialog.showModal();
  bodyEl.scrollTop = 0;
  if (typeof onMount === "function") onMount({ dialog, bodyEl, footEl });
  return dialog;
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out;
}

export function renderSimpleMarkdown(mdText) {
  const cleaned = String(mdText || "").replace(/^---[\s\S]*?---\s*/, "");
  const lines = cleaned.split(/\r?\n/);
  const html = [];
  let inOl = false;
  let olItemOpen = false;
  let inNestedUl = false;
  let inTopUl = false;
  let tableRows = [];

  const closeLists = () => {
    if (inNestedUl) { html.push("</ul>"); inNestedUl = false; }
    if (olItemOpen) { html.push("</li>"); olItemOpen = false; }
    if (inOl) { html.push("</ol>"); inOl = false; }
    if (inTopUl) { html.push("</ul>"); inTopUl = false; }
  };

  const flushTable = () => {
    if (!tableRows.length) return;
    const [headerLine, , ...bodyLines] = tableRows;
    const parseRow = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
    html.push('<div class="table-scroll"><table class="md-table"><thead><tr>');
    parseRow(headerLine).forEach((h) => html.push(`<th>${renderInlineMarkdown(h)}</th>`));
    html.push("</tr></thead><tbody>");
    bodyLines.forEach((rowLine) => {
      html.push("<tr>");
      parseRow(rowLine).forEach((c) => html.push(`<td>${renderInlineMarkdown(c)}</td>`));
      html.push("</tr>");
    });
    html.push("</tbody></table></div>");
    tableRows = [];
  };

  for (const raw of lines) {
    const indent = raw.match(/^\s*/)[0].length;
    const line = raw.trim();
    if (!line || line === "---") {
      closeLists();
      flushTable();
      continue;
    }
    if (line.startsWith("|")) {
      closeLists();
      tableRows.push(line);
      continue;
    }
    flushTable();
    if (line.startsWith("# ")) { closeLists(); html.push(`<h3>${renderInlineMarkdown(line.slice(2))}</h3>`); }
    else if (line.startsWith("## ")) { closeLists(); html.push(`<h4>${renderInlineMarkdown(line.slice(3))}</h4>`); }
    else if (line.startsWith("### ")) { closeLists(); html.push(`<h5>${renderInlineMarkdown(line.slice(4))}</h5>`); }
    else if (/^\d+\.\s+/.test(line)) {
      if (inNestedUl) { html.push("</ul>"); inNestedUl = false; }
      if (olItemOpen) { html.push("</li>"); olItemOpen = false; }
      if (inTopUl) { html.push("</ul>"); inTopUl = false; }
      if (!inOl) { html.push("<ol>"); inOl = true; }
      html.push(`<li>${renderInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}`);
      olItemOpen = true;
    } else if (/^[-*]\s+/.test(line)) {
      const text = renderInlineMarkdown(line.slice(2));
      if (inOl && olItemOpen && indent >= 2) {
        if (!inNestedUl) { html.push("<ul>"); inNestedUl = true; }
        html.push(`<li>${text}</li>`);
      } else {
        if (inOl) closeLists();
        if (!inTopUl) { html.push("<ul>"); inTopUl = true; }
        html.push(`<li>${text}</li>`);
      }
    } else {
      closeLists();
      html.push(`<p>${renderInlineMarkdown(line)}</p>`);
    }
  }
  closeLists();
  flushTable();
  return html.join("");
}
