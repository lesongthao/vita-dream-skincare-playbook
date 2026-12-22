/**
 * Tìm nhanh phía trình duyệt (hỗ trợ tiếng Việt có dấu và không dấu đ→d)
 * cho hộp thoại ⌘K / Ctrl K.
 */

interface SearchEntry {
  kind: string;
  title: string;
  subtitle: string;
  href: string;
  keywords: string;
}

function normalizeQuery(input: string): string {
  return input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function createResultNode(entry: SearchEntry): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = entry.href;
  link.setAttribute("role", "option");
  link.className =
    "hover:bg-surface-subtle focus:bg-surface-subtle flex items-start justify-between gap-3 rounded-sm px-3 py-2.5 transition-colors";

  const left = document.createElement("div");
  left.className = "min-w-0";

  const title = document.createElement("div");
  title.className = "text-foreground truncate text-sm font-medium";
  title.textContent = entry.title;

  const sub = document.createElement("div");
  sub.className = "text-muted-foreground truncate text-xs";
  sub.textContent = entry.subtitle;

  left.append(title, sub);

  const badge = document.createElement("span");
  badge.className =
    "border-border bg-background text-muted-foreground shrink-0 rounded-sm border px-1.5 py-0.5 font-mono text-[10px]";
  badge.textContent = entry.kind;

  link.append(left, badge);
  return link;
}

function initQuickSearch() {
  const dialog = document.getElementById("quick-search-dialog") as HTMLDialogElement | null;
  const input = document.getElementById("quick-search-input") as HTMLInputElement | null;
  const resultsEl = document.getElementById("quick-search-results");
  const closeBtn = document.getElementById("quick-search-close");
  const indexEl = document.getElementById("quick-search-index");

  if (!dialog || !input || !resultsEl || !indexEl) return;

  let entries: SearchEntry[] = [];
  try {
    entries = JSON.parse(indexEl.textContent ?? "[]") as SearchEntry[];
  } catch {
    entries = [];
  }

  const normalized = entries.map((entry) => ({
    entry,
    hay: normalizeQuery(`${entry.kind} ${entry.title} ${entry.subtitle} ${entry.keywords}`),
  }));

  function render(query: string) {
    if (!resultsEl) return;
    resultsEl.innerHTML = "";
    const q = normalizeQuery(query);
    const matches = q
      ? normalized.filter((item) => item.hay.includes(q)).slice(0, 18)
      : normalized.slice(0, 12);

    if (matches.length === 0) {
      const empty = document.createElement("p");
      empty.className = "text-muted-foreground px-3 py-8 text-center text-sm";
      empty.textContent = "Không tìm thấy mục phù hợp. Thử từ khóa khác như Nucadamia, CR01, speech-vo.";
      resultsEl.append(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of matches) {
      frag.append(createResultNode(item.entry));
    }
    resultsEl.append(frag);
  }

  function openDialog() {
    if (!dialog || !input) return;
    if (!dialog.open) {
      dialog.showModal();
    }
    render(input.value);
    requestAnimationFrame(() => input.focus());
  }

  document.querySelectorAll("[data-open-search]").forEach((btn) => {
    btn.addEventListener("click", openDialog);
  });

  closeBtn?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) {
        dialog.close();
      } else {
        openDialog();
      }
    }
  });
}

initQuickSearch();
