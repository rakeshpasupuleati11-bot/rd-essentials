// Approved RD Essentials header: dark sticky bar with logo, primary nav + dropdowns,
// search overlay, wishlist / account / cart icons with live counts, red CTA and mobile drawer.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, toast } from './ui.js';
import { NAV_ITEMS } from '../data/routes.js';
import { searchProducts, formatPrice } from '../data/index.js';
import { CONTACT } from '../data/content.js';
import { subscribe, cartCount, getWishlist } from '../state/store.js';
import { createGarage } from './garage.js';

const POPULAR_SEARCHES = ['FlashX', 'The Switch', 'DP Brake Pads', 'FuelX', 'Xpulse 200', 'BMW R 1250 GS'];

function go(path) {
  const event = new CustomEvent('rd:navigate', { detail: { path }, cancelable: true });
  const proceed = window.dispatchEvent(event);
  if (proceed) window.location.assign(path);
}

// Which top-level nav item should get aria-current="page" for a given pathname.
export function activeNavLabel(pathname) {
  const p = pathname || '/';
  if (p === '/' || p === '/about') return null;
  if (p.startsWith('/product/') || p.startsWith('/shop') || p === '/search' || p === '/wishlist' || p === '/cart' || p === '/checkout' || p === '/order-confirmation' || p === '/merchandise') return 'Shop';
  if (p.startsWith('/find-my-bike') || p.startsWith('/configure')) return 'Find My Bike';
  if (p.startsWith('/support') || p.startsWith('/faq') || p.startsWith('/contact') || p.startsWith('/installation') || p.startsWith('/warranty') || p.startsWith('/policies')) return 'Support';
  if (p.startsWith('/blog')) return 'Blogs';
  if (p.startsWith('/account') || p === '/login' || p === '/register' || p === '/reset-password') return null;
  return null;
}

export function createSiteHeader() {
  /* ---------- Desktop nav ---------- */
  const navItems = NAV_ITEMS.map((item) => {
    const hasMenu = Array.isArray(item.dropdown) && item.dropdown.length > 0;
    const link = el(
      'a',
      {
        class: 'site-nav__link',
        href: item.path,
        'aria-haspopup': hasMenu ? 'true' : null,
        'aria-expanded': hasMenu ? 'false' : null,
      },
      [el('span', {}, item.label), hasMenu ? icon('chevronDown', { size: 14, cls: 'site-nav__chev' }) : null],
    );
    if (!hasMenu) {
      return el('li', { class: 'site-nav__item' }, [link]);
    }
    const menu = el(
      'div',
      { class: 'site-nav__menu', role: 'group', 'aria-label': `${item.label} menu` },
      item.dropdown.map((sub) =>
        el('a', { class: 'site-nav__sublink', href: sub.href, dataset: { navHref: sub.href } }, [el('span', {}, sub.label), icon('arrowRight', { size: 15 })]),
      ),
    );
    const li = el('li', { class: 'site-nav__item has-menu' }, [link, menu]);

    const open = () => {
      li.classList.add('is-open');
      link.setAttribute('aria-expanded', 'true');
    };
    const close = () => {
      li.classList.remove('is-open');
      link.setAttribute('aria-expanded', 'false');
    };
    li.addEventListener('mouseenter', open);
    li.addEventListener('mouseleave', close);
    li.addEventListener('focusin', open);
    li.addEventListener('focusout', (event) => {
      if (!li.contains(event.relatedTarget)) close();
    });
    link.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        open();
        const first = menu.querySelector('a');
        if (first) first.focus();
      }
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        close();
        link.focus();
      }
    });
    return li;
  });

  const nav = el('nav', { class: 'site-nav', 'aria-label': 'Primary' }, el('ul', { class: 'site-nav__list' }, navItems));

  /* ---------- Action icons ---------- */
  const cartBadge = el('span', { class: 'count-badge is-empty', dataset: { cartCount: 'true' } }, '0');
  const wishBadge = el('span', { class: 'count-badge is-empty', dataset: { wishlistCount: 'true' } }, '0');

  const searchToggle = el('button', { type: 'button', class: 'icon-btn site-header__search-btn', 'aria-label': 'Search products', 'aria-expanded': 'false', 'aria-controls': 'site-search' }, [icon('search', { size: 18 }), el('span', { class: 'site-header__search-label' }, 'Search')]);
  const wishLink = el('a', { class: 'icon-btn', href: '/wishlist', 'aria-label': 'Wishlist' }, [icon('heart', { size: 20 }), wishBadge]);
  const accountLink = el('a', { class: 'icon-btn', href: '/account', 'aria-label': 'Account', dataset: { accountLink: 'true' } }, icon('user', { size: 20 }));
  const cartLink = el('a', { class: 'icon-btn', href: '/cart', 'aria-label': 'Cart' }, [icon('cart', { size: 20 }), cartBadge]);
  const burger = el('button', { type: 'button', class: 'icon-btn site-header__burger', 'aria-label': 'Open menu', 'aria-expanded': 'false', 'aria-controls': 'mobile-drawer' }, icon('menu', { size: 22 }));

  const garage = createGarage();

  const header = el('header', { class: 'site-header' }, [
    el('div', { class: 'container site-header__bar' }, [
      el('a', { class: 'site-header__logo', href: '/', 'aria-label': 'RD Essentials — home' }, el('img', { src: '/assets/images/brand/rd-logo-white.png', alt: 'RD Essentials', width: '132', height: '54' })),
      nav,
      el('div', { class: 'site-header__actions' }, [garage.control, searchToggle, wishLink, accountLink, cartLink, burger]),
    ]),
  ]);

  /* ---------- Search panel ---------- */
  const searchInput = el('input', {
    type: 'search',
    name: 'q',
    placeholder: 'Search FlashX, The Switch, DP Brake Pads, FuelX…',
    'aria-label': 'Search products',
    autocomplete: 'off',
    enterkeyhint: 'search',
  });
  const resultsBox = el('div', { class: 'search-results', hidden: true });
  const hintRow = el('div', { class: 'search-panel__hint' }, [
    el('span', {}, 'Popular:'),
    ...POPULAR_SEARCHES.slice(0, 5).map((term) => {
      const b = el('button', { type: 'button' }, term);
      b.addEventListener('click', () => {
        searchInput.value = term;
        renderSuggestions(term);
        searchInput.focus();
      });
      return b;
    }),
  ]);
  const searchForm = el('form', { class: 'search-form', role: 'search' }, [icon('search', { size: 20 }), searchInput, button('Search', { type: 'submit', variant: 'primary', size: 'sm', attrs: { 'aria-label': 'Submit search' } })]);
  const searchPanel = el('div', { class: 'search-panel', id: 'site-search', hidden: true }, el('div', { class: 'search-panel__inner' }, [searchForm, hintRow, resultsBox]));

  function renderSuggestions(raw) {
    const query = raw.trim();
    resultsBox.replaceChildren();
    if (query.length < 2) {
      resultsBox.hidden = true;
      return;
    }
    const matches = searchProducts(query, { limit: 6 });
    resultsBox.hidden = false;
    if (!matches.length) {
      resultsBox.append(el('p', { class: 'search-results__empty' }, `No products match “${query}”. Try “FlashX”, “brake pads” or a bike model.`));
      return;
    }
    matches.forEach((p) => {
      resultsBox.append(
        el('a', { class: 'search-results__item', href: `/product/${p.slug}` }, [
          el('span', { class: 'search-results__thumb' }, el('img', { src: p.images[0], alt: '', width: '46', height: '46', loading: 'lazy', decoding: 'async' })),
          el('span', { class: 'search-results__info' }, [el('span', { class: 'search-results__title' }, p.title), el('span', { class: 'search-results__meta' }, p.categoryLabel)]),
          el('span', { class: 'search-results__price' }, formatPrice(p.price)),
        ]),
      );
    });
    resultsBox.append(el('a', { class: 'search-results__all', href: `/search?q=${encodeURIComponent(query)}` }, [`View all results for “${query}”`, icon('arrowRight', { size: 15 })]));
  }

  function openSearch() {
    searchPanel.hidden = false;
    searchToggle.setAttribute('aria-expanded', 'true');
    window.setTimeout(() => searchInput.focus(), 30);
  }
  function closeSearch() {
    searchPanel.hidden = true;
    searchToggle.setAttribute('aria-expanded', 'false');
  }
  searchToggle.addEventListener('click', () => {
    if (searchPanel.hidden) openSearch();
    else closeSearch();
  });
  searchInput.addEventListener('input', () => renderSuggestions(searchInput.value));
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSearch();
      searchToggle.focus();
    }
  });
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    closeSearch();
    closeDrawer();
    go(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
  });

  /* ---------- Mobile drawer ---------- */
  const drawerId = 'mobile-drawer';
  const drawerBody = el('div', { class: 'drawer__body' });
  NAV_ITEMS.forEach((item) => {
    const hasMenu = Array.isArray(item.dropdown) && item.dropdown.length > 0;
    const link = el('a', { class: 'drawer-link', href: item.path, dataset: { navPath: item.path } }, item.label);
    if (!hasMenu) {
      drawerBody.append(el('div', { class: 'drawer-group' }, el('div', { class: 'drawer-group__row' }, link)));
      return;
    }
    const toggle = el('button', { type: 'button', class: 'drawer-group__toggle', 'aria-label': `Toggle ${item.label} links`, 'aria-expanded': 'false' }, icon('chevronDown', { size: 18 }));
    const sub = el('div', { class: 'drawer-sub' }, item.dropdown.map((s) => el('a', { href: s.href }, s.label)));
    const group = el('div', { class: 'drawer-group' }, [el('div', { class: 'drawer-group__row' }, [link, toggle]), sub]);
    toggle.addEventListener('click', () => {
      const openState = group.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(openState));
    });
    drawerBody.append(group);
  });

  const drawerClose = el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close menu' }, icon('close', { size: 22 }));
  const drawer = el('aside', { class: 'drawer', id: drawerId, 'aria-label': 'Mobile navigation', 'aria-hidden': 'true' }, [
    el('div', { class: 'drawer__head' }, [
      el('img', { src: '/assets/images/brand/rd-logo-white.png', alt: 'RD Essentials', width: '132', height: '54' }),
      drawerClose,
    ]),
    drawerBody,
    garage.drawer,
    el('div', { class: 'drawer__foot' }, [
      button('Get in Touch', { href: '/contact', variant: 'primary', size: 'sm', iconName: 'arrowRight', attrs: { class: 'btn btn--primary btn--sm btn--block' } }),
      button('Find My Bike', { href: '/find-my-bike', variant: 'outline-light', size: 'sm', iconName: 'bike', iconRight: false, attrs: { class: 'btn btn--outline-light btn--sm btn--block' } }),
      el('div', { class: 'drawer__contact' }, [
        el('a', { href: `mailto:${CONTACT.email}` }, CONTACT.email),
        el('a', { href: `tel:${CONTACT.phones[0].replace(/\s+/g, '')}` }, CONTACT.phones[0]),
      ]),
    ]),
  ]);
  const backdrop = el('div', { class: 'drawer-backdrop', hidden: true });

  function openDrawer() {
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('is-open'));
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('has-modal');
    drawerClose.focus();
  }
  function closeDrawer() {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
    window.setTimeout(() => {
      if (!drawer.classList.contains('is-open')) backdrop.hidden = true;
    }, 260);
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('has-modal');
  }
  burger.addEventListener('click', () => {
    if (drawer.classList.contains('is-open')) closeDrawer();
    else {
      closeSearch();
      openDrawer();
    }
  });
  drawerClose.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', (event) => {
    const target = event.target.closest('a');
    if (target) closeDrawer();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (drawer.classList.contains('is-open')) closeDrawer();
      if (!searchPanel.hidden) closeSearch();
      garage.close();
    }
  });
  // Close desktop dropdowns when clicking elsewhere.
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) return;
    if (searchPanel.hidden === false && !searchPanel.contains(event.target) && event.target !== searchToggle && !searchToggle.contains(event.target)) closeSearch();
  });

  /* ---------- Badges + active state ---------- */
  let lastCart = null;
  let lastWish = null;
  function bumpBadge(node) {
    node.classList.remove('is-bumped');
    void node.offsetWidth;
    node.classList.add('is-bumped');
    window.setTimeout(() => node.classList.remove('is-bumped'), 420);
  }
  function syncBadges() {
    const c = cartCount();
    cartBadge.textContent = String(c);
    cartBadge.classList.toggle('is-empty', c === 0);
    if (lastCart !== null && c !== lastCart) bumpBadge(cartBadge);
    lastCart = c;
    const w = getWishlist().length;
    wishBadge.textContent = String(w);
    wishBadge.classList.toggle('is-empty', w === 0);
    if (lastWish !== null && w !== lastWish) bumpBadge(wishBadge);
    lastWish = w;
  }
  subscribe(syncBadges);
  syncBadges();

  function setActive(pathname) {
    const label = activeNavLabel(pathname);
    header.querySelectorAll('.site-nav__item').forEach((li) => {
      const link = li.querySelector('.site-nav__link');
      if (!li.querySelector('.site-nav__menu')) {
        const text = link.textContent.trim();
        if (text === label) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      } else {
        link.removeAttribute('aria-current');
        li.classList.remove('is-open');
        link.setAttribute('aria-expanded', 'false');
      }
    });
    drawer.querySelectorAll('.drawer-link').forEach((link) => {
      if (link.dataset.navPath === pathname) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function closeOverlays() {
    closeSearch();
    closeDrawer();
    garage.close();
  }

  window.addEventListener(
    'scroll',
    () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    },
    { passive: true },
  );

  // Search panel lives inside the sticky header so its absolute positioning anchors to the bar.
  header.append(searchPanel);

  const announcement = el('div', { class: 'announce-bar' }, el('div', { class: 'container announce-bar__inner' }, el('a', { class: 'announce-bar__link', href: '/installation' }, [
    icon('tool', { size: 15 }),
    el('span', {}, 'Professional doorstep installation now available in Bengaluru — book your slot'),
    icon('arrowRight', { size: 15 }),
  ])));

  const fragment = document.createDocumentFragment();
  fragment.append(announcement, header, backdrop, drawer);

  return { element: fragment, setActive, closeOverlays, syncBadges };
}
