/* Toán học tạo đường viền SVG Liquid-Edge cho Dock (Desktop & Mobile), Panel kính và hốc Tìm kiếm. */
(() => {
  "use strict";

  const clamp = (value, min, max) => (Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min);
  const smoothstep = (min, max, value) => {
    const t = clamp((value - min) / (max - min), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function bendPath(x, y, above, below, depth) {
    const r = (v) => Math.round((Number.isFinite(v) ? v : 0) * 100) / 100;
    const tip = r(x - (Number.isFinite(depth) ? depth : 0));
    return `V${r(y - above)} C${x} ${r(y - above * 0.58)} ${tip} ${r(y - above * 0.5)} ${tip} ${r(y)} C${tip} ${r(y + below * 0.5)} ${x} ${r(y + below * 0.58)} ${x} ${r(y + below)}`;
  }

  function buildEdgePath(x, start, end, cy, span, depth, hy, hoverSpan, hoverDepth) {
    const selected = bendPath(x, cy, span, span, depth);
    const previewAbove = hy < cy;
    const above = Math.min(hoverSpan, hy - (previewAbove ? start : cy + span));
    const below = Math.min(hoverSpan, (previewAbove ? cy - span : end) - hy);
    const previewDepth = hoverDepth * smoothstep(0, hoverSpan / 2, Math.min(above, below));
    const preview = previewDepth >= 0.005 ? bendPath(x, hy, above, below, previewDepth) : "";
    return `M${x} ${start} ${previewAbove ? preview + selected : selected + preview} V${end}`;
  }

  function buildPanelFramePaths(layout, panelInset, searchStripHeight) {
    const { width, height, radius, end, notchDepth, shoulder, searchStrip: strip } = layout;
    const inset = panelInset;
    const r = Math.max(8, radius - inset);
    const right = width - inset;
    const bottom = height - inset;
    const x2 = end + inset * 0.4;
    const floor = notchDepth + inset;
    const first = `M${inset + r} ${floor} H${x2 - shoulder * 2} C${x2 - shoulder} ${floor} ${x2 - shoulder} ${inset} ${x2} ${inset}`;
    const last = `H${right - r} Q${right} ${inset} ${right} ${inset + r} V${bottom - r} Q${right} ${bottom} ${right - r} ${bottom} H${inset + r} Q${inset} ${bottom} ${inset} ${bottom - r}`;
    const corner = `Q${inset} ${floor} ${inset + r} ${floor}`;
    const fillCut = strip ? `H${strip.start} V${searchStripHeight} H${strip.finish} V${inset}` : "";
    const rimCut = strip ? `H${strip.start} M${strip.finish} ${inset}` : "";
    return {
      base: `${first} ${fillCut} ${last} V${floor + r} ${corner} Z`,
      rim: `${first} ${rimCut} ${last} M${inset} ${floor + r} ${corner}`,
    };
  }

  function buildSubmenuStaticPath(sw, sh, sr) {
    return `M1.5 ${sr} Q1.5 1.5 ${sr} 1.5 H${sw - sr} Q${sw - 1.5} 1.5 ${sw - 1.5} ${sr} V${sh - sr} Q${sw - 1.5} ${sh - 1.5} ${sw - sr} ${sh - 1.5} H${sr} Q1.5 ${sh - 1.5} 1.5 ${sh - sr}`;
  }

  function buildSearchRecessPaths(layout, width, panelInset, searchStripHeight) {
    const { searchStrip, searchCenter: center } = layout;
    const { start, finish } = searchStrip;
    const left = center - width / 2 - 10;
    const right = center + width / 2 + 10;
    const shoulder = clamp(Math.min(left - start, finish - right) / 2, 0, 24);
    const floor = 62 + panelInset;
    const rim = `M${start} ${panelInset} H${left - 2 * shoulder} C${left - shoulder} ${panelInset} ${left - shoulder} ${floor} ${left} ${floor} H${right} C${right + shoulder} ${floor} ${right + shoulder} ${panelInset} ${right + 2 * shoulder} ${panelInset} H${finish}`;
    return { rim, fill: `${rim} V${searchStripHeight} H${start} Z` };
  }

  function makeDesktopDockContour(center, bottomCap, notchProgress) {
    const edge = 94;
    const notchRadius = 52;
    const circleX = edge + notchRadius - (edge + notchRadius - 88) * notchProgress;
    const filletRadius = 32;
    const filletX = edge - filletRadius;
    const distance = notchRadius + filletRadius;
    const shoulder = Math.sqrt(distance ** 2 - (filletX - circleX) ** 2);
    const tangentX = circleX + ((filletX - circleX) * notchRadius) / distance;
    const tangentY = (shoulder * notchRadius) / distance;
    const largeArc = tangentX >= circleX ? 1 : 0;
    return `M48.5 5 A45.5 45.5 0 0 1 94 50.5 V${center - shoulder} A${filletRadius} ${filletRadius} 0 0 1 ${tangentX} ${center - tangentY} A${notchRadius} ${notchRadius} 0 ${largeArc} 0 ${tangentX} ${center + tangentY} A${filletRadius} ${filletRadius} 0 0 1 ${edge} ${center + shoulder} V${bottomCap} A45.5 45.5 0 0 1 3 ${bottomCap} V50.5 A45.5 45.5 0 0 1 48.5 5 Z`;
  }

  function makeMobileDockContour(center, layout, notchProgress) {
    const { dockWidth, dockHeight, indicatorSize, indicatorY } = layout;
    const left = 1;
    const top = 1;
    const right = dockWidth - 1;
    const bottom = dockHeight - 1;
    const cap = Math.min((bottom - top) / 2, (right - left) / 2);
    const leftCap = left + cap;
    const rightCap = right - cap;
    const capY = top + cap;
    const capArc = (x, y) => `A${cap} ${cap} 0 0 1 ${x} ${y}`;
    const capsule = `M${leftCap} ${top} H${rightCap} ${capArc(rightCap, bottom)} H${leftCap} ${capArc(leftCap, top)} Z`;
    if (notchProgress === 0) return capsule;

    const notchRadius = indicatorSize / 2 + 4;
    const circleY = top - notchRadius + (indicatorY - top + notchRadius) * notchProgress;
    const fillet = Math.min(13, cap / 2);
    const reach = notchRadius + fillet;
    const flatY = top + fillet;
    const span = Math.sqrt(Math.max(0, reach ** 2 - (flatY - circleY) ** 2));

    function shoulder(side) {
      const flatX = center + side * span;
      let x = flatX;
      let y = top;
      let filletX = flatX;
      let filletY = flatY;
      let edge = "top";
      if (flatX < leftCap || flatX > rightCap) {
        edge = flatX < leftCap ? "left" : "right";
        const capX = edge === "left" ? leftCap : rightCap;
        const innerRadius = cap - fillet;
        const dx = center - capX;
        const dy = circleY - capY;
        const distance = Math.hypot(dx, dy);
        if (distance >= cap + notchRadius || distance <= Math.abs(reach - innerRadius)) return null;
        const along = (innerRadius ** 2 - reach ** 2 + distance ** 2) / (2 * distance);
        const across = Math.sqrt(Math.max(0, innerRadius ** 2 - along ** 2)) * side;
        filletX = capX + (dx * along - dy * across) / distance;
        filletY = capY + (dy * along + dx * across) / distance;
        x = capX + ((filletX - capX) * cap) / innerRadius;
        y = capY + ((filletY - capY) * cap) / innerRadius;
      }
      return {
        edge,
        x,
        y,
        notchX: center + ((filletX - center) * notchRadius) / reach,
        notchY: circleY + ((filletY - circleY) * notchRadius) / reach,
      };
    }

    const start = shoulder(-1);
    const end = shoulder(1);
    if (!start || !end) return capsule;
    let lead = capArc(start.x, start.y);
    if (start.edge === "top") lead = `${capArc(leftCap, top)} H${start.x}`;
    if (start.edge === "right") lead = `${capArc(leftCap, top)} H${rightCap} ${lead}`;
    let tail = capArc(rightCap, bottom);
    if (end.edge === "top") tail = `H${rightCap} ${tail}`;
    if (end.edge === "left") tail = `${capArc(leftCap, top)} H${rightCap} ${tail}`;
    return `M${leftCap} ${bottom} ${lead} A${fillet} ${fillet} 0 0 1 ${start.notchX} ${start.notchY} A${notchRadius} ${notchRadius} 0 0 0 ${end.notchX} ${end.notchY} A${fillet} ${fillet} 0 0 1 ${end.x} ${end.y} ${tail} H${leftCap} Z`;
  }

  window.GlassGeometry = {
    clamp,
    smoothstep,
    buildEdgePath,
    buildPanelFramePaths,
    buildSubmenuStaticPath,
    buildSearchRecessPaths,
    makeDesktopDockContour,
    makeMobileDockContour,
  };
})();
