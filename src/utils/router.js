// Minimal History-API router driven by the route manifest.
// Native links are used throughout; clicks are handled by one delegated listener.
import { withBase, stripBase } from './base.js';

function compile(route) {
  const keys = [];
  const pattern = route.path
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });

  return {
    regex: new RegExp(`^/${pattern.join('/')}${route.path === '/' ? '?' : ''}$`),
    keys,
  };
}

export function createRouter(routes, { onRoute }) {
  const compiled = routes.map((route) => ({ route, ...compile(route) }));

  function match(pathname) {
    const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    for (const entry of compiled) {
      const found = entry.regex.exec(normalized || '/');
      if (!found) continue;
      const params = {};
      entry.keys.forEach((key, index) => {
        params[key] = decodeURIComponent(found[index + 1]);
      });
      return { route: entry.route, params, isNotFound: false };
    }
    return { route: null, params: {}, isNotFound: true };
  }

  function resolve(location) {
    const { search, hash } = location;
    const pathname = stripBase(location.pathname);
    let result = match(pathname);
    if (result.isNotFound && hash) {
      // Support optional hash-based path fallback (#/shop) for static hosting.
      result = match(stripBase(hash.slice(1).split('?')[0]));
    }
    return {
      ...result,
      path: pathname,
      query: Object.fromEntries(new URLSearchParams(search)),
    };
  }

  function render() {
    onRoute(resolve(window.location));
  }

  function navigate(path, { replace = false } = {}) {
    const target = stripBase(path);
    if (target === stripBase(window.location.pathname) + window.location.search) return;
    const browserPath = withBase(target);
    if (replace) {
      window.history.replaceState({}, '', browserPath);
    } else {
      const currentState = { ...(window.history.state || {}), scrollY: window.scrollY };
      window.history.replaceState(currentState, '');
      window.history.pushState({}, '', browserPath);
    }
    render();
  }

  function handleClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href]');
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  }

  document.addEventListener('click', handleClick);
  window.addEventListener('popstate', render);

  return {
    start: render,
    navigate,
    resolve: () => resolve(window.location),
  };
}
