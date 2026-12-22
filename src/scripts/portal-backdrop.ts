/**
 * Nền sao tinh tế hai cánh biên (PortalCosmicBackdrop chuẩn SentinelCity AI v3.2):
 * 185 ngôi sao PRNG cố định (seed 2026036), vùng giữa 0.22 < x < 0.78 giảm sáng,
 * hành tinh đặt hẳn ở hai cánh biên để không gây nhiễu chữ trung tâm.
 */

function initPortalBackdrop(): void {
  const canvas = document.getElementById("portal-cosmic-canvas") as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let seed = 2026036;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const stars = Array.from({ length: 185 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.55 + rand() * 1.15,
    a: 0.35 + rand() * 0.55,
    cIdx: Math.floor(rand() * 5),
  }));

  const darkPalette = ["#ffffff", "#ede9fe", "#ddd6fe", "#c4b5fd", "#bae6fd"];
  const lightPalette = ["#5b21b6", "#7c3aed", "#4f46e5", "#0284c7", "#9333ea"];

  const drawStaticScene = (): void => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const palette = isLight ? lightPalette : darkPalette;

    for (const s of stars) {
      const inCenter = s.x > 0.22 && s.x < 0.78;
      const alpha = inCenter ? s.a * (isLight ? 0.16 : 0.28) : s.a * (isLight ? 0.36 : 0.65);
      const radius = inCenter ? Math.min(s.r, 0.95) : s.r;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = palette[s.cIdx] ?? "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (w >= 768) {
      const px = w * 0.93;
      const py = h * 0.19;
      const pr = w < 1200 ? 24 : 36;
      ctx.globalAlpha = isLight ? 0.11 : 0.2;
      ctx.strokeStyle = isLight ? "#6d28d9" : "#c4b5fd";
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.75, pr * 0.52, -0.32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = isLight ? 0.09 : 0.16;
      ctx.fillStyle = isLight ? "#7c3aed" : "#a78bfa";
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    if (w >= 1440) {
      const lx = w * 0.04;
      const ly = h * 0.72;
      const lr = 20;
      ctx.globalAlpha = isLight ? 0.09 : 0.15;
      ctx.fillStyle = isLight ? "#0284c7" : "#fb7185";
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  drawStaticScene();
  window.addEventListener("resize", drawStaticScene);
  window.addEventListener("sc-theme-change", drawStaticScene);
}

initPortalBackdrop();
