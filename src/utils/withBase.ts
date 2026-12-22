/**
 * Tiện ích ghép và cắt đường dẫn `base` của Astro để chạy đúng cả ở root lẫn
 * subpath GitHub Pages (`/vita-dream-skincare-playbook/`).
 * Phỏng theo cấu trúc `src/utils/withBase.ts` của `satnaing/astro-paper` (MIT).
 */

const rawBase = (import.meta.env.BASE_URL ?? "/").replace(/\/+$/, "");
const baseRoot = rawBase === "" ? "/" : `${rawBase}/`;

export function withBase(path: string): string {
  if (/^(?:https?:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }
  const normalized = path.replace(/^\/+/, "");
  if (!normalized) {
    return baseRoot;
  }
  return `${baseRoot}${normalized}`;
}

export function stripBase(pathname: string): string {
  if (rawBase === "") {
    return pathname || "/";
  }
  if (pathname === rawBase) {
    return "/";
  }
  if (pathname.startsWith(baseRoot)) {
    const stripped = pathname.slice(rawBase.length);
    return stripped === "" ? "/" : stripped;
  }
  return pathname || "/";
}

export function isActivePath(currentPathname: string, targetHref: string): boolean {
  const current = stripBase(currentPathname).replace(/\/+$/, "") || "/";
  const target = targetHref.replace(/\/+$/, "") || "/";
  if (target === "/") {
    return current === "/";
  }
  return current === target || current.startsWith(`${target}/`);
}
