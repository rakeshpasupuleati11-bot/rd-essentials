import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { toast } from './ui.js';
import {
  getBikeSelection,
  clearBikeSelection,
  getGarageBikes,
  activateGarageBike,
  removeGarageBike,
  subscribe,
} from '../state/store.js';
import { getMake, getYearOptions } from '../data/index.js';
import { withBase, stripBase } from '../utils/base.js';

function navigate(path) {
  const event = new CustomEvent('rd:navigate', { detail: { path }, cancelable: true });
  if (window.dispatchEvent(event)) window.location.assign(withBase(path));
}

function bikeLabel(sel) {
  if (!sel) return '';
  const make = getMake(sel.make);
  return sel.label || [make ? make.label : sel.makeLabel || sel.make, sel.model].filter(Boolean).join(' ');
}

function yearLabel(sel) {
  if (!sel) return '';
  if (sel.year && sel.year !== 'any') {
    return typeof sel.year === 'object'
      ? `${sel.year.min} – ${sel.year.max}`
      : String(sel.year).replace('-', ' – ');
  }
  let hasVerifiedYears = false;
  if (sel.make && sel.model) {
    try {
      hasVerifiedYears = getYearOptions(sel.make, sel.model).length > 1;
    } catch {
      hasVerifiedYears = false;
    }
  }
  return hasVerifiedYears ? 'Any listed year' : 'Model-year compatibility not verified.';
}

function sameBike(a, b) {
  return Boolean(a && b && a.make === b.make && a.model === b.model && String(a.year || 'any') === String(b.year || 'any'));
}

export function garageHref(sel) {
  if (!sel || !sel.make || !sel.model) return '/find-my-bike';
  const params = new URLSearchParams({ make: sel.make, model: sel.model });
  if (sel.year && sel.year !== 'any') params.set('year', String(sel.year));
  return `/find-my-bike?${params.toString()}`;
}

export function createGarage() {
  const labelNode = el('span', { class: 'garage-toggle__label' }, 'My Garage');
  const dot = el('span', { class: 'garage-toggle__dot', 'aria-hidden': 'true' });
  const toggle = el('button', {
    type: 'button',
    class: 'garage-toggle',
    'aria-label': 'My Garage',
    'aria-expanded': 'false',
    'aria-controls': 'garage-pop',
  }, [icon('bike', { size: 20 }), labelNode, dot]);

  const popBody = el('div', { class: 'garage-pop__body' });
  const closeBtn = el('button', { type: 'button', class: 'garage-pop__close', 'aria-label': 'Close My Garage' }, icon('close', { size: 16 }));
  const pop = el('div', { class: 'garage-pop', id: 'garage-pop', role: 'dialog', 'aria-label': 'My Garage', hidden: true }, [
    el('div', { class: 'garage-pop__head' }, [
      el('p', { class: 'garage-pop__eyebrow' }, 'My Garage'),
      closeBtn,
    ]),
    popBody,
    el('p', { class: 'garage-pop__note' }, 'Saved in this browser only. Saved bikes are not activated automatically.'),
  ]);

  const wrap = el('div', { class: 'garage-wrap' }, [toggle, pop]);
  const drawerBlock = el('div', { class: 'drawer-garage' });

  function open() {
    pop.hidden = false;
    wrap.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
  }
  function close() {
    pop.hidden = true;
    wrap.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', () => {
    if (pop.hidden) open();
    else close();
  });
  closeBtn.addEventListener('click', () => {
    close();
    toggle.focus();
  });

  function savedBikeRows(active, compact = false) {
    const saved = getGarageBikes();
    if (!saved.length) return [];
    const rows = saved.map((bike) => {
      const activeRow = sameBike(active, bike);
      const useBtn = el('button', {
        type: 'button',
        class: `garage-saved__use${activeRow ? ' is-active' : ''}`,
        'aria-pressed': String(activeRow),
        'aria-label': activeRow ? `${bikeLabel(bike)} is active` : `Select ${bikeLabel(bike)} from My Garage`,
        disabled: activeRow,
      }, activeRow ? [icon('check', { size: 14 }), el('span', {}, 'Active')] : ['Select']);
      useBtn.addEventListener('click', () => {
        activateGarageBike(bike);
        toast(`${bikeLabel(bike)} selected from My Garage`);
        close();
        const routePath = stripBase(window.location.pathname);
        if (routePath === '/') {
          navigate('/find-my-bike');
        } else if (routePath.startsWith('/find-my-bike')) {
          window.history.replaceState({}, '', withBase('/find-my-bike'));
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      });
      const removeBtn = el('button', {
        type: 'button',
        class: 'garage-saved__remove',
        'aria-label': `Remove ${bikeLabel(bike)} from My Garage`,
        title: 'Remove saved bike',
      }, icon('trash', { size: 14 }));
      removeBtn.addEventListener('click', () => {
        removeGarageBike(bike);
        toast('Motorcycle removed from My Garage');
      });
      return el('li', { class: `garage-saved__item${activeRow ? ' is-active' : ''}` }, [
        el('span', { class: 'garage-saved__copy' }, [
          el('strong', {}, bikeLabel(bike)),
          el('span', {}, yearLabel(bike)),
        ]),
        el('span', { class: 'garage-saved__actions' }, [useBtn, removeBtn]),
      ]);
    });
    if (compact) return rows;
    return [
      el('div', { class: 'garage-saved' }, [
        el('p', { class: 'garage-saved__title' }, saved.length === 1 ? 'Saved Motorcycle' : 'Saved Motorcycles'),
        el('ul', { class: 'garage-saved__list' }, rows),
      ]),
    ];
  }

  function renderPopup(active) {
    const saved = getGarageBikes();
    if (!active) {
      const empty = el('div', { class: 'garage-pop__empty' }, [
        el('strong', {}, 'No active motorcycle'),
        el('p', {}, saved.length
          ? 'Choose a saved motorcycle below to activate it, or add another bike.'
          : 'Find products for your bike, then choose Save to My Garage to keep it here for later.'),
        el('a', { class: 'btn btn--primary btn--sm btn--block', href: '/find-my-bike' }, [icon('bike', { size: 15 }), el('span', {}, 'Find Products for Your Bike')]),
      ]);
      const rows = savedBikeRows(null);
      popBody.replaceChildren(empty, ...rows);
      return;
    }
    const removeBtn = el('button', { type: 'button', class: 'btn btn--outline btn--sm garage-pop__remove' }, [icon('trash', { size: 15 }), el('span', {}, 'Remove')]);
    removeBtn.addEventListener('click', () => {
      if (getGarageBikes().some((b) => sameBike(b, active))) removeGarageBike(active);
      else clearBikeSelection();
      toast('Motorcycle removed from My Garage');
      close();
      if (stripBase(window.location.pathname).startsWith('/find-my-bike')) navigate('/find-my-bike');
    });
    const clearBtn = el('button', { type: 'button', class: 'btn btn--ghost btn--sm garage-pop__clear' }, [icon('close', { size: 14 }), el('span', {}, 'Clear Active Selection')]);
    clearBtn.addEventListener('click', () => {
      clearBikeSelection();
      toast('Active motorcycle cleared');
      close();
    });
    const viewLink = el('a', { class: 'btn btn--primary btn--sm btn--block', href: garageHref(active) }, [icon('shield', { size: 15 }), el('span', {}, 'View Compatible Products')]);
    const changeLink = el('a', { class: 'btn btn--outline btn--sm', href: '/find-my-bike' }, [icon('refresh', { size: 15 }), el('span', {}, 'Change Bike')]);
    viewLink.addEventListener('click', close);
    changeLink.addEventListener('click', close);
    popBody.replaceChildren(
      el('div', { class: 'garage-pop__bike' }, [
        el('span', { class: 'garage-pop__mark', 'aria-hidden': 'true' }, icon('bike', { size: 20 })),
        el('span', { class: 'garage-pop__bike-copy' }, [
          el('strong', {}, bikeLabel(active)),
          el('span', {}, yearLabel(active)),
        ]),
      ]),
      viewLink,
      el('div', { class: 'garage-pop__actions' }, [changeLink, removeBtn]),
      el('div', { class: 'garage-pop__actions' }, [clearBtn]),
      ...savedBikeRows(active),
    );
  }

  function renderDrawer(active) {
    const saved = getGarageBikes();
    const rows = savedBikeRows(active, true);
    if (!active) {
      drawerBlock.replaceChildren(
        el('p', { class: 'drawer-garage__title' }, 'My Garage'),
        el('p', { class: 'drawer-garage__empty' }, saved.length ? 'No active motorcycle. Select a saved bike below.' : 'No motorcycle saved yet.'),
        ...(rows.length ? [el('ul', { class: 'garage-saved__list' }, rows)] : []),
        el('a', { class: 'drawer-garage__link', href: '/find-my-bike' }, ['Find Products for Your Bike', icon('arrowRight', { size: 15 })]),
      );
      return;
    }
    const removeBtn = el('button', { type: 'button', class: 'drawer-garage__remove' }, [icon('trash', { size: 14 }), el('span', {}, 'Remove')]);
    removeBtn.addEventListener('click', () => {
      if (getGarageBikes().some((b) => sameBike(b, active))) removeGarageBike(active);
      else clearBikeSelection();
      toast('Motorcycle removed from My Garage');
    });
    drawerBlock.replaceChildren(
      el('p', { class: 'drawer-garage__title' }, 'My Garage'),
      el('p', { class: 'drawer-garage__bike' }, bikeLabel(active)),
      el('p', { class: 'drawer-garage__meta' }, yearLabel(active)),
      el('div', { class: 'drawer-garage__actions' }, [
        el('a', { class: 'drawer-garage__link', href: garageHref(active) }, ['View Compatible', icon('arrowRight', { size: 15 })]),
        el('a', { class: 'drawer-garage__link', href: '/find-my-bike' }, ['Change Bike', icon('arrowRight', { size: 15 })]),
        removeBtn,
      ]),
      ...(rows.length ? [el('ul', { class: 'garage-saved__list' }, rows)] : []),
    );
  }

  function sync() {
    const active = getBikeSelection();
    const saved = getGarageBikes();
    const label = bikeLabel(active);
    labelNode.textContent = active ? active.model : 'My Garage';
    dot.classList.toggle('is-on', Boolean(active));
    toggle.classList.toggle('has-bike', Boolean(active));
    toggle.classList.toggle('has-saved', !active && saved.length > 0);
    toggle.setAttribute('aria-label', active
      ? `My Garage: ${label} active`
      : saved.length
        ? `My Garage: ${saved.length} saved motorcycle${saved.length === 1 ? '' : 's'}, none active`
        : 'My Garage, no motorcycle saved');
    toggle.title = active ? `My Garage: ${label} (${yearLabel(active)})` : saved.length ? `My Garage — ${saved.length} saved` : 'My Garage';
    renderPopup(active);
    renderDrawer(active);
  }

  subscribe((type) => {
    if (type === 'bike' || type === 'garage') sync();
  });
  sync();

  function handleDocClick(event) {
    if (!pop.hidden && !wrap.contains(event.target)) close();
  }
  document.addEventListener('click', handleDocClick);

  return {
    control: wrap,
    drawer: drawerBlock,
    sync,
    close,
    destroy() {
      document.removeEventListener('click', handleDocClick);
    },
  };
}
