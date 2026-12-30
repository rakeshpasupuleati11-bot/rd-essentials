// Find My Bike (/find-my-bike): intelligent product finder + support cards.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { createBikeFinder } from '../components/bike-finder.js';

export function renderFindMyBike() {
  const finder = createBikeFinder('h1');
  const support = el('section', { class: 'section section--paper fmb-support', 'aria-label': 'Fitment and rider support' }, el('div', { class: 'container' }, supportCards()));
  return { element: el('div', { class: 'fmb-view' }, [finder.element, support]), title: 'Find My Bike' };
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
