/**
 * Điểm khởi chạy bản xem trước cục bộ bài tập ngày 1 hướng A (SOLA LAB trên Vita Dream).
 * Nạp dữ liệu thực, điều phối 4 mục chính, hộp thoại Tìm nhanh (Ctrl K) và Ghi nhận giấy phép MIT.
 */
import { escapeHtml, foldVietnamese, icon, openAppDialog, pauseExternalMedia, showToast } from "./js/utils.js";
import { getCreativeInfo } from "./js/catalog.js";
import { computeDagLayout } from "./js/dag-viewer.js";
import { renderOverviewView } from "./js/overview.js";
import { openPlaybookModal, renderPlaybookView, setHighlightedDagNode, setPlaybookSubtab } from "./js/architecture.js";
import { openItemInspector, renderCreativesView } from "./js/matrix.js";
import { revealPreview, renderPreviewView, selectSimulatorTargetForItem } from "./js/simulator.js";

const VIEW_CONFIG = {
  overview: { label: "Tổng quan", title: "Tổng quan - SOLA LAB trên Vita Dream" },
  playbook: { label: "Quy trình Playbook", title: "Quy trình Playbook - SOLA LAB" },
  creatives: { label: "20 sản phẩm", title: "20 sản phẩm - SOLA LAB" },
  preview: { label: "Xem thử hiển thị", title: "Xem thử hiển thị - SOLA LAB" },
};

const VALID_VIEWS = Object.keys(VIEW_CONFIG);

function resolveInitialView() {
  const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  return VALID_VIEWS.includes(hash) ? hash : "overview";
}

function buildSearchCatalog(ctx) {
  const viewEntries = [
    {
      title: "Tổng quan bài làm",
      sub: "Thương hiệu giả định SOLA LAB",
      kind: "Mục 1",
      icon: "eye",
      searchText: foldVietnamese("tong quan bai lam mau tham chieu sola lab"),
      run: () => ctx.navigate("overview"),
    },
    {
      title: "Hai phiên bản quy trình",
      sub: "Sơ đồ 18 bước và bản nháp 23 bước chưa chạy",
      kind: "Mục 2",
      icon: "workflow",
      searchText: foldVietnamese("quy trinh playbook vita dream so do 18 buoc ban nhap 23 buoc doi chieu tu mau"),
      run: () => ctx.navigate("playbook", "summary"),
    },
    {
      title: "Đọc tài liệu PLAYBOOK.md gốc",
      sub: "Xem hoặc tải toàn văn tệp tài liệu quy trình",
      kind: "Tài liệu",
      icon: "document",
      searchText: foldVietnamese("tai lieu playbook md day du dau vao dau ra"),
      run: () => openPlaybookModal(ctx),
    },
    {
      title: "Thư viện 20 sản phẩm",
      sub: "2 ảnh mẫu tham chiếu, 12 ảnh biến thể, 3 video 4 giây và 3 tệp âm thanh rời",
      kind: "Mục 3",
      icon: "image",
      searchText: foldVietnamese("thu vien 20 san pham hoan thanh anh mau tham chieu video giong doc ai nhac nen"),
      run: () => ctx.navigate("creatives"),
    },
    {
      title: "Khung mô phỏng bố cục hiển thị",
      sub: "Thử vùng chừa ước lượng trong khung 9:16, 4:5 và 1:1",
      kind: "Mục 4",
      icon: "phone",
      searchText: foldVietnamese("xem thu hien thi mo phong tiktok reels facebook shopee vung an toan"),
      run: () => ctx.navigate("preview"),
    },
  ];

  const productEntries = (ctx.creatives.items || []).map((item) => {
    const info = getCreativeInfo(item);
    return {
      id: item.id,
      title: info.title,
      sub: `${info.caption}`,
      kind: info.cornerTag || "Sản phẩm",
      icon: item.modality === "video" ? "video" : item.modality === "image" ? "image" : "volume",
      searchText: foldVietnamese(
        `${info.title} ${info.shortTitle} ${item.file} ${info.roleLabel} ${info.groupLabel} ${info.caption} ${info.hook} ${info.channel} ${item.model} ${item.ratio} ${item.id}`
      ),
      run: () => ctx.openInspector(item.id),
    };
  });

  const stepEntries = [ctx.dag, ctx.revised].flatMap((source) => {
    const { nodes, isRevised } = computeDagLayout(source);
    return nodes.map((node) => ({
      id: node.id,
      title: node.title,
      sub: `${node.id} / ${node.origLabel}`,
      kind: isRevised ? "Nháp chưa chạy" : "Ban đầu",
      icon: "workflow",
      searchText: foldVietnamese(
        `${node.title} ${node.typeLabel} ${node.short} ${node.desc} ${node.id} ${node.origLabel}`
      ),
      run: () => {
        setHighlightedDagNode(node.id, isRevised);
        ctx.navigate("playbook");
        document.getElementById("dag-node-inspector")?.scrollIntoView({ block: "center" });
      },
    }));
  });

  return { viewEntries, productEntries, stepEntries };
}

function openQuickSearchDialog(ctx, catalog) {
  openAppDialog({
    title: "Tìm nhanh",
    subtitle: "Tìm theo tên, tỉ lệ hoặc bước trong quy trình.",
    size: "compact",
    bodyHtml: `
      <div class="cmd-search-wrap">
        <label class="cmd-input-box" for="quick-search-input">
          ${icon("search")}
          <input id="quick-search-input" type="search" placeholder="Mẫu chai, 9:16, nắng 38…" autocomplete="off">
        </label>
        <div class="cmd-list" id="quick-search-list" role="listbox" aria-label="Kết quả tìm nhanh"></div>
      </div>
    `,
    onMount({ dialog, bodyEl }) {
      const input = bodyEl.querySelector("#quick-search-input");
      const listEl = bodyEl.querySelector("#quick-search-list");
      let matches = [];
      let activeIdx = 0;

      const filterMatches = (raw) => {
        const q = foldVietnamese(raw.trim());
        if (!q) {
          return [...catalog.viewEntries, ...catalog.productEntries.slice(0, 5)];
        }
        return [
          ...catalog.productEntries.filter((x) => x.searchText.includes(q)),
          ...catalog.stepEntries.filter((x) => x.searchText.includes(q)),
          ...catalog.viewEntries.filter((x) => x.searchText.includes(q)),
        ].sort((a, b) => Number(b.id?.toLowerCase() === q) - Number(a.id?.toLowerCase() === q));
      };

      const renderList = () => {
        listEl.scrollTop = 0;
        matches = filterMatches(input.value);
        activeIdx = matches.length ? 0 : -1;
        if (!matches.length) {
          listEl.innerHTML = '<p class="cmd-empty" role="status">Không tìm thấy sản phẩm hoặc bước phù hợp.</p>';
          return;
        }
        listEl.innerHTML = matches
          .map(
            (entry, idx) => `
            <button type="button" class="cmd-item${idx === activeIdx ? " is-active" : ""}" role="option" aria-selected="${idx === activeIdx}" data-cmd-idx="${idx}">
              <span class="cmd-item-icon">${icon(entry.icon)}</span>
              <span class="cmd-item-copy">
                <strong>${escapeHtml(entry.title)}</strong>
                <small>${escapeHtml(entry.sub)}</small>
              </span>
              <span class="subtle-badge">${escapeHtml(entry.kind)}</span>
            </button>`
          )
          .join("");
      };

      const setActive = (nextIdx) => {
        if (!matches.length) return;
        activeIdx = (nextIdx + matches.length) % matches.length;
        listEl.querySelectorAll("[data-cmd-idx]").forEach((btn, idx) => {
          const on = idx === activeIdx;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-selected", String(on));
          if (on) btn.scrollIntoView({ block: "nearest" });
        });
      };

      const executeAt = (idx) => {
        const chosen = matches[idx];
        if (!chosen) return;
        dialog.close();
        chosen.run();
      };

      input.addEventListener("input", renderList);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          dialog.close();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setActive(activeIdx + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActive(activeIdx - 1);
        } else if (e.key === "Enter" && activeIdx >= 0) {
          e.preventDefault();
          executeAt(activeIdx);
        }
      });

      listEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cmd-idx]");
        if (btn) executeAt(Number(btn.dataset.cmdIdx));
      });

      renderList();
      window.requestAnimationFrame(() => input.focus());
    },
  });
}

function openLicenseDialog(noticeText) {
  const safeText = noticeText?.trim() || "Không đọc được tệp THIRD_PARTY_NOTICES.txt.";
  openAppDialog({
    title: "Nguồn tham khảo giao diện",
    subtitle: "Ghi chú đi kèm bản thiết kế trước. Chưa đối chiếu độc lập giấy phép của từng nguồn.",
    size: "wide",
    bodyHtml: `<pre class="license-pre">${escapeHtml(safeText)}</pre>`,
  });
}

function wireDialogShell(dialog) {
  if (!dialog) return;
  document.getElementById("dialog-close")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialog.querySelectorAll("audio,video").forEach(media => media.pause());
    document.getElementById("dialog-body").replaceChildren();
    document.getElementById("dialog-foot").replaceChildren();
  });
}

function wireMobileMenu() {
  const menuBtn = document.getElementById("btn-mobile-menu");
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!menuBtn || !drawer) return () => {};

  const setOpen = (isOpen) => {
    drawer.hidden = !isOpen;
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  };

  menuBtn.addEventListener("click", () => setOpen(drawer.hidden));
  document.addEventListener("click", (e) => {
    if (drawer.hidden) return;
    if (!drawer.contains(e.target) && !menuBtn.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) setOpen(false);
  });

  return () => setOpen(false);
}

async function bootstrap() {
  const pageRoot = document.getElementById("page-root");
  const appDialog = document.getElementById("app-dialog");
  if (!pageRoot) return;

  wireDialogShell(appDialog);
  const closeMobileMenu = wireMobileMenu();

  try {
    const [creativesRes, dagRes, revisedRes, pbRes, licenseRes] = await Promise.all([
      fetch("./data/creatives.json"),
      fetch("./assets/sola-lab-master-dag.json"),
      fetch("./assets/sola-lab-revised-draft.json"),
      fetch("./assets/PLAYBOOK.md"),
      fetch("./THIRD_PARTY_NOTICES.txt"),
    ]);

    if (!creativesRes.ok) {
      throw new Error(`Không nạp được dữ liệu 20 sản phẩm (mã HTTP ${creativesRes.status}).`);
    }

    const creatives = await creativesRes.json();
    if (!dagRes.ok || !revisedRes.ok || !pbRes.ok) throw new Error("Thiếu sơ đồ hoặc tài liệu Playbook. Hãy tải lại trang.");
    const dag = await dagRes.json();
    const revised = await revisedRes.json();
    const playbookMd = await pbRes.text();
    const licenseText = licenseRes.ok ? await licenseRes.text() : "";

    let currentView = "";

    const syncNavState = (view) => {
      document.querySelectorAll(".nav-tab, .mobile-nav-tab").forEach((btn) => {
        const active = btn.dataset.view === view;
        if (active) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
      document.title = VIEW_CONFIG[view]?.title || VIEW_CONFIG.overview.title;
    };

    const renderView = (targetView, { pushHash = true } = {}) => {
      const view = VALID_VIEWS.includes(targetView) ? targetView : "overview";
      currentView = view;
      closeMobileMenu();
      pauseExternalMedia();
      syncNavState(view);

      if (view === "overview") renderOverviewView(pageRoot, ctx);
      else if (view === "playbook") renderPlaybookView(pageRoot, ctx);
      else if (view === "creatives") renderCreativesView(pageRoot, ctx);
      else if (view === "preview") renderPreviewView(pageRoot, ctx);

      if (pushHash && window.location.hash !== `#${view}`) {
        window.history.replaceState(null, "", `#${view}`);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    const ctx = {
      creatives,
      dag,
      revised,
      playbookMd,
      navigate(view, subtab) {
        if (view === "playbook" && subtab) setPlaybookSubtab(subtab);
        renderView(view);
      },
      openInspector(itemId) {
        openItemInspector(itemId, ctx);
      },
      openInSimulator(item) {
        selectSimulatorTargetForItem(item, creatives.items || []);
        renderView("preview");
        revealPreview(pageRoot, ["audio", "music"].includes(item.modality));
      },
    };

    const searchCatalog = buildSearchCatalog(ctx);

    document.getElementById("brand-home-btn")?.addEventListener("click", () => renderView("overview"));
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => renderView(btn.dataset.view));
    });
    document.querySelectorAll("[data-jump-view]").forEach((btn) => {
      btn.addEventListener("click", () => renderView(btn.dataset.jumpView));
    });
    document.getElementById("btn-open-search")?.addEventListener("click", () => {
      closeMobileMenu();
      openQuickSearchDialog(ctx, searchCatalog);
    });
    document.getElementById("btn-open-license")?.addEventListener("click", () => {
      openLicenseDialog(licenseText);
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        closeMobileMenu();
        openQuickSearchDialog(ctx, searchCatalog);
      }
    });

    window.addEventListener("hashchange", () => {
      const next = resolveInitialView();
      if (next !== currentView) renderView(next, { pushHash: false });
    });

    renderView(resolveInitialView(), { pushHash: false });
  } catch (err) {
    console.error("Lỗi khởi chạy bản xem trước SOLA LAB:", err);
    showToast("Không thể nạp dữ liệu bài làm cục bộ.", true);
    pageRoot.innerHTML = `
      <div class="container">
        <div class="empty-box">
          <h2>Không thể nạp dữ liệu bài làm</h2>
          <p>${escapeHtml(err instanceof Error ? err.message : String(err))}</p>
        </div>
      </div>`;
  }
}

bootstrap();
