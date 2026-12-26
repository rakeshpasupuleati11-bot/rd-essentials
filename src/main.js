import './styles/index.css';
import { ROUTES } from './data/routes.js';
import { createRouter } from './utils/router.js';
import { applySeo, PAGE_DESCRIPTIONS } from './utils/seo.js';
import { createSiteHeader } from './components/site-header.js';
import { createSiteFooter } from './components/site-footer.js';
import { closeModal } from './components/ui.js';
import { initMotion, refreshMotion } from './animations/motion.js';
import { loadFullCatalogue } from './data/index.js';
import { el } from './utils/dom.js';

// Route-level code splitting: each page module is fetched on first visit, then cached.
const LOADERS = {
  home: () => import('./pages/home.js').then((m) => m.renderHome),
  shop: () => import('./pages/shop.js').then((m) => m.renderShop),
  category: () => import('./pages/shop.js').then((m) => m.renderShop),
  product: () => import('./pages/product.js').then((m) => m.renderProduct),
  compatibility: () => import('./pages/find-my-bike.js').then((m) => m.renderFindMyBike),
  configurator: () => import('./pages/configure.js').then((m) => m.renderConfigure),
  merchandise: () => import('./pages/merchandise.js').then((m) => m.renderMerchandise),
  search: () => import('./pages/search.js').then((m) => m.renderSearch),
  wishlist: () => import('./pages/wishlist.js').then((m) => m.renderWishlist),
  cart: () => import('./pages/cart.js').then((m) => m.renderCart),
  checkout: () => import('./pages/checkout.js').then((m) => m.renderCheckout),
  confirmation: () => import('./pages/confirmation.js').then((m) => m.renderConfirmation),
  auth: () => import('./pages/auth.js').then((m) => m.renderAuth),
  account: () => import('./pages/account.js').then((m) => m.renderAccount),
  support: () => import('./pages/support.js').then((m) => m.renderSupport),
  installation: () => import('./pages/installation.js').then((m) => m.renderInstallation),
  about: () => import('./pages/about.js').then((m) => m.renderAbout),
  blog: () => import('./pages/blog.js').then((m) => m.renderBlog),
  'blog-post': () => import('./pages/blog.js').then((m) => m.renderBlogPost),
  policies: () => import('./pages/policies.js').then((m) => m.renderPolicies),
};
const rendererCache = new Map();
let notFoundLoader = null;

function getRenderer(template) {
  if (!template || !LOADERS[template]) return Promise.resolve(null);
  if (!rendererCache.has(template)) {
    rendererCache.set(
      template,
      LOADERS[template]().catch((error) => {
        console.error('[RD] Failed to load page module', template, error);
        rendererCache.delete(template);
        return null;
      }),
    );
  }
  return rendererCache.get(template);
}

function getNotFound() {
  if (!notFoundLoader) {
    notFoundLoader = import('./pages/not-found.js')
      .then((m) => m.renderNotFound)
      .catch((error) => {
        console.error('[RD] Failed to load fallback page', error);
        notFoundLoader = null;
        return null;
      });
  }
  return notFoundLoader;
}

const app = document.querySelector('#app');

const header = createSiteHeader();
const main = document.createElement('main');
main.id = 'main';
main.className = 'site-main';
main.tabIndex = -1;

const footer = createSiteFooter();
app.replaceChildren(header.element, main, footer);

function phLine(mod = '') {
  return el('span', { class: `ph-line${mod ? ` ${mod}` : ''}` });
}
function phHero(compact = false, children = null) {
  return el('div', { class: `ph-dark ph-hero${compact ? ' ph-hero--compact' : ''}` }, [
    children || el('div', { class: 'ph-hero__copy' }, [phLine('ph-line--sm'), phLine(compact ? 'ph-line--lg' : 'ph-line--xl'), phLine('ph-line--md')]),
  ]);
}
function phCards(count, mod = '') {
  return Array.from({ length: count }, () => el('span', { class: `ph-card${mod ? ` ${mod}` : ''}` }));
}
function buildPagePlaceholder(pathname = '/') {
  const path = (pathname || '/').replace(/\/+$/, '') || '/';
  if (path === '/') {
    return el('div', { class: 'page-placeholder page-placeholder--home', 'aria-hidden': 'true' }, [
      phHero(false),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-hero__copy' }, [phLine('ph-line--lg'), phLine('ph-line--md')]),
        el('div', { class: 'ph-grid ph-grid--3' }, phCards(6)),
      ]),
    ]);
  }
  if (path === '/find-my-bike') {
    return el('div', { class: 'page-placeholder page-placeholder--bike', 'aria-hidden': 'true' }, [
      el('div', { class: 'ph-dark ph-hero' }, [
        el('div', { class: 'ph-hero__copy', style: 'width:100%;max-width:var(--container)' }, [
          phLine('ph-line--sm'),
          phLine('ph-line--xl'),
          phLine('ph-line--md'),
          el('div', { class: 'ph-picker' }, [
            el('div', { class: 'ph-form-card' }, [phLine('ph-line--sm'), phLine('ph-line--md'), phLine('ph-line--md')]),
            el('span', { class: 'ph-stage' }),
          ]),
        ]),
      ]),
      el('div', { class: 'ph-body' }, [el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), phLine('ph-line--md')])]),
    ]);
  }
  if (path === '/configure') {
    return el('div', { class: 'page-placeholder page-placeholder--configure', 'aria-hidden': 'true' }, [
      phHero(true),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-split' }, [
          el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), phLine('ph-line--md'), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' })]),
          el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), phLine('ph-line--md'), phLine('ph-line--md'), el('span', { class: 'ph-field' })]),
        ]),
      ]),
    ]);
  }
  if (path.startsWith('/product/')) {
    return el('div', { class: 'page-placeholder page-placeholder--product', 'aria-hidden': 'true' }, [
      el('div', { class: 'ph-dark ph-hero ph-hero--compact', style: 'min-height:52px;padding-block:0.9rem' }, [el('div', { class: 'ph-hero__copy' }, [phLine('ph-line--md')])]),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-product' }, [
          el('div', { class: 'ph-product__gallery' }, [
            el('div', { class: 'ph-thumbs' }, Array.from({ length: 4 }, () => el('span', { class: 'ph-thumb' }))),
            el('span', { class: 'ph-product__stage' }),
          ]),
          el('div', { class: 'ph-product__info' }, [
            phLine('ph-line--sm'),
            phLine('ph-line--lg'),
            phLine('ph-line--md'),
            phLine('ph-line--sm'),
            el('span', { class: 'ph-field' }),
            el('span', { class: 'ph-field' }),
          ]),
        ]),
        el('span', { class: 'ph-tabs' }),
      ]),
    ]);
  }
  if (path.startsWith('/shop') || path.startsWith('/search') || path.startsWith('/merchandise') || path === '/wishlist') {
    const withSidebar = path.startsWith('/shop');
    return el('div', { class: 'page-placeholder page-placeholder--catalog', 'aria-hidden': 'true' }, [
      phHero(true),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-split' }, [
          withSidebar ? el('div', { class: 'ph-panel' }, [phLine('ph-line--md'), phLine('ph-line--md'), phLine('ph-line--md'), phLine('ph-line--md')]) : null,
          el('div', { class: 'ph-panel', style: withSidebar ? '' : 'grid-column:1/-1' }, [
            el('div', { class: 'ph-grid ph-grid--3' }, [
              ...Array.from({ length: 6 }, () => el('div', {}, [el('span', { class: 'ph-card ph-card--media' }), el('div', { class: 'ph-hero__copy', style: 'margin-top:.5rem' }, [phLine('ph-line--md'), phLine('ph-line--sm')])])),
            ]),
          ]),
        ]),
      ]),
    ]);
  }
  if (path === '/cart' || path === '/order-confirmation') {
    return el('div', { class: 'page-placeholder page-placeholder--cart', 'aria-hidden': 'true' }, [
      phHero(true),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-split' }, [
          el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' })]),
          el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), phLine('ph-line--md'), el('span', { class: 'ph-field' })]),
        ]),
      ]),
    ]);
  }
  if (path === '/checkout') {
    return el('div', { class: 'page-placeholder page-placeholder--checkout', 'aria-hidden': 'true' }, [
      phHero(true),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-split' }, [
          el('div', { class: 'ph-form-card' }, [phLine('ph-line--lg'), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' })]),
          el('div', { class: 'ph-panel' }, [phLine('ph-line--lg'), phLine('ph-line--md'), phLine('ph-line--md'), el('span', { class: 'ph-field' })]),
        ]),
      ]),
    ]);
  }
  if (path === '/login' || path === '/register' || path === '/reset-password') {
    return el('div', { class: 'page-placeholder page-placeholder--auth', 'aria-hidden': 'true' }, [
      phHero(true),
      el('div', { class: 'ph-body' }, [
        el('div', { class: 'ph-split' }, [
          el('span', { class: 'ph-stage' }),
          el('div', { class: 'ph-form-card' }, [phLine('ph-line--lg'), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' }), el('span', { class: 'ph-field' })]),
        ]),
      ]),
    ]);
  }
  return el('div', { class: 'page-placeholder page-placeholder--inner', 'aria-hidden': 'true' }, [
    phHero(true),
    el('div', { class: 'ph-body' }, [
      el('div', { class: 'ph-hero__copy' }, [phLine('ph-line--lg'), phLine('ph-line--md')]),
      el('div', { class: 'ph-grid ph-grid--3' }, phCards(3)),
    ]),
  ]);
}

main.replaceChildren(buildPagePlaceholder(window.location.pathname));

let currentPage = null;
let routeSeq = 0;
let pendingRestoreY = null;

// Immediate scroll (bypasses CSS `scroll-behavior: smooth`) so new pages open at the
// correct position without a delayed scroll animation or visible jump.
function jumpTo(y) {
  const html = document.documentElement;
  const prev = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  // `behavior: 'instant'` explicitly bypasses CSS scroll-behavior: smooth.
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  html.style.scrollBehavior = prev;
}

function scrollToHashOrTop(hash) {
  if (hash && hash.length > 1) {
    const id = decodeURIComponent(hash.slice(1));
    const target = document.getElementById(id);
    if (target) {
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      html.style.scrollBehavior = prev;
      return;
    }
  }
  jumpTo(0);
}

if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

window.addEventListener('popstate', (event) => {
  const state = event.state;
  pendingRestoreY = state && typeof state.scrollY === 'number' ? state.scrollY : null;
}, { capture: true });

const router = createRouter(ROUTES, {
  async onRoute(state) {
    const seq = ++routeSeq;

    const template = state.route ? state.route.template : null;
    const needsFullCatalogue = ['home', 'shop', 'category', 'product', 'search', 'compatibility', 'configurator', 'wishlist', 'cart', 'checkout', 'confirmation', 'account'].includes(template);
    const rendererPromise = getRenderer(template);
    const cataloguePromise = needsFullCatalogue
      ? loadFullCatalogue().catch((error) => { console.error('[RD] Failed to load catalogue data', error); })
      : Promise.resolve();
    const [renderer] = await Promise.all([rendererPromise, cataloguePromise]);
    // A newer navigation started while this page module was loading — drop this render.
    if (seq !== routeSeq) return;
    const notFound = renderer ? null : await getNotFound();
    if (seq !== routeSeq) return;

    // Dispose the previous page (store subscriptions, timers, observers).
    if (currentPage && typeof currentPage.destroy === 'function') {
      try {
        currentPage.destroy();
      } catch {
        /* ignore teardown errors */
      }
    }
    closeModal();
    header.closeOverlays();

    let page;
    try {
      page = renderer
        ? renderer({ params: state.params, query: state.query, path: state.path, route: state.route })
        : notFound
          ? notFound({ path: state.path })
          : { element: document.createTextNode(''), title: 'Page unavailable' };
    } catch (error) {
      console.error('[RD] Failed to render route', state.path, error);
      page = notFound ? notFound({ path: state.path }) : { element: document.createTextNode(''), title: 'Page unavailable' };
    }

    const pageEl = page.element || page;
    currentPage = {
      destroy() {
        if (page && typeof page.destroy === 'function') page.destroy();
      },
    };

    main.replaceChildren(pageEl);
    main.classList.remove('is-entering');
    main.classList.remove('is-route-entering');
    void main.offsetWidth;
    main.classList.add('is-route-entering');
    window.setTimeout(() => main.classList.remove('is-route-entering'), 320);

    const activePath = state.route ? state.path : '/';
    main.dataset.template = template || 'not-found';
    header.setActive(activePath);

    const seo = page.seo || {};
    applySeo({
      title: page.title,
      description: seo.description || (template ? PAGE_DESCRIPTIONS[template] : '') || undefined,
      path: seo.path || activePath,
      image: seo.image || undefined,
      type: seo.type || 'website',
      jsonLd: seo.jsonLd || null,
      noindex: Boolean(seo.noindex) || !state.route,
    });

    // Post-insert hooks.
    if (typeof page.init === 'function') {
      try {
        page.init();
      } catch (error) {
        console.error('[RD] Page init failed', error);
      }
    }

    if (window.location.hash && window.location.hash.length > 1) {
      scrollToHashOrTop(window.location.hash);
    } else if (pendingRestoreY !== null) {
      const restoreY = pendingRestoreY;
      pendingRestoreY = null;
      requestAnimationFrame(() => {
        jumpTo(restoreY);
        window.setTimeout(() => jumpTo(restoreY), 80);
        requestAnimationFrame(refreshMotion);
      });
    } else {
      jumpTo(0);
    }

    // Motion: only the approved FlashX technical sequence is animated via GSAP.
    initMotion(main);

    // Refresh trigger positions once lazy images have loaded.
    requestAnimationFrame(() => {
      refreshMotion();
      window.setTimeout(refreshMotion, 350);
    });
  },
});

// Programmatic navigation convention used by pages and the header.
window.addEventListener('rd:navigate', (event) => {
  const detail = event.detail || {};
  if (!detail.path) return;
  event.preventDefault();
  router.navigate(detail.path, { replace: Boolean(detail.replace) });
});


router.start();
