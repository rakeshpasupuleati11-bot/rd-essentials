// Shared UI building blocks used by every page. Plain DOM only (no innerHTML).
import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { formatPrice } from '../data/index.js';
import { addToCart, toggleWishlist, isWishlisted, shortTitle, getReviewStats } from '../state/store.js';

/* ---------- Typography helpers ---------- */
// Builds heading children with an optional red accent segment, e.g. ["Built for ", accent("Performance.")]
export function accent(main, accented, tag = 'span') {
  if (accented === undefined) return el(tag, { class: 'accent' }, main);
  const out = [];
  if (main) out.push(main);
  if (accented) out.push(el(tag, { class: 'accent' }, accented));
  return out;
}

export function eyebrow(text, { light = false } = {}) {
  return el('p', { class: `eyebrow${light ? ' eyebrow--light' : ''}` }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), text]);
}

export function sectionHead({ label, title, text, align = 'left', light = false, children = null, id = null, heading = 'h2' }) {
  return el('div', { class: `section-head section-head--${align}${light ? ' section-head--light' : ''}` }, [
    label ? eyebrow(label, { light }) : null,
    title ? el(heading, { class: 'section-title', id: id || null }, title) : null,
    text ? el('p', { class: 'section-text' }, text) : null,
    children,
  ]);
}

/* ---------- Buttons / links ---------- */
export function button(label, { href, variant = 'primary', size = '', iconName = null, iconRight = true, attrs = {}, type = 'button', onClick = null } = {}) {
  const cls = `btn btn--${variant}${size ? ` btn--${size}` : ''}`;
  const kids = [];
  if (iconName && !iconRight) kids.push(icon(iconName, { size: size === 'sm' ? 15 : 18 }));
  kids.push(el('span', {}, label));
  if (iconName && iconRight) kids.push(icon(iconName, { size: size === 'sm' ? 15 : 18 }));
  const props = { class: cls, ...attrs };
  if (href) {
    const node = el('a', { href, ...props }, kids);
    return node;
  }
  const node = el('button', { type, ...props }, kids);
  if (onClick) node.addEventListener('click', onClick);
  return node;
}

export function arrowButton(direction, label, onClick, extraClass = '') {
  const node = el('button', { type: 'button', class: `circle-btn ${extraClass}`.trim(), 'aria-label': label }, icon(direction === 'prev' ? 'chevronLeft' : 'chevronRight', { size: 20 }));
  node.addEventListener('click', onClick);
  return node;
}

/* ---------- Media ---------- */
export function productImage(product, { className = '', index = 0, eager = false, alt = '' } = {}) {
  const src = product.images[Math.min(index, product.images.length - 1)] || product.images[0];
  return el('img', {
    class: `product-img ${product.hasAlpha ? 'product-img--alpha' : 'product-img--photo'} ${className}`.trim(),
    src,
    alt: alt || product.title,
    width: '800',
    height: '600',
    loading: eager ? 'eager' : 'lazy',
    decoding: 'async',
    draggable: 'false',
  });
}

/* ---------- Ratings ---------- */
// Star rating built from the inline icon set. Filled stars use `.is-on`.
export function starRating(rating = 0, { size = 15, label = null } = {}) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  const filled = Math.round(value);
  return el(
    'span',
    { class: 'star-rating', role: 'img', 'aria-label': label || `${value.toFixed(1)} out of 5 stars` },
    [0, 1, 2, 3, 4].map((i) => el('span', { class: `star-rating__star${i < filled ? ' is-on' : ''}`, 'aria-hidden': 'true' }, icon('star', { size }))),
  );
}

// Short fitment label for cards and quick view.
export function fitmentLabel(product) {
  if (!product || product.category === 'merchandise') return '';
  if (product.universal) return 'Universal Fit';
  const bike = product.fitment && product.fitment.bikeText;
  return bike ? `Fits ${bike}` : 'Model specific';
}

/* ---------- Product card ---------- */
export function productCard(product, { badge = null, quickAdd = true, compact = false, headingLevel = 'h3', showCat = true } = {}) {
  const wished = isWishlisted(product.slug);
  const href = `/product/${product.slug}`;
  const stats = getReviewStats(product.slug);
  const fit = fitmentLabel(product);
  const media = el('a', { class: `product-card__media${product.hasAlpha ? ' is-alpha' : ' is-photo'}`, href, 'aria-label': product.title, tabindex: '-1' }, [
    badge ? el('span', { class: 'product-card__badge' }, badge) : null,
    productImage(product),
  ]);
  const priceRow = el('div', { class: 'product-card__price' }, [
    el('span', { class: 'price' }, formatPrice(product.price)),
    product.compareAt ? el('span', { class: 'price price--was' }, formatPrice(product.compareAt)) : null,
    product.variants.length > 1 ? el('span', { class: 'product-card__from' }, `${product.variants.length} options`) : null,
  ]);

  const wishBtn = el('button', { type: 'button', class: `icon-pill wish-toggle${wished ? ' is-active' : ''}`, 'aria-label': wished ? `Remove ${shortTitle(product)} from wishlist` : `Add ${shortTitle(product)} to wishlist`, 'aria-pressed': String(wished), title: 'Wishlist' }, icon('heart', { size: 18 }));
  wishBtn.addEventListener('click', () => {
    const added = toggleWishlist(product.slug);
    wishBtn.classList.toggle('is-active', added);
    wishBtn.setAttribute('aria-pressed', String(added));
    toast(added ? 'Added to wishlist' : 'Removed from wishlist');
  });

  const viewBtn = el('button', { type: 'button', class: 'icon-pill', 'aria-label': `Quick view ${shortTitle(product)}`, title: 'Quick view' }, icon('eye', { size: 18 }));
  viewBtn.addEventListener('click', () => quickViewModal(product));

  let quickBtn = null;
  if (quickAdd) {
    quickBtn = el('button', { type: 'button', class: 'icon-pill icon-pill--red', 'aria-label': `Add ${shortTitle(product)} to cart`, title: 'Add to cart' }, icon('cart', { size: 18 }));
    quickBtn.addEventListener('click', () => {
      addToCart(product.slug, product.variants[0].id, 1);
      quickBtn.classList.add('is-added');
      window.setTimeout(() => quickBtn.classList.remove('is-added'), 380);
      toast(`${shortTitle(product)} added to cart`);
    });
  }

  return el('article', { class: `product-card${compact ? ' product-card--compact' : ''}` }, [
    media,
    el('div', { class: 'product-card__body' }, [
      showCat ? el('p', { class: 'product-card__cat' }, [el('span', { class: 'slash', 'aria-hidden': 'true' }, '//'), product.categoryLabel]) : null,
      el(headingLevel, { class: 'product-card__title' }, el('a', { href }, product.title)),
      fit ? el('p', { class: 'product-card__fit' }, [icon('bike', { size: 12 }), el('span', {}, fit)]) : null,
      stats.count ? el('p', { class: 'product-card__rating' }, [starRating(stats.average, { size: 13 }), el('span', {}, `${stats.average.toFixed(1)} · ${stats.count} review${stats.count === 1 ? '' : 's'}`)]) : null,
      priceRow,
      el('div', { class: 'product-card__actions' }, [
        button('View Product', { href, variant: 'outline', size: 'sm', iconName: 'arrowRight', attrs: { 'aria-label': `View ${product.title}` } }),
        el('div', { class: 'product-card__icons' }, [wishBtn, viewBtn, quickBtn]),
      ]),
    ]),
  ]);
}

/* ---------- Quick view modal ---------- */
export function quickViewModal(product) {
  const href = `/product/${product.slug}`;
  const stats = getReviewStats(product.slug);
  const fit = fitmentLabel(product);
  const firstVariant = product.variants[0] || { id: 'default', price: product.price, available: product.inStock };
  const addBtn = button('Add to Cart', { variant: 'primary', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--primary quick-view__add' } });
  addBtn.addEventListener('click', () => {
    if (firstVariant.available === false) {
      toast('This product is currently out of stock', { type: 'error' });
      return;
    }
    addToCart(product.slug, firstVariant.id, 1);
    toast(`${shortTitle(product)} added to cart`);
    closeModal();
  });
  const clean = (s) => String(s || '').replace(/^[-•*]\s*/, '').replace(/\s+/g, ' ').trim();
  const benefits = (product.bullets || []).map(clean).filter(Boolean).slice(0, 3);
  const rawDesc = clean(product.description || (product.intro && product.intro[0]) || '');
  const firstSentence = rawDesc.split(/(?<=[.!?])\s/)[0] || rawDesc;
  const shortDesc = firstSentence.length > 150 ? `${firstSentence.slice(0, 147).trimEnd()}…` : firstSentence;
  const content = el('div', { class: 'quick-view' }, [
    el('div', { class: `quick-view__media${product.hasAlpha ? ' is-alpha' : ' is-photo'}` }, productImage(product, { eager: true, alt: product.title })),
    el('div', { class: 'quick-view__info' }, [
      el('p', { class: 'product-card__cat' }, [el('span', { class: 'slash', 'aria-hidden': 'true' }, '//'), product.categoryLabel]),
      el('h3', { class: 'quick-view__title' }, product.title),
      el('p', { class: 'quick-view__price' }, [
        el('span', { class: 'price price--lg' }, formatPrice(firstVariant.price ?? product.price)),
        product.variants.length > 1 ? el('span', { class: 'product-card__from' }, `${product.variants.length} options`) : null,
      ]),
      stats.count ? el('p', { class: 'quick-view__rating' }, [starRating(stats.average, { size: 14 }), el('span', {}, `${stats.average.toFixed(1)} A� ${stats.count} demo review${stats.count === 1 ? '' : 's'}`)]) : null,
      fit ? el('p', { class: 'quick-view__fit' }, [icon('bike', { size: 15 }), el('span', {}, fit)]) : null,
      benefits.length
        ? el('ul', { class: 'quick-view__benefits' }, benefits.map((b) => el('li', {}, [icon('check', { size: 14 }), el('span', {}, b)])))
        : (shortDesc ? el('p', { class: 'quick-view__desc' }, shortDesc) : null),
      el('div', { class: 'quick-view__stock' }, el('span', { class: `chip ${product.inStock ? 'chip--green' : 'chip--red'}` }, product.inStock ? 'In Stock' : 'Out of Stock')),
      el('div', { class: 'quick-view__actions' }, [
        addBtn,
        button('View Full Details', { href, variant: 'outline', iconName: 'arrowRight', attrs: { class: 'btn btn--outline quick-view__more' } }),
      ]),
      demoNote('Quick view — demo cart stored in this browser only.'),
    ]),
  ]);
  content.querySelector('.quick-view__more').addEventListener('click', () => closeModal());
  return openModal({ title: 'Quick View', content, size: 'lg' });
}

/* ---------- Breadcrumbs ---------- */
export function breadcrumbs(items, { light = false } = {}) {
  const list = items.map((item, i) => {
    const last = i === items.length - 1;
    return el('li', { class: 'crumbs__item' }, [
      last || !item.href ? el('span', { 'aria-current': last ? 'page' : null }, item.label) : el('a', { href: item.href }, item.label),
      last ? null : icon('chevronRight', { size: 13 }),
    ]);
  });
  return el('nav', { class: `crumbs${light ? ' crumbs--light' : ''}`, 'aria-label': 'Breadcrumb' }, el('ol', {}, list));
}

/* ---------- Toasts ---------- */
let toastRegion = null;
function ensureToastRegion() {
  if (!toastRegion) {
    toastRegion = el('div', { class: 'toast-region', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'false' });
    document.body.append(toastRegion);
  }
  return toastRegion;
}

export function toast(message, { type = 'info', duration = 2600 } = {}) {
  const region = ensureToastRegion();
  const node = el('div', { class: `toast toast--${type}` }, [
    icon(type === 'error' ? 'info' : 'check', { size: 16 }),
    el('span', {}, message),
  ]);
  region.append(node);
  requestAnimationFrame(() => node.classList.add('is-in'));
  window.setTimeout(() => {
    node.classList.remove('is-in');
    window.setTimeout(() => node.remove(), 220);
  }, duration);
  return node;
}

/* ---------- Modal ---------- */
let activeModal = null;
export function openModal({ title, content, size = 'md', label = null }) {
  closeModal();
  const previous = document.activeElement;
  const titleId = `modal-title-${Date.now()}`;
  const closeBtn = el('button', { type: 'button', class: 'modal__close', 'aria-label': 'Close dialog' }, icon('close', { size: 20 }));
  const panel = el('div', { class: `modal__panel modal__panel--${size}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId }, [
    el('div', { class: 'modal__head' }, [el('h2', { class: 'modal__title', id: titleId }, title), closeBtn]),
    el('div', { class: 'modal__body' }, content),
  ]);
  const overlay = el('div', { class: 'modal-overlay' }, panel);
  const onKey = (event) => {
    if (event.key === 'Escape') closeModal();
    if (event.key === 'Tab') {
      const focusables = panel.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  overlay.addEventListener('mousedown', (event) => {
    if (event.target === overlay) closeModal();
  });
  closeBtn.addEventListener('click', closeModal);
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  document.body.classList.add('has-modal');
  activeModal = { overlay, onKey, previous, label };
  requestAnimationFrame(() => overlay.classList.add('is-open'));
  closeBtn.focus();
  return activeModal;
}

export function closeModal() {
  if (!activeModal) return;
  const { overlay, onKey, previous } = activeModal;
  activeModal = null;
  document.removeEventListener('keydown', onKey);
  document.body.classList.remove('has-modal');
  overlay.remove();
  if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus();
}

export function pendingMediaModal(title, detail) {
  const content = el('div', { class: 'pending-media' }, [
    el('div', { class: 'pending-media__frame' }, [
      el('span', { class: 'pending-media__icon' }, icon('play', { size: 28 })),
      el('p', { class: 'chip chip--amber' }, 'Media pending approval'),
    ]),
    el('p', {}, detail || 'The original installation video for this product is pending final approval from RD Essentials and is not embedded in this prototype yet.'),
    el('p', { class: 'muted small' }, 'Meanwhile, the written installation steps are available on the product page under the Installation tab.'),
    el('div', { class: 'modal__actions' }, [
      button('View Installation Steps', { href: '/support#install', variant: 'primary', size: 'sm', iconName: 'arrowRight', attrs: { 'data-modal-close': 'true' } }),
      button('Close', { variant: 'outline', size: 'sm', attrs: { 'data-modal-close': 'true' } }),
    ]),
  ]);
  content.querySelectorAll('[data-modal-close]').forEach((b) =>
    b.addEventListener('click', () => {
      closeModal();
    }),
  );
  return openModal({ title: title || 'Installation Video', content, size: 'sm' });
}

/* ---------- Small pieces ---------- */
export function qtyStepper({ value = 1, min = 1, max = 10, onChange = () => {} } = {}) {
  let current = value;
  const display = el('span', { class: 'qty__value', 'aria-live': 'polite' }, String(current));
  const dec = el('button', { type: 'button', class: 'qty__btn', 'aria-label': 'Decrease quantity' }, icon('minus', { size: 15 }));
  const inc = el('button', { type: 'button', class: 'qty__btn', 'aria-label': 'Increase quantity' }, icon('plus', { size: 15 }));
  const wrap = el('div', { class: 'qty' }, [dec, display, inc]);
  const set = (next) => {
    current = Math.min(max, Math.max(min, next));
    display.textContent = String(current);
    dec.disabled = current <= min;
    inc.disabled = current >= max;
    wrap.dataset.qty = String(current);
    onChange(current);
  };
  dec.addEventListener('click', () => set(current - 1));
  inc.addEventListener('click', () => set(current + 1));
  set(value);
  wrap.getValue = () => current;
  return wrap;
}

export function field({ label, name, type = 'text', required = false, value = '', placeholder = '', options = null, hint = '', rows = 0, autocomplete = '', attrs = {} }) {
  const id = `f-${name}-${Math.random().toString(36).slice(2, 7)}`;
  let control;
  if (options) {
    control = el('select', { id, name, required, ...attrs }, options.map((o) => {
      const val = typeof o === 'string' ? o : o.value;
      const lab = typeof o === 'string' ? o : o.label;
      return el('option', { value: val, selected: String(val) === String(value) }, lab);
    }));
  } else if (rows > 0) {
    control = el('textarea', { id, name, required, placeholder, rows, autocomplete: autocomplete || null, ...attrs }, value);
  } else {
    control = el('input', { id, name, type, required, value, placeholder, autocomplete: autocomplete || null, ...attrs });
  }
  return el('div', { class: `field${type === 'checkbox' ? ' field--check' : ''}` }, [
    label && type !== 'checkbox' ? el('label', { class: 'field__label', for: id }, [label, required ? el('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null]) : null,
    type === 'checkbox' ? el('label', { class: 'field__check', for: id }, [control, el('span', {}, label)]) : control,
    hint ? el('p', { class: 'field__hint' }, hint) : null,
    el('p', { class: 'field__error', role: 'alert', hidden: true }),
  ]);
}

export function setFieldError(form, name, message) {
  const control = form.elements[name];
  if (!control) return;
  const wrap = control.closest('.field');
  if (!wrap) return;
  const err = wrap.querySelector('.field__error');
  if (err) {
    err.textContent = message || '';
    err.hidden = !message;
  }
  wrap.classList.toggle('has-error', Boolean(message));
  if (message) control.setAttribute('aria-invalid', 'true');
  else control.removeAttribute('aria-invalid');
}

export function clearFormErrors(form) {
  form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
  form.querySelectorAll('.field__error').forEach((e) => {
    e.textContent = '';
    e.hidden = true;
  });
  form.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
}

export function emptyState({ iconName = 'package', title, text, action = null, titleTag = 'h2' }) {
  return el('div', { class: 'empty-state' }, [
    el('div', { class: 'empty-state__icon' }, icon(iconName, { size: 30 })),
    el(titleTag, { class: 'empty-state__title' }, title),
    text ? el('p', { class: 'empty-state__text' }, text) : null,
    action ? el('div', { class: 'empty-state__action' }, action) : null,
  ]);
}

export function demoNote(text = 'Demo prototype — no real order, payment or message is sent.') {
  return el('p', { class: 'demo-note' }, [icon('info', { size: 14 }), el('span', {}, text)]);
}

export function dividerSlash() {
  return el('span', { class: 'slash-row', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i')]);
}

export function specTable(rows) {
  return el('dl', { class: 'spec-list' }, rows.map((r) => el('div', { class: 'spec-list__row' }, [el('dt', {}, r.label), el('dd', {}, r.value)])));
}

/* ---------- Order tracking (demo timeline) ---------- */
export function orderTimeline(order) {
  const steps = [
    { label: 'Order Confirmed', text: 'Recorded in this browser (demo).' },
    { label: 'Packed', text: 'Awaiting dispatch (demo).' },
    { label: 'Shipped', text: 'Courier pickup and tracking (demo).' },
    { label: 'Delivered', text: 'Delivery confirmation (demo).' },
  ];
  const trackingId = `RD-TRK-${String(order.id || '').replace(/^RD-DEMO-/, '')}`;
  return el('div', { class: 'order-track' }, [
    el('p', { class: 'order-track__meta' }, [icon('truck', { size: 15 }), el('span', {}, `Demo tracking ID: ${trackingId} · Progress is illustrative in this prototype.`)]),
    el('ol', { class: 'order-track__steps' }, steps.map((s, i) => el('li', { class: `order-track__step${i === 0 ? ' is-done' : ''}`, 'aria-current': i === 0 ? 'step' : null }, [
      el('span', { class: 'order-track__dot', 'aria-hidden': 'true' }, i === 0 ? icon('check', { size: 12 }) : null),
      el('strong', {}, s.label),
      el('span', {}, s.text),
    ]))),
  ]);
}
