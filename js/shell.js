/* Bộ điều phối vỏ SoftUI: Điều hướng 5 Dock View, Submenu trượt, Dock mobile và Menu tài khoản. */
(() => {
  const G = window.GlassGeometry;
  const { clamp, smoothstep } = G;
  const tabs = [...document.querySelectorAll('[data-view][role="tab"]')];
  const workspace = document.getElementById("workspace");
  const status = document.getElementById("navigation-status");
  const dock = document.querySelector(".dock");
  const dockTabs = document.querySelector(".dock-tabs");
  const dockOutline = document.querySelector(".dock-outline");
  const desktopDockViewBox = dockOutline.getAttribute("viewBox");
  const contour = document.getElementById("dock-contour");
  const indicator = document.querySelector(".active-indicator");
  const mobileDock = window.matchMedia("(max-width: 650px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionReduced = () => reducedMotion.matches || document.documentElement.dataset.motion === "reduced";
  const pageTitle = document.getElementById("page-title");
  const pageTitleText = document.getElementById("page-title-text");
  const pageTitleIcon = document.getElementById("page-title-icon");
  const submenuContent = document.querySelector(".sub-menu-content");
  const shell = document.querySelector(".dashboard-shell");
  const baseContour = document.getElementById("panel-base-contour");
  const liquidEdge = document.getElementById("panel-liquid-edge");
  const panelContour = document.getElementById("panel-contour");
  const panelEdge = document.getElementById("panel-edge");
  const globalSearch = document.getElementById("global-search");
  const searchSection = document.getElementById("panel-search-section");
  const searchFillContour = document.getElementById("panel-search-fill-contour");
  const searchRimContour = document.getElementById("panel-search-recess-contour");
  const submenu = document.getElementById("sub-menu");
  const submenuItems = document.getElementById("sub-menu-items");
  const submenuToggle = document.getElementById("mobile-submenu-toggle");
  const submenuStaticEdge = document.getElementById("sub-menu-static-edge");
  const submenuLiquidEdge = document.getElementById("sub-menu-liquid-edge");
  const submenuEdge = document.getElementById("sub-menu-edge");
  const accountMenu = document.getElementById("account-menu");
  const accountToggle = document.getElementById("account-toggle");
  const accountDropdown = document.getElementById("account-dropdown");

  const panelInset = 1.5;
  const searchStripHeight = 68;
  let selectedTab = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  let frame = 0;
  let lastTime = 0;
  let velocity = 0;
  let layout;
  let pullY = null;
  let pullStrength = 1;
  let notchProgress = 1;
  let hoverTab = null;
  let hoverTarget = 0;
  let hoverStrength = 0;
  let hoverY = null;
  let hoverTargetY = null;

  function centerOf(tab) {
    const horizontal = mobileDock.matches;
    let center = (horizontal ? tab.offsetWidth : tab.offsetHeight) / 2;
    for (let el = tab; el && el !== dock; el = el.offsetParent) {
      center += horizontal ? el.offsetLeft : el.offsetTop;
    }
    return center;
  }

  let position = centerOf(selectedTab);
  let target = position;
  let originPosition = position;
  let motionStart = null;
  let motionDuration = 0;

  const panelY = (localY) =>
    clamp(
      layout.dockTop + localY * layout.scale,
      layout.radius + layout.notchDepth + layout.span + 4,
      layout.height - layout.radius - layout.span - 4
    );
  const circleY = () => panelY(position);
  const updatePath = (el, d) => { if (el.getAttribute("d") !== d) el.setAttribute("d", d); };

  function drawSearchRecess(width) {
    const { rim, fill } = G.buildSearchRecessPaths(layout, width, panelInset, searchStripHeight);
    searchRimContour.setAttribute("d", rim);
    searchFillContour.setAttribute("d", fill);
  }

  function drawFrame() {
    const { base, rim } = G.buildPanelFramePaths(layout, panelInset, searchStripHeight);
    baseContour.setAttribute("d", base);
    panelContour.setAttribute("d", rim);
    panelEdge.setAttribute("gradientTransform", `scale(${layout.width} ${layout.height})`);
    if (layout.mobile) return;
    const { subWidth: sw, subHeight: sh, subRadius: sr, span } = layout;
    layout.subSpan = Math.min(span, Math.max(8, (sh - sr * 2) / 2 - 4));
    submenuStaticEdge.setAttribute("d", G.buildSubmenuStaticPath(sw, sh, sr));
    submenuEdge.setAttribute("gradientTransform", `scale(${sw} ${sh})`);
  }

  function drawPanel() {
    if (!layout) return;
    const { height, radius, notchDepth, span } = layout;
    const cy = clamp(pullY, radius + notchDepth + span + 4, height - radius - span - 4);
    const hy = clamp(hoverY, radius + notchDepth + span + 4, height - radius - span - 4);
    const depth = layout.pullDepth * pullStrength;
    const hoverDepth = layout.pullDepth * 0.38 * hoverStrength;
    updatePath(liquidEdge, G.buildEdgePath(panelInset, radius + notchDepth, height - radius, cy, span, depth, hy, span * 0.85, hoverDepth));
    if (layout.mobile) return;
    const { subSpan: ss, subRadius: sr, subHeight: sh, subTop } = layout;
    const sy = clamp(cy - subTop, sr + ss + 4, sh - sr - ss - 4);
    const shy = clamp(hy - subTop, sr + ss + 4, sh - sr - ss - 4);
    updatePath(submenuLiquidEdge, G.buildEdgePath(panelInset, sr, sh - sr, sy, ss, depth * 0.85, shy, ss * 0.85, hoverDepth * 0.85));
  }

  function paint() {
    const { mobile, indicatorSize } = layout;
    const d = mobile ? G.makeMobileDockContour(position, layout, notchProgress) : G.makeDesktopDockContour(position, layout.bottomCap, notchProgress);
    updatePath(contour, d);
    const stretch = !mobile && !motionReduced() ? Math.min(0.16, Math.abs(velocity) / 9000) : 0;
    const transform = mobile
      ? `translate3d(${position - indicatorSize / 2}px, 0, 0)`
      : `translate3d(0, ${position - 36}px, 0) scale(${1 - stretch * 0.28}, ${1 + stretch})`;
    if (indicator.style.transform !== transform) indicator.style.transform = transform;
    if (!mobile) drawPanel();
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    shell.classList.remove("is-animating");
    lastTime = 0;
    velocity = 0;
    pullStrength = 1;
    hoverStrength = hoverTarget;
    if (hoverTargetY !== null) hoverY = hoverTargetY;
    position = target;
    pullY = circleY();
    paint();
  }

  function animate(now) {
    const dt = lastTime ? Math.max(1 / 240, Math.min((now - lastTime) / 1000, 0.05)) : 1 / 60;
    lastTime = now;
    if (motionStart === null) motionStart = now;
    const elapsed = now - motionStart;
    const progress = motionDuration ? clamp(elapsed / motionDuration, 0, 1) : 1;
    const prev = position;
    position = originPosition + (target - originPosition) * (1 - (1 - progress) ** 3);
    velocity = (position - prev) / dt;

    if (layout.mobile) {
      if (progress === 1) settle();
      else { paint(); frame = requestAnimationFrame(animate); }
      return;
    }

    const attraction = (1 - smoothstep(18, 110, Math.abs(target - position))) * (1 - smoothstep(80, 900, Math.abs(velocity)));
    pullStrength += (attraction - pullStrength) * (1 - Math.exp(-dt * (attraction < pullStrength ? 30 : 24)));
    pullY += (circleY() - pullY) * (1 - Math.exp(-dt * 30));
    hoverStrength += (hoverTarget - hoverStrength) * (1 - Math.exp(-dt * 20));
    if (hoverTargetY !== null) hoverY += (hoverTargetY - hoverY) * (1 - Math.exp(-dt * 24));
    const hoverDone = Math.abs(hoverStrength - hoverTarget) < 0.003 && (!hoverTarget || Math.abs(hoverY - hoverTargetY) < 0.2);

    if (progress === 1 && hoverDone && ((Math.abs(circleY() - pullY) < 0.2 && pullStrength > 0.995) || elapsed >= motionDuration + 180)) {
      settle();
      return;
    }
    paint();
    frame = requestAnimationFrame(animate);
  }

  function startMotion() {
    if (frame) return;
    originPosition = position;
    motionStart = null;
    motionDuration = Math.min(360, 240 + Math.abs(target - position) * 0.25);
    lastTime = 0;
    shell.classList.add("is-animating");
    frame = requestAnimationFrame(animate);
  }

  function moveTo(tab) {
    selectedTab = tab;
    target = centerOf(tab);
    originPosition = position;
    motionStart = null;
    motionDuration = Math.min(360, 240 + Math.abs(target - position) * 0.25);
    if (motionReduced()) settle();
    else if (Math.abs(target - position) > 0.01 || (!layout.mobile && (Math.abs(circleY() - pullY) > 0.2 || pullStrength < 0.995))) {
      startMotion();
    }
  }

  function measureLayout() {
    const mobile = mobileDock.matches;
    const dockModeChanged = layout?.mobile !== mobile;
    const width = workspace.clientWidth;
    const height = workspace.clientHeight;
    const radius = parseFloat(getComputedStyle(workspace).borderTopLeftRadius);
    const panelRect = workspace.getBoundingClientRect();
    const dockRect = mobile ? panelRect : dock.getBoundingClientRect();
    const scale = !mobile && dock.offsetWidth ? dockRect.width / dock.offsetWidth : 0;
    const notchDepth = width < 300 ? 44 : 52;
    workspace.style.setProperty("--panel-step-depth", `${notchDepth}px`);
    const subRect = submenu.getBoundingClientRect();
    const subRadius = parseFloat(getComputedStyle(submenu).borderTopLeftRadius);
    const accountLeft = accountMenu.getBoundingClientRect().left - panelRect.left;
    const shoulder = mobile ? 20 : Math.min(28, Math.max(12, submenu.clientWidth * 0.14));
    const ledge = mobile ? Math.max(radius + shoulder * 2, accountLeft - 10) : subRect.right - panelRect.left + shoulder;
    const end = Math.min(ledge, width - radius - 12);

    layout = {
      width, height, radius, scale, end, mobile,
      bottomCap: mobile ? 0 : (dock.offsetHeight || 720) - 50.5,
      subTop: subRect.top - panelRect.top,
      subWidth: submenu.clientWidth,
      subHeight: submenu.clientHeight,
      subRadius, notchDepth, shoulder,
      dockTop: dockRect.top - panelRect.top,
      span: Math.min(64, Math.max(30, 36 * scale * 2.25), Math.max(12, (height - radius * 2 - notchDepth) / 2 - 6)),
      pullDepth: scale ? clamp(panelRect.left - (dockRect.left + 124 * scale) - 3, 0, 18) : 0,
    };

    if (!mobile) workspace.style.setProperty("--content-left", `${subRect.right - panelRect.left + 28}px`);
    const titleLeft = mobile ? 18 : subRect.left - panelRect.left + parseFloat(getComputedStyle(submenuContent).paddingLeft) + 12;
    const titleRight = mobile ? accountLeft - 10 : end - shoulder * 2 - 8;
    workspace.style.setProperty("--title-left", `${titleLeft}px`);
    workspace.style.setProperty("--title-width", `${Math.max(44, titleRight - titleLeft)}px`);

    if (globalSearch) {
      const rawGap = accountLeft - end - 24;
      const searchNotch = window.innerWidth > 1100 && rawGap > 300;
      const available = Math.max(96, rawGap);
      layout.searchCenter = end + 12 + available / 2;
      layout.searchRoom = Math.min(400, Math.max(96, available - (searchNotch ? 44 : 12)));
      workspace.style.setProperty("--search-center", `${layout.searchCenter}px`);
      workspace.style.setProperty("--search-room", `${layout.searchRoom}px`);
      if (searchSection) {
        searchSection.hidden = !searchNotch;
        if (searchNotch) {
          const half = layout.searchRoom / 2 + 60;
          const start = Math.max(Math.ceil(end + panelInset), Math.floor(layout.searchCenter - half));
          const finish = Math.min(Math.floor(width - radius), Math.ceil(layout.searchCenter + half));
          layout.searchStrip = { start, finish };
          searchSection.style.setProperty("--search-strip-left", `${start}px`);
          searchSection.style.setProperty("--search-strip-width", `${finish - start}px`);
          searchSection.style.setProperty("--search-strip-height", `${searchStripHeight}px`);
          searchSection.style.setProperty("--search-panel-width", `${width + 24}px`);
          searchSection.style.setProperty("--search-panel-height", `${height}px`);
          drawSearchRecess(globalSearch.getBoundingClientRect().width);
        } else {
          layout.searchStrip = null;
          searchRimContour.removeAttribute("d");
          searchFillContour.removeAttribute("d");
        }
      }
    }

    drawFrame();
    if (mobile || dockModeChanged) {
      if (dockModeChanged) dockTabs.setAttribute("aria-orientation", mobile ? "horizontal" : "vertical");
      if (mobile) {
        layout.dockWidth = dock.clientWidth;
        layout.dockHeight = dock.clientHeight;
        layout.indicatorSize = indicator.offsetWidth;
        layout.indicatorY = parseFloat(getComputedStyle(dock).getPropertyValue("--mobile-dock-circle-y"));
        dockOutline.setAttribute("viewBox", `0 0 ${layout.dockWidth} ${layout.dockHeight}`);
      } else {
        dockOutline.setAttribute("viewBox", desktopDockViewBox);
      }
      target = centerOf(selectedTab);
      hoverTab = null;
      hoverTarget = 0;
      hoverTargetY = null;
      hoverY = panelY(target);
      settle();
      if (mobile) drawPanel();
      return;
    }

    if (pullY === null || motionReduced()) pullY = circleY();
    if (hoverTab) hoverTargetY = panelY(centerOf(hoverTab));
    if (hoverY === null) hoverY = circleY();
    paint();
    const curSub = submenuItems.querySelector('[aria-current="page"]');
    if (curSub) placeSubmenuPill(curSub, false);
    if (!motionReduced() && Math.abs(pullY - circleY()) > 0.15) startMotion();
  }

  const iconNames = new Set([
    "archive", "ban", "bell", "box", "cart", "chart", "check", "clock",
    "close", "compare", "copy", "document", "download", "edit", "expand", "eye",
    "grid", "heart", "image", "layers", "left", "list", "mail", "minus",
    "nav-home", "pause", "phone", "play", "plus", "receipt", "refresh", "return",
    "right", "search", "settings", "shield", "star", "tag", "trash", "truck",
    "upload", "user", "users", "video", "volume", "wallet", "workflow",
  ]);
  const iconPath = (name) => "images/icons/" + (iconNames.has(name) ? name : "grid") + ".svg";
  const icon = (name) => `<img class="ui-icon" src="${iconPath(name)}" alt="">`;

  const groups = {
    overview: [
      ["Tổng quan chiến dịch", "nav-home", "Tổng quan"],
      ["Kinh tế đơn vị", "chart", "Kinh tế đơn vị"],
      ["Ghi chú thực chiến", "document", "Ghi chú thực chiến"],
    ],
    matrix: [
      ["Tất cả (20)", "grid", "Ma trận ấn phẩm"],
      ["Digital Twin (2)", "layers", "Digital Twin"],
      ["TOFU · Nỗi đau 38°C (5)", "star", "TOFU · 38°C"],
      ["MOFU · Kết cấu & Văn phòng (9)", "image", "MOFU · Kết cấu"],
      ["BOFU · Chốt đơn (3)", "tag", "BOFU · Chốt đơn"],
      ["Âm thanh & BGM (3)", "volume", "Âm thanh & BGM"],
    ],
    simulator: [
      ["TikTok / Reels (9:16 & Video 4s)", "phone", "TikTok / Reels"],
      ["Meta Feed (4:5)", "image", "Meta Feed 4:5"],
      ["Shopee Mall (1:1)", "cart", "Shopee Mall 1:1"],
    ],
    architecture: [
      ["Sơ đồ 18-Node DAG", "workflow", "18-Node DAG"],
      ["Playbook (Inputs → Outputs)", "document", "Playbook"],
      ["Bộ lọc từ cấm Meta/TikTok", "shield", "Bộ lọc từ cấm"],
    ],
    kit: [
      ["Bảng chiến dịch (CSV)", "receipt", "Bảng chiến dịch"],
      ["Báo cáo QC Audit", "check", "Báo cáo QC Audit"],
    ],
  };

  function setPageHeading(title, imageSource, shortLabel) {
    pageTitleText.textContent = shortLabel || title;
    pageTitle.title = title;
    pageTitleIcon.setAttribute("src", imageSource);
    document.title = `${shortLabel || title} · SOLA LAB Vita Dream`;
  }

  const selectedChildren = new Map();
  let submenuPill = null;
  let pillAnimation = null;
  let pillY = 0;
  let pillHeight = 46;

  function placeSubmenuPill(button, animated = false) {
    if (!button || !submenuPill) return;
    const current = pillAnimation?.playState === "running" ? getComputedStyle(submenuPill) : null;
    const from = Number.isFinite(parseFloat(current?.top)) ? parseFloat(current.top) : pillY;
    const fromH = Number.isFinite(parseFloat(current?.height)) ? parseFloat(current.height) : pillHeight;
    const btnRect = button.getBoundingClientRect();
    const hostRect = submenuItems.getBoundingClientRect();
    const useRect = btnRect.height > 0 && hostRect.height > 0;
    const y = useRect ? btnRect.top - hostRect.top : button.offsetTop || 0;
    const h = useRect ? btnRect.height : button.offsetHeight || 46;
    pillAnimation?.cancel();
    pillAnimation = null;
    submenuPill.style.top = `${y}px`;
    submenuPill.style.height = `${h}px`;
    pillY = y;
    pillHeight = h;
    if (!animated || motionReduced() || !submenuPill.animate || (Math.abs(y - from) < 0.5 && Math.abs(h - fromH) < 0.5)) return;

    const top = Math.min(from, y);
    const expH = Math.max(from + fromH, y + h) - top;
    const expand = top < from - 0.5 || expH > fromH + 0.5;
    const frames = expand
      ? [
          { top: `${from}px`, height: `${fromH}px`, easing: "cubic-bezier(.22,.8,.2,1)" },
          { offset: 0.46, top: `${top}px`, height: `${expH}px` },
          { offset: 0.54, top: `${top}px`, height: `${expH}px`, easing: "cubic-bezier(.22,.8,.2,1)" },
          { top: `${y}px`, height: `${h}px` },
        ]
      : [{ top: `${from}px`, height: `${fromH}px` }, { top: `${y}px`, height: `${h}px` }];
    pillAnimation = submenuPill.animate(frames, { duration: expand ? 400 : 210, easing: expand ? "linear" : "cubic-bezier(.22,.8,.2,1)" });
  }

  function renderSubmenu(tab) {
    const entries = groups[tab.dataset.view];
    const active = selectedChildren.get(tab.dataset.view) || entries[0][0];
    workspace.dataset.subview = active;
    submenu.setAttribute("aria-label", `Mục con của ${tab.dataset.pageTitle}`);
    pillAnimation?.cancel();

    const buttons = entries.map(([label, iconName, shortLabel]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sub-menu-button";
      button.innerHTML = `${icon(iconName)}<span></span>`;
      button.querySelector("span:last-child").textContent = label;
      if (label === active) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-current") === "page") {
          setMobileSubmenuOpen(false, true);
          return;
        }
        selectedChildren.set(tab.dataset.view, label);
        for (const sibling of submenuItems.children) sibling.removeAttribute("aria-current");
        button.setAttribute("aria-current", "page");
        workspace.dataset.subview = label;
        placeSubmenuPill(button, !mobileDock.matches);
        setMobileSubmenuOpen(false, true);
        setPageHeading(label, iconPath(iconName), shortLabel);
        workspace.dispatchEvent(new CustomEvent("viewchange", { bubbles: true, detail: { view: tab.dataset.view, subview: label } }));
      });
      return button;
    });

    submenuPill = document.createElement("span");
    submenuPill.className = "submenu-active-pill";
    submenuPill.setAttribute("aria-hidden", "true");
    submenuItems.classList.add("has-moving-pill");
    submenuItems.replaceChildren(submenuPill, ...buttons);
    placeSubmenuPill(buttons.find((b) => b.getAttribute("aria-current") === "page"));
  }

  function selectTab(tab, moveFocus = false, force = false) {
    setMobileSubmenuOpen(false, submenu.contains(document.activeElement));
    if (tab === selectedTab && !force) {
      if (moveFocus) tab.focus();
      return;
    }
    hoverTab = null;
    hoverTarget = 0;
    for (const item of tabs) {
      const isSel = item === tab;
      item.setAttribute("aria-selected", String(isSel));
      item.tabIndex = isSel ? 0 : -1;
    }
    renderSubmenu(tab);
    const activeEntry = groups[tab.dataset.view].find(([name]) => name === workspace.dataset.subview) || groups[tab.dataset.view][0];
    setPageHeading(activeEntry[0], iconPath(activeEntry[1]), activeEntry[2]);
    workspace.dataset.view = tab.dataset.view;
    workspace.setAttribute("aria-labelledby", pageTitle.id);
    status.textContent = `Đã chọn khu vực ${tab.getAttribute("aria-label")}.`;
    moveTo(tab);
    if (moveFocus) tab.focus();
    workspace.dispatchEvent(new CustomEvent("viewchange", { bubbles: true, detail: { view: tab.dataset.view, subview: workspace.dataset.subview } }));
  }

  const mobileSubmenuOpen = () => submenu.hasAttribute("data-mobile-open");
  function setMobileSubmenuOpen(open, restoreFocus = false) {
    if (open === mobileSubmenuOpen()) return;
    submenuToggle.setAttribute("aria-expanded", String(open));
    if (restoreFocus) submenuToggle.focus({ preventScroll: true });
    submenu.toggleAttribute("data-mobile-open", open);
    submenu.inert = mobileDock.matches && !open;
  }
  function syncSubmenuMode() {
    setMobileSubmenuOpen(false);
    submenu.inert = mobileDock.matches;
  }
  function dismissMobileSubmenu(e) {
    if (!submenu.contains(e.target) && !submenuToggle.contains(e.target)) setMobileSubmenuOpen(false);
  }

  submenuToggle.addEventListener("click", () => {
    const open = !mobileSubmenuOpen();
    if (open) {
      setAccountOpen(false);
      const cur = submenuItems.querySelector('[aria-current="page"]');
      if (cur) { placeSubmenuPill(cur); submenuContent.scrollTop = cur.offsetTop; }
    }
    setMobileSubmenuOpen(open);
  });
  workspace.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileSubmenuOpen()) { e.preventDefault(); setMobileSubmenuOpen(false, true); }
  });
  document.addEventListener("focusin", dismissMobileSubmenu);
  mobileDock.addEventListener("change", syncSubmenuMode);

  function setAccountOpen(open, restoreFocus = false) {
    accountDropdown.hidden = !open;
    accountToggle.setAttribute("aria-expanded", String(open));
    if (restoreFocus) accountToggle.focus();
  }
  accountToggle.addEventListener("click", () => setAccountOpen(accountDropdown.hidden));
  document.addEventListener("pointerdown", (e) => {
    if (!accountMenu.contains(e.target)) setAccountOpen(false);
    dismissMobileSubmenu(e);
  });
  accountMenu.addEventListener("focusout", (e) => {
    if (!accountMenu.contains(e.relatedTarget)) setAccountOpen(false);
  });
  accountMenu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); setAccountOpen(false, true); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const items = [...accountDropdown.querySelectorAll('[role="menuitem"]')];
    const idx = items.indexOf(document.activeElement);
    setAccountOpen(true);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key === "ArrowDown" ? (idx + 1) % items.length : (idx <= 0 ? items.length - 1 : idx - 1);
    items[next].focus();
  });

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("pointerenter", (e) => {
      if (layout.mobile || e.pointerType === "touch" || tab === selectedTab) return;
      hoverTab = tab;
      hoverTarget = 1;
      hoverTargetY = panelY(centerOf(tab));
      if (motionReduced() || hoverStrength < 0.02) hoverY = hoverTargetY;
      if (motionReduced()) { hoverStrength = 1; paint(); } else startMotion();
    });
    tab.addEventListener("pointerleave", () => {
      if (hoverTab !== tab) return;
      hoverTab = null;
      hoverTarget = 0;
      if (motionReduced()) { hoverStrength = 0; paint(); } else startMotion();
    });
    tab.addEventListener("keydown", (e) => {
      let next = index;
      if (e.key === "ArrowRight" || (!layout.mobile && e.key === "ArrowDown")) next = (index + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || (!layout.mobile && e.key === "ArrowUp")) next = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      else return;
      e.preventDefault();
      selectTab(tabs[next], true);
    });
  });

  reducedMotion.addEventListener("change", () => { if (motionReduced()) { settle(); pillAnimation?.cancel(); } });
  const layoutObserver = new ResizeObserver(measureLayout);
  layoutObserver.observe(workspace);
  layoutObserver.observe(accountMenu);
  new ResizeObserver(() => {
    const curSub = submenuItems.querySelector('[aria-current="page"]');
    if (curSub) placeSubmenuPill(curSub, false);
  }).observe(submenuItems);
  document.fonts?.ready.then(() => {
    measureLayout();
    const curSub = submenuItems.querySelector('[aria-current="page"]');
    if (curSub) placeSubmenuPill(curSub, false);
  });
  if (globalSearch) {
    new ResizeObserver(([entry]) => { if (layout?.searchStrip) drawSearchRecess(entry.contentRect.width); }).observe(globalSearch);
  }
  window.addEventListener("resize", () => { measureLayout(); moveTo(selectedTab); });

  window.GlassNavigation = {
    groups, icon, iconPath,
    closeAccountMenu: () => setAccountOpen(false),
    navigate(view, label) {
      const tab = tabs.find((t) => t.dataset.view === view);
      const list = groups[view];
      if (!tab || !list) return false;
      const entry = label ? list.find(([name]) => name === label) || list[0] : list[0];
      selectedChildren.set(view, entry[0]);
      selectTab(tab, false, true);
      setPageHeading(entry[0], iconPath(entry[1]), entry[2]);
      return true;
    },
  };

  syncSubmenuMode();
  measureLayout();
  renderSubmenu(selectedTab);
  const initialEntry = groups[selectedTab.dataset.view][0];
  setPageHeading(initialEntry[0], iconPath(initialEntry[1]), initialEntry[2]);
})();
