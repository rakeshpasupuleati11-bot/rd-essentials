// Shop listing (/shop and /shop/:category): sidebar filters, sorting, search-in-shop, load more.
import { packageArt } from '../components/catalogue-media.js';
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, sectionHead, emptyState, breadcrumbs, toast, accent } from '../components/ui.js';
import {
  getProductBySlug,
  listProducts,
  listCategories,
  getCategoryBySlug,
  getMakes,
  getYearOptions,
  parseYearValue,
  modelMatches,
  fuzzyTokenMatches,
  getMake,
} from '../data/index.js';
import { getBikeSelection, subscribe } from '../state/store.js';
import { pageHero, productGrid, go } from './shared.js';
import { withBase } from '../utils/base.js';
import { HOME_CATEGORY_TILES } from '../data/content.js';
import { CLIENT_IMAGES } from '../data/clientImages.js';

const PAGE_SIZE = 12;

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A to Z' },
];

const PRICE_PRESETS = [
  { label: 'Under ₹2,000', min: '', max: '2000' },
  { label: '₹2,000 – ₹5,000', min: '2000', max: '5000' },
  { label: 'Above ₹5,000', min: '5000', max: '' },
];

const CATEGORY_BLURBS = {
  flashx: 'Plug-and-play hazard flash modules for a wide range of motorcycles.',
  'dp-brake-pads': 'Find brake pads for your motorcycle and riding needs.',
  'idle-control-valve': 'Manual idle control valves with a tool-free billet adjuster.',
  'fuelx-powertronic': 'Fuel-injection optimizers and performance ECUs from Race Dynamics.',
  'the-switch': 'Universal handlebar switch for auxiliary lights, horn and hazard control.',
  'the-harness': 'Plug-and-play auxiliary light wiring harness — no splicing or cutting.',
  merchandise: 'Official RD Essentials and Race Dynamics merch.',
};

function overlaps(a, b) {
  if (!a || !b) return true;
  return a.min <= b.max && b.min <= a.max;
}

function readState(query, categorySlug) {
  return {
    category: categorySlug || query.category || '',
    make: query.make || '',
    model: query.model || '',
    year: query.year || 'any',
    inStock: query.inStock === '1' || query.inStock === 'true',
    universal: query.universal === '1' || query.universal === 'true',
    priceMin: query.priceMin || '',
    priceMax: query.priceMax || '',
    sort: SORTS.some((s) => s.value === query.sort) ? query.sort : 'featured',
    q: query.q || '',
    visible: PAGE_SIZE,
  };
}

export function renderShop({ params = {}, query = {} } = {}) {
  const slug = params.category || '';
  const category = slug ? getCategoryBySlug(slug) : null;
  const state = readState(query, category ? slug : '');
  const products = listProducts();
  const categories = listCategories();
  const makes = getMakes();
  const bounds = { min: Math.min(...products.map((p) => p.price)), max: Math.max(...products.map((p) => p.price)) };

  /* ---------- Hero ---------- */
  const title = category ? category.label : 'Shop All Products';
  const crumbs = category
    ? [{ label: 'Home', href: '/' }, { label: 'Shop', href: '/shop' }, { label: category.label }]
    : [{ label: 'Home', href: '/' }, { label: 'Shop' }];
  const hero = pageHero({
    label: category ? 'Shop by Category' : 'Shop',
    title,
    text: category ? CATEGORY_BLURBS[category.slug] || `RD Essentials ${category.label} range.` : 'Performance upgrades, control components and riding essentials — filter by category, bike or budget.',
    crumbs,
    watermark: category ? category.label.split(' ')[0] : 'SHOP',
    compact: true,
  });
  hero.classList.add('shop-hero', category ? `shop-hero--${category.slug}` : 'shop-hero--all');
  const images = category ? [category.slug] : ['flashx', 'the-switch', 'dp-brake-pads'];
  const display = el('div', { class: 'shop-display', 'aria-hidden': 'true' });
  for (const key of images) {
    const art = packageArt(key);
    if (art) {
      display.append(art);
      continue;
    }
    const tile = HOME_CATEGORY_TILES.find(t => t.slug === key);
    const sources = key === 'fuelx-powertronic' ? [CLIENT_IMAGES.fuelx, CLIENT_IMAGES.powertronic]
      : tile ? [getProductBySlug(tile.imageSlug).images[tile.imageIndex || 0]] : [];
    for (const src of sources) display.append(el('img', { src, alt: '', decoding: 'async' }));
  }
  hero.querySelector('.container').append(display);
  if (slug && !category) {
    hero.querySelector('.container').append(el('p', { class: 'page-hero__notice' }, `“${slug}” is not a product category — showing all products instead.`));
  }

  /* ---------- Sidebar filters ---------- */
  const form = el('form', { class: 'shop-filters', 'aria-label': 'Filter products', novalidate: true });
  const filterCard = el('div', { class: 'shop-filters__card' });
  const presetButtons = [];

  function makeSelect() {
    return el('select', { name: 'make', id: 'flt-make' }, [
      el('option', { value: '' }, 'All brands'),
      ...makes.map((m) => el('option', { value: m.id, selected: m.id === state.make }, m.label)),
    ]);
  }
  function modelSelect(selectedMake) {
    const make = makes.find((m) => m.id === selectedMake);
    return el('select', { name: 'model', id: 'flt-model', disabled: !make }, [
      el('option', { value: '' }, make ? 'All models' : 'Select a brand first'),
      ...(make ? make.models : []).map((m) => el('option', { value: m, selected: m === state.model }, m)),
    ]);
  }
  function yearSelect(selectedMake, selectedModel) {
    const opts = selectedMake && selectedModel ? getYearOptions(selectedMake, selectedModel) : [{ value: 'any', label: 'Any year' }];
    const noYearData = Boolean(selectedMake && selectedModel && opts.length <= 1);
    return el('select', { name: 'year', id: 'flt-year', disabled: !selectedModel || noYearData, title: noYearData ? 'Model-year compatibility not verified.' : '' }, noYearData ? [el('option', { value: 'any', selected: true }, 'Year not verified')] : opts.map((o) => el('option', { value: o.value, selected: o.value === state.year }, o.label)));
  }
  function rebuildBikeSelects() {
    const mSel = form.querySelector('#flt-make');
    const moSel = form.querySelector('#flt-model');
    const ySel = form.querySelector('#flt-year');
    if (mSel) mSel.replaceWith(makeSelect());
    const newModel = modelSelect(state.make);
    if (moSel) moSel.replaceWith(newModel);
    const newYear = yearSelect(state.make, state.model);
    if (ySel) ySel.replaceWith(newYear);
    bindBikeSelects();
  }
  function bindBikeSelects() {
    const mSel = form.querySelector('#flt-make');
    const moSel = form.querySelector('#flt-model');
    const ySel = form.querySelector('#flt-year');
    mSel.addEventListener('change', () => {
      state.make = mSel.value;
      state.model = '';
      state.year = 'any';
      rebuildBikeSelects();
      applyAndRender();
    });
    moSel.addEventListener('change', () => {
      state.model = moSel.value;
      state.year = 'any';
      ySel.replaceWith(yearSelect(state.make, state.model));
      bindYearOnly();
      applyAndRender();
    });
    function bindYearOnly() {
      const y = form.querySelector('#flt-year');
      y.addEventListener('change', () => {
        state.year = y.value;
        applyAndRender();
      });
    }
    ySel.addEventListener('change', () => {
      state.year = ySel.value;
      applyAndRender();
    });
  }

  const garageWrap = el('div', { class: 'shop-garage' });
  function renderGarageApply() {
    const sel = getBikeSelection();
    if (!sel) {
      garageWrap.replaceChildren(el('p', { class: 'shop-garage__empty' }, [
        el('span', {}, 'No motorcycle in My Garage.'),
        el('a', { href: '/find-my-bike' }, 'Find My Bike'),
      ]));
      return;
    }
    const make = makes.find((m) => m.id === sel.make) || getMake(sel.make);
    const label = [make ? make.label : sel.makeLabel || sel.make, sel.model].filter(Boolean).join(' ');
    const selYear = sel.year || 'any';
    const active = state.make === sel.make && state.model === sel.model && (state.year || 'any') === selYear;
    const btn = el('button', {
      type: 'button',
      class: `shop-garage__apply${active ? ' is-active' : ''}`,
      'aria-pressed': String(active),
      title: active ? 'Clear garage bike filters' : 'Apply your garage motorcycle to shop filters',
    }, [icon('bike', { size: 16 }), el('span', {}, active ? `Filtered for ${label}` : `Use My Garage: ${label}`)]);
    btn.addEventListener('click', () => {
      if (active) {
        state.make = '';
        state.model = '';
        state.year = 'any';
      } else {
        state.make = sel.make;
        state.model = sel.model;
        state.year = selYear;
      }
      state.visible = PAGE_SIZE;
      rebuildBikeSelects();
      syncControls();
      applyAndRender();
    });
    garageWrap.replaceChildren(btn);
  }

  // Quick search shown above the mobile filter/sort controls (synced with the drawer search).
  const quickSearchInput = el('input', { type: 'search', name: 'shopQuickQ', placeholder: 'Search products, bikes or categories…', 'aria-label': 'Search products', value: state.q, enterkeyhint: 'search' });
  const quickSearch = el('form', { class: 'shop-quick-search', role: 'search' }, [
    icon('search', { size: 18 }),
    quickSearchInput,
  ]);
  function onSearchChange(value) {
    state.q = value.trim();
    state.visible = PAGE_SIZE;
    if (form.elements.q && form.elements.q.value !== value) form.elements.q.value = value;
    if (quickSearchInput.value !== value) quickSearchInput.value = value;
    renderResults();
    syncUrl();
  }
  quickSearchInput.addEventListener('input', () => onSearchChange(quickSearchInput.value));
  quickSearch.addEventListener('submit', (event) => {
    event.preventDefault();
    onSearchChange(quickSearchInput.value);
  });

  const clearAllBtn = el('button', { type: 'button', class: 'shop-filters__clear' }, 'Clear all');
  clearAllBtn.addEventListener('click', () => {
    Object.assign(state, { make: '', model: '', year: 'any', inStock: false, universal: false, priceMin: '', priceMax: '', q: '', visible: PAGE_SIZE });
    rebuildBikeSelects();
    syncControls();
    applyAndRender();
  });
  const closeFiltersBtn = el('button', { type: 'button', class: 'shop-filters__close', 'aria-label': 'Close filters' }, icon('close', { size: 18 }));
  filterCard.append(
    el('div', { class: 'shop-filters__head' }, [
      el('h2', {}, [icon('filter', { size: 18 }), 'Filters']),
      el('div', { class: 'shop-filters__head-actions' }, [clearAllBtn, closeFiltersBtn]),
    ]),
    el('div', { class: 'shop-filters__group' }, [
      el('p', { class: 'shop-filters__label' }, 'Search'),
      el('div', { class: 'shop-search' }, [
        icon('search', { size: 16 }),
        (() => {
          const input = el('input', { type: 'search', name: 'q', placeholder: 'Search in shop…', 'aria-label': 'Search products', value: state.q });
          input.addEventListener('input', () => {
            onSearchChange(input.value);
          });
          return input;
        })(),
      ]),
    ]),
    el('div', { class: 'shop-filters__group' }, [
      el('p', { class: 'shop-filters__label' }, 'Category'),
      el('ul', { class: 'shop-filters__cats' }, [
        el('li', {}, el('a', { href: '/shop', class: state.category ? '' : 'is-active' }, [el('span', {}, 'All Products'), el('em', {}, String(products.length))])),
        ...categories.map((c) =>
          el('li', {}, el('a', { href: c.slug === 'merchandise' ? '/merchandise' : `/shop/${c.slug}`, class: state.category === c.slug ? 'is-active' : '' }, [el('span', {}, c.label), el('em', {}, String(c.count))])),
        ),
      ]),
    ]),
    el('div', { class: 'shop-filters__group' }, [
      el('p', { class: 'shop-filters__label' }, 'Your bike'),
      el('div', { class: 'shop-filters__stack' }, [
        el('div', { class: 'field' }, [el('label', { class: 'field__label', for: 'flt-make' }, 'Brand'), makeSelect()]),
        el('div', { class: 'field' }, [el('label', { class: 'field__label', for: 'flt-model' }, 'Model'), modelSelect(state.make)]),
        el('div', { class: 'field' }, [el('label', { class: 'field__label', for: 'flt-year' }, 'Year'), yearSelect(state.make, state.model)]),
      ]),
      garageWrap,
    ]),
    el('div', { class: 'shop-filters__group' }, [
      el('p', { class: 'shop-filters__label' }, 'Price (₹)'),
      el('div', { class: 'shop-filters__presets' }, PRICE_PRESETS.map((preset) => {
        const b = el('button', { type: 'button', class: 'shop-filters__preset', 'aria-pressed': 'false' }, preset.label);
        b.addEventListener('click', () => {
          const active = state.priceMin === preset.min && state.priceMax === preset.max;
          state.priceMin = active ? '' : preset.min;
          state.priceMax = active ? '' : preset.max;
          state.visible = PAGE_SIZE;
          syncControls();
          applyAndRender();
        });
        presetButtons.push({ el: b, min: preset.min, max: preset.max });
        return b;
      })),
      el('div', { class: 'shop-filters__price' }, [
        el('input', { type: 'number', name: 'priceMin', min: '0', inputmode: 'numeric', placeholder: String(bounds.min), 'aria-label': 'Minimum price', value: state.priceMin }),
        el('span', {}, '–'),
        el('input', { type: 'number', name: 'priceMax', min: '0', inputmode: 'numeric', placeholder: String(bounds.max), 'aria-label': 'Maximum price', value: state.priceMax }),
      ]),
    ]),
    el('div', { class: 'shop-filters__group' }, [
      el('label', { class: 'shop-filters__check' }, [
        (() => {
          const cb = el('input', { type: 'checkbox', name: 'inStock', checked: state.inStock });
          cb.addEventListener('change', () => {
            state.inStock = cb.checked;
            applyAndRender();
          });
          return cb;
        })(),
        el('span', {}, 'In stock only'),
      ]),
      el('label', { class: 'shop-filters__check' }, [
        (() => {
          const cb = el('input', { type: 'checkbox', name: 'universal', checked: state.universal });
          cb.addEventListener('change', () => {
            state.universal = cb.checked;
            state.visible = PAGE_SIZE;
            applyAndRender();
          });
          return cb;
        })(),
        el('span', {}, 'Universal fit only'),
      ]),
    ]),
    el('div', { class: 'shop-filters__actions' }, [
      (() => {
        const b = el('button', { type: 'submit', class: 'btn btn--primary btn--block' }, [icon('sliders', { size: 16 }), el('span', {}, 'Apply Price')]);
        b.addEventListener('click', () => {
          const min = parseFloat(form.elements.priceMin.value);
          const max = parseFloat(form.elements.priceMax.value);
          if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
            toast('Minimum price cannot be higher than maximum price', { type: 'error' });
            return;
          }
        });
        return b;
      })(),
    ]),
  );
  form.append(filterCard);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const min = parseFloat(form.elements.priceMin.value);
    const max = parseFloat(form.elements.priceMax.value);
    if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
      toast('Minimum price cannot be higher than maximum price', { type: 'error' });
      return;
    }
    state.priceMin = Number.isNaN(min) ? '' : String(min);
    state.priceMax = Number.isNaN(max) ? '' : String(max);
    state.visible = PAGE_SIZE;
    applyAndRender();
  });
  bindBikeSelects();

  const sidebar = el('aside', { class: 'shop-sidebar' }, form);
  const filterBackdrop = el('div', { class: 'shop-filters-backdrop', hidden: true });
  const mobileToggle = el('button', { type: 'button', class: 'btn btn--outline shop-filters-toggle', 'aria-expanded': 'false' }, [icon('filter', { size: 16 }), el('span', {}, 'Filters')]);
  function setFiltersOpen(open) {
    sidebar.classList.toggle('is-open', open);
    mobileToggle.setAttribute('aria-expanded', String(open));
    filterBackdrop.hidden = !open;
    document.body.classList.toggle('has-modal', open);
    if (open) closeFiltersBtn.focus();
  }
  mobileToggle.addEventListener('click', () => setFiltersOpen(!sidebar.classList.contains('is-open')));
  closeFiltersBtn.addEventListener('click', () => { setFiltersOpen(false); mobileToggle.focus(); });
  filterBackdrop.addEventListener('click', () => { setFiltersOpen(false); mobileToggle.focus(); });
  sidebar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setFiltersOpen(false); mobileToggle.focus(); }
  });

  /* ---------- Toolbar + results ---------- */
  const countEl = el('p', { class: 'shop-toolbar__count', 'aria-live': 'polite' });
  const activeEl = el('div', { class: 'shop-active' });
  const sortSelect = el('select', { name: 'sort', 'aria-label': 'Sort products' }, SORTS.map((s) => el('option', { value: s.value, selected: s.value === state.sort }, s.label)));
  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    state.visible = PAGE_SIZE;
    renderResults();
    syncUrl();
  });
  const gridWrap = el('div', { class: 'shop-results' });
  const moreWrap = el('div', { class: 'shop-more' });

  const toolbar = el('div', { class: 'shop-toolbar' }, [
    countEl,
    el('div', { class: 'shop-toolbar__controls' }, [
      mobileToggle,
      el('div', { class: 'shop-toolbar__sort' }, [el('label', { for: 'shop-sort' }, 'Sort by'), sortSelect]),
    ]),
  ]);
  sortSelect.id = 'shop-sort';
  toolbar.append(activeEl);

  function filtered() {
    let list = products.slice();
    if (state.category) list = list.filter((p) => p.category === state.category);
    if (state.q) {
      const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      const hayOf = (p) => `${p.title} ${p.categoryLabel} ${p.fitment.bikeText || ''} ${p.bullets.join(' ')} ${p.description}`.toLowerCase();
      const strict = list.filter((p) => {
        const hay = hayOf(p);
        return tokens.every((t) => hay.includes(t));
      });
      list = strict.length
        ? strict
        : list.filter((p) => {
            const hay = hayOf(p);
            return tokens.every((t) => fuzzyTokenMatches(hay, t));
          });
    }
    if (state.make) {
      list = list.filter((p) => {
        if (p.category === 'merchandise') return false;
        if (p.universal) return true;
        if (!p.fitment.makes.some((m) => m.key === state.make)) return false;
        if (state.model && !modelMatches(p.fitment.bikeText, state.model)) return false;
        if (state.year !== 'any') {
          const range = parseYearValue(state.year);
          if (range && (!p.fitment.years || !overlaps(p.fitment.years, range))) return false;
        }
        return true;
      });
    } else if (state.model) {
      list = list.filter((p) => p.category !== 'merchandise' && (p.universal || modelMatches(p.fitment.bikeText, state.model)));
    }
    if (state.inStock) list = list.filter((p) => p.inStock);
    if (state.universal) list = list.filter((p) => p.universal);
    const min = state.priceMin === '' ? -Infinity : parseFloat(state.priceMin);
    const max = state.priceMax === '' ? Infinity : parseFloat(state.priceMax);
    list = list.filter((p) => p.price >= min && p.price <= max);
    const order = { flashx: 0, 'dp-brake-pads': 1, 'idle-control-valve': 2, 'fuelx-powertronic': 3, 'the-switch': 4, 'the-harness': 5, merchandise: 6 };
    switch (state.sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'newest':
        list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || order[a.category] - order[b.category]);
        break;
      default:
        list.sort((a, b) => Number(b.inStock) - Number(a.inStock) || order[a.category] - order[b.category] || a.title.localeCompare(b.title));
    }
    return list;
  }

  function activeChips() {
    const chips = [];
    const add = (label, onClear) => {
      const b = el('button', { type: 'button', class: 'chip chip--outline shop-active__chip' }, [label, icon('close', { size: 13 })]);
      b.addEventListener('click', () => {
        onClear();
        state.visible = PAGE_SIZE;
        rebuildBikeSelects();
        syncControls();
        applyAndRender();
      });
      chips.push(b);
    };
    if (state.q) add(`“${state.q}”`, () => { state.q = ''; });
    if (state.make) {
      const mk = makes.find((m) => m.id === state.make);
      add(mk ? mk.label : state.make, () => { state.make = ''; state.model = ''; state.year = 'any'; });
    }
    if (state.model) add(state.model, () => { state.model = ''; state.year = 'any'; });
    if (state.year !== 'any') add(String(state.year).replace('-', '–'), () => { state.year = 'any'; });
    if (state.inStock) add('In stock', () => { state.inStock = false; });
    if (state.universal) add('Universal fit', () => { state.universal = false; });
    if (state.priceMin !== '') add(`Min ₹${state.priceMin}`, () => { state.priceMin = ''; });
    if (state.priceMax !== '') add(`Max ₹${state.priceMax}`, () => { state.priceMax = ''; });
    return chips;
  }

  function syncControls() {
    const q = form.elements.q;
    if (q) q.value = state.q;
    if (quickSearchInput.value !== state.q) quickSearchInput.value = state.q;
    const cb = form.elements.inStock;
    if (cb) cb.checked = state.inStock;
    const ucb = form.elements.universal;
    if (ucb) ucb.checked = state.universal;
    if (form.elements.priceMin) form.elements.priceMin.value = state.priceMin;
    if (form.elements.priceMax) form.elements.priceMax.value = state.priceMax;
    presetButtons.forEach(({ el: b, min, max }) => {
      const on = state.priceMin === min && state.priceMax === max;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    sortSelect.value = state.sort;
  }

  function renderResults() {
    const list = filtered();
    const shown = list.slice(0, state.visible);
    countEl.textContent = list.length ? `Showing ${shown.length} of ${list.length} products` : 'No products found';
    activeEl.replaceChildren(...activeChips());
    if (!list.length) {
      gridWrap.replaceChildren(
        emptyState({
          iconName: 'search',
          title: 'No products match these filters',
          text: 'Try removing a filter or clearing your bike selection to see more RD Essentials products.',
          action: button('Clear Filters', {
            variant: 'primary',
            iconName: 'refresh',
            onClick: () => {
              Object.assign(state, { make: '', model: '', year: 'any', inStock: false, universal: false, priceMin: '', priceMax: '', q: '', visible: PAGE_SIZE });
              rebuildBikeSelects();
              syncControls();
              applyAndRender();
            },
          }),
        }),
      );
      moreWrap.replaceChildren();
      return;
    }
    gridWrap.replaceChildren(productGrid(shown));
    if (list.length > state.visible) {
      const remain = list.length - state.visible;
      const btn = button(`Load More Products (${Math.min(remain, PAGE_SIZE)})`, { variant: 'outline', iconName: 'chevronDown', iconRight: false, attrs: { class: 'btn btn--outline btn--lg' } });
      btn.addEventListener('click', () => {
        state.visible += PAGE_SIZE;
        renderResults();
      });
      moreWrap.replaceChildren(btn, el('p', { class: 'shop-more__note' }, `${remain} more available`));
    } else {
      moreWrap.replaceChildren(el('p', { class: 'shop-more__note' }, `You've reached the end — ${list.length} product${list.length === 1 ? '' : 's'}.`));
    }
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.make) params.set('make', state.make);
    if (state.model) params.set('model', state.model);
    if (state.year !== 'any') params.set('year', state.year);
    if (state.inStock) params.set('inStock', '1');
    if (state.universal) params.set('universal', '1');
    if (state.priceMin !== '') params.set('priceMin', state.priceMin);
    if (state.priceMax !== '') params.set('priceMax', state.priceMax);
    if (state.sort !== 'featured') params.set('sort', state.sort);
    const qs = params.toString();
    const base = state.category ? `/shop/${state.category}` : '/shop';
    const url = qs ? `${base}?${qs}` : base;
    window.history.replaceState({}, '', withBase(url));
  }

  function applyAndRender() {
    renderGarageApply();
    renderResults();
    syncUrl();
  }

  renderGarageApply();
  renderResults();

  const body = el('section', { class: 'section section--paper shop-page' }, el('div', { class: 'container shop-layout' }, [sidebar, el('div', { class: 'shop-main' }, [quickSearch, toolbar, gridWrap, moreWrap]), filterBackdrop]));

  // Category quick-switch pills under the hero.
  const pillRow = el('nav', { class: 'cat-pills', 'aria-label': 'Product categories' }, [
    el('a', { href: '/shop', class: state.category ? '' : 'is-active' }, 'All Products'),
    ...categories.filter((c) => c.slug !== 'merchandise').map((c) => el('a', { href: `/shop/${c.slug}`, class: state.category === c.slug ? 'is-active' : '' }, c.label)),
  ]);

  const clientShowcase = slug === 'fuelx-powertronic'
    ? el('section', { class: 'section section--cream client-showcase', 'aria-label': 'FuelX and PowerTRONIC product range' }, el('div', { class: 'container client-showcase__grid' }, [
        el('figure', { class: 'client-showcase__item' }, [
          el('img', { src: CLIENT_IMAGES.fuelxWide, alt: 'FuelX fuel-injection optimizer range', width: '1200', height: '600', loading: 'lazy', decoding: 'async' }),
          el('figcaption', {}, 'FuelX'),
        ]),
        el('figure', { class: 'client-showcase__item' }, [
          el('img', { src: CLIENT_IMAGES.powertronicWide, alt: 'PowerTRONIC performance ECU range', width: '1200', height: '600', loading: 'lazy', decoding: 'async' }),
          el('figcaption', {}, 'PowerTRONIC'),
        ]),
      ]))
    : null;

  const rangeItems = [
    ['DieselTRONIC', CLIENT_IMAGES.dieseltronic, ''],
    ['R200', CLIENT_IMAGES.r200, ''],
    ['Dyno', CLIENT_IMAGES.dyno, ''],
    ['FFM', CLIENT_IMAGES.ffm, ''],
    ['Speed Adapter', CLIENT_IMAGES.speedAdapter, ''],
    ['Speed Governor', CLIENT_IMAGES.speedGovernor, ''],
    ['Track', CLIENT_IMAGES.track, ''],
    ['VPMS', CLIENT_IMAGES.vpmsWide, ' range-card--wide'],
  ];
  const rangeShowcase = !slug
    ? el('section', { class: 'section section--cream range-showcase', 'aria-label': 'RD performance product range' }, el('div', { class: 'container' }, [
        sectionHead({ label: 'RD Performance Range', title: ['More from ', accent('Race Dynamics.')], text: 'Additional performance products from the RD Essentials range. Contact RD Essentials for availability and vehicle compatibility.' }),
        el('div', { class: 'range-showcase__grid' }, rangeItems.map(([name, src, mod]) => el('figure', { class: `range-card${mod}` }, [
          el('span', { class: 'range-card__media' }, el('img', { src, alt: `${name} by Race Dynamics`, loading: 'lazy', decoding: 'async' })),
          el('figcaption', {}, name),
        ]))),
      ]))
    : null;

  const root = el('div', { class: 'shop-view' }, [hero, el('div', { class: 'cat-pills-wrap' }, el('div', { class: 'container' }, pillRow)), clientShowcase, rangeShowcase, body]);

  const unsubscribe = subscribe((type) => {
    if (type === 'bike') renderGarageApply();
  });

  return {
    element: root,
    title: category ? category.label : 'Shop',
    destroy() {
      unsubscribe();
    },
  };
}
