import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { toast } from './ui.js';
import { getBikeSelection, clearBikeSelection, subscribe } from '../state/store.js';
import { getMake, getYearOptions } from '../data/index.js';
import { withBase } from '../utils/base.js';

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
  }, [icon('bike', { size: 18 }), labelNode, dot]);

  const popBody = el('div', { class: 'garage-pop__body' });
  const closeBtn = el('button', { type: 'button', class: 'garage-pop__close', 'aria-label': 'Close My Garage' }, icon('close', { size: 16 }));
  const pop = el('div', { class: 'garage-pop', id: 'garage-pop', role: 'dialog', 'aria-label': 'My Garage', hidden: true }, [
    el('div', { class: 'garage-pop__head' }, [
      el('p', { class: 'garage-pop__eyebrow' }, 'My Garage'),
      closeBtn,
    ]),
    popBody,
    el('p', { class: 'garage-pop__note' }, 'Saved in this browser only.'),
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

  function renderPopup(sel) {
    if (!sel) {
      popBody.replaceChildren(
        el('div', { class: 'garage-pop__empty' }, [
          el('strong', {}, 'No motorcycle saved yet'),
          el('p', {}, 'Choose your bike once and RD Essentials will remember it for fitment checks, shop filters and the configurator.'),
          el('a', { class: 'btn btn--primary btn--sm btn--block', href: '/find-my-bike' }, [icon('bike', { size: 15 }), el('span', {}, 'Set Up My Garage')]),
        ]),
      );
      return;
    }
    const removeBtn = el('button', { type: 'button', class: 'btn btn--outline btn--sm garage-pop__remove' }, [icon('trash', { size: 15 }), el('span', {}, 'Remove')]);
    removeBtn.addEventListener('click', () => {
      clearBikeSelection();
      toast('Motorcycle removed from My Garage');
      close();
      if (window.location.pathname.startsWith('/find-my-bike')) navigate('/find-my-bike');
    });
    const viewLink = el('a', { class: 'btn btn--primary btn--sm btn--block', href: garageHref(sel) }, [icon('shield', { size: 15 }), el('span', {}, 'View Compatible Products')]);
    const changeLink = el('a', { class: 'btn btn--outline btn--sm', href: '/find-my-bike#bike-picker' }, [icon('refresh', { size: 15 }), el('span', {}, 'Change Bike')]);
    viewLink.addEventListener('click', close);
    changeLink.addEventListener('click', close);
    popBody.replaceChildren(
      el('div', { class: 'garage-pop__bike' }, [
        el('span', { class: 'garage-pop__mark', 'aria-hidden': 'true' }, icon('bike', { size: 20 })),
        el('span', { class: 'garage-pop__bike-copy' }, [
          el('strong', {}, bikeLabel(sel)),
          el('span', {}, yearLabel(sel)),
        ]),
      ]),
      viewLink,
      el('div', { class: 'garage-pop__actions' }, [changeLink, removeBtn]),
    );
  }

  function renderDrawer(sel) {
    if (!sel) {
      drawerBlock.replaceChildren(
        el('p', { class: 'drawer-garage__title' }, 'My Garage'),
        el('p', { class: 'drawer-garage__empty' }, 'No motorcycle saved yet.'),
        el('a', { class: 'drawer-garage__link', href: '/find-my-bike' }, ['Set Up My Garage', icon('arrowRight', { size: 15 })]),
      );
      return;
    }
    const removeBtn = el('button', { type: 'button', class: 'drawer-garage__remove' }, [icon('trash', { size: 14 }), el('span', {}, 'Remove')]);
    removeBtn.addEventListener('click', () => {
      clearBikeSelection();
      toast('Motorcycle removed from My Garage');
    });
    drawerBlock.replaceChildren(
      el('p', { class: 'drawer-garage__title' }, 'My Garage'),
      el('p', { class: 'drawer-garage__bike' }, bikeLabel(sel)),
      el('p', { class: 'drawer-garage__meta' }, yearLabel(sel)),
      el('div', { class: 'drawer-garage__actions' }, [
        el('a', { class: 'drawer-garage__link', href: garageHref(sel) }, ['View Compatible', icon('arrowRight', { size: 15 })]),
        el('a', { class: 'drawer-garage__link', href: '/find-my-bike#bike-picker' }, ['Change Bike', icon('arrowRight', { size: 15 })]),
        removeBtn,
      ]),
    );
  }

  function sync() {
    const sel = getBikeSelection();
    const label = bikeLabel(sel);
    labelNode.textContent = sel ? sel.model : 'My Garage';
    dot.classList.toggle('is-on', Boolean(sel));
    toggle.classList.toggle('has-bike', Boolean(sel));
    toggle.setAttribute('aria-label', sel ? `My Garage: ${label}` : 'My Garage, no motorcycle saved');
    toggle.title = sel ? `My Garage: ${label} (${yearLabel(sel)})` : 'My Garage';
    renderPopup(sel);
    renderDrawer(sel);
  }

  subscribe((type) => {
    if (type === 'bike') sync();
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
