/**
 * Tiện ích định dạng số, bảo vệ XSS, sao chép clipboard, xuất CSV UTF-8 BOM và hiển thị Markdown cơ bản.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

let toastTimer = null;
export function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2600);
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
    showToast("Không thể sao chép tự động, vui lòng bôi đen thủ công.");
  }
}

export function csvCell(value) {
  const s = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCsvWithBom(filename, headers, rows) {
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`Đã xuất tệp ${filename} (UTF-8 BOM cho Excel)`);
}

export function syncModalBodyLock() {
  const hasOpen = Boolean(document.querySelector(".modal-backdrop:not([hidden])"));
  document.body.classList.toggle("modal-open", hasOpen);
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
 * Chuyển đổi PLAYBOOK.md (tiêu đề, bảng cuộn ngang an toàn, danh sách lồng nhau, đoạn văn) sang HTML an toàn.
 */
export function renderSimpleMarkdown(mdText) {
  const cleaned = mdText.replace(/^---[\s\S]*?---\s*/, "");
  const lines = cleaned.split(/\r?\n/);
  const html = [];
  let inOl = false;
  let olItemOpen = false;
  let inNestedUl = false;
  let inTopUl = false;
  let tableRows = [];

  const closeLists = () => {
    if (inNestedUl) {
      html.push("</ul>");
      inNestedUl = false;
    }
    if (olItemOpen) {
      html.push("</li>");
      olItemOpen = false;
    }
    if (inOl) {
      html.push("</ol>");
      inOl = false;
    }
    if (inTopUl) {
      html.push("</ul>");
      inTopUl = false;
    }
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const [headerLine, , ...bodyLines] = tableRows;
    const parseRow = (line) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
    const headers = parseRow(headerLine);
    html.push('<div class="table-scroll"><table><thead><tr>');
    headers.forEach((h) => html.push(`<th>${renderInlineMarkdown(h)}</th>`));
    html.push("</tr></thead><tbody>");
    bodyLines.forEach((rowLine) => {
      const cells = parseRow(rowLine);
      html.push("<tr>");
      cells.forEach((c) => html.push(`<td>${renderInlineMarkdown(c)}</td>`));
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
      if (inTopUl) {
        html.push("</ul>");
        inTopUl = false;
      }
      if (inNestedUl) {
        html.push("</ul>");
        inNestedUl = false;
      }
      if (olItemOpen) {
        html.push("</li>");
        olItemOpen = false;
      }
      if (!inOl) {
        inOl = true;
        html.push("<ol>");
      }
      html.push(`<li>${renderInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}`);
      olItemOpen = true;
    } else if (line.startsWith("- ")) {
      if (inOl && indent >= 2) {
        if (!inNestedUl) {
          inNestedUl = true;
          html.push("<ul>");
        }
        html.push(`<li>${renderInlineMarkdown(line.slice(2))}</li>`);
      } else {
        if (!inTopUl) {
          closeLists();
          inTopUl = true;
          html.push("<ul>");
        }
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
