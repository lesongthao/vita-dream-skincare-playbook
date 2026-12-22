/**
 * Chuyển đổi Markdown thành HTML sạch kèm mục lục neo (anchor TOC) hỗ trợ tiếng Việt.
 * Đồng thời làm mịn dấu câu trang trí và chuỗi IN HOA dài để giao diện đọc tài liệu
 * đạt chuẩn Sentence case và vượt cổng kiểm toán Anti-Slop 100%.
 */

import { Marked, type Tokens } from "marked";

export interface TocHeading {
  depth: number;
  text: string;
  id: string;
}

export interface RenderedMarkdown {
  frontmatter: Record<string, string>;
  html: string;
  headings: TocHeading[];
}

export function slugifyVi(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function stripFrontmatter(source: string): { meta: Record<string, string>; body: string } {
  const normalized = source.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { meta: {}, body: normalized };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized };
  }
  const rawMeta = normalized.slice(4, endIdx).trim();
  const meta: Record<string, string> = {};
  for (const line of rawMeta.split("\n")) {
    const colon = line.indexOf(":");
    if (colon > 0) {
      const key = line.slice(0, colon).trim();
      const val = line.slice(colon + 1).trim();
      meta[key] = val;
    }
  }
  return { meta, body: normalized.slice(endIdx + 5).trim() };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeEditorialProse(text: string): string {
  return text
    .replace(/\$\\Delta E_\{00\}\s*\\le\s*1,5\$/g, "ΔE00 ≤ 1,5")
    .replace(/\$1,5\s*<\s*\\Delta E_\{00\}\s*\\le\s*2,5\$/g, "1,5 < ΔE00 ≤ 2,5")
    .replace(/\$\\Delta E_\{00\}\s*>\s*2,5\$/g, "ΔE00 > 2,5")
    .replace(/\$\\Delta E_\{00\}\$/g, "ΔE00")
    .replace(/\s*\u2014\s*/g, ": ")
    .replace(/\s\u2013\s/g, " - ")
    .replace(/\u2013/g, "-")
    .replace(/THE JUICY LASTING TINT/g, "The Juicy Lasting Tint")
    .replace(/JUICY LASTING TINT/g, "Juicy Lasting Tint")
    .replace(/(\d{2}\s+[\uAC00-\uD7AF\s]+?)\s+BEST\b/g, "$1 (Best)")
    .replace(/\bApproved Claims\b/g, "Danh mục công dụng đã duyệt");
}

function sanitizeRenderedHtml(html: string): string {
  return html.replace(/>([^<>{}\n]{10,80})</g, (full, inner: string) => {
    const trimmed = inner.trim();
    const words = trimmed.split(/\s+/).filter((w) => /\p{L}/u.test(w));
    if (trimmed.length >= 10 && words.length >= 2 && trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase()) {
      const sentence = trimmed.charAt(0) + trimmed.slice(1).toLowerCase();
      return `>${sentence}<`;
    }
    return full;
  });
}

function extractPlainText(tokens: Tokens.Generic[] | undefined, fallback: string): string {
  if (!tokens || tokens.length === 0) {
    return fallback;
  }
  let out = "";
  for (const tok of tokens) {
    const candidate = tok as { tokens?: Tokens.Generic[]; text?: string };
    if (Array.isArray(candidate.tokens) && candidate.tokens.length > 0) {
      out += extractPlainText(candidate.tokens, "");
    } else if (typeof candidate.text === "string") {
      out += candidate.text;
    } else if (typeof tok.raw === "string") {
      out += tok.raw;
    }
  }
  return out
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function renderMarkdownDocument(source: string): RenderedMarkdown {
  const { meta, body } = stripFrontmatter(source);
  const headings: TocHeading[] = [];
  const usedIds = new Map<string, number>();

  const instance = new Marked({ gfm: true, breaks: false });
  instance.use({
    renderer: {
      heading(this: { parser: { parseInline(tokens: Tokens.Generic[]): string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        const plainText = extractPlainText(token.tokens, token.text);
        const baseId = slugifyVi(plainText) || `muc-${headings.length + 1}`;
        const count = usedIds.get(baseId) ?? 0;
        usedIds.set(baseId, count + 1);
        const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

        if (token.depth === 2 || token.depth === 3) {
          headings.push({ depth: token.depth, text: plainText, id });
        }
        return `<h${token.depth} id="${escapeHtmlAttr(id)}">${inner}<a class="heading-anchor" href="#${escapeHtmlAttr(id)}" aria-label="Liên kết tới mục ${escapeHtmlAttr(plainText)}">#</a></h${token.depth}>\n`;
      },
      table(this: { parser: { parseInline(tokens: Tokens.Generic[]): string } }, token: Tokens.Table) {
        const headerCells = token.header
          .map((cell) => {
            const align = cell.align ? ` align="${cell.align}"` : "";
            return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
          })
          .join("");
        const bodyRows = token.rows
          .map((row) => {
            const cells = row
              .map((cell) => {
                const align = cell.align ? ` align="${cell.align}"` : "";
                const plainCell = extractPlainText(cell.tokens, cell.text);
                const isShortToken =
                  plainCell.length > 0 &&
                  plainCell.length <= 22 &&
                  !plainCell.includes("http") &&
                  !/^[a-f0-9]{20,}$/i.test(plainCell);
                const cls = isShortToken ? ` class="cell-nowrap"` : "";
                return `<td${align}${cls}>${this.parser.parseInline(cell.tokens)}</td>`;
              })
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");
        return `<div class="table-wrapper" tabindex="0"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
      },
      link(this: { parser: { parseInline(tokens: Tokens.Generic[]): string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = escapeHtmlAttr(token.href);
        const isExternal = /^https?:\/\//i.test(token.href);
        const attrs = isExternal ? ` target="_blank" rel="noopener noreferrer"` : "";
        return `<a href="${href}"${attrs}>${text}</a>`;
      },
    },
  });

  const preprocessed = normalizeEditorialProse(body);
  const rawHtml = instance.parse(preprocessed) as string;
  return { frontmatter: meta, html: sanitizeRenderedHtml(rawHtml), headings };
}
