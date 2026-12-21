/**
 * Tiện ích chung: bảo vệ XSS, định dạng số tiếng Việt (số 0 mở), xuất CSV UTF-8 BOM,
 * tải tệp tĩnh, quản lý âm thanh/video, toast SoftUI và chuyển đổi Markdown.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Chuẩn hóa chuỗi tiếng Việt về dạng không dấu, chữ thường để hỗ trợ tìm kiếm linh hoạt.
 */
export function foldVietnamese(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

export function icon(name) {
  if (window.GlassNavigation?.icon) return window.GlassNavigation.icon(name);
  return `<img class="ui-icon" src="images/icons/${escapeHtml(name)}.svg" alt="">`;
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

export function qcBadgeTone(status) {
  if (status === "PASS") return "green";
  if (status === "WARN") return "amber";
  return "rose";
}

export function qcBadgeHtml(status, score) {
  const tone = qcBadgeTone(status);
  const label = score !== undefined && score !== null ? `QC ${score} · ${status}` : String(status || "");
  return `<span class="badge ${tone}"><i class="status-dot" aria-hidden="true"></i>${escapeHtml(label)}</span>`;
}

export function funnelBadgeHtml(funnel) {
  const map = { ANCHOR: "violet", TOFU: "blue", MOFU: "green", BOFU: "amber", ALL: "slate" };
  const label = funnel === "ALL" ? "Dùng chung" : funnel;
  return `<span class="badge ${map[funnel] || "slate"}">${escapeHtml(label)}</span>`;
}

export function showToast(message, isError = false) {
  const stack = document.getElementById("toast-stack");
  if (!stack) return;
  while (stack.children.length >= 2) stack.firstElementChild?.remove();
  const el = document.createElement("div");
  el.className = `toast glass-popover${isError ? " error" : ""}`;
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

export function csvCell(value) {
  let s = String(value ?? "").replace(/\r?\n/g, " ");
  if (typeof value === "string" && /^[=+@-]/.test(s)) s = "'" + s;
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function downloadCsvWithBom(filename, headers, rows) {
  const lines = [headers.map(csvCell).join(","), ...rows.map((row) => row.map(csvCell).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Đã xuất tệp ${filename} (UTF-8 BOM cho Excel)`);
}

export function buildAdSetName(item) {
  if (item.funnel === "ANCHOR") return "SOLA_Master_Digital_Twin";
  if (item.modality === "audio" || item.modality === "music") return `SOLA_Audio_${item.funnel}`;
  const tag = item.modality === "video" ? "Motion4s" : "Static";
  return `SOLA_${item.funnel}_${item.angle_id}_${tag}`;
}

export function exportCampaignCsv(rows) {
  const headers = [
    "campaign_name", "ad_set", "ad_name", "funnel", "angle", "placement",
    "ratio", "modality", "model", "hook", "primary_copy", "cta",
    "qc_score", "qc_status", "credits_total", "asset_file", "session_id",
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
}

export function pauseExternalMedia(exceptContainer = null) {
  document.querySelectorAll("video, audio").forEach((el) => {
    if (exceptContainer && exceptContainer.contains(el)) return;
    if (!el.paused) el.pause();
  });
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out;
}

/**
 * Chuyển đổi PLAYBOOK.md sang HTML an toàn, hỗ trợ danh sách có thứ tự lồng danh sách gạch đầu dòng và bảng cuộn ngang.
 */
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
    const headers = parseRow(headerLine);
    html.push('<div class="table-scroll"><table><thead><tr>');
    headers.forEach((h) => html.push(`<th>${renderInlineMarkdown(h)}</th>`));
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

    if (line.startsWith("# ")) {
      closeLists();
      html.push(`<h1>${renderInlineMarkdown(line.slice(2))}</h1>`);
    } else if (line.startsWith("## ")) {
      closeLists();
      html.push(`<h2>${renderInlineMarkdown(line.slice(3))}</h2>`);
    } else if (line.startsWith("### ")) {
      closeLists();
      html.push(`<h3>${renderInlineMarkdown(line.slice(4))}</h3>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inTopUl) { html.push("</ul>"); inTopUl = false; }
      if (inNestedUl) { html.push("</ul>"); inNestedUl = false; }
      if (olItemOpen) { html.push("</li>"); olItemOpen = false; }
      if (!inOl) { inOl = true; html.push("<ol>"); }
      html.push(`<li>${renderInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}`);
      olItemOpen = true;
    } else if (line.startsWith("- ")) {
      if (inOl && indent >= 2) {
        if (!inNestedUl) { inNestedUl = true; html.push("<ul>"); }
        html.push(`<li>${renderInlineMarkdown(line.slice(2))}</li>`);
      } else {
        if (!inTopUl) { closeLists(); inTopUl = true; html.push("<ul>"); }
        html.push(`<li>${renderInlineMarkdown(line.slice(2))}</li>`);
      }
    } else {
      closeLists();
      html.push(`<p>${renderInlineMarkdown(line)}</p>`);
    }
  }
  closeLists();
  flushTable();
  return html.join("\n");
}
