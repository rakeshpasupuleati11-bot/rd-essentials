// Base-path helpers so the same build works at / locally and under a
// GitHub Pages project subpath (e.g. /rd-essentials/).
export const BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

export function withBase(path) {
  if (!BASE || typeof path !== 'string') return path;
  if (path.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  if (path === '/') return `${BASE}/`;
  if (path.startsWith('/')) return `${BASE}${path}`;
  return path;
}

export function stripBase(pathname) {
  if (!BASE || typeof pathname !== 'string') return pathname;
  if (pathname === BASE) return '/';
  if (pathname.startsWith(`${BASE}/`)) return pathname.slice(BASE.length) || '/';
  return pathname;
}
