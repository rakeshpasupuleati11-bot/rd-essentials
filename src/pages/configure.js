// Configure Your Ride (/configure): pick a bike, see family-level compatibility, build a cart bundle.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, toast, demoNote } from '../components/ui.js';
import { createBikePicker } from '../components/bike-picker.js';
import { getBestForFamily, getMake, formatBikeLabel, formatPrice } from '../data/index.js';
import { getBikeSelection, setBikeSelection, addToCart } from '../state/store.js';
import { go } from './shared.js';

const SLOTS = [
  { family: 'flashx', label: 'FlashX', blurb: 'Hazard flash module' },
  { family: 'dp-brake-pads', label: 'DP Brake Pads', blurb: 'Brake pad set' },
  { family: 'the-switch', label: 'The Switch', blurb: 'Universal handlebar switch' },
  { family: 'the-harness', label: 'The Harness', blurb: 'Plug & play wiring harness' },
  { family: 'idle-control-valve', label: 'Idle Control Valve', blurb: 'Manual idle control valve' },
];

function reducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function renderConfigure({ query = {} } = {}) {
  const saved = getBikeSelection() || {};
  const initialMake = query.make || saved.make || 'royal-enfield';
  const initial = {
    make: initialMake,
    model: query.model || (saved.make === initialMake ? saved.model : '') || '',
    year: query.year || 'any',
  };

  const state = {
    make: '',
    makeLabel: '',
    model: '',
    year: 'any',
    label: '',
    selected: new Set(),
  };
  const slotProducts = {};

  /* ---------- Hero ---------- */
  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'RD'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Configure Your Ride' }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Customize Your Ride']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['Configure ', el('span', { class: 'accent' }, 'Your Ride.')]),
      el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, 'Select your bike, check which RD Essentials products are compatible and add your complete build to the cart in one step.'),
    ]),
  ]);

  /* ---------- Picker column ---------- */
  const picker = createBikePicker({
    initial,
    defaultLabel: 'Select your motorcycle',
    submitLabel: 'Check Compatibility',
    counts: true,
    onSubmit(sel) {
      applySelection(sel);
      document.getElementById('build-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
  });
  picker.onChange = (sel) => {
    // Changing the bike resets the build so incompatible items are never carried over.
    if (sel.make !== state.make || sel.model !== state.model) {
      state.selected.clear();
      applySelection(sel);
    }
  };

  const features = [
    { icon: 'bike', title: 'Select Bike', text: 'Pick your brand, model and year.' },
    { icon: 'layers', title: 'Pick Upgrades', text: 'Select compatible RD Essentials products.' },
    { icon: 'spark', title: 'Build Ride', text: 'Add the full build to your cart in one click.' },
  ];
  const left = el('div', { class: 'config-left' }, [
    el('div', { class: 'config-left__card' }, [
      el('h2', { class: 'config-left__title' }, ['Select ', el('span', { class: 'accent' }, 'Your Bike.')]),
      el('p', { class: 'muted' }, 'Compatibility is checked against the real RD Essentials catalogue fitment list.'),
      picker.element,
    ]),
    el('ul', { class: 'config-promo__features config-left__features' }, features.map((f) => el('li', {}, [
      el('span', { class: 'circle-icon' }, icon(f.icon, { size: 18 })),
      el('span', {}, [el('strong', {}, f.title), el('span', {}, f.text)]),
    ]))),
  ]);

  /* ---------- Build panel ---------- */
  const panelSub = el('p', { class: 'config-panel__sub' }, 'Select your bike to check compatibility.');
  const tileList = el('ul', { class: 'config-panel__list' });
  const summaryList = el('ul', { class: 'build-summary__list' });
  const totalEl = el('strong', { class: 'build-summary__total-value' }, formatPrice(0));
  const addBtn = button('Add Build to Cart', { variant: 'light', size: 'lg', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--light btn--lg btn--block build-summary__cta' } });
  addBtn.disabled = true;
  const mobileTotalEl = el('strong', { class: 'config-mobile-bar__total-value' }, formatPrice(0));
  const mobileAddBtn = button('Add Build to Cart', { variant: 'primary', iconName: 'cart', iconRight: false, attrs: { class: 'btn btn--primary config-mobile-bar__add' } });
  mobileAddBtn.disabled = true;
  const mobileBar = el('div', { class: 'config-mobile-bar', role: 'region', 'aria-label': 'Build summary', hidden: true }, [
    el('div', { class: 'config-mobile-bar__total' }, [el('span', {}, 'Build total'), mobileTotalEl]),
    mobileAddBtn,
  ]);
  const panel = el('aside', { class: 'config-panel config-builder', id: 'build-panel' }, [
    el('h2', { class: 'config-panel__title' }, 'Select RD Essentials Products'),
    panelSub,
    tileList,
    el('div', { class: 'build-summary' }, [
      el('h3', { class: 'build-summary__title' }, 'Your Build'),
      summaryList,
      el('div', { class: 'build-summary__total' }, [el('span', {}, 'Total'), totalEl]),
      addBtn,
      el('p', { class: 'config-panel__note' }, 'Compatible products only. You can change quantities in the cart.'),
    ]),
  ]);

  function applySelection(sel) {
    state.make = sel.make;
    state.makeLabel = sel.makeLabel;
    state.model = sel.model;
    state.year = sel.year || 'any';
    state.label = sel.label;
    Object.keys(slotProducts).forEach((k) => delete slotProducts[k]);
    if (state.make && state.model) {
      SLOTS.forEach((slot) => {
        slotProducts[slot.family] = getBestForFamily(state.make, state.model, slot.family);
      });
      state.selected.forEach((family) => {
        if (!slotProducts[family]) state.selected.delete(family);
      });
      setBikeSelection(sel);
      panelSub.textContent = `Showing compatible products for ${state.label}${state.year && state.year !== 'any' ? ` (${String(state.year).replace('-', '–')})` : ''}.`;
    } else {
      state.selected.clear();
      panelSub.textContent = 'Select your bike to check compatibility.';
    }
    renderTiles();
    renderSummary();
  }

  function renderTiles() {
    const ready = Boolean(state.make && state.model);
    tileList.replaceChildren(...SLOTS.map((slot) => {
      const product = ready ? slotProducts[slot.family] : null;
      const isSelected = state.selected.has(slot.family);
      let statusChip;
      if (!ready) statusChip = el('span', { class: 'chip chip--amber' }, 'Awaiting Fitment');
      else if (product) statusChip = el('span', { class: 'chip chip--green' }, product.universal ? 'Universal Fit' : 'Model-Specific Fit');
      else statusChip = el('span', { class: 'chip chip--red' }, 'Not Compatible');

      const thumb = el('span', { class: 'config-tile__thumb' }, product
        ? el('img', { src: product.images[0], alt: product.title, width: '120', height: '120', loading: 'lazy', decoding: 'async' })
        : el('span', { class: 'config-tile__placeholder' }, icon('package', { size: 20 })));

      const info = el('span', { class: 'config-tile__info' }, [
        el('strong', {}, product ? (product.cardTitle || product.title) : slot.label),
        el('span', {}, ready ? (product ? formatPrice(product.price) : `No ${slot.label} listed for this bike`) : slot.blurb),
      ]);

      const selectBtn = el('button', {
        type: 'button',
        class: `config-tile__toggle${isSelected ? ' is-active' : ''}`,
        'aria-pressed': String(isSelected),
        'aria-label': product ? `${isSelected ? 'Remove' : 'Add'} ${product.title} ${isSelected ? 'from' : 'to'} build` : `${slot.label} not compatible`,
        disabled: !product,
      }, icon(isSelected ? 'check' : 'plus', { size: 16 }));

      if (product) {
        selectBtn.addEventListener('click', () => {
          if (state.selected.has(slot.family)) state.selected.delete(slot.family);
          else state.selected.add(slot.family);
          renderTiles();
          renderSummary();
        });
      }

      return el('li', { class: `config-tile${isSelected ? ' is-selected' : ''}${!product ? ' is-disabled' : ''}`, dataset: { family: slot.family, status: !ready ? 'awaiting' : product ? 'compatible' : 'incompatible' } }, [thumb, info, el('span', { class: 'config-tile__end' }, [statusChip, selectBtn])]);
    }));
  }

  function selectedProducts() {
    return SLOTS.filter((s) => state.selected.has(s.family) && slotProducts[s.family]).map((s) => slotProducts[s.family]);
  }

  function renderSummary() {
    const items = selectedProducts();
    if (!items.length) {
      summaryList.replaceChildren(el('li', { class: 'build-summary__empty' }, state.make && state.model ? 'No products selected yet — tap + on a compatible product.' : 'Select your bike to start building.'));
    } else {
      summaryList.replaceChildren(...items.map((p) => el('li', { class: 'build-summary__item' }, [
        el('span', { class: 'build-summary__name' }, p.cardTitle || p.title),
        el('span', { class: 'build-summary__price' }, formatPrice(p.price)),
        (() => {
          const b = el('button', { type: 'button', class: 'build-summary__remove', 'aria-label': `Remove ${p.title} from build` }, icon('close', { size: 14 }));
          b.addEventListener('click', () => {
            const slot = SLOTS.find((s) => slotProducts[s.family] && slotProducts[s.family].slug === p.slug);
            if (slot) state.selected.delete(slot.family);
            renderTiles();
            renderSummary();
          });
          return b;
        })(),
      ])));
    }
    const total = items.reduce((sum, p) => sum + p.price, 0);
    totalEl.textContent = formatPrice(total);
    mobileTotalEl.textContent = formatPrice(total);
    if (!reducedMotion()) {
      [totalEl, mobileTotalEl].forEach((node) => {
        node.classList.remove('is-updating');
        void node.offsetWidth;
        node.classList.add('is-updating');
      });
    }
    addBtn.disabled = !items.length;
    mobileAddBtn.disabled = !items.length;
    mobileBar.hidden = !items.length;
    addBtn.querySelector('span').textContent = items.length ? `Add Build to Cart (${formatPrice(total)})` : 'Add Build to Cart';
    mobileAddBtn.querySelector('span').textContent = items.length ? `Add Build (${items.length})` : 'Add Build';
  }

  function addBuildToCart() {
    const items = selectedProducts();
    if (!items.length) return;
    items.forEach((p) => addToCart(p.slug, p.variants[0].id, 1));
    toast(`${items.length} product${items.length === 1 ? '' : 's'} added to cart`);
    go('/cart');
  }
  addBtn.addEventListener('click', addBuildToCart);
  mobileAddBtn.addEventListener('click', addBuildToCart);

  const infoStrip = el('div', { class: 'container config-demo-note' }, demoNote('Demo prototype — compatibility uses the local catalogue fitment list; no order is placed from the demo.'));

  // Initial state from the URL / saved selection.
  const startSel = picker.getSelection();
  if (query.make || query.model) applySelection(startSel);
  else applySelection(startSel);

  const root = el('div', { class: 'config-view' }, [
    hero,
    el('section', { class: 'section section--dark config-page theme-dark' }, [
      el('span', { class: 'watermark watermark--dark', 'aria-hidden': 'true' }, 'RD'),
      el('div', { class: 'container relative z-1 config-page__grid' }, [left, panel]),
    ]),
    infoStrip,
    mobileBar,
  ]);

  return { element: root, title: 'Configure Your Ride' };
}
