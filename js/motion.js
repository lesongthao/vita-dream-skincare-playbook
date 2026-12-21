/* Hoạt ảnh chuyển trang, lăn số KPI, vẽ thanh tiến trình và gợn sóng nút SoftUI. */
(() => {
  "use strict";
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const content = document.getElementById("page-content");
  const animations = new Set();
  const counters = new Map();
  const rippleNodes = new Set();
  let generation = 0;
  let pendingUpdate = null;
  let pendingHost = null;
  const reduced = () => media.matches || root.dataset.motion === "reduced";
  const supported = () => typeof content?.animate === "function";
  const ease = "cubic-bezier(.2,.8,.2,1)";

  function play(el, frames, options) {
    const anim = el.animate(frames, { fill: "both", easing: ease, ...options });
    animations.add(anim);
    const release = () => animations.delete(anim);
    anim.finished.then(() => { release(); anim.cancel(); }, release);
    return anim;
  }

  function settleCounters() {
    for (const settle of counters.values()) settle();
  }

  function stopAnimations() {
    for (const anim of [...animations]) anim.cancel();
    animations.clear();
    settleCounters();
    for (const node of rippleNodes) node.remove();
    rippleNodes.clear();
    if (content) delete content.dataset.pageMoving;
  }

  function releaseHost(host) {
    if (!host) return;
    host.style.pointerEvents = "";
    host.removeAttribute("aria-busy");
  }

  function finish() {
    generation++;
    stopAnimations();
    const update = pendingUpdate;
    const host = pendingHost;
    pendingUpdate = null;
    pendingHost = null;
    releaseHost(host);
    if (update) update();
  }

  function swap(host, update, { enter = false } = {}) {
    const version = ++generation;
    stopAnimations();
    releaseHost(pendingHost);
    pendingUpdate = null;
    pendingHost = null;
    if (!enter || reduced() || document.hidden || !supported()) {
      update();
      return;
    }
    pendingUpdate = update;
    pendingHost = host;
    host.dataset.pageMoving = "true";
    host.style.pointerEvents = "none";
    host.setAttribute("aria-busy", "true");
    const exit = play(host, [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-5px)" }], { duration: 80 });
    exit.finished.then(() => {
      if (version !== generation) return;
      pendingUpdate = null;
      pendingHost = null;
      releaseHost(host);
      delete host.dataset.pageMoving;
      update();
    }).catch(() => {});
  }

  function animateBars(host, delay) {
    for (const [i, bar] of [...host.querySelectorAll(".progress > span, .stacked-bar > div")].entries()) {
      bar.style.transformOrigin = "left center";
      play(bar, [{ transform: "scaleX(0)", opacity: 0.45 }, { transform: "scaleX(1)", opacity: 1 }], {
        duration: 480,
        delay: delay + Math.min(i, 6) * 45,
      });
    }
  }

  function mount(host, { enter = false } = {}) {
    if (!enter || reduced() || document.hidden || !supported()) return;
    host.dataset.pageMoving = "true";
    const arrival = play(host, [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 220 });
    arrival.finished.then(() => { delete host.dataset.pageMoving; }).catch(() => {});
    const cards = [...host.querySelectorAll(".glass-card")].filter((c) => !c.parentElement?.closest(".glass-card"));
    for (const [i, card] of cards.entries()) {
      play(card, [{ opacity: 0, transform: "translateY(10px) scale(.988)" }, { opacity: 1, transform: "translateY(0) scale(1)" }], {
        duration: 300,
        delay: Math.min(i, 6) * 28,
      });
    }
    animateBars(host, 120);
  }

  function ripple(event) {
    if (reduced() || event.button !== 0 || !supported()) return;
    const button = event.target.closest(".btn, .icon-btn, .sub-menu-button, .account-action");
    if (!button || button.disabled || button.getAttribute("aria-disabled") === "true") return;
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.8;
    if (!size) return;
    const drop = document.createElement("span");
    drop.className = "fx-ripple";
    drop.setAttribute("aria-hidden", "true");
    Object.assign(drop.style, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${event.clientX - rect.left - size / 2}px`,
      top: `${event.clientY - rect.top - size / 2}px`,
    });
    button.append(drop);
    rippleNodes.add(drop);
    const anim = play(drop, [{ transform: "scale(.08)", opacity: 0.55 }, { transform: "scale(1)", opacity: 0 }], { duration: 420 });
    anim.finished.finally(() => { drop.remove(); rippleNodes.delete(drop); }).catch(() => {});
  }

  document.addEventListener("pointerdown", ripple, { passive: true });
  media.addEventListener("change", () => { if (reduced()) finish(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); });
  window.GlassMotion = { mount, swap, finish, reduced };
})();
