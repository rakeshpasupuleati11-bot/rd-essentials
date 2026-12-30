// Homepage — recreated in HTML/CSS from the approved performance-riding homepage reference.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { accent, sectionHead, button } from '../components/ui.js';
import { BLOG_POSTS } from '../data/blog.js';
import { createBikeFinder } from '../components/bike-finder.js';
import { CLIENT_IMAGES } from '../data/clientImages.js';
import { getProductBySlug, listCategories } from '../data/index.js';
import { HOME_CATEGORY_TILES } from '../data/content.js';
import { withBase } from '../utils/base.js';

function go(path) {
  const event = new CustomEvent('rd:navigate', { detail: { path }, cancelable: true });
  if (window.dispatchEvent(event)) window.location.assign(withBase(path));
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Explicit, verified category destinations from the existing router/route manifest.
const CATEGORY_ROUTES = {
  flashx: '/shop/flashx',
  'dp-brake-pads': '/shop/dp-brake-pads',
  'the-switch': '/shop/the-switch',
  'the-harness': '/shop/the-harness',
  'idle-control-valve': '/shop/idle-control-valve',
  merchandise: '/merchandise',
};
const CATEGORY_FALLBACK_ROUTE = '/shop';

function heroSection() {
  return el('section', { class: 'home-hero hero home-hero--static dark', 'aria-label': 'Performance meets everyday riding' }, [
    el('div', { class: 'home-hero__bg', 'aria-hidden': 'true', 'data-hero-bg': 'true' }),
    el('div', { class: 'container home-hero__static-grid' }, [
      el('div', { class: 'home-hero__copy' }, [
        el('p', { class: 'home-hero__kicker', 'data-hero-anim': 'true' }, [el('span', {}, 'Performance'), el('i', { 'aria-hidden': 'true' }), el('span', {}, 'Control'), el('i', { 'aria-hidden': 'true' }), el('span', {}, 'Safety')]),
        el('h1', { class: 'hero__title', 'data-hero-anim': 'true' }, ['Performance Meets ', el('br'), el('span', { class: 'accent' }, 'Everyday Riding.')]),
        el('p', { class: 'hero__text', 'data-hero-anim': 'true' }, 'Motorcycle essentials engineered for performance, safety and control.'),
        el('div', { class: 'hero__actions', 'data-hero-anim': 'true' }, [
          el('a', { class: 'btn btn--primary btn--lg home-hero__shop', href: '/shop' }, [icon('cart', { size: 18 }), el('span', {}, 'Shop Now'), icon('arrowRight', { size: 18 })]),
          button('Find My Bike', { href: '/find-my-bike', variant: 'outline-light', size: 'lg', iconName: 'bike', iconRight: false, attrs: { class: 'btn btn--outline-light btn--lg' } }),
        ]),
      ]),
    ]),
  ]);
}

/* ---------------- Shop by category (interactive editorial showcase) ---------------- */
function categorySection() {
  const cats = listCategories();
  const countFor = (slug) => (cats.find((c) => c.slug === slug) || {}).count || 0;
  const items = HOME_CATEGORY_TILES.map((tile) => {
    const product = getProductBySlug(tile.imageSlug);
    if (!product) return null;
    const index = Math.min(tile.imageIndex || 0, product.images.length - 1);
    return {
      ...tile,
      href: CATEGORY_ROUTES[tile.slug] || tile.href || CATEGORY_FALLBACK_ROUTE,
      product,
      count: countFor(tile.slug),
      src: ({ 'the-switch': CLIENT_IMAGES.harnessSwitch, 'the-harness': CLIENT_IMAGES.harnessSwitch, merchandise: CLIENT_IMAGES.merchandise }[tile.slug]) || product.images[Math.max(0, index)] || product.images[0],
    };
  }).filter(Boolean);
  if (!items.length) return null;

  let activeIndex = 0;
  const reduced = prefersReducedMotion();

  // Preload the remaining category images so switching is an instant crossfade.
  if (typeof Image === 'function') {
    items.slice(1).forEach((item) => {
      const pre = new Image();
      pre.src = item.src;
    });
  }

  const imgA = el('img', { class: 'cat-showcase__img is-active', src: items[0].src, alt: items[0].product.title, width: '800', height: '600', loading: 'lazy', decoding: 'async', draggable: 'false' });
  const imgB = el('img', { class: 'cat-showcase__img', src: items[0].src, alt: '', width: '800', height: '600', loading: 'lazy', decoding: 'async', 'aria-hidden': 'true', draggable: 'false' });
  const stage = el('div', { class: 'cat-showcase__stage' }, [imgA, imgB]);
  let activeImg = imgA;
  let idleImg = imgB;

  const countEl = el('p', { class: 'cat-showcase__count', 'aria-live': 'polite' });
  const titleEl = el('h3', { class: 'cat-showcase__title' });
  const descEl = el('p', { class: 'cat-showcase__desc' });
  const ctaEl = el('a', { class: 'btn btn--primary cat-showcase__cta', href: items[0].href }, [el('span', {}, 'Explore Category'), icon('arrowRight', { size: 18 })]);
  const copyEl = el('div', { class: 'cat-showcase__copy' }, [countEl, titleEl, descEl, ctaEl]);
  const feature = el('div', { class: 'cat-showcase__feature' }, [stage, copyEl]);

  // Entire boxes are real links: a click/tap navigates directly. Hover/focus only previews.
  const tabButtons = items.map((item, i) => {
    const b = el('a', {
      class: 'cat-showcase__tab',
      href: item.href,
      id: `cat-tab-${item.slug}`,
      dataset: { index: String(i), slug: item.slug },
    }, [
      el('span', { class: 'cat-showcase__tab-index', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
      el('span', { class: 'cat-showcase__tab-thumb', 'aria-hidden': 'true' }, el('img', { src: item.src, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' })),
      el('span', { class: 'cat-showcase__tab-copy' }, [
        el('span', { class: 'cat-showcase__tab-name' }, item.label),
        el('span', { class: 'cat-showcase__tab-tag' }, item.tagline),
      ]),
      el('span', { class: 'cat-showcase__tab-arrow', 'aria-hidden': 'true' }, icon('arrowRight', { size: 18 })),
    ]);
    b.style.setProperty('--i', String(i));
    b.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') select(i);
    });
    b.addEventListener('focus', () => select(i));
    return b;
  });
  const list = el('nav', { class: 'cat-showcase__list', 'aria-label': 'Shop categories' }, tabButtons);

  list.addEventListener('keydown', (event) => {
    const key = event.key;
    let next = -1;
    if (key === 'ArrowDown' || key === 'ArrowRight') next = (activeIndex + 1) % items.length;
    else if (key === 'ArrowUp' || key === 'ArrowLeft') next = (activeIndex - 1 + items.length) % items.length;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = items.length - 1;
    if (next < 0) return;
    event.preventDefault();
    select(next);
    tabButtons[next].focus();
  });

  let imageToken = 0;

  function swapImage(item) {
    const token = ++imageToken;
    if (reduced || activeImg.src.endsWith(item.src)) {
      activeImg.src = item.src;
      activeImg.alt = item.product.title;
      return;
    }
    idleImg.src = item.src;
    idleImg.alt = item.product.title;
    idleImg.removeAttribute('aria-hidden');
    activeImg.setAttribute('aria-hidden', 'true');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== imageToken) return;
        idleImg.classList.add('is-active');
        activeImg.classList.remove('is-active');
        const previous = activeImg;
        activeImg = idleImg;
        idleImg = previous;
      });
    });
  }

  function applyCopy(item) {
    const href = CATEGORY_ROUTES[item.slug] || item.href || CATEGORY_FALLBACK_ROUTE;
    countEl.textContent = `${item.label} · ${item.count} ${item.count === 1 ? 'product' : 'products'}`;
    titleEl.textContent = item.label;
    descEl.textContent = item.description;
    ctaEl.href = withBase(href);
    feature.setAttribute('aria-labelledby', `cat-tab-${item.slug}`);
  }

  function animateCopy() {
    if (reduced) return;
    copyEl.classList.remove('is-updating');
    void copyEl.offsetWidth;
    copyEl.classList.add('is-updating');
  }

  function select(index) {
    if (index === activeIndex && titleEl.textContent) return;
    activeIndex = index;
    const item = items[index];
    tabButtons.forEach((b, i) => {
      b.classList.toggle('is-active', i === index);
    });
    applyCopy(item);
    animateCopy();
    swapImage(item);
  }

  applyCopy(items[0]);
  tabButtons.forEach((b, i) => b.classList.toggle('is-active', i === 0));

  const showcase = el('div', { class: 'cat-showcase', 'data-cat-showcase': 'true' }, [feature, list]);
  feature.id = 'cat-showcase-panel';
  feature.setAttribute('role', 'region');
  // Restore the default preview only after leaving the whole showcase or tabbing away.
  showcase.addEventListener('mouseleave', () => select(0));
  showcase.addEventListener('focusout', (event) => {
    if (!showcase.contains(event.relatedTarget)) select(0);
  });

  const section = el('section', { class: 'section section--cream shop-cats', id: 'categories' }, el('div', { class: 'container' }, [
    el('div', { class: 'shop-cats__head cat-showcase__head' }, [
      sectionHead({
        label: 'Shop by Category',
        title: ['Upgrades for ', accent('Every Riding Need.')],
        text: 'Performance essentials, control components and riding merchandise — all in one place.',
      }),
      button('Explore All Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight', attrs: { class: 'btn btn--primary shop-cats__cta' } }),
    ]),
    showcase,
  ]));

  // Staggered entry reveal for the category boxes (lightweight CSS animation).
  let revealObserver = null;
  if (!reduced && typeof IntersectionObserver === 'function') {
    showcase.classList.add('reveal-armed');
    revealObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      showcase.classList.add('is-revealed');
      revealObserver?.disconnect();
      revealObserver = null;
    }, { threshold: 0.12 });
    revealObserver.observe(showcase);
  }
  section._cleanup = () => revealObserver?.disconnect();

  return section;
}

/* ---------------- Shop with Confidence ---------------- */
function supportStrip() {
  const items = [
    ['shield', 'Warranty Registration', 'Register your FlashX for extended warranty.', '/warranty'],
    ['truck', 'Shipping & Returns', 'Ships in 1–3 working days. 5-day return policy.', '/policies/shipping'],
    ['tool', 'Doorstep Installation', 'Professional installation in Bengaluru.', '/installation'],
    ['headset', 'Rider Support', 'Mon–Sat, 10 AM – 6 PM.', '/contact'],
  ];
  return el('section', { class: 'section section--paper support-strip trust-section', id: 'shop-with-confidence', 'aria-label': 'Shop with confidence' }, el('div', { class: 'container' }, [
    el('div', { class: 'trust-section__head' }, [
      sectionHead({
        label: 'Trust & Support',
        title: ['Shop With ', accent('Confidence.')],
        text: 'Warranty, shipping, installation and rider support — before and after you buy.',
      }),
    ]),
    el('ul', { class: 'support-strip__grid' }, items.map(([ic, title, text, href]) => el('li', {}, el('a', { class: 'support-strip__item', href }, [
      el('span', { class: 'support-strip__icon' }, icon(ic, { size: 20 })),
      el('span', { class: 'support-strip__copy' }, [el('strong', {}, title), el('span', {}, text)]),
    ])))),
  ]));
}

/* ---------------- Rider Journal ---------------- */
function blogTeaser() {
  const posts = BLOG_POSTS.slice(0, 3);
  return el('section', { class: 'section section--cream home-blog' }, el('div', { class: 'container' }, [
    el('div', { class: 'product-related__head', 'data-reveal': 'true' }, [
      sectionHead({ label: 'RD Essentials Blogs', title: ['Rider ', accent('Journal.')] }),
      button('View All Blogs', { href: '/blog', variant: 'outline', iconName: 'arrowRight' }),
    ]),
    el('div', { class: 'blog-grid blog-grid--home', 'data-reveal-group': 'true' }, posts.map((post) => el('article', { class: 'blog-card' }, [
      el('a', { class: 'blog-card__media', href: `/blog/${post.slug}`, tabindex: '-1', 'aria-hidden': 'true' }, el('img', { src: post.image, alt: post.title, width: '1200', height: '750', loading: 'lazy', decoding: 'async' })),
      el('div', { class: 'blog-card__body' }, [
        el('p', { class: 'blog-card__meta' }, [el('span', { class: 'blog-card__tag' }, post.tag), el('span', {}, post.date)]),
        el('h3', { class: 'blog-card__title' }, el('a', { href: `/blog/${post.slug}` }, post.title)),
        el('a', { class: 'blog-card__more', href: `/blog/${post.slug}` }, ['Read Article', icon('arrowRight', { size: 15 })]),
      ]),
    ]))),
  ]));
}

export function renderHome() {
  const categories = categorySection();
  const finder = createBikeFinder();
  const root = el('div', { class: 'home' }, [
    heroSection(),
    finder.element,
    categories,
    blogTeaser(),
    supportStrip(),
  ]);
  return {
    element: root,
    title: 'Home',
    destroy() {
      categories?._cleanup?.();
    },
  };
}
