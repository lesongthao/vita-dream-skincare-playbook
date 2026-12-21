/* Khởi chạy mặc định Dark Mode và hỗ trợ chuyển đổi Sáng/Tối có hoạt ảnh mượt. */
(() => {
  const root = document.documentElement;
  const browserTint = document.querySelector('meta[name="theme-color"]');
  const themeColor = (t) => (t === "dark" ? "#111110" : "#e1e5e2");

  function applyTheme(t) {
    root.dataset.theme = t;
    if (browserTint) browserTint.content = themeColor(t);
  }

  let theme = "dark";
  applyTheme(theme);

  document.addEventListener("DOMContentLoaded", () => {
    const toggles = document.querySelectorAll(".theme-toggle");
    const motionPref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduceMotion = () => motionPref.matches || root.dataset.motion === "reduced";
    let cancelMotion = null;

    function updateButtons() {
      const dark = theme === "dark";
      for (const toggle of toggles) {
        toggle.setAttribute("aria-pressed", String(dark));
        toggle.title = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
        toggle.setAttribute("aria-label", toggle.title);
      }
    }

    function renderTheme() {
      applyTheme(theme);
      updateButtons();
    }

    function settleTheme() {
      if (!cancelMotion) return false;
      cancelMotion();
      cancelMotion = null;
      renderTheme();
      return true;
    }

    function crossfade(toggle) {
      root.setAttribute("data-theme-transition", "");
      toggle.dataset.iconMotion = "crossfade";
      const clearStyle = () => {
        root.removeAttribute("data-theme-transition");
        delete toggle.dataset.iconMotion;
      };
      const transition = document.startViewTransition(() => {
        if (cancelMotion === cancel) renderTheme();
      });
      const cancel = () => {
        transition.skipTransition();
        clearStyle();
      };
      cancelMotion = cancel;
      const clear = () => {
        if (cancelMotion !== cancel) return;
        cancelMotion = null;
        clearStyle();
      };
      transition.ready.catch(() => {});
      transition.finished.then(clear, clear);
    }

    async function fadeThrough(toggle) {
      const body = document.body;
      const fadeOut = 90;
      const fadeIn = 160;
      const bgAnim = root.animate(
        [{ backgroundColor: themeColor(root.dataset.theme) }, { backgroundColor: themeColor(theme) }],
        { duration: fadeOut + fadeIn, easing: "ease-in-out" }
      );
      let fade = body.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: fadeOut,
        easing: "ease-in",
        fill: "forwards",
      });
      toggle.dataset.iconMotion = "out";
      const cancel = () => {
        fade.cancel();
        bgAnim.cancel();
        delete toggle.dataset.iconMotion;
      };
      cancelMotion = cancel;
      try {
        await fade.finished;
        if (cancelMotion !== cancel) return;
        renderTheme();
        toggle.dataset.iconMotion = "in";
        fade.cancel();
        fade = body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fadeIn, easing: "ease-out" });
        await fade.finished;
      } catch (err) {
        if (err.name !== "AbortError") throw err;
      } finally {
        if (cancelMotion === cancel) {
          cancelMotion = null;
          cancel();
        }
      }
    }

    motionPref.addEventListener("change", () => {
      if (reduceMotion()) settleTheme();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) settleTheme();
    });

    function switchTheme(event) {
      const toggle = event.currentTarget;
      theme = theme === "dark" ? "light" : "dark";
      if (settleTheme()) return;
      if (reduceMotion() || document.hidden) renderTheme();
      else if (typeof document.startViewTransition === "function") crossfade(toggle);
      else if (typeof root.animate === "function") void fadeThrough(toggle);
      else renderTheme();
    }

    updateButtons();
    for (const toggle of toggles) toggle.addEventListener("click", switchTheme);
  }, { once: true });
})();
