// Intelligent Find Your Bike product finder.
// Three connected searchable selectors (manufacturer -> model -> year) auto-render
// every verified compatible product. Compatibility comes only from catalogue data.
import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { button, toast, sectionHead, accent, emptyState } from './ui.js';
import { getMakes, getYearOptions, getFitmentMatches, formatPrice, getProductBySlug } from '../data/index.js';
import { clientCardImage } from '../data/clientImages.js';
import { addToCart, getBikeSelection, clearBikeSelection, saveGarageBike, activateGarageBike, isBikeSaved } from '../state/store.js';

let uid = 0;
// Temporary finder selection survives SPA navigation but never localStorage/refresh.
let tempFinderSelection = null;

function createSearchableSelect({ id, label, placeholder, getOptions, getLabel, onSelect, onSearch }) {
  const listId = `${id}-listbox`;
  const input = el('input', {
    type: 'text',
    id,
    class: 'finder-combo__input',
    role: 'combobox',
    autocomplete: 'off',
    spellcheck: 'false',
    'aria-autocomplete': 'list',
    'aria-expanded': 'false',
    'aria-controls': listId,
    placeholder,
  });
  const chevron = el('span', { class: 'finder-combo__chev', 'aria-hidden': 'true' }, icon('chevronDown', { size: 16 }));
  const list = el('ul', { class: 'finder-combo__list', id: listId, role: 'listbox', 'aria-label': label });
  const empty = el('p', { class: 'finder-combo__empty', hidden: true }, 'No matches found.');
  const menu = el('div', { class: 'finder-combo__menu', hidden: true }, [list, empty]);
  const control = el('div', { class: 'finder-combo__control' }, [icon('search', { size: 16 }), input, chevron]);
  const wrap = el('div', { class: 'finder-combo' }, [control, menu]);
  const labelEl = el('label', { class: 'finder-field__label', for: id }, label);
  const field = el('div', { class: 'finder-field' }, [labelEl, wrap]);

  let options = [];
  let active = -1;
  let open = false;
  let disabled = false;
  let selectedValue = '';
  let selectedLabel = '';

  function setActive(index) {
    active = index;
    const nodes = Array.from(list.children);
    nodes.forEach((li, i) => li.classList.toggle('is-active', i === index));
    if (index >= 0 && nodes[index]) {
      input.setAttribute('aria-activedescendant', nodes[index].id);
      nodes[index].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function renderMenu(filterText) {
    const q = String(filterText || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    options = getOptions().filter((o) => {
      const hay = `${o.label} ${o.search || ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '');
      return !q || hay.includes(q);
    });
    list.replaceChildren(...options.map((o, i) => {
      const li = el('li', {
        class: `finder-combo__option${o.value === selectedValue ? ' is-selected' : ''}`,
        id: `${id}-opt-${i}`,
        role: 'option',
        'aria-selected': String(o.value === selectedValue),
        dataset: { value: o.value },
      }, [
        el('span', { class: 'finder-combo__option-name' }, o.label),
        o.meta ? el('span', { class: 'finder-combo__option-meta' }, o.meta) : null,
        o.value === selectedValue ? el('span', { class: 'finder-combo__option-check', 'aria-hidden': 'true' }, icon('check', { size: 14 })) : null,
      ]);
      li.addEventListener('mousedown', (event) => event.preventDefault());
      li.addEventListener('click', () => choose(o));
      return li;
    }));
    empty.hidden = options.length > 0;
    if (options.length === 0) empty.textContent = getOptions().length ? 'No matches for that search.' : 'Select the previous field first.';
    setActive(options.findIndex((o) => o.value === selectedValue));
  }

  function openMenu() {
    if (disabled || open) return;
    open = true;
    menu.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-open');
    renderMenu('');
  }

  function closeMenu() {
    open = false;
    menu.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    wrap.classList.remove('is-open');
    input.removeAttribute('aria-activedescendant');
    input.value = selectedLabel || '';
  }

  function choose(option) {
    selectedValue = option.value;
    selectedLabel = option.label;
    input.value = option.label;
    closeMenu();
    onSelect(option);
  }

  input.addEventListener('focus', () => {
    if (!disabled) openMenu();
  });
  input.addEventListener('click', openMenu);
  input.addEventListener('input', () => {
    if (!open) openMenu();
    renderMenu(input.value);
    onSearch?.(input.value);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) openMenu();
      if (options.length) setActive(Math.min(options.length - 1, active + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open && options.length) setActive(Math.max(0, active - 1));
    } else if (event.key === 'Enter') {
      if (open) {
        event.preventDefault();
        const pick = options[active] || options[0];
        if (pick) choose(pick);
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        closeMenu();
      }
    } else if (event.key === 'Tab') {
      if (open) closeMenu();
    }
  });
  input.addEventListener('blur', () => {
    window.setTimeout(() => {
      if (open && !wrap.contains(document.activeElement)) closeMenu();
    }, 0);
  });

  return {
    element: field,
    input,
    setValue(value, label = '') {
      selectedValue = value;
      selectedLabel = label;
      input.value = label;
    },
    clear() {
      selectedValue = '';
      selectedLabel = '';
      input.value = '';
    },
    setDisabled(next) {
      disabled = next;
      input.disabled = next;
      input.placeholder = next ? placeholder : label === 'Bike Model' ? 'Search bike model' : 'Select model year';
      wrap.classList.toggle('is-disabled', next);
      if (next) closeMenu();
    },
    label: getLabel,
  };
}

export function createBikeFinder(heading = 'h2') {
  uid += 1;
  const makes = getMakes();
  const makeById = (id) => makes.find((m) => m.id === id) || null;
  const productsBySlug = (slug) => getProductBySlug(slug);

  const state = { make: '', model: '', year: '', yearLabel: '', yearVerified: false };
  const needle = el('i');
  let resultToken = 0;

  const resultSummary = el('p', { class: 'finder-results__summary', 'aria-live': 'polite' });
  const resultGrid = el('div', { class: 'finder-results__grid' });
  const resultState = el('div', { class: 'finder-results__state' });
  const resultTitle = el('h3', { class: 'finder-results__title' }, 'Find Products for Your Bike.');
  const results = el('div', { class: 'finder-results', id: 'finder-results' }, [
    el('div', { class: 'finder-results__head' }, [resultTitle, resultSummary]),
    resultState,
    resultGrid,
  ]);

  const saveBtn = button('Save to My Garage', { variant: 'outline', size: 'sm', iconName: 'shield', iconRight: false, attrs: { class: 'btn btn--outline btn--sm finder__save' } });
  const clearBtn = button('Clear Selection', { variant: 'ghost', size: 'sm', iconName: 'refresh', iconRight: false, attrs: { class: 'btn btn--ghost btn--sm finder__clear' } });
  const actions = el('div', { class: 'finder__actions', hidden: true }, [saveBtn, clearBtn]);

  function currentSelection() {
    const make = makeById(state.make);
    if (!make || !state.model || !state.year) return null;
    return { make: state.make, makeLabel: make.label, model: state.model, year: state.year, label: `${make.label} ${state.model}` };
  }

  function updateActions() {
    const any = Boolean(state.make || state.model || state.year);
    const sel = currentSelection();
    actions.hidden = !any;
    saveBtn.hidden = !sel;
    if (sel) {
      const saved = isBikeSaved(sel);
      saveBtn.disabled = saved;
      saveBtn.classList.toggle('is-saved', saved);
      saveBtn.querySelector('span').textContent = saved ? 'Saved to My Garage' : 'Save to My Garage';
      saveBtn.setAttribute('aria-label', saved ? `${sel.label} is saved to My Garage` : `Save ${sel.label} to My Garage`);
    }
  }

  saveBtn.addEventListener('click', () => {
    const sel = currentSelection();
    if (!sel) return;
    saveGarageBike(sel);
    activateGarageBike(sel);
    updateActions();
    toast(`${sel.label} saved to My Garage`);
  });

  clearBtn.addEventListener('click', () => {
    resultToken += 1;
    state.make = '';
    state.model = '';
    state.year = '';
    state.yearLabel = '';
    state.yearVerified = false;
    tempFinderSelection = null;
    makeSelect.clear();
    modelSelect.clear();
    yearSelect.clear();
    modelSelect.setDisabled(true);
    yearSelect.setDisabled(true);
    clearBikeSelection();
    needle.style.setProperty('--dial-angle', '-155deg');
    renderDefault();
    updateActions();
    toast('Bike selection cleared');
  });

  function renderDefault() {
    updateActions();
    results.hidden = true;
    resultTitle.textContent = 'Find Products for Your Bike.';
    resultSummary.textContent = '';
    resultGrid.classList.remove('finder-results__grid--odd');
    resultGrid.replaceChildren();
    resultState.hidden = false;
    resultState.replaceChildren(el('div', { class: 'finder-state finder-state--default' }, [
      el('span', { class: 'finder-state__icon' }, icon('bike', { size: 26 })),
      el('h4', {}, 'Select Your Bike to Begin'),
      el('p', {}, 'Choose your bike manufacturer, model and model year above. Every compatible RD Essentials product will appear here automatically.'),
    ]));
  }

  function renderLoading() {
    results.hidden = false;
    resultState.hidden = false;
    resultState.replaceChildren(el('div', { class: 'finder-state finder-state--loading', role: 'status' }, [
      el('span', { class: 'finder-spinner', 'aria-hidden': 'true' }),
      el('p', {}, 'Checking compatible products…'),
    ]));
    resultGrid.replaceChildren();
  }

  function renderError() {
    resultState.hidden = false;
    resultState.replaceChildren(el('div', { class: 'finder-state finder-state--error' }, [
      el('h4', {}, 'We could not load compatibility results'),
      el('p', {}, 'Please select your bike again or contact RD Essentials support for fitment help.'),
    ]));
    resultGrid.replaceChildren();
  }

  function concise(text = '') {
    const cleanText = String(text).replace(/\s+/g, ' ').trim();
    if (!cleanText) return '';
    const sentence = cleanText.split(/(?<=[.!?])\s/)[0] || cleanText;
    return sentence.length > 115 ? `${sentence.slice(0, 112).trimEnd()}…` : sentence;
  }

  function compatibilityLabel(product) {
    if (product.universal) return 'Universal Fit';
    const make = makeById(state.make);
    const bike = `${make ? make.label : ''} ${state.model}`.trim();
    if (state.year === 'any' || !state.yearVerified) return `Listed for ${bike} · Check year`;
    return `Verified fit for ${bike} (${state.yearLabel})`;
  }

  function resultCard(product, index) {
    const image = clientCardImage(product) || product.images[0];
    const desc = concise(product.subtitle || product.description || (product.intro && product.intro[0]));
    const variant = (product.variants || []).find((v) => v.available !== false) || product.variants?.[0] || null;
    const available = Boolean(variant && variant.available !== false && product.inStock !== false);
    const addBtn = el('button', {
      type: 'button',
      class: 'btn btn--primary btn--sm finder-card__add',
      disabled: !available,
      'aria-label': available ? `Add ${product.title} to cart` : `${product.title} is out of stock`,
    }, [icon('cart', { size: 15 }), el('span', {}, available ? 'Add to Cart' : 'Out of Stock')]);
    addBtn.addEventListener('click', () => {
      if (!available) return;
      addToCart(product.slug, variant.id, 1);
      addBtn.classList.remove('is-added');
      void addBtn.offsetWidth;
      addBtn.classList.add('is-added');
      toast(`${product.title} added to cart`);
    });
    const href = `/product/${product.slug}`;
    return el('article', { class: 'finder-card', style: `--i:${Math.min(index, 8)}` }, [
      el('a', { class: 'finder-card__media', href, 'aria-label': product.title, tabindex: '-1' }, el('img', {
        src: image,
        alt: product.title,
        width: '600',
        height: '600',
        loading: index < 4 ? 'eager' : 'lazy',
        decoding: 'async',
      })),
      el('div', { class: 'finder-card__body' }, [
        el('p', { class: 'finder-card__eyebrow' }, product.categoryLabel || 'RD Essentials'),
        el('h4', { class: 'finder-card__title' }, el('a', { href }, product.title)),
        desc ? el('p', { class: 'finder-card__desc' }, desc) : null,
        el('p', { class: 'finder-card__compat' }, [icon('shield', { size: 14 }), el('span', {}, compatibilityLabel(product))]),
        el('p', { class: 'finder-card__price' }, formatPrice(variant?.price ?? product.price)),
        el('div', { class: 'finder-card__actions' }, [
          button('View Product', { href, variant: 'outline', size: 'sm', iconName: 'arrowRight', attrs: { class: 'btn btn--outline btn--sm finder-card__view' } }),
          addBtn,
        ]),
      ]),
    ]);
  }

  function renderResults() {
    const token = ++resultToken;
    const angle = state.year ? -24 : state.model ? -67 : state.make ? -108 : -155;
    needle.style.setProperty('--dial-angle', angle + 'deg');
    const make = makeById(state.make);
    if (!make || !state.model || !state.year) {
      tempFinderSelection = null;
      renderDefault();
      return;
    }
    renderLoading();
    window.setTimeout(() => {
      if (token !== resultToken) return;
      try {
        const selection = { make: state.make, model: state.model, year: state.year };
        const matches = getFitmentMatches(selection);
        resultTitle.textContent = state.yearVerified
          ? `Compatible Products for ${make.label} ${state.model}`
          : `Products Listed for ${make.label} ${state.model}`;
        tempFinderSelection = selection;
        updateActions();
        resultSummary.textContent = state.yearVerified
          ? `Model year: ${state.yearLabel}`
          : (state.year === 'any' ? 'Confirm your model year before ordering.' : '');
        resultState.hidden = true;
        resultState.replaceChildren();
        if (!matches.length) {
          resultGrid.classList.remove('finder-results__grid--odd');
          resultGrid.replaceChildren(emptyState({
            iconName: 'search',
            title: 'No compatible products found',
            text: `No RD Essentials products are currently listed for the ${make.label} ${state.model} with the selected model year.`,
            action: button('Contact Support', { href: '/contact', variant: 'primary', iconName: 'headset', iconRight: false }),
          }));
          return;
        }
        resultGrid.classList.toggle('finder-results__grid--odd', matches.length % 2 === 1);
        resultGrid.dataset.count = String(matches.length);
        resultGrid.replaceChildren(...matches.map(resultCard));
      } catch {
        if (token !== resultToken) return;
        renderError();
      }
    }, 140);
  }

  const modelSelect = createSearchableSelect({
    id: `finder-model-${uid}`,
    label: 'Bike Model',
    placeholder: 'Select manufacturer first',
    getOptions: () => {
      const make = makeById(state.make);
      return make ? make.models.map((m) => ({ value: m, label: m })) : [];
    },
    onSelect: (option) => {
      state.model = option.value;
      state.year = '';
      state.yearLabel = '';
      state.yearVerified = false;
      yearSelect.clear();
      yearSelect.setDisabled(false);
      renderResults();
    },
  });

  const yearSelect = createSearchableSelect({
    id: `finder-year-${uid}`,
    label: 'Model Year',
    placeholder: 'Select model first',
    getOptions: () => {
      if (!state.make || !state.model) return [];
      const raw = getYearOptions(state.make, state.model);
      if (raw.length <= 1) {
        return [{ value: 'any', label: 'All listed years', meta: 'Year not verified', search: 'all listed years any' }];
      }
      return raw.map((o, i) => ({
        value: o.value,
        label: o.value === 'any' ? 'All listed years' : o.label,
        meta: o.value === 'any' ? '' : 'Model year',
      }));
    },
    onSelect: (option) => {
      state.year = option.value;
      state.yearLabel = option.label;
      state.yearVerified = option.value !== 'any';
      renderResults();
    },
  });

  const makeSelect = createSearchableSelect({
    id: `finder-make-${uid}`,
    label: 'Bike Manufacturer',
    placeholder: 'Search manufacturer',
    getOptions: () => makes.map((m) => ({ value: m.id, label: m.label })),
    onSelect: (option) => {
      state.make = option.value;
      state.model = '';
      state.year = '';
      state.yearLabel = '';
      state.yearVerified = false;
      modelSelect.clear();
      yearSelect.clear();
      modelSelect.setDisabled(false);
      yearSelect.setDisabled(true);
      renderResults();
    },
  });

  modelSelect.setDisabled(true);
  yearSelect.setDisabled(true);

  // Restore previous selection where available.
  const saved = tempFinderSelection || getBikeSelection();
  if (saved && makeById(saved.make) && makeById(saved.make).models.includes(saved.model)) {
    const make = makeById(saved.make);
    makeSelect.setValue(make.id, make.label);
    modelSelect.setValue(saved.model, saved.model);
    state.make = make.id;
    state.model = saved.model;
    modelSelect.setDisabled(false);
    yearSelect.setDisabled(false);
    const opts = getYearOptions(make.id, saved.model);
    const savedYear = saved.year || 'any';
    const valid = opts.some((o) => o.value === savedYear) ? savedYear : 'any';
    const label = valid === 'any'
      ? 'All listed years'
      : (opts.find((o) => o.value === valid)?.label || '');
    yearSelect.setValue(valid, label);
    state.year = valid;
    state.yearLabel = label;
    state.yearVerified = valid !== 'any';
    renderResults();
  } else {
    renderDefault();
  }
  updateActions();

  const panel = el('div', { class: 'finder__panel' }, [
    makeSelect.element,
    modelSelect.element,
    yearSelect.element,
    actions,
  ]);
  const note = el('p', { class: 'finder__note' }, [icon('shield', { size: 15 }), el('span', {}, 'Only catalogue-listed years are shown. If your year is unverified, confirm fitment before ordering.')]);

  const section = el('section', { class: 'section section--cream finder', id: 'find-your-bike', 'aria-labelledby': 'finder-heading' }, el('div', { class: 'container' }, [
    el('div', { class: 'finder__head' }, [sectionHead({
      label: 'Find Your Bike',
      title: ['Find Products for ', accent('Your Bike.')],
      text: 'Choose your manufacturer, model and year to see matching products.',
      id: 'finder-heading', heading,
    }), el('div', { class: 'finder-dial', 'aria-hidden': 'true' }, needle)]),
    panel,
    note,
    results,
  ]));

  return { element: section, results };
}
