// Product detail page (/product/:slug): gallery, variants, cart/wishlist, tabs, related products.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import {
  button,
  productImage,
  productCard,
  breadcrumbs,
  toast,
  openModal,
  qtyStepper,
  specTable,
  emptyState,
  demoNote,
  starRating,
  field,
} from '../components/ui.js';
import {
  getProductBySlug,
  getRelatedProducts,
  formatPrice,
  formatYearRange,
  parseYearValue,
  getFitmentStatus,
} from '../data/index.js';
import { FAQ_GROUPS, FAMILY_FEATURES, INSTALLATION } from '../data/content.js';
import {
  addToCart,
  toggleWishlist,
  isWishlisted,
  shortTitle,
  getReviews,
  getReviewStats,
  addReview,
  getRecentlyViewed,
  pushRecentlyViewed,
  getUser,
  getBikeSelection,
  subscribe,
} from '../state/store.js';
import { go, productGrid } from './shared.js';

// Companion products shown in "Complete the Kit". Real catalogue products only,
// added at their listed prices — no bundle discount is implied.
const KIT_COMPANIONS = {
  flashx: ['the-switch', 'the-harness'],
  'the-switch': ['the-harness'],
  'the-harness': ['the-switch'],
  'dp-brake-pads': ['the-switch', 'the-harness'],
  'idle-control-valve': ['the-switch', 'the-harness'],
  'fuelx-powertronic': ['the-switch', 'the-harness'],
};

function kitProductsFor(product) {
  const slugs = KIT_COMPANIONS[product.category] || [];
  return slugs.map((s) => getProductBySlug(s)).filter((p) => p && p.slug !== product.slug);
}

function pinEstimate(raw) {
  const pin = String(raw || '').trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) return { ok: false, error: 'Enter a valid 6-digit Indian PIN code.' };
  return { ok: true, pin };
}

function recentlyViewedSection(product) {
  const items = getRecentlyViewed()
    .filter((s) => s !== product.slug)
    .map((s) => getProductBySlug(s))
    .filter(Boolean)
    .slice(0, 6);
  if (!items.length) return null;
  return el('section', { class: 'section section--cream recent', 'aria-label': 'Recently viewed products' }, el('div', { class: 'container' }, [
    el('div', { class: 'product-related__head' }, el('h2', { class: 'section-title section-title--rule' }, ['Recently ', el('span', { class: 'accent' }, 'Viewed.')])),
    el('div', { class: 'recent__grid', 'data-reveal-group': 'true' }, items.map((p) => productGrid([p]).firstChild)),
  ]));
}

function buildProductSeo(product, productUrl) {
  const origin = window.location.origin;
  const abs = (src) => {
    try {
      return new URL(src, origin).href;
    } catch {
      return src;
    }
  };
  const desc = String(product.description || (product.intro && product.intro.join(' ')) || `Shop ${product.title} at RD Essentials.`).replace(/\s+/g, ' ').trim().slice(0, 158);
  const prices = (product.variants || []).map((v) => v.price).filter((n) => typeof n === 'number');
  const low = prices.length ? Math.min(...prices) : product.price;
  const faqs = faqItemsFor(product);
  const jsonLd = [
    {
      '@type': 'Product',
      '@id': `${origin}${productUrl}#product`,
      name: product.title,
      description: desc,
      category: product.categoryLabel,
      brand: { '@type': 'Brand', name: 'RD Essentials' },
      image: product.images.slice(0, 4).map(abs),
      sku: product.variants[0] && product.variants[0].sku ? product.variants[0].sku : undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: product.currency || 'INR',
        price: low,
        availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: `${origin}${productUrl}`,
        seller: { '@type': 'Organization', name: 'RD Essentials' },
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${origin}/shop` },
        { '@type': 'ListItem', position: 3, name: product.categoryLabel, item: `${origin}/shop/${product.category}` },
        { '@type': 'ListItem', position: 4, name: product.cardTitle || product.title, item: `${origin}${productUrl}` },
      ],
    },
    ...(faqs.length
      ? [{ '@type': 'FAQPage', mainEntity: faqs.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } })) }]
      : []),
  ];
  return { title: product.cardTitle || product.title, description: desc, path: productUrl, type: 'product', image: product.images[0], jsonLd };
}

function titleNode(title) {
  if (title.startsWith('FlashX')) {
    const rest = title.slice('FlashX'.length);
    return [el('span', {}, ['Fla', el('span', { class: 'accent' }, 's'), 'h', el('span', { class: 'accent' }, 'X')]), rest];
  }
  return title;
}

// Shared category application banner using the six supplied application visuals,
// converted to responsive WebP (scripts produced -1600/-800 variants in public/assets/images/banners).
const BANNER_ASSET_BASE = '/assets/images/banners/';
const CATEGORY_BANNERS = {
  flashx: { image: 'flashx-hazard-light-showcase', eyebrow: 'FlashX · Hazard visibility', title: 'Visibility when it matters.' },
  'dp-brake-pads': { image: 'dp-brake-pads-showcase', eyebrow: 'DP Brake Pads · Stopping power', title: 'Built for dependable stopping.' },
  'the-switch': { image: 'the-switch-handlebar-controls', eyebrow: 'The Switch · Handlebar control', title: 'Control at your fingertips.' },
  'the-harness': { image: 'the-harness-wiring-banner', eyebrow: 'The Harness · Plug & play wiring', title: 'Clean, plug-and-play wiring.' },
  'idle-control-valve': { image: 'idle-control-valve-engine-workshop', eyebrow: 'Idle Control Valve · Workshop context', title: 'Precision idle adjustment.' },
  merchandise: { image: 'merchandise-rider-workshop', eyebrow: 'Merchandise · Rider lifestyle', title: 'Ride in your style.' },
};

function productBanner(product) {
  const cfg = CATEGORY_BANNERS[product.category];
  if (!cfg) return null;
  const bg1600 = `${BANNER_ASSET_BASE}${cfg.image}-1600.webp`;
  const bg800 = `${BANNER_ASSET_BASE}${cfg.image}-800.webp`;
  const bgImg = el('img', { class: 'product-banner__bg', src: bg1600, alt: '', width: '1600', height: '900', loading: 'eager', decoding: 'async', 'aria-hidden': 'true' });
  bgImg.setAttribute('srcset', `${bg800} 800w, ${bg1600} 1600w`);
  bgImg.setAttribute('sizes', '(max-width: 767px) 100vw, (max-width: 1320px) 94vw, 1160px');
  bgImg.setAttribute('fetchpriority', 'high');
  return el('section', { class: `product-banner-section product-banner-section--${product.category}`, 'aria-label': `${product.categoryLabel} application context — illustrative` }, el('div', { class: 'container' }, el('div', { class: `product-banner product-banner--${product.category}` }, [
    bgImg,
    el('span', { class: 'product-banner__shade', 'aria-hidden': 'true' }),
    el('div', { class: 'product-banner__inner' }, [
      el('div', { class: 'product-banner__copy' }, [
        el('p', { class: 'product-banner__eyebrow' }, cfg.eyebrow),
        el('p', { class: 'product-banner__title' }, cfg.title),
        el('p', { class: 'product-banner__note' }, 'Illustrative context · Genuine product shown'),
      ]),
      el('figure', { class: 'product-banner__product' }, productImage(product, {
        className: 'product-banner__product-img',
        alt: `${product.cardTitle || product.title} — genuine catalogue product`,
        eager: true,
      })),
    ]),
  ])));
}

function accordion(items, { openFirst = false } = {}) {
  const nodes = items.map((item, index) => {
    const open = openFirst && index === 0;
    const trigger = el('button', { type: 'button', class: 'accordion__trigger', 'aria-expanded': String(open) }, [
      el('span', {}, item.q),
      el('span', { class: 'accordion__icon', 'aria-hidden': 'true' }, icon(open ? 'minus' : 'plus', { size: 16 })),
    ]);
    const panel = el('div', { class: 'accordion__panel' }, el('div', { class: 'accordion__body' }, el('p', {}, item.a)));
    const wrap = el('div', { class: `accordion__item${open ? ' is-open' : ''}` }, [trigger, panel]);
    trigger.addEventListener('click', () => {
      const next = !wrap.classList.contains('is-open');
      wrap.classList.toggle('is-open', next);
      trigger.setAttribute('aria-expanded', String(next));
      trigger.querySelector('.accordion__icon').replaceChildren(icon(next ? 'minus' : 'plus', { size: 16 }));
    });
    return wrap;
  });
  return el('div', { class: 'accordion' }, nodes);
}

function faqItemsFor(product) {
  const familyWords = {
    flashx: ['flashx', 'hazard'],
    'dp-brake-pads': ['brake', 'pad', 'dp'],
    'the-switch': ['switch'],
    'the-harness': ['harness'],
    'idle-control-valve': ['idle', 'micv'],
    'fuelx-powertronic': ['fuelx', 'powertronic', 'fuel'],
    merchandise: ['merch'],
  };
  const words = familyWords[product.family] || [];
  const all = FAQ_GROUPS.flatMap((g) => g.items);
  const specific = all.filter((it) => words.some((w) => `${it.q} ${it.a}`.toLowerCase().includes(w)));
  const general = all.filter((it) => !words.some((w) => `${it.q} ${it.a}`.toLowerCase().includes(w)))[0];
  const seen = new Set();
  const list = [...specific, general].filter(Boolean).filter((it) => {
    if (seen.has(it.q)) return false;
    seen.add(it.q);
    return true;
  });
  return list.length ? list : all.slice(0, 4);
}

export function renderProduct({ params = {} } = {}) {
  const product = getProductBySlug(params.slug || '');
  if (!product) {
    return {
      element: el('section', { class: 'section section--cream' }, el('div', { class: 'container' }, emptyState({
        titleTag: 'h1',
        iconName: 'package',
        title: 'Product not found',
        text: 'The product you are looking for is not in the current RD Essentials catalogue.',
        action: button('Browse All Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
      }))),
      title: 'Product not found',
      seo: { title: 'Product not found', description: 'The product you are looking for is not in the current RD Essentials catalogue.', noindex: true },
    };
  }

  let variant = product.variants[0] || { id: 'default', title: 'Default', price: product.price, available: product.inStock };
  let qty = 1;
  let imageIndex = 0;
  const productUrl = `/product/${product.slug}`;
  const summarySource = String(product.subtitle || (product.intro && product.intro[0]) || product.description || '').replace(/\s+/g, ' ').trim();
  const summarySentences = summarySource.split(/(?<=[.!?])\s+/).filter(Boolean);
  let summaryText = '';
  for (const sentence of summarySentences) {
    if (!summaryText) { summaryText = sentence; continue; }
    if ((summaryText + ' ' + sentence).length > 210) break;
    summaryText = summaryText + ' ' + sentence;
  }
  if (summaryText.length > 210) summaryText = `${summaryText.slice(0, 207).replace(/\s+\S*$/, '')}…`;
  if (summaryText && !/[.!?…]$/.test(summaryText)) summaryText += '.';

  /* ---------- Top breadcrumb bar ---------- */
  const topBar = el('div', { class: 'product-top theme-dark' }, el('div', { class: 'container' }, breadcrumbs([
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/shop' },
    { label: product.categoryLabel, href: `/shop/${product.category}` },
    { label: shortTitle(product) },
  ], { light: true })));

  /* ---------- Gallery ---------- */
  const imageCount = product.images.length;
  const mainImg = productImage(product, { index: imageIndex, eager: true, alt: product.title, className: 'product-hero__main-img' });
  mainImg.setAttribute('fetchpriority', 'high');
  const mainFrame = el('button', { type: 'button', class: `product-hero__main${product.hasAlpha ? ' is-alpha' : ' is-photo'}`, 'aria-label': 'Zoom product image' }, [
    mainImg,
    el('span', { class: 'product-hero__zoom', 'aria-hidden': 'true' }, icon('zoom', { size: 18 })),
  ]);
  mainFrame.addEventListener('click', () => {
    const content = el('div', { class: 'product-zoom' }, [
      el('div', { class: 'product-zoom__frame' }, el('img', { src: product.images[imageIndex] || product.images[0], alt: product.title, width: '1200', height: '1200', decoding: 'async' })),
      el('p', { class: 'muted small' }, imageCount > 1 ? 'Use the thumbnails on the product page to view other angles.' : product.title),
    ]);
    openModal({ title: product.title, content, size: 'lg' });
  });

  const thumbs = el('div', { class: 'product-thumbs', role: 'tablist', 'aria-label': 'Product images' });
  function selectImage(i) {
    imageIndex = i;
    mainImg.classList.add('is-switching');
    mainImg.src = product.images[i] || product.images[0];
    mainImg.addEventListener('load', () => mainImg.classList.remove('is-switching'), { once: true });
    setTimeout(() => mainImg.classList.remove('is-switching'), 250);
    [...thumbs.querySelectorAll('.product-thumb')].forEach((t, idx) => {
      t.classList.toggle('is-active', idx === i);
      t.setAttribute('aria-selected', String(idx === i));
    });
  }
  if (imageCount > 1) {
    product.images.forEach((src, i) => {
      const t = el('button', { type: 'button', class: `product-thumb${i === 0 ? ' is-active' : ''}`, role: 'tab', 'aria-selected': String(i === 0), 'aria-label': `View image ${i + 1}` }, el('img', { src, alt: `${product.title} view ${i + 1}`, width: '200', height: '200', loading: 'lazy', decoding: 'async' }));
      t.addEventListener('click', () => selectImage(i));
      thumbs.append(t);
    });
  }
  const rdMark = el('img', { class: 'product-hero__mark', src: '/assets/images/brand/rd-logo-dark.png', alt: 'RD Essentials', width: '180', height: '74', loading: 'lazy', decoding: 'async' });
  const gallery = el('div', { class: `product-hero__gallery product-gallery${imageCount > 1 ? '' : ' product-gallery--single'}`, 'data-hero-anim': 'true' }, [
    imageCount > 1 ? thumbs : null,
    el('div', { class: 'product-hero__stage' }, [mainFrame, rdMark]),
  ]);

  /* ---------- Info column ---------- */
  const priceEl = el('span', { class: 'product-hero__price-value' }, formatPrice(variant.price ?? product.price));
  const mobilePriceEl = el('strong', { class: 'product-mobile-bar__price-value' }, formatPrice(variant.price ?? product.price));
  let mobileAddBtn = null;
  const wasEl = el('span', { class: 'price price--was product-hero__was' }, product.compareAt ? formatPrice(product.compareAt) : '');
  wasEl.hidden = !product.compareAt;
  const stockChip = el('span', { class: `chip ${variant.available === false ? 'chip--red' : 'chip--green'} product-hero__stock` }, variant.available === false ? 'Out of Stock' : 'In Stock');
  const skuEl = el('p', { class: 'product-hero__sku' }, '');
  function syncSku() {
    skuEl.textContent = variant.sku ? `SKU: ${variant.sku}` : '';
    skuEl.hidden = !variant.sku;
  }
  syncSku();

  let purchaseSync = null;
  const variantWrap = el('div', { class: 'product-hero__variants' });
  function renderVariants() {
    if (product.variants.length <= 1) {
      variantWrap.replaceChildren();
      return;
    }
    variantWrap.replaceChildren(
      el('p', { class: 'product-hero__label' }, 'Option'),
      el('div', { class: 'variant-pills', role: 'group', 'aria-label': 'Product options' }, product.variants.map((v) => {
        const b = el('button', { type: 'button', class: `variant-pill${v.id === variant.id ? ' is-active' : ''}`, 'aria-pressed': String(v.id === variant.id), disabled: v.available === false }, v.title);
        b.addEventListener('click', () => {
          variant = v;
          priceEl.textContent = formatPrice(v.price ?? product.price);
          mobilePriceEl.textContent = formatPrice(v.price ?? product.price);
          mobileAddBtn.disabled = v.available === false;
          stockChip.textContent = v.available === false ? 'Out of Stock' : 'In Stock';
          stockChip.className = `chip ${v.available === false ? 'chip--red' : 'chip--green'} product-hero__stock`;
          syncSku();
          if (purchaseSync) purchaseSync();
          renderVariants();
        });
        return b;
      })),
    );
  }
  renderVariants();

  let qtyNode = null;
  qtyNode = qtyStepper({ value: 1, min: 1, max: 10, onChange: (v) => { qty = v; } });

  const addBtn = button('Add to Cart', { variant: 'primary', size: 'lg', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--primary btn--lg product-hero__add' } });
  addBtn.addEventListener('click', () => {
    if (variant.available === false) {
      toast('This option is currently out of stock', { type: 'error' });
      return;
    }
    addToCart(product.slug, variant.id, qty);
    addBtn.classList.add('is-added');
    window.setTimeout(() => addBtn.classList.remove('is-added'), 450);
    toast(`${shortTitle(product)} added to cart`);
  });

  const wishBtn = button(isWishlisted(product.slug) ? 'Added to Wishlist' : 'Add to Wishlist', { variant: 'outline', size: 'lg', iconName: 'heart', iconRight: false, attrs: { class: 'btn btn--outline btn--lg product-hero__wish' } });
  function syncWish() {
    const on = isWishlisted(product.slug);
    wishBtn.querySelector('span').textContent = on ? 'Added to Wishlist' : 'Add to Wishlist';
    wishBtn.classList.toggle('is-active', on);
    wishBtn.setAttribute('aria-pressed', String(on));
  }
  wishBtn.setAttribute('aria-pressed', String(isWishlisted(product.slug)));
  wishBtn.addEventListener('click', () => {
    const added = toggleWishlist(product.slug);
    syncWish();
    toast(added ? 'Added to wishlist' : 'Removed from wishlist');
  });

  const buyNow = button('Buy Now', { variant: 'dark', size: 'lg', iconName: 'arrowRight' });
  buyNow.addEventListener('click', () => {
    if (variant.available === false) {
      toast('This option is currently out of stock', { type: 'error' });
      return;
    }
    addToCart(product.slug, variant.id, qty);
    go('/checkout');
  });
  purchaseSync = () => {
    const out = variant.available === false;
    addBtn.disabled = out;
    buyNow.disabled = out;
    if (mobileAddBtn) mobileAddBtn.disabled = out;
  };
  purchaseSync();

  // Share: native share sheet where available, clipboard copy otherwise.
  const shareBtn = button('Share', { variant: 'outline', size: 'sm', iconName: 'share', iconRight: false, attrs: { class: 'btn btn--outline btn--sm product-hero__share', 'aria-label': `Share ${product.title}` } });
  shareBtn.addEventListener('click', async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: product.title, url });
        return;
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        toast('Product link copied to clipboard');
        return;
      }
      throw new Error('share-unavailable');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      toast('Copy this page link to share the product');
    }
  });

  const heroRating = el('div', { class: 'product-hero__rating' });

  const trustRows = [
    { icon: 'shield', title: 'Warranty', text: product.warranty || 'Warranty details on request — contact support.' },
    { icon: 'truck', title: 'Shipping', text: 'Ships within 1 – 3 working days via DTDC / Bluedart or partner courier.' },
    { icon: 'refresh', title: 'Returns', text: '5 days return policy. Merchandise: no exchange and no refund.' },
  ];

  // Delivery PIN check — uses the published shipping policy only; no real PIN database.
  const pinInput = el('input', { type: 'text', id: 'product-pin', class: 'pin-check__input', inputmode: 'numeric', maxlength: '6', placeholder: 'Enter 6-digit PIN code', autocomplete: 'postal-code' });
  const pinResult = el('div', { class: 'pin-check__result', 'aria-live': 'polite' });
  const pinForm = el('form', { class: 'pin-check', novalidate: true }, [
    el('label', { class: 'pin-check__label', for: 'product-pin' }, [icon('truck', { size: 16 }), el('span', {}, 'Check delivery availability')]),
    el('div', { class: 'pin-check__row' }, [pinInput, button('Check', { variant: 'dark', size: 'sm', type: 'submit', attrs: { class: 'btn btn--dark btn--sm pin-check__btn' } })]),
    pinResult,
  ]);
  pinInput.addEventListener('input', () => {
    if (pinInput.hasAttribute('aria-invalid')) {
      pinInput.removeAttribute('aria-invalid');
      pinResult.replaceChildren();
      pinResult.className = 'pin-check__result';
    }
  });
  pinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = pinEstimate(pinInput.value);
    if (!res.ok) {
      pinInput.setAttribute('aria-invalid', 'true');
      pinResult.className = 'pin-check__result is-error';
      pinResult.replaceChildren(el('span', {}, res.error));
      return;
    }
    pinInput.removeAttribute('aria-invalid');
    pinResult.className = 'pin-check__result is-ok';
    pinResult.replaceChildren(
      el('p', { class: 'pin-check__ok' }, [icon('check', { size: 15 }), el('span', {}, `PIN ${res.pin} — serviceable (demo estimate)`)]),
      el('ul', { class: 'pin-check__list' }, [
        el('li', {}, 'Dispatch: 1 – 3 working days'),
        el('li', {}, 'Delivery: 3 – 4 working days after courier pickup'),
        el('li', {}, 'Courier partner (DTDC / Bluedart or partner courier) is assigned based on PIN availability.'),
      ]),
      el('p', { class: 'pin-check__note' }, 'Demo estimate only — no real PIN database is connected in this prototype.'),
    );
  });

  const compatEl = product.category === 'merchandise' ? null : el('p', { class: 'product-hero__compat' }, [
    icon('bike', { size: 15 }),
    el('span', {}, product.universal ? 'Universal fit — compatible with all auxiliary motorcycle products.' : `Designed for: ${product.fitment.bikeText || product.title}.`),
    product.universal ? null : el('a', { href: '/find-my-bike' }, 'Check my bike'),
  ]);

  const garageStatusSlot = el('div', { class: 'product-fit-slot' });
  const compatGarageSlot = el('div', { class: 'product-fit-slot' });
  function makeGarageFitBlock(status, sel) {
    const ok = status.status === 'compatible' || status.status === 'universal';
    const params = new URLSearchParams({ make: sel.make, model: sel.model });
    if (sel.year && sel.year !== 'any') params.set('year', String(sel.year));
    return el('div', { class: `product-fit product-fit--${status.status}`, dataset: { garageStatus: status.status } }, [
      el('span', { class: 'product-fit__icon', 'aria-hidden': 'true' }, icon(ok ? 'check' : 'info', { size: 15 })),
      el('span', { class: 'product-fit__copy' }, [
        el('strong', {}, status.label),
        el('span', {}, status.detail),
      ]),
      el('a', { class: 'product-fit__link', href: ok ? `/shop?${params.toString()}` : '/find-my-bike#bike-picker' }, ok ? 'Shop for your bike' : 'Change bike'),
    ]);
  }
  function renderGarageStatus() {
    const sel = getBikeSelection();
    if (!sel || product.category === 'merchandise') {
      garageStatusSlot.replaceChildren();
      compatGarageSlot.replaceChildren();
      return;
    }
    const status = getFitmentStatus(product, sel);
    if (!status || status.status === 'no-bike' || status.status === 'not-applicable') {
      garageStatusSlot.replaceChildren();
      compatGarageSlot.replaceChildren();
      return;
    }
    garageStatusSlot.replaceChildren(makeGarageFitBlock(status, sel));
    compatGarageSlot.replaceChildren(makeGarageFitBlock(status, sel));
  }
  renderGarageStatus();
  const catEl = el('p', { class: 'product-hero__cat', 'data-hero-anim': 'true' }, [el('span', { class: 'slash', 'aria-hidden': 'true' }, '//'), product.categoryLabel]);
  const titleEl = el('h1', { class: 'product-hero__title', 'data-hero-anim': 'true' }, titleNode(product.title));
  const summaryEl = summaryText ? el('p', { class: 'product-hero__sub', 'data-hero-anim': 'true' }, summaryText) : null;
  const pricingEl = el('div', { class: 'product-hero__pricing', 'data-hero-anim': 'true' }, [
    el('div', { class: 'product-hero__price' }, [priceEl, wasEl]),
    el('p', { class: 'product-hero__tax' }, 'Inclusive of all taxes'),
  ]);
  const statusEl = el('div', { class: 'product-hero__status', 'data-hero-anim': 'true' }, [stockChip, skuEl, shareBtn]);
  heroRating.setAttribute('data-hero-anim', 'true');
  if (compatEl) compatEl.setAttribute('data-hero-anim', 'true');
  variantWrap.setAttribute('data-hero-anim', 'true');
  const buyEl = el('div', { class: 'product-hero__buy', 'data-hero-anim': 'true' }, [
    el('div', { class: 'product-hero__qty' }, [el('span', { class: 'product-hero__label' }, 'Quantity'), qtyNode]),
    addBtn,
    wishBtn,
    buyNow,
  ]);
  const trustEl = el('ul', { class: 'trust-list', 'data-hero-anim': 'true' }, trustRows.map((r) => el('li', { class: 'trust-list__item' }, [
    el('span', { class: 'trust-list__icon' }, icon(r.icon, { size: 18 })),
    el('span', {}, [el('strong', {}, r.title), el('span', {}, r.text)]),
  ])));
  pinForm.setAttribute('data-hero-anim', 'true');
  // Concise overview + key benefits live with the purchase info on desktop and after the
  // buy controls on mobile; detailed specs/install/FAQ/reviews remain collapsible below.
  const heroOverview = buildOverview();
  heroOverview.classList.add('product-overview', 'product-hero__overview');
  const info = el('div', { class: 'product-hero__info' }, [
    catEl,
    titleEl,
    pricingEl,
    statusEl,
    heroRating,
    variantWrap,
    compatEl,
    garageStatusSlot,
    buyEl,
    heroOverview,
    trustEl,
    pinForm,
  ]);

  const hero = el('section', { class: `product-hero product-hero--${product.category}`, 'aria-label': product.title }, [
    el('span', { class: 'product-hero__watermark', 'aria-hidden': 'true' }, 'RD'),
    el('div', { class: 'container product-hero__grid' }, [info, gallery]),
  ]);

  mobileAddBtn = button('Add to Cart', { variant: 'primary', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--primary product-mobile-bar__add' } });
  mobileAddBtn.disabled = variant.available === false;
  mobileAddBtn.addEventListener('click', () => {
    if (variant.available === false) {
      toast('This option is currently out of stock', { type: 'error' });
      return;
    }
    addToCart(product.slug, variant.id, qty);
    toast(`${shortTitle(product)} added to cart`);
  });
  const mobileBar = el('div', { class: 'product-mobile-bar', role: 'region', 'aria-label': 'Quick add to cart' }, [
    el('div', { class: 'product-mobile-bar__price' }, [el('span', {}, 'Price'), mobilePriceEl]),
    mobileAddBtn,
  ]);

  /* ---------- Feature strip ---------- */
  const features = FAMILY_FEATURES[product.family] || FAMILY_FEATURES[product.category] || FAMILY_FEATURES.flashx;
  const featureStrip = el('section', { class: 'product-features', 'aria-label': 'Product highlights' }, el('div', { class: 'container' }, el('ul', { class: 'product-features__list', 'data-reveal-group': 'true' }, features.map((f) => el('li', { class: 'product-features__item' }, [
    el('span', { class: 'product-features__icon' }, icon(f.icon || 'bolt', { size: 22 })),
    el('span', {}, [el('strong', {}, f.title), el('span', {}, f.text)]),
  ])))));

  /* ---------- Tabs ---------- */
  const isMerch = product.category === 'merchandise';
  const faqItems = faqItemsFor(product);
  const tabsData = [
    ...(((product.specs && product.specs.length) || product.warranty || !isMerch) ? [{ id: 'specs', label: 'Specifications' }] : []),
    ...(!isMerch ? [{ id: 'compat', label: 'Compatibility' }, { id: 'install', label: 'Installation' }] : []),
    ...(faqItems.length ? [{ id: 'faqs', label: 'FAQs' }] : []),
    { id: 'reviews', label: 'Reviews' },
  ];
  const tabList = el('div', { class: 'tabs product-tabs__list', role: 'tablist', 'aria-label': 'Product information' });
  const panelsWrap = el('div', { class: 'product-tabs__panels' });
  const tabButtons = [];
  const tabPanels = [];

  function buildOverview() {
    const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const key = (s) => clean(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const similar = (a, b) => {
      const ka = key(a);
      const kb = key(b);
      if (!ka || !kb) return false;
      if (ka === kb || ka.includes(kb) || kb.includes(ka)) return true;
      const prefix = Math.min(ka.length, kb.length, 180);
      if (prefix > 60 && ka.slice(0, prefix) === kb.slice(0, prefix)) return true;
      const sa = new Set(ka.split(' '));
      const sb = new Set(kb.split(' '));
      let common = 0;
      sa.forEach((w) => {
        if (sb.has(w)) common += 1;
      });
      return common / Math.max(sa.size, sb.size) > 0.78;
    };
    const paragraphs = [];
    const pushParagraph = (raw) => {
      const text = clean(raw);
      if (!text) return;
      if (key(text) === key(product.title)) return;
      const idx = paragraphs.findIndex((p) => similar(p, text));
      if (idx >= 0) {
        if (text.length > paragraphs[idx].length) paragraphs[idx] = text;
        return;
      }
      paragraphs.push(text);
    };
    const benefits = [];
    const pushBenefit = (raw) => {
      const text = clean(raw).replace(/^[-•*]\s*/, '');
      if (!text) return;
      if (benefits.some((b) => key(b) === key(text) || similar(b, text))) return;
      benefits.push(text);
    };
    (product.intro || []).forEach(pushParagraph);
    (product.bullets || []).forEach(pushBenefit);
    const hasSpecs = Boolean(product.specs && product.specs.length);
    let inSpecs = false;
    String(product.description || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        if (/^features?:?$/i.test(line)) return;
        if (/^(technical\s+)?specifications?:?$/i.test(line)) {
          if (hasSpecs) inSpecs = true;
          return;
        }
        if (inSpecs) return;
        if (/^[-•*]\s+/.test(line)) pushBenefit(line);
        else pushParagraph(line);
      });
    if (!paragraphs.length) {
      const fallback = clean(product.description || (product.intro || []).join(' '));
      if (fallback) paragraphs.push(fallback);
    }
    const intro = paragraphs.map((t) => el('p', {}, t));
    const bullets = benefits.length
      ? el('ul', { class: 'check-list product-overview__list' }, benefits.map((b) => el('li', {}, [icon('check', { size: 16 }), el('span', {}, b)])))
      : null;
    return el('div', {}, [
      el('div', { class: 'product-overview__grid' }, [
        el('div', { class: 'product-overview__main' }, [el('h2', { class: 'product-tabs__h' }, `About ${product.title}`), ...intro].flat()),
        bullets ? el('div', { class: 'product-overview__side' }, [el('h3', { class: 'product-tabs__sub' }, 'Key Benefits'), bullets]) : null,
      ]),
    ]);
  }

  function buildSpecs() {
    const rows = (product.specs || []).map((sp) => ({ label: sp.label, value: sp.value }));
    if (product.warranty) rows.push({ label: 'Warranty', value: product.warranty });
    if (variant.sku) rows.push({ label: 'SKU', value: variant.sku });
    rows.push({ label: 'Category', value: product.categoryLabel });
    if (!isMerch) rows.push({ label: 'Fitment', value: product.universal ? 'Universal' : product.fitment.bikeText || 'Model specific' });
    return el('div', {}, [el('h2', { class: 'product-tabs__h' }, 'Specifications'), rows.length ? specTable(rows) : el('p', { class: 'product-tabs__p' }, 'Contact support for product specifications.')]);
  }

  function buildCompat() {
    const rows = [];
    rows.push(compatGarageSlot);
    rows.push(el('p', { class: 'product-tabs__p' }, product.universal
      ? 'This product is universally compatible with all auxiliary motorcycle products and does not depend on a specific motorcycle make or model.'
      : `Designed for: ${product.fitment.bikeText || product.title}.`));
    if (product.fitment.makes && product.fitment.makes.length) {
      rows.push(el('div', { class: 'compat-chips' }, product.fitment.makes.map((m) => el('span', { class: 'chip chip--soft-red' }, m.label))));
    }
    if (product.fitment.years) {
      rows.push(el('p', { class: 'product-tabs__p' }, `Model years: ${formatYearRange(product.fitment.years)}.`));
    } else if (!product.universal) {
      rows.push(el('p', { class: 'product-tabs__p' }, 'Model-year compatibility not verified.'));
    }
    const actions = el('div', { class: 'product-tabs__actions' }, [
      button('Check Compatibility For Your Bike', { href: '/find-my-bike', variant: 'primary', iconName: 'bike', iconRight: false }),
      button('Configure Your Ride', { href: '/configure', variant: 'outline', iconName: 'arrowRight' }),
    ]);
    rows.push(actions);
    rows.push(el('p', { class: 'muted small' }, 'Fitment is based on the RD Essentials catalogue fitment list. Confirm your exact model and year using Find My Bike before ordering.'));
    return el('div', {}, [el('h2', { class: 'product-tabs__h' }, 'Compatibility'), ...rows]);
  }

  function buildInstall() {
    const familySteps = {
      flashx: ['Switch off the ignition and locate the stock indicator socket.', 'Plug the FlashX module into the stock socket — no cutting or splicing of wires.', 'Mount the module and test the blink patterns using the stock switches.'],
      'dp-brake-pads': ['Remove the existing brake pads and clean the caliper.', 'Fit the DP brake pads and refit the caliper hardware to manufacturer torque.', 'Bed in the pads gently before normal riding.'],
      'the-switch': ['Mount The Switch on the handlebar using the adjustable dovetail sliding mount.', 'Connect the auxiliary product to the switch connector.', 'Test the light, horn and hazard functions with the ignition on.'],
      'the-harness': ['Route The Harness along the motorcycle frame away from hot or moving parts.', 'Connect to the battery terminals using the included fuse and relay.', 'Connect The Switch for fully plug-and-play operation — no splicing or cutting of the OE harness.'],
      'idle-control-valve': ['Locate the idle control valve position on the motorcycle.', 'Fit the MICV using the direct-body mounting.', 'Adjust idle with the tool-free billet thumb screw.'],
      'fuelx-powertronic': ['Locate the fuel injector connector under the seat or tank as applicable.', 'Plug in the FuelX module inline with the stock connector.', 'Route the wiring neatly and test the engine before riding.'],
      merchandise: ['No installation required — wear and ride.'],
    };
    const steps = familySteps[product.family] || familySteps.flashx;
    const supportList = el('ul', { class: 'check-list' }, [
      'Professional installation is recommended if you are not confident working on your motorcycle.',
      'Doorstep installation is available in Bengaluru only, Monday to Saturday (excluding public holidays), 10 AM – 6 PM.',
      `Doorstep installation charges: ${INSTALLATION.charges.map((c) => `${c.label} ${c.value}`).join(', ')}.`,
    ].map((t) => el('li', {}, [icon('check', { size: 16 }), el('span', {}, t)])));
    return el('div', {}, [
      el('h2', { class: 'product-tabs__h' }, 'Installation'),
      el('ol', { class: 'steps-list' }, steps.map((s, i) => el('li', {}, [el('span', { class: 'steps-list__num' }, String(i + 1).padStart(2, '0')), el('span', {}, s)]))),
      supportList,
      el('div', { class: 'product-tabs__actions' }, [
        button('Book Doorstep Installation', { href: '/installation', variant: 'primary', iconName: 'calendar', iconRight: false }),
        button('Support Centre', { href: '/support#install', variant: 'outline', iconName: 'tool', iconRight: false }),
      ]),
    ]);
  }

  function buildFaqs() {
    return el('div', {}, [el('h2', { class: 'product-tabs__h' }, 'Frequently Asked Questions'), accordion(faqItemsFor(product), { openFirst: true })]);
  }

  /* ---------- Reviews (demo, stored in this browser only) ---------- */
  const reviewsSummaryEl = el('div', { class: 'reviews__summary' });
  const reviewsListEl = el('div', { class: 'reviews__list' });

  function paintReviews() {
    const stats = getReviewStats(product.slug);
    const reviews = getReviews(product.slug);
    reviewsSummaryEl.replaceChildren(
      el('div', { class: 'reviews__score' }, [
        el('strong', { class: 'reviews__avg' }, stats.count ? stats.average.toFixed(1) : '—'),
        stats.count ? starRating(stats.average, { size: 18 }) : null,
        el('span', { class: 'muted small' }, stats.count ? `${stats.count} demo review${stats.count === 1 ? '' : 's'}` : 'No reviews yet'),
      ]),
      el('p', { class: 'reviews__note muted small' }, 'Demo reviews are stored in this browser only — they are not published to other visitors.'),
    );
    if (!reviews.length) {
      reviewsListEl.replaceChildren(el('p', { class: 'reviews__empty' }, 'No reviews yet — be the first to review this product.'));
      return;
    }
    reviewsListEl.replaceChildren(
      ...reviews.map((r) => {
        const d = new Date(r.createdAt);
        const dateLabel = Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        return el('article', { class: 'review' }, [
          el('header', { class: 'review__head' }, [
            el('div', { class: 'review__who' }, [
              el('strong', { class: 'review__name' }, r.name),
              el('span', { class: 'chip chip--soft-red review__chip' }, 'Demo review'),
            ]),
            dateLabel ? el('span', { class: 'review__date muted small' }, dateLabel) : null,
          ]),
          el('div', { class: 'review__stars' }, starRating(r.rating, { size: 14 })),
          r.title ? el('h4', { class: 'review__title' }, r.title) : null,
          el('p', { class: 'review__body' }, r.body),
        ]);
      }),
    );
  }

  function updateReviewsTab() {
    const btn = tabButtons.find((b) => b.dataset.tab === 'reviews');
    if (!btn) return;
    const { count } = getReviewStats(product.slug);
    btn.textContent = count ? `Reviews (${count})` : 'Reviews';
  }

  function renderHeroRating() {
    const stats = getReviewStats(product.slug);
    const trigger = el(
      'button',
      { type: 'button', class: 'product-hero__rating-link' },
      stats.count
        ? [starRating(stats.average, { size: 16 }), el('span', {}, `${stats.average.toFixed(1)} · ${stats.count} demo review${stats.count === 1 ? '' : 's'}`)]
        : ['No reviews yet — write the first review'],
    );
    trigger.addEventListener('click', () => {
      selectTab('reviews');
      if (tabsSection) {
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        tabsSection.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    });
    heroRating.replaceChildren(trigger);
  }

  function buildReviewForm() {
    const user = getUser();
    let selectedRating = 0;
    const starButtons = [];
    const starsGroup = el('div', { class: 'review-form__stars', role: 'group', 'aria-label': 'Your star rating' });
    for (let n = 1; n <= 5; n += 1) {
      const sb = el('button', { type: 'button', class: 'review-form__star', 'aria-label': `${n} star${n === 1 ? '' : 's'}`, 'aria-pressed': 'false' }, icon('star', { size: 22 }));
      sb.addEventListener('click', () => {
        selectedRating = n;
        starButtons.forEach((b, idx) => {
          b.classList.toggle('is-on', idx < n);
          b.setAttribute('aria-pressed', String(idx === n - 1));
        });
        if (msg.textContent) {
          msg.textContent = '';
          msg.className = 'review-form__msg';
        }
      });
      starButtons.push(sb);
      starsGroup.append(sb);
    }
    const nameField = field({ label: 'Name', name: 'reviewName', required: true, value: user && user.name ? user.name : '', placeholder: 'Your name', autocomplete: 'name', attrs: { maxlength: '60' } });
    const titleField = field({ label: 'Headline', name: 'reviewTitle', placeholder: 'Optional — summarise your experience', attrs: { maxlength: '80' } });
    const bodyField = field({ label: 'Review', name: 'reviewBody', required: true, rows: 4, placeholder: 'Share your experience with this product (minimum 10 characters)', attrs: { maxlength: '800' } });
    const msg = el('p', { class: 'review-form__msg', role: 'status', 'aria-live': 'polite' });
    const form = el('form', { class: 'review-form', novalidate: true }, [
      el('h3', { class: 'product-tabs__sub' }, 'Write a Review'),
      el('div', { class: 'form-grid' }, [nameField, titleField]),
      el('div', { class: 'field' }, [
        el('span', { class: 'field__label' }, ['Your Rating', el('span', { class: 'req', 'aria-hidden': 'true' }, ' *')]),
        starsGroup,
      ]),
      bodyField,
      msg,
      button('Submit Review', { type: 'submit', variant: 'primary', iconName: 'arrowRight', attrs: { class: 'btn btn--primary review-form__submit' } }),
      el('p', { class: 'review-form__note muted small' }, 'Demo reviews are stored in this browser only and are not sent to a server.'),
    ]);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = addReview(product.slug, {
        name: form.elements.reviewName.value,
        rating: selectedRating,
        title: form.elements.reviewTitle.value,
        body: form.elements.reviewBody.value,
      });
      if (!res.ok) {
        msg.textContent = res.error;
        msg.className = 'review-form__msg is-error';
        return;
      }
      form.elements.reviewTitle.value = '';
      form.elements.reviewBody.value = '';
      selectedRating = 0;
      starButtons.forEach((b) => {
        b.classList.remove('is-on');
        b.setAttribute('aria-pressed', 'false');
      });
      msg.textContent = 'Thanks — your demo review has been added.';
      msg.className = 'review-form__msg is-ok';
      paintReviews();
      updateReviewsTab();
      renderHeroRating();
    });
    return form;
  }

  function buildReviews() {
    paintReviews();
    return el('div', { class: 'reviews' }, [
      el('h2', { class: 'product-tabs__h' }, 'Customer Reviews'),
      reviewsSummaryEl,
      reviewsListEl,
      buildReviewForm(),
    ]);
  }

  const builders = { specs: buildSpecs, compat: buildCompat, install: buildInstall, faqs: buildFaqs, reviews: buildReviews };

  function selectTab(id) {
    tabsData.forEach((t) => {
      const selected = t.id === id;
      const btn = tabButtons.find((b) => b.dataset.tab === t.id);
      if (btn) btn.setAttribute('aria-selected', String(selected));
      const panel = tabPanels.find((p) => p.dataset.panel === t.id);
      if (panel) panel.classList.toggle('is-active', selected);
    });
    syncAccordionState(id);
  }

  tabsData.forEach((t, i) => {
    const b = el('button', { type: 'button', class: 'tab', role: 'tab', id: `ptab-${t.id}`, 'aria-controls': `ppanel-${t.id}`, 'aria-selected': String(i === 0), dataset: { tab: t.id } }, t.label);
    b.addEventListener('click', () => selectTab(t.id));
    tabButtons.push(b);
    tabList.append(b);
    const panel = el('div', { class: `tab-panel product-tabs__panel${i === 0 ? ' is-active' : ''}`, role: 'tabpanel', id: `ppanel-${t.id}`, 'aria-labelledby': `ptab-${t.id}`, dataset: { panel: t.id } }, builders[t.id]());
    tabPanels.push(panel);
    panelsWrap.append(panel);
  });

  const tabsSection = el('section', { class: 'section section--cream product-tabs' }, el('div', { class: 'container' }, el('div', { class: 'product-tabs__card' }, [tabList, panelsWrap])));

  // Mobile: present the product information as an accessible accordion by moving each
  // panel directly beneath its trigger. Desktop keeps the horizontal tab list.
  const mobileInfoMq = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 767px)') : null;
  let infoAccordion = false;
  function layoutProductInfo() {
    const isMobile = Boolean(mobileInfoMq && mobileInfoMq.matches);
    if (isMobile === infoAccordion) return;
    infoAccordion = isMobile;
    tabsData.forEach((t) => {
      const btn = tabButtons.find((b) => b.dataset.tab === t.id);
      const panel = tabPanels.find((p) => p.dataset.panel === t.id);
      if (!btn || !panel) return;
      if (isMobile) {
        btn.setAttribute('aria-expanded', String(btn.getAttribute('aria-selected') === 'true'));
        tabList.append(btn, panel);
      } else {
        btn.removeAttribute('aria-expanded');
        tabList.append(btn);
        panelsWrap.append(panel);
      }
    });
    tabsSection.classList.toggle('is-accordion', isMobile);
  }
  function syncAccordionState(id) {
    if (!infoAccordion) return;
    tabButtons.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.tab === id)));
  }
  layoutProductInfo();
  if (mobileInfoMq) {
    if (typeof mobileInfoMq.addEventListener === 'function') mobileInfoMq.addEventListener('change', layoutProductInfo);
    else if (typeof mobileInfoMq.addListener === 'function') mobileInfoMq.addListener(layoutProductInfo);
  }

  updateReviewsTab();
  renderHeroRating();

  /* ---------- Complete the Kit ---------- */
  const kit = kitProductsFor(product);
  let kitSection = null;
  if (kit.length) {
    const kitItems = [product, ...kit];
    const kitPrice = (p) => (p.variants[0] && typeof p.variants[0].price === 'number' ? p.variants[0].price : p.price);
    const kitTotal = kitItems.reduce((sum, p) => sum + kitPrice(p), 0);
    const addAllBtn = button(`Add All ${kitItems.length} to Cart`, { variant: 'primary', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--primary kit__add' } });
    addAllBtn.addEventListener('click', () => {
      addToCart(product.slug, variant.id, 1);
      kit.forEach((p) => {
        const v = p.variants[0];
        if (v && v.available !== false) addToCart(p.slug, v.id, 1);
      });
      toast(`Complete kit added to cart (${kitItems.length} items)`);
    });
    kitSection = el('section', { class: 'section section--paper kit', 'aria-label': 'Complete the kit' }, el('div', { class: 'container' }, el('div', { class: 'kit__card' }, [
      el('div', { class: 'kit__head' }, [
        el('div', {}, [
          el('h2', { class: 'section-title kit__title' }, ['Complete ', el('span', { class: 'accent' }, 'the Kit.')]),
        ]),
        el('div', { class: 'kit__summary' }, [
          el('p', { class: 'kit__total' }, ['Kit total ', el('strong', {}, formatPrice(kitTotal))]),
          addAllBtn,
        ]),
      ]),
      el('ul', { class: 'kit__items' }, kitItems.map((p, i) => el('li', { class: 'kit__item' }, [
        el('a', { class: `kit__media${p.hasAlpha ? ' is-alpha' : ' is-photo'}`, href: `/product/${p.slug}`, tabindex: '-1', 'aria-hidden': 'true' }, productImage(p)),
        el('div', { class: 'kit__body' }, [
          el('p', { class: 'product-card__cat' }, [el('span', { class: 'slash', 'aria-hidden': 'true' }, '//'), i === 0 ? 'This product' : p.categoryLabel]),
          el('h3', { class: 'kit__item-title' }, el('a', { href: `/product/${p.slug}` }, p.cardTitle || p.title)),
          el('p', { class: 'kit__price' }, [el('strong', {}, formatPrice(kitPrice(p))), p.variants.length > 1 ? el('span', { class: 'muted small' }, ` · ${p.variants.length} options`) : null]),
        ]),
      ]))),
      el('p', { class: 'kit__note muted small' }, 'Each item is added at its listed price — no bundle discount is applied.'),
    ])));
  }

  /* ---------- Recently viewed ---------- */
  const recentSection = recentlyViewedSection(product);

  /* ---------- Related ---------- */
  const related = getRelatedProducts(product, 4);
  const relatedSection = related.length
    ? el('section', { class: 'section section--paper product-related' }, el('div', { class: 'container' }, [
        el('div', { class: 'product-related__head' }, [
          el('div', {}, [el('h2', { class: 'section-title section-title--rule' }, ['You May Also ', el('span', { class: 'accent' }, 'Like.')])]),
        ]),
        el('div', { class: 'product-grid product-related__grid', 'data-reveal-group': 'true' }, related.map((p) => productCard(p))),
      ]))
    : null;

  const root = el('div', { class: 'product-view' }, [topBar, productBanner(product), hero, featureStrip, tabsSection, kitSection, recentSection, relatedSection, el('div', { class: 'container product-demo' }, demoNote('Demo prototype — cart, wishlist, reviews and orders are stored in this browser only.')), mobileBar]);

  const unsubscribeGarage = subscribe((type) => {
    if (type === 'bike') renderGarageStatus();
  });
  let buyObserver = null;

  return {
    element: root,
    title: product.cardTitle || product.title,
    seo: buildProductSeo(product, productUrl),
    init() {
      pushRecentlyViewed(product.slug);
      mainFrame.querySelector('img').addEventListener('error', () => {}, { once: true });
      if (typeof IntersectionObserver === 'function') {
        mobileBar.hidden = true;
        buyObserver = new IntersectionObserver((entries) => {
          const inlineVisible = Boolean(entries[0] && entries[0].isIntersecting);
          mobileBar.hidden = inlineVisible;
        }, { threshold: 0.01 });
        buyObserver.observe(buyEl);
      }
    },
    destroy() {
      buyObserver?.disconnect();
      unsubscribeGarage();
      if (mobileInfoMq) {
        if (typeof mobileInfoMq.removeEventListener === 'function') mobileInfoMq.removeEventListener('change', layoutProductInfo);
        else if (typeof mobileInfoMq.removeListener === 'function') mobileInfoMq.removeListener(layoutProductInfo);
      }
    },
  };
}
