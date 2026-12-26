// Find My Bike (/find-my-bike): select a motorcycle and see compatible RD Essentials products.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, sectionHead, emptyState, breadcrumbs } from '../components/ui.js';
import { createBikePicker } from '../components/bike-picker.js';
import { getFitmentMatches, formatBikeLabel, getMake, getMakes, getModelSummary, getMakeCode, modelMatches } from '../data/index.js';
import { getBikeSelection, setBikeSelection, clearBikeSelection } from '../state/store.js';
import { go, productGrid } from './shared.js';

const SORTS = [
  { value: 'relevance', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A to Z' },
];

function bikeLabelFrom(makeId, model) {
  const make = getMake(makeId);
  if (make && model) return formatBikeLabel(make.label, model);
  return '';
}

function yearText(year) {
  if (!year || year === 'any') return 'Any listed year';
  return String(year).replace('-', ' – ');
}

export function renderFindMyBike({ query = {} } = {}) {
  const makes = getMakes();
  const saved = getBikeSelection() || {};
  const makeId = makes.some((m) => m.id === (query.make || '')) ? query.make : (saved.make || '');
  const makeObj = makeId ? getMake(makeId) : null;
  const model = makeObj && makeObj.models.includes(query.model || '') ? query.model : (makeObj && saved.make === makeId && makeObj.models.includes(saved.model) ? saved.model : '');
  const year = query.year || (saved.year || 'any');
  const hasSelection = Boolean(makeObj && model);
  const bikeLabel = bikeLabelFrom(makeId, model);

  /* ---------- Hero with picker ---------- */
  const picker = createBikePicker({
    initial: { make: makeId, model, year },
    defaultLabel: 'Your Motorcycle',
    submitLabel: 'Find Compatible Products',
    counts: true,
    onSubmit(sel) {
      const params = new URLSearchParams({ make: sel.make, model: sel.model });
      if (sel.year && sel.year !== 'any') params.set('year', sel.year);
      setBikeSelection(sel);
      go(`/find-my-bike?${params.toString()}#results`);
    },
  });

  const hero = el('section', { class: 'page-hero page-hero--picker theme-dark', id: 'bike-picker' }, [
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Find My Bike' }], { light: true })),
      el('div', { class: 'fmb-hero__grid' }, [
        el('div', { class: 'fmb-hero__copy' }, [
          sectionHead({
            heading: 'h1',
            label: 'Find Your Bike',
            light: true,
            title: ['Choose Your Bike. ', el('br'), el('span', { class: 'accent' }, 'Find Compatible Products.')],
            text: 'Pick your motorcycle brand, model and year to see the RD Essentials products listed for your bike. Your selection is saved to My Garage. The Switch and The Harness are universal fits.',
          }),
          picker.element,
        ]),
      ]),
    ]),
  ]);

  /* ---------- Results ---------- */
  let matches = [];
  let summary = null;
  if (hasSelection) {
    const selection = { make: makeId, model, year: year || 'any' };
    matches = getFitmentMatches(selection);
    summary = getModelSummary(makeId, model);
    setBikeSelection(selection);
  }

  const section = el('section', { class: 'section section--cream fmb-results', id: 'results' });

  if (!hasSelection) {
    section.append(
      el('div', { class: 'container' }, [
        el('div', { class: 'fmb-prompt' }, [
          el('span', { class: 'fmb-prompt__icon' }, icon('bike', { size: 30 })),
          el('h2', { class: 'section-title' }, ['Select your bike ', el('span', { class: 'accent' }, 'to begin.')]),
          el('p', { class: 'section-text' }, 'Choose a brand, model and year above — your selection is saved to My Garage and reused across product fitment checks, shop filters and the configurator.'),
          el('div', { class: 'fmb-prompt__actions' }, [
            button('Browse All Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
            button('Configure Your Ride', { href: '/configure', variant: 'outline', iconName: 'sliders', iconRight: false }),
          ]),
        ]),
        supportCards(),
      ]),
    );
    return { element: el('div', { class: 'fmb-view' }, [hero, section]), title: 'Find My Bike' };
  }

  const sorted = (list, sort) => {
    const arr = list.slice();
    if (sort === 'price-asc') arr.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') arr.sort((a, b) => b.price - a.price);
    else if (sort === 'name') arr.sort((a, b) => a.title.localeCompare(b.title));
    return arr;
  };

  const gridWrap = el('div', { class: 'fmb-grid' });
  const countEl = el('p', { class: 'fmb-count', 'aria-live': 'polite' });
  const sortSelect = el('select', { id: 'fmb-sort', 'aria-label': 'Sort compatible products' }, SORTS.map((s) => el('option', { value: s.value }, s.label)));

  function shopHref() {
    const params = new URLSearchParams({ make: makeId, model });
    if (year && year !== 'any') params.set('year', year);
    return `/shop?${params.toString()}`;
  }

  function renderGrid() {
    const list = sorted(matches, sortSelect.value);
    countEl.textContent = `${list.length} product${list.length === 1 ? '' : 's'} compatible with your ${bikeLabel}`;
    if (!list.length) {
      const hasYearFilter = Boolean(year && year !== 'any');
      const action = hasYearFilter
        ? button('View All Listed Years', {
            variant: 'primary',
            iconName: 'refresh',
            iconRight: false,
            onClick: () => {
              const params = new URLSearchParams({ make: makeId, model });
              setBikeSelection({ make: makeId, model, year: 'any' });
              go(`/find-my-bike?${params.toString()}#results`);
            },
          })
        : button('Contact Support', { href: '/contact', variant: 'primary', iconName: 'headset', iconRight: false });
      gridWrap.replaceChildren(emptyState({
        iconName: 'search',
        title: `No products listed for ${bikeLabel}${hasYearFilter ? ` (${yearText(year)})` : ''}`,
        text: hasYearFilter
          ? 'This product list does not cover the selected model year. View all listed years to see what is listed for your bike, or contact support for fitment help.'
          : 'Try a different model or contact the RD Essentials support team for fitment help.',
        action,
      }));
      return;
    }
    gridWrap.replaceChildren(productGrid(list, {
      badgeFor: (p) => (p.universal ? 'Universal Fit' : 'Model-Specific Fit'),
    }));
  }
  sortSelect.addEventListener('change', renderGrid);
  renderGrid();

  const verifiedYears = summary ? summary.yearOptions.slice(1).map((o) => o.label) : [];
  const yearNote = year && year !== 'any'
    ? yearText(year)
    : (verifiedYears.length ? 'Any listed year' : 'Model-year compatibility not verified.');
  const yearMeta = verifiedYears.length
    ? `Verified catalogue years: ${verifiedYears.join(', ')}`
    : 'Model-year compatibility not verified.';
  // Show the verified catalogue range only when the rider has not picked a specific year yet
  // (the meta row already displays the selected range, so this avoids duplicating it).
  const showVerifiedYearsMeta = verifiedYears.length > 0 && (!year || year === 'any');
  const specificCount = matches.filter((p) => !p.universal).length;
  const universalCount = matches.length - specificCount;
  const make = makeObj;

  const changeBtn = button('Change Bike', { variant: 'light', size: 'sm', iconName: 'refresh', iconRight: false });
  changeBtn.addEventListener('click', () => {
    const target = document.getElementById('bike-picker');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    picker.setMake(makeId);
  });

  const shopBtn = button('Shop Compatible', { href: shopHref(), variant: 'outline-light', size: 'sm', iconName: 'cart', iconRight: false });
  const removeBtn = button('Remove from Garage', { variant: 'outline-light', size: 'sm', iconName: 'trash', iconRight: false });
  removeBtn.addEventListener('click', () => {
    clearBikeSelection();
    go('/find-my-bike');
  });

  section.append(
    el('div', { class: 'container' }, [
      el('div', { class: 'fmb-banner theme-dark' }, [
        el('div', { class: 'fmb-banner__main' }, [
          el('span', { class: 'fmb-banner__mark', 'aria-hidden': 'true' }, icon('bike', { size: 20 })),
          el('div', { class: 'fmb-banner__copy' }, [
            el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'My Garage']),
            el('h2', { class: 'fmb-banner__title' }, bikeLabel),
            el('p', { class: 'fmb-banner__meta' }, [
              icon('calendar', { size: 15 }),
              el('span', {}, yearNote),
            ]),
            el('p', { class: 'fmb-banner__submeta' }, [
              icon('info', { size: 14 }),
              showVerifiedYearsMeta ? el('span', {}, yearMeta) : null,
              el('span', {}, `${showVerifiedYearsMeta ? ' · ' : ''}${specificCount} model-specific · ${universalCount} universal fit${universalCount === 1 ? '' : 's'}`),
              make
                ? el('span', {}, make.image && !make.imageUnavailable
                  ? (make.representative && modelMatches(make.representative, model)
                    ? ` · Model image: ${make.representative}`
                    : ' · Exact model image not available · representative image shown')
                  : ' · Model preview pending · neutral placeholder shown above')
                : null,
            ]),
          ]),
        ]),
        el('div', { class: 'fmb-banner__actions' }, [changeBtn, shopBtn, removeBtn]),
      ]),
      el('div', { class: 'fmb-toolbar' }, [
        countEl,
        el('div', { class: 'fmb-toolbar__sort' }, [el('label', { for: 'fmb-sort' }, 'Sort by'), sortSelect]),
      ]),
      gridWrap,
      el('p', { class: 'fmb-disclaimer' }, [icon('info', { size: 15 }), el('span', {}, 'Fitment is based on the RD Essentials catalogue fitment list. "Universal Fit" products work across motorcycles without model-specific fitment. Product counts reflect the current catalogue.')]),
    ]),
  );

  return { element: el('div', { class: 'fmb-view' }, [hero, section, el('div', { class: 'section section--paper fmb-support' }, el('div', { class: 'container' }, supportCards()))]), title: 'Find My Bike' };
}

function supportCards() {
  const cards = [
    { icon: 'tool', title: 'Installation Support', text: 'Written installation steps for every product family, plus doorstep installation in Bengaluru.', href: '/support#install', cta: 'Installation Guides' },
    { icon: 'shield', title: 'Warranty Registration', text: 'Register your FlashX to add 2 years to its 3-year warranty, and review other family warranties.', href: '/warranty', cta: 'Register Warranty' },
    { icon: 'headset', title: 'Still Not Sure?', text: 'Talk to the RD Essentials team about fitment for your exact motorcycle model and year.', href: '/contact', cta: 'Contact Us' },
  ];
  return el('div', { class: 'support-cards' }, cards.map((c) => el('a', { class: 'support-card', href: c.href }, [
    el('span', { class: 'support-card__icon' }, icon(c.icon, { size: 22 })),
    el('h3', {}, c.title),
    el('p', {}, c.text),
    el('span', { class: 'support-card__cta' }, [c.cta, icon('arrowRight', { size: 15 })]),
  ])));
}
