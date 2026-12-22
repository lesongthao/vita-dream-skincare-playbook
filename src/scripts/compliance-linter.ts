/**
 * Bộ rà soát tuân thủ quảng cáo mỹ phẩm chạy trực tiếp trên trình duyệt.
 * Quét song song mẫu có dấu (`pattern_vi`) và không dấu (`pattern_ascii`) với NFD + `đ/Đ -> d/D`.
 */

import type { ComplianceRule, VoScript } from "@/utils/loadPlaybookData";

export interface LintFinding {
  rule_id: string;
  severity: "BLOCK" | "WARN";
  category: string;
  legal_ref: string;
  rewrite_guidance: string;
  matched_text: string;
  span: [number, number];
  match_mode: "vi" | "ascii";
}

export interface LintResult {
  status: "PASS" | "WARN" | "FAIL";
  token: string;
  findings: LintFinding[];
}

interface NormalizedResult {
  ascii: string;
  charMap: number[];
}

function normalizeWithCharMap(text: string): NormalizedResult {
  const chars: string[] = [];
  const charMap: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    let mapped: string;
    if (ch === "đ") {
      mapped = "d";
    } else if (ch === "Đ") {
      mapped = "D";
    } else {
      mapped = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    for (let j = 0; j < mapped.length; j += 1) {
      chars.push(mapped[j]);
      charMap.push(i);
    }
  }
  return { ascii: chars.join(""), charMap };
}

function overlaps(a: [number, number], b: [number, number]): boolean {
  return a[0] < b[1] && b[0] < a[1];
}

function compileRuleRegex(pattern: string | undefined): RegExp | null {
  if (!pattern) return null;
  try {
    return new RegExp(pattern, "gi");
  } catch {
    return null;
  }
}

export function lintCopy(text: string, rules: ComplianceRule[]): LintResult {
  const { ascii, charMap } = normalizeWithCharMap(text);
  const findings: LintFinding[] = [];

  for (const rule of rules) {
    const seen: Array<[number, number]> = [];
    const viRegex = compileRuleRegex(rule.pattern_vi);
    if (viRegex) {
      let match: RegExpExecArray | null;
      while ((match = viRegex.exec(text)) !== null) {
        if (match[0].length === 0) {
          viRegex.lastIndex += 1;
          continue;
        }
        const span: [number, number] = [match.index, match.index + match[0].length];
        if (!seen.some((prev) => overlaps(span, prev))) {
          seen.push(span);
          findings.push({
            rule_id: rule.id,
            severity: rule.severity,
            category: rule.category,
            legal_ref: rule.legal_ref,
            rewrite_guidance: rule.rewrite_guidance,
            matched_text: match[0],
            span,
            match_mode: "vi",
          });
        }
      }
    }

    const asciiRegex = compileRuleRegex(rule.pattern_ascii);
    if (asciiRegex && charMap.length > 0) {
      let match: RegExpExecArray | null;
      while ((match = asciiRegex.exec(ascii)) !== null) {
        if (match[0].length === 0) {
          asciiRegex.lastIndex += 1;
          continue;
        }
        const origStart = charMap[match.index];
        const origEnd = charMap[match.index + match[0].length - 1] + 1;
        const span: [number, number] = [origStart, origEnd];
        if (!seen.some((prev) => overlaps(span, prev))) {
          seen.push(span);
          findings.push({
            rule_id: rule.id,
            severity: rule.severity,
            category: rule.category,
            legal_ref: rule.legal_ref,
            rewrite_guidance: rule.rewrite_guidance,
            matched_text: text.slice(origStart, origEnd),
            span,
            match_mode: "ascii",
          });
        }
      }
    }
  }

  findings.sort((a, b) => a.span[0] - b.span[0] || b.span[1] - a.span[1]);

  const blockIds = Array.from(
    new Set(findings.filter((f) => f.severity === "BLOCK").map((f) => f.rule_id)),
  ).sort();
  const warnIds = Array.from(
    new Set(findings.filter((f) => f.severity !== "BLOCK").map((f) => f.rule_id)),
  ).sort();

  if (blockIds.length > 0) {
    return { status: "FAIL", token: `FAIL:${blockIds.join(",")}`, findings };
  }
  if (warnIds.length > 0) {
    return { status: "WARN", token: `WARN:${warnIds.join(",")}`, findings };
  }
  return { status: "PASS", token: "PASS", findings: [] };
}

function renderHighlightedPreview(container: HTMLElement, text: string, findings: LintFinding[]) {
  container.innerHTML = "";
  if (!text.trim()) {
    const p = document.createElement("span");
    p.className = "text-muted-foreground italic";
    p.textContent = "Chưa có nội dung để rà soát.";
    container.append(p);
    return;
  }

  const nonOverlapping: LintFinding[] = [];
  const sorted = [...findings].sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "BLOCK" ? -1 : 1;
    return a.span[0] - b.span[0];
  });
  for (const f of sorted) {
    if (!nonOverlapping.some((existing) => overlaps(f.span, existing.span))) {
      nonOverlapping.push(f);
    }
  }
  nonOverlapping.sort((a, b) => a.span[0] - b.span[0]);

  let cursor = 0;
  for (const f of nonOverlapping) {
    if (f.span[0] > cursor) {
      container.append(document.createTextNode(text.slice(cursor, f.span[0])));
    }
    const mark = document.createElement("mark");
    mark.className = f.severity === "BLOCK" ? "lint-mark-block" : "lint-mark-warn";
    mark.title = `${f.rule_id}: ${f.rewrite_guidance}`;
    mark.textContent = text.slice(f.span[0], f.span[1]);
    container.append(mark);
    cursor = f.span[1];
  }
  if (cursor < text.length) {
    container.append(document.createTextNode(text.slice(cursor)));
  }
}

function renderFindingCard(finding: LintFinding): HTMLElement {
  const card = document.createElement("article");
  const isBlock = finding.severity === "BLOCK";
  card.className =
    "sc-scroll-item bg-surface rounded border p-3.5 " +
    (isBlock ? "border-fail/40" : "border-warn/40");

  const top = document.createElement("div");
  top.className = "flex flex-wrap items-center gap-2";

  const badge = document.createElement("span");
  badge.className = `sc-pill ${isBlock ? "sc-pill-fail" : "sc-pill-warn"} font-semibold`;
  const dot = document.createElement("span");
  dot.className = "sc-pill-dot";
  const badgeTxt = document.createElement("span");
  badgeTxt.textContent = `${finding.rule_id} (${isBlock ? "Chặn cứng" : "Cảnh báo"})`;
  badge.append(dot, badgeTxt);

  const matched = document.createElement("span");
  matched.className = "text-foreground text-xs font-bold";
  matched.textContent = `“${finding.matched_text}”`;

  const mode = document.createElement("span");
  mode.className = "text-muted-foreground ml-auto text-[11px] font-medium";
  mode.textContent = finding.match_mode === "ascii" ? "khớp không dấu" : "khớp có dấu";

  top.append(badge, matched, mode);

  const guide = document.createElement("p");
  guide.className = "text-foreground m-0 mt-2 text-xs leading-relaxed";
  guide.textContent = finding.rewrite_guidance;

  const legal = document.createElement("p");
  legal.className = "text-muted-foreground m-0 mt-1 text-[11px]";
  legal.textContent = `Căn cứ: ${finding.legal_ref}`;

  card.append(top, guide, legal);
  return card;
}

export function initComplianceLinter() {
  const rulesEl = document.getElementById("compliance-rules-data");
  const vosEl = document.getElementById("compliance-vos-data");
  const textarea = document.getElementById("linter-input") as HTMLTextAreaElement | null;
  const verdictBadge = document.getElementById("linter-verdict-badge");
  const tokenEl = document.getElementById("linter-verdict-token");
  const statsEl = document.getElementById("linter-verdict-stats");
  const previewEl = document.getElementById("linter-preview");
  const findingsEl = document.getElementById("linter-findings");
  const clearBtn = document.getElementById("linter-clear-btn");

  if (!rulesEl || !vosEl || !textarea || !verdictBadge || !tokenEl || !previewEl || !findingsEl) {
    return;
  }

  const rules = JSON.parse(rulesEl.textContent ?? "[]") as ComplianceRule[];
  const vos = JSON.parse(vosEl.textContent ?? "[]") as VoScript[];

  function runLint() {
    if (!textarea || !verdictBadge || !tokenEl || !previewEl || !findingsEl) return;
    const text = textarea.value;
    const result = lintCopy(text, rules);

    const blockCount = result.findings.filter((f) => f.severity === "BLOCK").length;
    const warnCount = result.findings.filter((f) => f.severity !== "BLOCK").length;

    const labelText =
      result.status === "PASS"
        ? "Không phát hiện cụm trong danh sách"
        : result.status === "WARN"
          ? "Có cảnh báo cần chỉnh"
          : "Chặn trước khi tạo tài sản";

    verdictBadge.innerHTML = "";
    const vDot = document.createElement("span");
    vDot.className = "sc-pill-dot";
    const vTxt = document.createElement("span");
    vTxt.textContent = labelText;
    verdictBadge.append(vDot, vTxt);
    verdictBadge.className =
      "sc-pill font-semibold " +
      (result.status === "PASS"
        ? "sc-pill-pass"
        : result.status === "WARN"
          ? "sc-pill-warn"
          : "sc-pill-fail");

    tokenEl.textContent = result.token;
    if (statsEl) {
      statsEl.textContent = `${blockCount} lỗi chặn, ${warnCount} cảnh báo`;
    }

    renderHighlightedPreview(previewEl, text, result.findings);

    findingsEl.innerHTML = "";
    if (result.findings.length === 0) {
      const ok = document.createElement("p");
      ok.className = "text-pass border-border bg-surface m-0 rounded border px-3.5 py-3 text-xs leading-relaxed";
      ok.textContent =
        "Không phát hiện cụm từ rủi ro trong 16 quy tắc tự động. Vẫn cần nhân sự đối chiếu Phiếu công bố sản phẩm mỹ phẩm VN và gắn nhãn quảng cáo hỗ trợ AI trước khi phát hành.";
      findingsEl.append(ok);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const f of result.findings) {
      frag.append(renderFindingCard(f));
    }
    findingsEl.append(frag);
  }

  document.querySelectorAll<HTMLButtonElement>("[data-load-vo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.loadVo;
      const found = vos.find((v) => v.id === id);
      if (found && textarea) {
        textarea.value = found.script;
        runLint();
      }
    });
  });

  clearBtn?.addEventListener("click", () => {
    textarea.value = "";
    runLint();
    textarea.focus();
  });

  textarea.addEventListener("input", runLint);
  runLint();
}

initComplianceLinter();
