// Wishlist (/wishlist): saved products from local demo state.
import { el } from '../utils/dom.js';
import { button, breadcrumbs, emptyState, toast } from '../components/ui.js';
import { getProductsBySlugs } from '../data/index.js';
import { getWishlist, subscribe, toggleWishlist } from '../state/store.js';
import { productGrid } from './shared.js';

export function renderWishlist() {
  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'SAVED'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Wishlist' }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Your Saved Products']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['My ', el('span', { class: 'accent' }, 'Wishlist.')]),
      el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, 'Products you have saved to your wishlist. Saved items stay in this browser on this device.'),
    ]),
  ]);

  const body = el('section', { class: 'section section--cream wishlist-page' }, el('div', { class: 'container' }));
  const container = body.firstChild;
  let removing = false;

  // Animate card removal before updating demo wishlist state.
  container.addEventListener('click', (event) => {
    const btn = event.target.closest('.wish-toggle');
    if (!btn || !btn.classList.contains('is-active') || removing) return;
    const card = btn.closest('.product-card');
    if (!card) return;
    const link = card.querySelector('a[href*="/product/"]');
    const slug = link ? ((link.getAttribute('href') || '').split('/product/')[1] || '').split(/[?#]/)[0] : '';
    if (!slug) return;
    event.preventDefault();
    event.stopPropagation();
    removing = true;
    card.classList.add('is-removing');
    btn.setAttribute('aria-pressed', 'false');
    window.setTimeout(() => {
      removing = false;
      toggleWishlist(slug);
      toast('Removed from wishlist');
    }, 180);
  }, true);

  function paint() {
    const products = getProductsBySlugs(getWishlist());
    if (!products.length) {
      container.replaceChildren(emptyState({
        iconName: 'heart',
        title: 'Your wishlist is empty',
        text: 'Tap the heart on any product to save it here for later.',
        action: button('Browse Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
      }));
      return;
    }
    container.replaceChildren(
      el('div', { class: 'wishlist-page__meta' }, [
        el('p', { class: 'wishlist-page__count', 'aria-live': 'polite' }, `${products.length} saved product${products.length === 1 ? '' : 's'}`),
        button('Continue Shopping', { href: '/shop', variant: 'outline', size: 'sm', iconName: 'arrowRight' }),
      ]),
      productGrid(products),
    );
  }
  paint();

  const unsubscribe = subscribe((type) => {
    if (type === 'wishlist') paint();
  });
  // Remove the listener when a later page replaces main so stale subscriptions do not accumulate.
  const observer = new MutationObserver(() => {
    if (!document.body.contains(body)) {
      unsubscribe?.();
      observer.disconnect();
    }
  });

  queueMicrotask(() => {
    observer.observe(document.querySelector('main') || document.body, { childList: true });
  });

  return { element: el('div', { class: 'wishlist-view' }, [hero, body]), title: 'Wishlist' };
}
