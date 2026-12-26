// Small page-level helpers shared by inner pages.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { breadcrumbs, eyebrow, productCard, demoNote } from '../components/ui.js';
import { withBase } from '../utils/base.js';

// Programmatic navigation — main.js listens for rd:navigate and calls router.navigate.
export function go(path) {
  const event = new CustomEvent('rd:navigate', { detail: { path }, cancelable: true });
  if (window.dispatchEvent(event)) window.location.assign(withBase(path));
}

export function navigateEvent(path, { replace = false } = {}) {
  const event = new CustomEvent('rd:navigate', { detail: { path, replace }, cancelable: true });
  if (window.dispatchEvent(event)) window.location.assign(withBase(path));
}

// Dark banner used at the top of inner pages.
export function pageHero({ label = '', title, text = '', crumbs = null, children = null, watermark = '', compact = false, id = '' }) {
  return el('section', { class: `page-hero theme-dark${compact ? ' page-hero--compact' : ''}`, id: id || null }, [
    watermark ? el('span', { class: 'watermark', 'aria-hidden': 'true' }, watermark) : null,
    el('div', { class: 'container relative z-1' }, [
      crumbs ? el('div', { class: 'page-hero__crumbs' }, breadcrumbs(crumbs, { light: true })) : null,
      label ? eyebrow(label, { light: true }) : null,
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, title),
      text ? el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, text) : null,
      children,
    ]),
  ]);
}

// Grid of product cards (2 cols on phones, 3-4 on larger screens).
export function productGrid(products, { badgeFor = null } = {}) {
  const count = products.length;
  const countClass = count === 1 ? ' product-grid--single' : count % 2 === 1 ? ' product-grid--odd' : '';
  return el(
    'div',
    { class: `product-grid${countClass}` },
    products.map((p) => productCard(p, { badge: badgeFor ? badgeFor(p) : null })),
  );
}

export function demoStrip(text) {
  return el('div', { class: 'container page-demo' }, demoNote(text));
}

export function inlineNote(iconName, text) {
  return el('p', { class: 'inline-note' }, [icon(iconName, { size: 16 }), el('span', {}, text)]);
}
