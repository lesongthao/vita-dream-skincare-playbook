/** Vị trí cổng và đường đi chỉ phục vụ bố cục, quan hệ luôn lấy từ JSON. */
const midY = node => node.y + node.h / 2;
const midX = node => node.x + node.w / 2;
const endX = node => node.x + node.w;

function verticalRoute(src, dst, offset) {
  const x = midX(src);
  if (dst.row - src.row <= 1.5) return [[x, src.y + src.h], [x, dst.y - 5]];
  const right = endX(src) + 18 + offset;
  return [[endX(src), midY(src) + 12], [right, midY(src) + 12],
    [right, midY(dst) - offset], [endX(dst) + 5, midY(dst) - offset]];
}

function bridge(src, dst, x1, y1, x2, y2, track) {
  return [[endX(src), y1], [x1, y1], [x1, track], [x2, track], [x2, y2], [dst.x - 5, y2]];
}

function edgePoints(edge, layout) {
  const { src, dst } = edge;
  const left = endX(src);
  const right = dst.x;
  const y = midY(src);
  const z = midY(dst);
  const track = row => layout.rowY(row);
  if (src.col === dst.col) {
    if (dst.id === "foreach-2") {
      const k = (5 - src.row) * 9;
      const side = left + 17 + k;
      return [[left, y + 15], [side, y + 15], [side, z - 13 + k], [left + 5, z - 13 + k]];
    }
    return verticalRoute(src, dst, 0);
  }
  if (src.id === "text-1" && dst.id === "speech-1") return [[left, y], [right - 5, z]];
  if (src.id === "if-1" && dst.id === "music-1") {
    return bridge(src, dst, left + 22, y - 22, right - 28, z, track(.5));
  }
  if (src.id.startsWith("media-")) {
    const x = right - (src.id === "media-1" ? 26 : 15);
    return [[left, y], [x, y], [x, z + 13], [right - 5, z + 13]];
  }
  if (src.id === "if-1") {
    const x = left + 48;
    return [[left, y - 9], [x, y - 9], [x, z - 9], [right - 5, z - 9]];
  }
  if (src.id.startsWith("foreach-")) {
    const top = src.id === "foreach-1";
    return bridge(src, dst, left + 57, y + (top ? 14 : -24), right - 18,
      z + (top ? -24 : 24), track(top ? 1.5 : 5.5));
  }
  if (src.id.startsWith("image-")) {
    const k = src.row % 2 === 0 ? -7 : 7;
    return [[left, y - 7], [left + 58, y - 7], [left + 58, z + k], [right - 5, z + k]];
  }
  if (dst.id === "agent-1") {
    const dy = { "speech-1": -14, "music-1": -4, "video-1": 5, "video-2": 15 }[src.id] ?? 0;
    const x = left + (src.id === "speech-1" ? 57 : 32);
    return [[left, y], [x, y], [x, z + dy], [right - 5, z + dy]];
  }
  return [[left, y], [right - 5, z]];
}

function rounded(points) {
  const list = points.filter(([x,y], i) => !i || x !== points[i-1][0] || y !== points[i-1][1]);
  const path = ["M" + list[0].join(" ")];
  for (let i = 1; i < list.length - 1; i++) {
    const [x,y] = list[i];
    const [a,b] = list[i-1];
    const [c,d] = list[i+1];
    const r = Math.min(8, Math.hypot(a-x,b-y)/2, Math.hypot(c-x,d-y)/2);
    path.push(`L${x + Math.sign(a-x)*r} ${y + Math.sign(b-y)*r}`);
    path.push(`Q${x} ${y} ${x + Math.sign(c-x)*r} ${y + Math.sign(d-y)*r}`);
  }
  return path.join(" ") + " L" + list.at(-1).join(" ");
}

function link({src, dst}, points, selected, parent) {
  const on = src.id === selected || dst.id === selected;
  const color = parent ? "#926336" : on ? "#954609" : "#56616e";
  const style = parent ? 'stroke-dasharray="8 6"' : `marker-end="url(#${on ? "arrow-focus" : "arrow"})"`;
  const path = rounded(points);
  const attrs = `data-from="${src.id}" data-to="${dst.id}"`;
  return `<path ${attrs} d="${path}" fill="none" stroke="${color}" stroke-width="${on ? 3.1 : 1.8}" ${style}/>`;
}

export function renderConnections(layout, selected) {
  const parents = layout.nodes.filter(n => n.parentId).map(dst => {
    const src = layout.nodeMap.get(dst.parentId);
    const x = endX(src) + 70;
    const y = midY(src);
    const z = midY(dst);
    return link({src,dst}, [[endX(src),y],[x,y],[x,z],[dst.x,z]], selected, true);
  });
  const active = e => Number(e.source === selected || e.target === selected);
  const real = [...layout.edges].sort((a,b) => active(a) - active(b))
    .map(e => link(e, edgePoints(e, layout), selected, false));
  return `<g class="dag-parent-links">${parents.join("")}</g><g class="dag-edges-layer">${real.join("")}</g>`;
}
