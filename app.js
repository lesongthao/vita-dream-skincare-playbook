/**
 * Điểm khởi chạy chính cho SOLA LAB · Performance Creative OS.
 * Tải dữ liệu thật từ ./data/creatives.json, ./assets/sola-lab-master-dag.json và ./assets/PLAYBOOK.md.
 */
import { escapeHtml, formatCredits, formatVnNumber } from "./js/utils.js";
import { initArchitectureSection } from "./js/dag.js";
import { initComplianceLinter } from "./js/linter.js";
import { initCreativeMatrix } from "./js/matrix.js";
import { initAdSimulator } from "./js/simulator.js";
import { initMediaKitAndEconomics } from "./js/kit.js";

function renderHeroAnchors(items, onInspect) {
  const container = document.getElementById("hero-anchor-pair");
  if (!container) return;
  const anchors = items.filter((i) => i.funnel === "ANCHOR");
  container.innerHTML = anchors
    .map(
      (a) => `
    <button type="button" class="anchor-mini-card" data-hero-inspect="${escapeHtml(a.id)}">
      <div class="anchor-mini-media">
        <img src="./${escapeHtml(a.asset_path)}" alt="${escapeHtml(a.id)}" />
      </div>
      <div class="anchor-mini-info">
        <div class="anchor-mini-top">
          <span class="anchor-mini-code">${escapeHtml(a.id)}</span>
          <span class="badge badge-pass">QC ${escapeHtml(a.qc?.qc_score)}</span>
        </div>
        <p class="anchor-mini-desc">${escapeHtml(a.id === "ANCHOR_01" ? "Packshot chai gốc 1024×1024" : "Macro gel nước 1024×1024")}</p>
      </div>
    </button>
  `
    )
    .join("");

  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-hero-inspect]");
    if (!btn) return;
    onInspect(btn.dataset.heroInspect);
  });
}

function renderHeroKpis(summary) {
  const container = document.getElementById("hero-kpis");
  if (!container || !summary) return;

  const counts = summary.counts || {};
  const credits = summary.credits || {};
  const qc = summary.qc_summary || {};

  const kpis = [
    {
      label: "Tổng ấn phẩm thật",
      value: `${summary.total_artifacts} tệp`,
      sub: `${counts.anchors} Anchor · ${counts.ads_images} Ảnh Ads · ${counts.videos} Video 4s · ${counts.voiceovers} Voice · ${counts.music} BGM`,
    },
    {
      label: "Kiểm định Python QC",
      value: `${qc.pass_count}/${summary.total_artifacts} PASS`,
      sub: `Điểm trung bình ${formatVnNumber(qc.avg_score, 1)}/100 · ${qc.warn_count} cảnh báo Safe-Zone`,
    },
    {
      label: "Master Workflow DAG",
      value: `${summary.workflow_nodes} nút / ${summary.workflow_edges} luồng`,
      sub: "5 làn xử lý tự động xuất trực tiếp từ Vita Dream",
    },
    {
      label: "Tổng chi phí thực đo",
      value: `${formatCredits(credits.total)} cr`,
      sub: `$${formatVnNumber(credits.est_usd_commercial, 2)} thương mại · $${formatVnNumber(credits.est_usd_vingroup, 2)} nội bộ Vingroup`,
    },
    {
      label: "Tổng dung lượng lô",
      value: `${formatVnNumber(qc.total_media_mb, 2)} MB`,
      sub: `Render ${formatCredits(credits.render)} cr + Overhead ${formatCredits(credits.overhead)} cr`,
    },
  ];

  container.innerHTML = kpis
    .map(
      (k) => `
    <div class="kpi-card">
      <span class="kpi-label">${escapeHtml(k.label)}</span>
      <strong class="kpi-value">${escapeHtml(k.value)}</strong>
      <span class="kpi-sub">${escapeHtml(k.sub)}</span>
    </div>
  `
    )
    .join("");
}

function initNavigation() {
  const topbar = document.getElementById("topbar");
  const nav = document.getElementById("main-nav");
  const toggleBtn = document.getElementById("btn-nav-toggle");
  const links = Array.from(document.querySelectorAll(".nav-link[data-section]"));

  const closeMenu = () => {
    nav?.classList.remove("open");
    toggleBtn?.setAttribute("aria-expanded", "false");
  };

  toggleBtn?.addEventListener("click", () => {
    const isOpen = nav?.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });

  links.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (e) => {
    if (nav?.classList.contains("open") && topbar && !topbar.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav?.classList.contains("open")) {
      closeMenu();
    }
  });

  const sections = links
    .map((l) => document.getElementById(l.dataset.section))
    .filter(Boolean);

  if (sections.length) {
    let rafPending = false;
    const updateActiveNav = () => {
      rafPending = false;
      const anchorOffset = 140;
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      let activeId = sections[0].id;

      if (nearBottom) {
        activeId = sections[sections.length - 1].id;
      } else {
        for (const sec of sections) {
          if (sec.getBoundingClientRect().top <= anchorOffset) {
            activeId = sec.id;
          }
        }
      }

      links.forEach((l) => {
        l.classList.toggle("active", l.dataset.section === activeId);
      });
    };

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(updateActiveNav);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateActiveNav();
  }
}

async function bootstrap() {
  initNavigation();

  try {
    const [creativesRes, dagRes, playbookRes] = await Promise.all([
      fetch("./data/creatives.json"),
      fetch("./assets/sola-lab-master-dag.json"),
      fetch("./assets/PLAYBOOK.md"),
    ]);

    if (!creativesRes.ok || !dagRes.ok || !playbookRes.ok) {
      throw new Error("Không thể tải đầy đủ tệp dữ liệu cục bộ.");
    }

    const [creativesData, dagData, playbookMd] = await Promise.all([
      creativesRes.json(),
      dagRes.json(),
      playbookRes.text(),
    ]);

    renderHeroKpis(creativesData.summary);
    initArchitectureSection(dagData, playbookMd);
    initComplianceLinter();

    const simApi = initAdSimulator(creativesData.items);
    const matrixApi = initCreativeMatrix(creativesData.items, {
      onOpenInSimulator: (item) => simApi?.openItemInSimulator(item),
    });

    renderHeroAnchors(creativesData.items, (id) => matrixApi.openInspector(id));
    initMediaKitAndEconomics(creativesData, {
      onInspectItem: (id) => matrixApi.openInspector(id),
    });
  } catch (err) {
    const kpiBox = document.getElementById("hero-kpis");
    if (kpiBox) {
      kpiBox.innerHTML = `
        <div class="kpi-card" style="grid-column:1 / -1">
          <span class="kpi-label">Lỗi tải dữ liệu</span>
          <strong class="kpi-value">Không thể đọc tệp JSON/Markdown</strong>
          <span class="kpi-sub">Vui lòng mở ứng dụng qua máy chủ HTTP (GitHub Pages hoặc <code>python -m http.server</code>). Chi tiết: ${escapeHtml(err.message)}</span>
        </div>
      `;
    }
  }
}

bootstrap();
