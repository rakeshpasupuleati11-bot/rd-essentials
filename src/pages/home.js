// Homepage — recreated in HTML/CSS from the approved performance-riding homepage reference.
import { packageArt } from '../components/catalogue-media.js';
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { accent, sectionHead, button } from '../components/ui.js';
import { BLOG_POSTS } from '../data/blog.js';
import { createBikeFinder } from '../components/bike-finder.js';
import { getProductBySlug } from '../data/index.js';
import { HOME_CATEGORY_TILES } from '../data/content.js';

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

function categorySection() {
  const cards = HOME_CATEGORY_TILES.map((tile) => {
    const product = getProductBySlug(tile.imageSlug);
    const src = tile.slug === 'merchandise' ? '/assets/images/products/rd-merch/cutouts/tee-grey.webp'
      : tile.slug === 'the-switch' ? product.images[0]
      : product.images[tile.imageIndex || 0] || product.images[0];
    return el('a', { class: 'race-card', href: CATEGORY_ROUTES[tile.slug] || tile.href || CATEGORY_FALLBACK_ROUTE }, [
      el('span', { class: 'race-photo race-photo--' + tile.slug },
        packageArt(tile.slug) || el('img', { src, alt: '', width: '220', height: '160', loading: 'lazy', decoding: 'async' })),
      el('div', {}, [
        el('h3', {}, tile.slug === 'idle-control-valve' ? 'Manual Idle Control Valve' : tile.label),
        el('p', {}, tile.tagline),
      ]),
      icon('arrowRight', { size: 22 }),
    ]);
  });
  return el('section', { class: 'section race', id: 'categories' }, el('div', { class: 'container' }, [
    el('div', { class: 'race-head' }, [
      sectionHead({ label: 'RD Essentials', title: ['Shop by ', accent('Category.')] }),
      button('Explore All Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
    ]),
    el('div', { class: 'race-grid' }, cards),
  ]));
}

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
  };
}
