/**
 * Điểm khởi chạy SOLA LAB Performance Creative OS trên nền tảng SoftUI:
 * nạp toàn bộ dữ liệu thực, điều phối 5 Dock View, Tìm kiếm toàn cục (⌘K) và Menu tác vụ nhanh.
 */
import { escapeHtml, foldVietnamese, icon, pauseExternalMedia, downloadTextFile, exportCampaignCsv, showToast } from "./js/utils.js";
import { renderOverviewView } from "./js/overview.js";
import { renderMatrixView, openItemInspector } from "./js/matrix.js";
import { renderSimulatorView, selectSimulatorTargetForItem } from "./js/simulator.js";
import { renderArchitectureView, setHighlightedDagNode } from "./js/architecture.js";
import { renderKitView } from "./js/kit.js";

const workspace = document.getElementById("workspace");
const content = document.getElementById("page-content");
const appDialog = document.getElementById("app-dialog");

let featherFrame = 0;
function updateFeather() {
  featherFrame = 0;
  if (!content) return;
  const max = Math.max(0, content.scrollHeight - content.clientHeight);
  const size = Math.min(26, Math.max(14, content.clientHeight * 0.05));
  const top = max > 1 && content.scrollTop > 1 ? Math.min(size, content.scrollTop) : 0;
  const bottom = max > 1 && max - content.scrollTop > 1 ? Math.min(size, max - content.scrollTop) : 0;
  content.style.setProperty("--content-fade-top", `${top}px`);
  content.style.setProperty("--content-fade-bottom", `${bottom}px`);
}
function queueFeather() {
  if (!featherFrame) featherFrame = requestAnimationFrame(updateFeather);
}

function fitOverviewDial() {
  const dial = content?.querySelector(".overview-dial");
  const amount = dial?.querySelector("strong");
  if (!dial || !amount) return;
  const available = dial.clientWidth * 0.62;
  const scale = Math.min(1, available / Math.max(1, amount.offsetWidth));
  amount.style.setProperty("--dial-amount-scale", String(scale));
}

function initGlobalSearch(ctx) {
  const box = document.getElementById("global-search");
  const input = document.getElementById("global-search-input");
  const resultsEl = document.getElementById("global-search-results");
  if (!box || !input || !resultsEl) return;

  const nav = window.GlassNavigation;
  const pageEntries = Object.entries(nav.groups).flatMap(([view, list]) =>
    list.map(([label, iconName]) => ({
      title: label,
      sub: view === "overview" ? "Tổng quan" : view === "matrix" ? "Ma trận 20 ấn phẩm" : view === "simulator" ? "Mô phỏng Ads" : view === "architecture" ? "Kiến trúc và Playbook" : "Media Buying Kit",
      kind: "Trang",
      icon: iconName,
      searchText: foldVietnamese(`${label} ${view}`),
      run: () => ctx.navigate(view, label),
    }))
  );

  const artifactEntries = (ctx.creatives.items || []).map((item) => ({
    title: item.id,
    sub: `${item.funnel} · ${item.ratio} · ${item.hook}`,
    kind: "Ấn phẩm",
    icon: item.modality === "video" ? "video" : item.modality === "image" ? "image" : "volume",
    searchText: foldVietnamese(`${item.id} ${item.hook} ${item.primary_copy} ${item.model} ${item.ratio} ${item.funnel} ${item.channel} ${item.angle_label}`),
    run: () => ctx.openInspector(item.id),
  }));

  const dagEntries = (ctx.dag.draft?.nodes || []).map((node) => ({
    title: `${node.id} (${node.label})`,
    sub: node.config?.prompt || `Nút loại ${node.type}`,
    kind: "Nút DAG",
    icon: "workflow",
    searchText: foldVietnamese(`${node.id} ${node.label} ${node.type} ${node.config?.prompt || ""}`),
    run: () => {
      setHighlightedDagNode(node.id);
      ctx.navigate("architecture", "Sơ đồ 18-Node DAG");
    },
  }));

  let entries = [];
  let selectedIdx = -1;

  const buildMatches = (rawQuery) => {
    const q = foldVietnamese(rawQuery.trim());
    if (!q) {
      return [...pageEntries.slice(0, 4), ...artifactEntries.slice(0, 4), ...dagEntries.slice(0, 2)];
    }
    const hits = [
      ...artifactEntries.filter((x) => x.searchText.includes(q)),
      ...dagEntries.filter((x) => x.searchText.includes(q)),
      ...pageEntries.filter((x) => x.searchText.includes(q)),
    ];
    return hits.slice(0, 10);
  };

  const renderResults = () => {
    entries = buildMatches(input.value);
    selectedIdx = -1;
    input.removeAttribute("aria-activedescendant");
    resultsEl.innerHTML = entries.length
      ? entries
          .map(
            (e, idx) => `
          <div class="global-search-option" id="search-opt-${idx}" role="option" aria-selected="false" data-search-idx="${idx}">
            ${icon(e.icon)}
            <span class="search-title-col">
              <strong>${escapeHtml(e.title)}</strong>
              <span class="search-sub">${escapeHtml(e.sub)}</span>
            </span>
            <small>${escapeHtml(e.kind)}</small>
          </div>`
          )
          .join("")
      : '<p class="search-empty" role="status">Không tìm thấy ấn phẩm, nút DAG hoặc trang phù hợp.</p>';
    resultsEl.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  const setActive = (idx) => {
    const opts = [...resultsEl.querySelectorAll('[role="option"]')];
    opts.forEach((o, i) => o.setAttribute("aria-selected", String(i === idx)));
    selectedIdx = idx;
    if (opts[idx]) {
      input.setAttribute("aria-activedescendant", opts[idx].id);
      opts[idx].scrollIntoView({ block: "nearest" });
    }
  };

  const openSearch = () => {
    box.classList.add("is-open");
    renderResults();
  };

  const closeSearch = () => {
    box.classList.remove("is-open");
    resultsEl.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    selectedIdx = -1;
  };

  const runEntry = (idx) => {
    const entry = entries[idx];
    if (!entry) return;
    closeSearch();
    input.value = "";
    input.blur();
    entry.run();
  };

  input.addEventListener("focus", openSearch);
  input.addEventListener("input", renderResults);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeSearch();
      input.blur();
    } else if (e.key === "ArrowDown" && entries.length) {
      e.preventDefault();
      setActive((selectedIdx + 1) % entries.length);
    } else if (e.key === "ArrowUp" && entries.length) {
      e.preventDefault();
      setActive(selectedIdx <= 0 ? entries.length - 1 : selectedIdx - 1);
    } else if (e.key === "Enter" && entries.length) {
      e.preventDefault();
      runEntry(selectedIdx >= 0 ? selectedIdx : 0);
    }
  });

  resultsEl.addEventListener("mousedown", (e) => {
    if (e.target.closest("[data-search-idx]")) e.preventDefault();
  });
  resultsEl.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-search-idx]");
    if (opt) runEntry(Number(opt.dataset.searchIdx));
  });

  document.addEventListener("pointerdown", (e) => {
    if (!box.contains(e.target)) closeSearch();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (appDialog?.open) appDialog.close();
      input.focus();
      openSearch();
    }
  });
}

function initAccountActions(ctx) {
  document.getElementById("action-open-playbook")?.addEventListener("click", () => {
    window.GlassNavigation?.closeAccountMenu();
    ctx.navigate("architecture", "Playbook (Inputs → Outputs)");
  });
  document.getElementById("action-download-dag")?.addEventListener("click", () => {
    window.GlassNavigation?.closeAccountMenu();
    downloadTextFile("sola-lab-master-dag.json", JSON.stringify(ctx.dag, null, 2), "application/json;charset=utf-8");
  });
  document.getElementById("action-export-csv")?.addEventListener("click", () => {
    window.GlassNavigation?.closeAccountMenu();
    const coreRows = (ctx.creatives.items || []).filter(
      (i) => i.funnel !== "ANCHOR" && i.modality !== "audio" && i.modality !== "music"
    );
    exportCampaignCsv(coreRows);
  });
}

async function bootstrap() {
  try {
    const [creativesRes, auditRes, dagRes, pbRes] = await Promise.all([
      fetch("./data/creatives.json"),
      fetch("./data/qc_audit.json"),
      fetch("./assets/sola-lab-master-dag.json"),
      fetch("./assets/PLAYBOOK.md"),
    ]);

    if (!creativesRes.ok) throw new Error("Không thể nạp data/creatives.json");

    const creatives = await creativesRes.json();
    const qcAudit = auditRes.ok ? await auditRes.json() : { summary: {}, items: [] };
    const dag = dagRes.ok ? await dagRes.json() : { draft: { nodes: [], edges: [] } };
    const playbookMd = pbRes.ok ? await pbRes.text() : "";

    let currentKey = "";

    const ctx = {
      creatives,
      qcAudit,
      dag,
      playbookMd,
      fitDial: fitOverviewDial,
      navigate(view, subview) {
        window.GlassNavigation?.navigate(view, subview);
      },
      openInspector(itemId) {
        openItemInspector(itemId, ctx);
      },
      openInSimulator(item) {
        const subview = selectSimulatorTargetForItem(item, creatives.items || []);
        window.GlassNavigation?.navigate("simulator", subview);
      },
    };

    const renderRoute = (view, subview, animate = true) => {
      const nextKey = `${view}::${subview}`;
      const entering = animate && currentKey && currentKey !== nextKey;
      currentKey = nextKey;

      const draw = () => {
        pauseExternalMedia();
        window.GlassSelect?.closeMenu();
        content.scrollTop = 0;

        if (view === "overview") renderOverviewView(content, ctx, subview);
        else if (view === "matrix") renderMatrixView(content, ctx, subview);
        else if (view === "simulator") renderSimulatorView(content, ctx, subview);
        else if (view === "architecture") renderArchitectureView(content, ctx, subview);
        else if (view === "kit") renderKitView(content, ctx, subview);

        window.GlassSelect?.enhanceAll(content);
        if (entering) window.GlassMotion?.mount(content, { enter: true });
        fitOverviewDial();
        queueFeather();
      };

      if (entering && window.GlassMotion?.swap) window.GlassMotion.swap(content, draw, { enter: true });
      else draw();
    };

    workspace.addEventListener("viewchange", (e) => {
      const { view, subview } = e.detail || {};
      renderRoute(view || workspace.dataset.view, subview || workspace.dataset.subview, true);
    });

    // Đóng dialog khi nhấn ra vùng nền mờ bên ngoài khung hộp thoại
    appDialog?.addEventListener("click", (e) => {
      if (e.target === appDialog) appDialog.close();
    });

    content.addEventListener("scroll", queueFeather, { passive: true });
    window.addEventListener("resize", () => {
      fitOverviewDial();
      queueFeather();
    });
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        fitOverviewDial();
        queueFeather();
      }).observe(content);
    }

    initGlobalSearch(ctx);
    initAccountActions(ctx);

    renderRoute(workspace.dataset.view || "overview", workspace.dataset.subview || "Tổng quan chiến dịch", false);
  } catch (err) {
    console.error("Lỗi khởi chạy SOLA LAB OS:", err);
    showToast("Không thể nạp dữ liệu chiến dịch. Vui lòng kiểm tra kết nối tệp tĩnh.", true);
    if (content) {
      content.innerHTML = `<div class="glass-card empty-state"><h3>Không thể nạp dữ liệu</h3><p>${escapeHtml(err.message)}</p></div>`;
    }
  }
}

bootstrap();
