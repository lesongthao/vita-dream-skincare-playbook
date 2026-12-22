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

/** Chuẩn hóa Unicode sang ASCII và giữ ánh xạ vị trí ký tự gốc để tô sáng chính xác. */
function normalizeWithCharMap(text: string): NormalizedResult {
  const chars: string[] = [];
  const charMap: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const mapped =
      ch === "đ" ? "d" : ch === "Đ" ? "D" : ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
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
  } catch (err) {
    if (err instanceof SyntaxError) return null;
    throw err;
  }
}

/** Quét một quy tắc trên cả chuỗi gốc có dấu và chuỗi không dấu, loại trùng khoảng ký tự. */
function scanRule(
  rule: ComplianceRule,
  text: string,
  ascii: string,
  charMap: number[],
): LintFinding[] {
  const seen: Array<[number, number]> = [];
  const out: LintFinding[] = [];

  const collect = (
    regex: RegExp | null,
    target: string,
    mode: "vi" | "ascii",
  ) => {
    if (!regex || (mode === "ascii" && charMap.length === 0)) return;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(target)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }
      const start = mode === "ascii" ? charMap[match.index] : match.index;
      const end =
        mode === "ascii"
          ? charMap[match.index + match[0].length - 1] + 1
          : match.index + match[0].length;
      const span: [number, number] = [start, end];
      if (!seen.some((prev) => overlaps(span, prev))) {
        seen.push(span);
        out.push({
          rule_id: rule.id,
          severity: rule.severity,
          category: rule.category,
          legal_ref: rule.legal_ref,
          rewrite_guidance: rule.rewrite_guidance,
          matched_text: text.slice(start, end),
          span,
          match_mode: mode,
        });
      }
    }
  };

  collect(compileRuleRegex(rule.pattern_vi), text, "vi");
  collect(compileRuleRegex(rule.pattern_ascii), ascii, "ascii");
  return out;
}

/** Chạy kiểm định toàn bộ danh sách quy tắc trên văn bản đầu vào. */
export function lintCopy(text: string, rules: ComplianceRule[]): LintResult {
  const { ascii, charMap } = normalizeWithCharMap(text);
  const findings = rules.flatMap((rule) => scanRule(rule, text, ascii, charMap));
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
    const empty = document.createElement("span");
    empty.className = "text-muted-foreground italic";
    empty.textContent = "Chưa có nội dung để rà soát.";
    container.append(empty);
    return;
  }

  // Ưu tiên tô sáng vi phạm mức BLOCK khi hai vùng trùng nhau.
  const nonOverlapping: LintFinding[] = [];
  const sorted = [...findings].sort((a, b) =>
    a.severity !== b.severity ? (a.severity === "BLOCK" ? -1 : 1) : a.span[0] - b.span[0],
  );
  for (const f of sorted) {
    if (!nonOverlapping.some((existing) => overlaps(f.span, existing.span))) {
      nonOverlapping.push(f);
    }
  }
  nonOverlapping.sort((a, b) => a.span[0] - b.span[0]);

  let cursor = 0;
  for (const f of nonOverlapping) {
    if (f.span[0] > cursor) container.append(document.createTextNode(text.slice(cursor, f.span[0])));
    const mark = document.createElement("mark");
    mark.className = f.severity === "BLOCK" ? "lint-mark-block" : "lint-mark-warn";
    mark.title = `${f.rule_id}: ${f.rewrite_guidance}`;
    mark.textContent = text.slice(f.span[0], f.span[1]);
    container.append(mark);
    cursor = f.span[1];
  }
  if (cursor < text.length) container.append(document.createTextNode(text.slice(cursor)));
}

function renderFindingCard(finding: LintFinding): HTMLElement {
  const isBlock = finding.severity === "BLOCK";
  const card = document.createElement("article");
  card.className =
    "sc-scroll-item rounded-[16px] border p-3.5 transition-colors " +
    (isBlock
      ? "border-[var(--crit-border)] bg-[var(--crit-soft)]"
      : "border-[var(--warn-border)] bg-[var(--warn-soft)]");

  const top = document.createElement("div");
  top.className = "flex flex-wrap items-center gap-2";

  const badge = document.createElement("span");
  badge.className = `sc-pill ${isBlock ? "sc-pill-fail" : "sc-pill-warn"} bg-surface font-semibold`;
  const dot = document.createElement("span");
  dot.className = "sc-pill-dot";
  const badgeTxt = document.createElement("span");
  badgeTxt.textContent = `${finding.rule_id} · ${isBlock ? "Chặn cứng" : "Cảnh báo"}`;
  badge.append(dot, badgeTxt);

  const mode = document.createElement("span");
  mode.className = "sc-tag-code ml-auto text-[11px]";
  mode.textContent = finding.match_mode === "ascii" ? "không dấu" : "có dấu";

  top.append(badge, mode);

  const matched = document.createElement("div");
  matched.className = "text-foreground mt-2 text-xs font-semibold [overflow-wrap:anywhere]";
  matched.textContent = `Cụm khớp: “${finding.matched_text}”`;

  const guide = document.createElement("p");
  guide.className = "text-foreground m-0 mt-1.5 text-xs leading-relaxed";
  guide.textContent = finding.rewrite_guidance;

  const legal = document.createElement("p");
  legal.className = "text-muted-foreground m-0 mt-1.5 text-[11.5px] leading-snug";
  legal.textContent = finding.legal_ref;

  card.append(top, matched, guide, legal);
  return card;
}

function updateVerdictHeader(
  badgeEl: HTMLElement,
  tokenEl: HTMLElement,
  statsEl: HTMLElement | null,
  result: LintResult,
) {
  const blockCount = result.findings.filter((f) => f.severity === "BLOCK").length;
  const warnCount = result.findings.filter((f) => f.severity !== "BLOCK").length;
  const labelText =
    result.status === "PASS"
      ? "Đạt tiền kiểm"
      : result.status === "WARN"
        ? "Cần chỉnh sửa"
        : "Chặn tạo tài sản";

  badgeEl.innerHTML = "";
  const vDot = document.createElement("span");
  vDot.className = "sc-pill-dot";
  const vTxt = document.createElement("span");
  vTxt.textContent = labelText;
  badgeEl.append(vDot, vTxt);
  badgeEl.className =
    "sc-pill font-semibold " +
    (result.status === "PASS"
      ? "sc-pill-pass"
      : result.status === "WARN"
        ? "sc-pill-warn"
        : "sc-pill-fail");

  tokenEl.textContent = result.token.replace(":", ": ").replace(/,/g, ", ");
  if (statsEl) {
    statsEl.textContent = `${blockCount} chặn · ${warnCount} cảnh báo`;
  }
}

function renderFindingsList(container: HTMLElement, findings: LintFinding[]) {
  container.innerHTML = "";
  if (findings.length === 0) {
    const ok = document.createElement("div");
    ok.className =
      "rounded-[16px] border border-[var(--ok-border)] bg-[var(--ok-soft)] p-4 text-xs leading-relaxed text-[var(--ok-fg)]";
    const title = document.createElement("div");
    title.className = "font-semibold";
    title.textContent = "Không phát hiện cụm vi phạm trong 16 quy tắc";
    const desc = document.createElement("p");
    desc.className = "m-0 mt-1 text-[var(--fg-secondary)]";
    desc.textContent =
      "Vẫn cần đối chiếu Phiếu công bố mỹ phẩm và gắn nhãn AI trước khi phát hành nội dung.";
    ok.append(title, desc);
    container.append(ok);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const f of findings) frag.append(renderFindingCard(f));
  container.append(frag);
}

function syncScrollCue(listEl: HTMLElement) {
  const fadeEl = document.getElementById("linter-scroll-fade");
  const hintEl = document.getElementById("linter-scroll-hint");
  const hasOverflow = listEl.scrollHeight > listEl.clientHeight + 8;
  const nearBottom = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 10;
  fadeEl?.classList.toggle("hidden", !hasOverflow || nearBottom);
  hintEl?.classList.toggle("hidden", !hasOverflow);
}

function syncPresetButtons(activeId: string | null) {
  document.querySelectorAll<HTMLButtonElement>("[data-load-vo]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.loadVo === activeId));
  });
}

/** Khởi tạo trình rà tuân thủ và gắn sự kiện tương tác cho trang `/lab/`. */
export function initComplianceLinter() {
  const rulesEl = document.getElementById("compliance-rules-data");
  const vosEl = document.getElementById("compliance-vos-data");
  const textarea = document.getElementById("linter-input") as HTMLTextAreaElement | null;
  const verdictBadge = document.getElementById("linter-verdict-badge");
  const tokenEl = document.getElementById("linter-verdict-token");
  const statsEl = document.getElementById("linter-verdict-stats");
  const charCountEl = document.getElementById("linter-char-count");
  const previewEl = document.getElementById("linter-preview");
  const findingsEl = document.getElementById("linter-findings");
  const clearBtn = document.getElementById("linter-clear-btn");

  if (!rulesEl || !vosEl || !textarea || !verdictBadge || !tokenEl || !previewEl || !findingsEl) {
    return;
  }

  const rules = JSON.parse(rulesEl.textContent ?? "[]") as ComplianceRule[];
  const vos = JSON.parse(vosEl.textContent ?? "[]") as VoScript[];

  const runLint = () => {
    const text = textarea.value;
    const result = lintCopy(text, rules);
    if (charCountEl) charCountEl.textContent = `${text.length} ký tự`;
    updateVerdictHeader(verdictBadge, tokenEl, statsEl, result);
    renderHighlightedPreview(previewEl, text, result.findings);
    renderFindingsList(findingsEl, result.findings);
    requestAnimationFrame(() => syncScrollCue(findingsEl));
  };

  findingsEl.addEventListener("scroll", () => syncScrollCue(findingsEl), { passive: true });
  window.addEventListener("resize", () => syncScrollCue(findingsEl));

  document.querySelectorAll<HTMLButtonElement>("[data-load-vo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = vos.find((v) => v.id === btn.dataset.loadVo);
      if (!found) return;
      textarea.value = found.script;
      findingsEl.scrollTop = 0;
      syncPresetButtons(found.id);
      runLint();
    });
  });

  clearBtn?.addEventListener("click", () => {
    textarea.value = "";
    syncPresetButtons(null);
    runLint();
    textarea.focus();
  });

  textarea.addEventListener("input", () => {
    const matched = vos.find((v) => v.script === textarea.value);
    syncPresetButtons(matched?.id ?? null);
    runLint();
  });

  runLint();
}

initComplianceLinter();
