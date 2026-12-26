import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { button } from './ui.js';
import {
  getMakes,
  getYearOptions,
  getModelSummary,
  getFitmentMatches,
  getMakeCode,
  FEATURED_MAKE_IDS,
  formatBikeLabel,
  modelMatches,
} from '../data/index.js';

export function createBikePicker({ initial = {}, defaultLabel = 'BMW R 1250 GS', submitLabel = 'Find Compatible Products', onSubmit = () => {}, counts = false } = {}) {
  const makes = getMakes();
  const featured = makes.filter((m) => FEATURED_MAKE_IDS.includes(m.id));
  const makeById = (id) => makes.find((m) => m.id === id) || null;

  const state = {
    makeId: initial.make && makeById(initial.make) ? initial.make : null,
    model: initial.model || '',
    year: initial.year || 'any',
  };

  const FALLBACK_IMAGE = '/assets/images/bikes/placeholder.svg';
  const MODEL_PLACEHOLDER = '/assets/images/bikes/placeholder-model.svg';
  const labelEl = el('p', { class: 'bike-picker__label' });
  const repEl = el('span', { class: 'bike-picker__rep' });
  const imgA = el('img', { class: 'bike-picker__img is-active', src: FALLBACK_IMAGE, alt: 'Select a motorcycle brand', width: '1600', height: '1000', loading: 'eager', decoding: 'async' });
  const imgB = el('img', { class: 'bike-picker__img', src: FALLBACK_IMAGE, alt: '', width: '1600', height: '1000', loading: 'eager', decoding: 'async', 'aria-hidden': 'true' });
  const imageStage = el('div', { class: 'bike-picker__stage' }, [imgA, imgB]);
  const imageFig = el('figure', { class: 'bike-picker__figure' }, [
    imageStage,
    el('figcaption', { class: 'bike-picker__caption' }, [labelEl, repEl]),
  ]);
  let activeImg = imgA;
  let idleImg = imgB;
  let currentImageSrc = FALLBACK_IMAGE;
  let imageToken = 0;

  function swapImage(src, alt) {
    idleImg.src = src;
    idleImg.alt = alt;
    idleImg.title = alt;
    idleImg.removeAttribute('aria-hidden');
    activeImg.setAttribute('aria-hidden', 'true');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        idleImg.classList.add('is-active');
        activeImg.classList.remove('is-active');
        const previous = activeImg;
        activeImg = idleImg;
        idleImg = previous;
        imageFig.classList.remove('is-image-changing');
      });
    });
  }

  function previewInfo(make) {
    if (!make) {
      return {
        src: FALLBACK_IMAGE,
        alt: 'Select a motorcycle brand',
        label: defaultLabel,
        rep: '',
        placeholder: false,
        hasBike: false,
        bikeName: '',
      };
    }
    const fullLabel = state.model ? formatBikeLabel(make.label, state.model) : make.representative || make.label;
    if (!make.image || make.imageUnavailable) {
      return {
        src: MODEL_PLACEHOLDER,
        alt: `Verified motorcycle image not available for ${fullLabel} — neutral placeholder`,
        label: fullLabel,
        rep: state.model ? 'Exact model image not available · neutral placeholder' : 'Preview unavailable · image pending',
        placeholder: true,
        hasBike: false,
        bikeName: '',
      };
    }
    if (!state.model) {
      return {
        src: make.image,
        alt: `${make.representative || make.label} side profile — representative brand image`,
        label: make.representative || make.label,
        rep: `Representative image · ${make.label}`,
        placeholder: false,
        hasBike: true,
        bikeName: make.representative || make.label,
      };
    }
    const exact = Boolean(make.representative && modelMatches(make.representative, state.model));
    if (exact) {
      return {
        src: make.image,
        alt: `${fullLabel} side profile — model image`,
        label: fullLabel,
        rep: `Model image · ${fullLabel}`,
        placeholder: false,
        hasBike: true,
        bikeName: fullLabel,
      };
    }
    return {
      src: MODEL_PLACEHOLDER,
      alt: `Exact image not available for ${fullLabel} — showing a neutral placeholder`,
      label: fullLabel,
      rep: 'Exact model image not available · neutral placeholder',
      placeholder: true,
      hasBike: false,
      bikeName: '',
    };
  }

  function updateImage(make) {
    const info = previewInfo(make);
    const { src, alt } = info;
    imageFig.dataset.bike = info.bikeName;
    imageFig.setAttribute('aria-label', info.alt);
    imageFig.classList.toggle('has-bike', info.hasBike);
    imageFig.classList.toggle('is-placeholder', info.placeholder);
    if (src === currentImageSrc) {
      imageToken += 1;
      imageFig.classList.remove('is-image-changing');
      activeImg.classList.add('is-active');
      activeImg.alt = alt;
      activeImg.title = alt;
      return;
    }
    imageFig.classList.add('is-image-changing');
    activeImg.classList.remove('is-active');
    const token = ++imageToken;
    const probe = new Image();
    probe.onload = () => {
      if (token !== imageToken) return;
      currentImageSrc = src;
      swapImage(src, alt);
    };
    probe.onerror = () => {
      if (token !== imageToken) return;
      currentImageSrc = MODEL_PLACEHOLDER;
      swapImage(MODEL_PLACEHOLDER, 'Motorcycle image unavailable');
    };
    probe.src = src;
  }

  const summaryCache = new Map();
  function modelSummary(makeId, model) {
    if (!counts || !makeId || !model) return null;
    const key = `${makeId}|${model}`;
    if (!summaryCache.has(key)) {
      try {
        summaryCache.set(key, getModelSummary(makeId, model));
      } catch {
        summaryCache.set(key, null);
      }
    }
    return summaryCache.get(key);
  }

  const stepLabel1 = el('p', { class: 'bike-picker__step' }, '01 — Choose your brand');
  const allBrandsBtn = el('button', { type: 'button', class: 'make-chip make-chip--all', 'aria-expanded': 'false', 'aria-controls': 'brand-panel' }, [
    el('span', { class: 'make-chip__label' }, 'All brands'),
    el('span', { class: 'make-chip__count' }, String(makes.length)),
  ]);
  const stepRow = el('div', { class: 'bike-picker__step-row' }, [stepLabel1, allBrandsBtn]);

  const featuredChips = featured.map((m) => {
    const b = el('button', { type: 'button', class: 'make-chip', 'aria-pressed': 'false' }, [
      el('span', { class: 'make-chip__label' }, m.label),
    ]);
    b.addEventListener('click', () => setMake(m.id));
    return { make: m, node: b };
  });
  const chipsWrap = el('div', { class: 'make-chips', role: 'group', 'aria-label': 'Featured bike brands' }, featuredChips.map((c) => c.node));

  const brandSearchInput = el('input', { type: 'search', id: 'brand-search', class: 'brand-panel__input', placeholder: 'Search brands', 'aria-label': 'Search motorcycle brands', autocomplete: 'off' });
  const brandGrid = el('ul', { class: 'brand-panel__grid', 'aria-label': 'All motorcycle brands' });
  const brandEmpty = el('p', { class: 'brand-panel__empty', hidden: true }, 'No brands match that search.');
  const brandPanelClose = el('button', { type: 'button', class: 'brand-panel__close', 'aria-label': 'Close all brands panel' }, icon('close', { size: 16 }));
  const brandPanel = el('div', { class: 'brand-panel', id: 'brand-panel', hidden: true }, [
    el('div', { class: 'brand-panel__head' }, [
      el('p', { class: 'brand-panel__title' }, 'All motorcycle brands'),
      brandPanelClose,
    ]),
    el('div', { class: 'brand-panel__search' }, [icon('search', { size: 16 }), brandSearchInput]),
    brandGrid,
    brandEmpty,
  ]);

  let expanded = false;

  function normalizeText(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function makeTiles(query = '') {
    const q = normalizeText(query);
    const list = makes.filter((m) => !q || normalizeText(m.label).includes(q) || normalizeText(getMakeCode(m.id)).includes(q));
    brandGrid.replaceChildren(...list.map((m) => {
      const active = state.makeId === m.id;
      const b = el('button', { type: 'button', class: `brand-tile${active ? ' is-active' : ''}`, 'aria-pressed': String(active), dataset: { make: m.id } }, [
        el('span', { class: 'brand-tile__name' }, m.label),
        el('span', { class: 'brand-tile__state', 'aria-hidden': 'true' }, icon(active ? 'check' : 'arrowRight', { size: 15 })),
      ]);
      b.addEventListener('click', () => {
        setMake(m.id);
        closeBrandPanel(false);
      });
      return el('li', {}, b);
    }));
    brandEmpty.hidden = list.length > 0;
  }

  function openBrandPanel() {
    expanded = true;
    brandPanel.hidden = false;
    brandPanel.classList.add('is-open');
    allBrandsBtn.setAttribute('aria-expanded', 'true');
    makeTiles(brandSearchInput.value);
    requestAnimationFrame(() => brandSearchInput.focus());
  }

  function closeBrandPanel(refocus = true) {
    expanded = false;
    brandPanel.classList.remove('is-open');
    brandPanel.hidden = true;
    brandSearchInput.value = '';
    allBrandsBtn.setAttribute('aria-expanded', 'false');
    renderChips();
    if (refocus) allBrandsBtn.focus();
  }

  allBrandsBtn.addEventListener('click', () => {
    if (expanded) closeBrandPanel(false);
    else openBrandPanel();
  });
  brandPanelClose.addEventListener('click', () => closeBrandPanel(true));
  brandSearchInput.addEventListener('input', () => makeTiles(brandSearchInput.value));
  brandSearchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      const first = brandGrid.querySelector('.brand-tile');
      if (first) first.click();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeBrandPanel(true);
    }
  });

  function renderChips() {
    featuredChips.forEach(({ make, node }) => {
      const active = state.makeId === make.id;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-pressed', String(active));
    });
    const selected = makeById(state.makeId);
    const selectedNonFeatured = Boolean(selected && !FEATURED_MAKE_IDS.includes(selected.id));
    allBrandsBtn.classList.toggle('is-active', !expanded && selectedNonFeatured);
    allBrandsBtn.querySelector('.make-chip__label').textContent = expanded
      ? 'Fewer brands'
      : selectedNonFeatured
        ? selected.label
        : 'All brands';
    allBrandsBtn.querySelector('.make-chip__count').hidden = expanded || selectedNonFeatured;
    if (expanded) makeTiles(brandSearchInput.value);
  }

  const modelInput = el('input', {
    type: 'text',
    id: 'bike-model',
    name: 'model',
    class: 'bike-combo__input',
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': 'false',
    'aria-controls': 'bike-model-list',
    'aria-haspopup': 'listbox',
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: 'Select a brand first',
  });
  const modelList = el('ul', { class: 'bike-combo__list', id: 'bike-model-list', role: 'listbox', 'aria-label': 'Motorcycle models' });
  const modelEmpty = el('p', { class: 'bike-combo__empty', hidden: true }, 'No models match that search.');
  const modelPanel = el('div', { class: 'bike-combo__panel', hidden: true }, [modelList, modelEmpty]);
  const modelChevron = el('span', { class: 'bike-combo__chev', 'aria-hidden': 'true' }, icon('chevronDown', { size: 16 }));
  const modelControl = el('div', { class: 'bike-combo__control' }, [
    el('span', { class: 'bike-combo__icon', 'aria-hidden': 'true' }, icon('search', { size: 15 })),
    modelInput,
    modelChevron,
  ]);
  const modelCombo = el('div', { class: 'bike-combo' }, [modelControl, modelPanel]);
  const modelHint = el('p', { class: 'bike-picker__hint bike-picker__model-hint', 'aria-live': 'polite' });
  const modelField = el('div', { class: 'field bike-field' }, [
    el('label', { class: 'field__label', for: 'bike-model' }, 'Model'),
    modelCombo,
    modelHint,
  ]);

  const yearSelect = el('select', { id: 'bike-year', name: 'year', 'aria-label': 'Model year' });
  const yearHint = el('p', { class: 'field__hint bike-picker__year-hint', hidden: true });
  const yearField = el('div', { class: 'field bike-field' }, [
    el('label', { class: 'field__label', for: 'bike-year' }, 'Year'),
    yearSelect,
    yearHint,
  ]);

  const submitBtn = button(submitLabel, { type: 'submit', variant: 'primary', iconName: 'bike', iconRight: false, attrs: { class: 'btn btn--primary btn--lg bike-picker__submit' } });
  submitBtn.append(icon('arrowRight', { size: 18 }));

  let modelOpen = false;
  let activeOption = -1;
  let filteredModels = [];

  function setActiveOption(index) {
    const options = modelList.querySelectorAll('.bike-combo__option');
    options.forEach((opt, i) => {
      const on = i === index;
      opt.classList.toggle('is-active', on);
    });
    activeOption = index;
    if (index >= 0 && options[index]) {
      modelInput.setAttribute('aria-activedescendant', options[index].id);
      options[index].scrollIntoView({ block: 'nearest' });
    } else {
      modelInput.removeAttribute('aria-activedescendant');
    }
  }

  function renderModelOptions(query = '') {
    const make = makeById(state.makeId);
    const models = make ? make.models : [];
    const nq = normalizeText(query);
    filteredModels = nq ? models.filter((m) => normalizeText(m).includes(nq)) : models;
    modelList.replaceChildren(...filteredModels.map((m, i) => {
      const selected = m === state.model;
      const summary = modelSummary(make.id, m);
      const meta = summary
        ? summary.count
          ? `${summary.count} product${summary.count === 1 ? '' : 's'}`
          : 'No fitment listed'
        : '';
      const li = el('li', {
        class: `bike-combo__option${selected ? ' is-selected' : ''}`, id: `bike-model-opt-${i}`, role: 'option', 'aria-selected': String(selected), dataset: { value: m },
      }, [
        el('span', { class: 'bike-combo__option-name' }, m),
        meta ? el('span', { class: `bike-combo__option-meta${summary && summary.count === 0 ? ' is-empty' : ''}` }, meta) : null,
        selected ? el('span', { class: 'bike-combo__option-check', 'aria-hidden': 'true' }, icon('check', { size: 14 })) : null,
      ]);
      li.addEventListener('mousedown', (event) => event.preventDefault());
      li.addEventListener('mouseenter', () => setActiveOption(i));
      li.addEventListener('click', () => selectModel(m));
      return li;
    }));
    modelEmpty.hidden = filteredModels.length > 0;
    modelEmpty.textContent = query ? `No models match "${query}".` : 'Select a brand first to see models.';
    const selectedIdx = filteredModels.indexOf(state.model);
    setActiveOption(selectedIdx >= 0 ? selectedIdx : filteredModels.length ? 0 : -1);
  }

  function openModelPanel() {
    if (!state.makeId || modelOpen) return;
    modelOpen = true;
    modelPanel.hidden = false;
    modelCombo.classList.add('is-open');
    modelInput.setAttribute('aria-expanded', 'true');
    renderModelOptions(modelInput.value.trim() === state.model ? '' : modelInput.value);
  }

  function closeModelPanel({ restore = true, commit = true } = {}) {
    if (modelOpen) {
      modelOpen = false;
      modelPanel.hidden = true;
      modelCombo.classList.remove('is-open');
      modelInput.setAttribute('aria-expanded', 'false');
      modelInput.removeAttribute('aria-activedescendant');
    }
    if (restore && commit) commitModelInput();
    else if (restore) modelInput.value = state.model;
  }

  function selectModel(model) {
    const changed = state.model !== model;
    state.model = model;
    if (changed) state.year = 'any';
    modelInput.value = model;
    closeModelPanel({ restore: false });
    if (changed) {
      clearError();
      syncYearOptions();
      updateHints();
      updateCaption();
      const make = makeById(state.makeId);
      if (make) updateImage(make);
      onChange();
    }
  }

  function commitModelInput() {
    const make = makeById(state.makeId);
    const typed = modelInput.value.trim();
    if (!make) {
      modelInput.value = '';
      return;
    }
    if (!typed) {
      if (state.model) {
        state.model = '';
        state.year = 'any';
        clearError();
        syncYearOptions();
        updateHints();
        updateCaption();
        updateImage(make);
        onChange();
      }
      modelInput.value = '';
      return;
    }
    const exact = make.models.find((m) => m.toLowerCase() === typed.toLowerCase());
    if (exact) {
      modelInput.value = exact;
      if (exact !== state.model) selectModel(exact);
    } else {
      modelInput.value = state.model;
    }
  }

  modelControl.addEventListener('click', (event) => {
    if (event.target === modelInput) return;
    modelInput.focus();
  });
  modelInput.addEventListener('focus', () => {
    if (!state.makeId) return;
    openModelPanel();
    modelInput.select();
  });
  modelInput.addEventListener('click', () => openModelPanel());
  modelInput.addEventListener('input', () => {
    if (!state.makeId) return;
    if (!modelOpen) openModelPanel();
    renderModelOptions(modelInput.value);
  });
  modelInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!modelOpen) openModelPanel();
      else if (filteredModels.length) setActiveOption(Math.min(filteredModels.length - 1, activeOption + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (modelOpen && filteredModels.length) setActiveOption(Math.max(0, activeOption - 1));
    } else if (event.key === 'Enter') {
      if (!modelOpen) return;
      event.preventDefault();
      if (activeOption >= 0 && filteredModels[activeOption]) selectModel(filteredModels[activeOption]);
      else if (filteredModels.length === 1) selectModel(filteredModels[0]);
    } else if (event.key === 'Escape') {
      if (modelOpen) {
        event.preventDefault();
        closeModelPanel({ restore: true, commit: false });
        modelInput.value = state.model;
      }
    } else if (event.key === 'Tab') {
      if (modelOpen) closeModelPanel({ restore: true, commit: true });
    }
  });
  modelCombo.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!modelCombo.contains(document.activeElement) && modelOpen) closeModelPanel({ restore: true, commit: true });
    }, 0);
  });

  modelInput.addEventListener('blur', () => {
    window.setTimeout(() => {
      if (!modelCombo.contains(document.activeElement) && !modelOpen) {
        modelInput.value = state.model;
      }
    }, 0);
  });

  function syncYearOptions() {
    const make = makeById(state.makeId);
    const yearOpts = make && state.model ? getYearOptions(make.id, state.model) : [{ value: 'any', label: 'Any year' }];
    if (!yearOpts.some((o) => o.value === state.year)) state.year = 'any';
    const noYearData = Boolean(make && state.model && yearOpts.length <= 1);
    yearSelect.replaceChildren(...(noYearData
      ? [el('option', { value: 'any', selected: true }, 'Year not verified')]
      : yearOpts.map((o) => el('option', { value: o.value, selected: o.value === state.year }, o.label))));
    yearSelect.disabled = !make || !state.model || noYearData;
    if (!make || !state.model) {
      yearHint.hidden = true;
    } else if (noYearData) {
      yearHint.hidden = false;
      yearHint.textContent = 'Model-year compatibility not verified.';
    } else {
      yearHint.hidden = false;
      const ranges = yearOpts.length - 1;
      yearHint.textContent = `${ranges} verified year range${ranges === 1 ? '' : 's'} in catalogue.`;
    }
  }

  function setHint(message = '', isError = false) {
    modelHint.textContent = message;
    modelHint.classList.toggle('is-error', isError);
    modelField.classList.toggle('has-error', isError);
    if (isError) modelInput.setAttribute('aria-invalid', 'true');
    else modelInput.removeAttribute('aria-invalid');
  }

  function clearError() {
    setHint();
    updateHints();
  }

  function updateHints() {
    const make = makeById(state.makeId);
    if (!make) {
      setHint('');
      return;
    }
    if (!state.model) {
      setHint(`${make.models.length} models listed · type to search`);
      return;
    }
    if (state.year && state.year !== 'any') {
      if (counts) {
        try {
          const yearMatches = getFitmentMatches({ make: state.makeId, model: state.model, year: state.year });
          setHint(`${yearMatches.length} compatible product${yearMatches.length === 1 ? '' : 's'} for ${state.model} (${String(state.year).replace('-', '–')}).`);
          return;
        } catch { /* fall back */ }
      }
      setHint(`Model year selected: ${String(state.year).replace('-', '–')}.`);
      return;
    }
    const summary = modelSummary(make.id, state.model);
    if (summary) {
      const years = summary.yearOptions.length - 1;
      const parts = [`${summary.count} compatible product${summary.count === 1 ? '' : 's'}`];
      if (summary.specificCount) parts.push(`${summary.specificCount} model-specific`);
      parts.push(yearSummaryText(years));
      setHint(parts.join(' · '));
    } else {
      const hasVerifiedYears = getYearOptions(make.id, state.model).length > 1;
      setHint(hasVerifiedYears ? 'Model selected · choose a year to continue.' : 'Model-year compatibility not verified.');
    }
  }

  function yearSummaryText(count) {
    if (!count) return 'Model-year compatibility not verified.';
    return `${count} verified year range${count === 1 ? '' : 's'}`;
  }

  function updateCaption() {
    const info = previewInfo(makeById(state.makeId));
    labelEl.textContent = info.label;
    repEl.hidden = !info.rep;
    repEl.textContent = info.rep;
  }

  function renderControls() {
    const make = makeById(state.makeId);
    renderChips();
    modelInput.disabled = !make;
    modelInput.placeholder = make ? 'Select model' : 'Select a brand first';
    modelInput.value = make ? state.model : '';
    modelChevron.classList.toggle('is-disabled', !make);
    if (!make || !state.model) closeModelPanel({ restore: false });
    syncYearOptions();
    updateHints();
    updateCaption();
    updateImage(make);
  }

  function refresh() {
    renderControls();
    onChange();
  }

  function setMake(id) {
    const next = makeById(id);
    if (!next) return;
    if (state.makeId !== id) {
      state.makeId = id;
      state.model = '';
      state.year = 'any';
    }
    closeModelPanel({ restore: false });
    clearError();
    refresh();
  }

  function onChange() {
    if (typeof picker.onChange === 'function') picker.onChange(getSelection());
  }

  yearSelect.addEventListener('change', () => {
    state.year = yearSelect.value;
    clearError();
    onChange();
  });

  function getSelection() {
    const make = makeById(state.makeId);
    return {
      make: make ? make.id : '',
      makeLabel: make ? make.label : '',
      model: state.model,
      year: state.year || 'any',
      label: make && state.model ? formatBikeLabel(make.label, state.model) : '',
    };
  }

  const form = el('form', { class: 'bike-picker', novalidate: true }, [
    el('div', { class: 'bike-picker__group' }, [stepRow, chipsWrap, brandPanel]),
    el('div', { class: 'bike-picker__group' }, [
      el('p', { class: 'bike-picker__step' }, '02 — Select model & year'),
      el('div', { class: 'bike-picker__selects' }, [modelField, yearField]),
    ]),
    el('div', { class: 'bike-picker__actions' }, [submitBtn]),
  ]);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const selection = getSelection();
    if (!selection.make) {
      setHint('Choose a motorcycle brand first.', true);
      allBrandsBtn.focus();
      return;
    }
    if (!selection.model) {
      setHint('Select a model to check compatibility.', true);
      modelInput.focus();
      return;
    }
    clearError();
    closeModelPanel({ restore: true, commit: false });
    onSubmit(selection);
  });

  form.addEventListener('focusin', (event) => {
    if (!modelCombo.contains(event.target)) closeModelPanel({ restore: true, commit: false });
  });

  renderControls();

  const picker = {
    element: el('div', { class: 'bike-picker-wrap' }, [form, imageFig]),
    figure: imageFig,
    form,
    onChange: null,
    getSelection,
    setMake,
  };
  return picker;
}
