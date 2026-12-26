// 404 page for unknown routes.
import { el } from '../utils/dom.js';
import { button, breadcrumbs } from '../components/ui.js';
import { pageHero } from './shared.js';

export function renderNotFound({ path = '' } = {}) {
  return {
    element: el('div', { class: 'notfound-view' }, [
      pageHero({
        label: '404',
        title: ['Page ', el('span', { class: 'accent' }, 'not found.')],
        text: 'The page you are looking for does not exist or may have moved.',
        crumbs: [{ label: 'Home', href: '/' }, { label: 'Not Found' }],
        watermark: '404',
      }),
      el('section', { class: 'section section--cream notfound-page' }, el('div', { class: 'container notfound-card' }, [
        el('p', { class: 'notfound-code', 'aria-hidden': 'true' }, ['4', el('span', { class: 'accent' }, '0'), '4']),
        el('h2', { class: 'notfound-title' }, 'This road leads nowhere.'),
        el('p', { class: 'notfound-text' }, `We could not find ${path || 'that page'}. Try one of these instead:`),
        el('div', { class: 'notfound-links' }, [
          button('Back to Home', { href: '/', variant: 'primary', iconName: 'home', iconRight: false }),
          button('Shop All Products', { href: '/shop', variant: 'outline', iconName: 'arrowRight' }),
          button('Find My Bike', { href: '/find-my-bike', variant: 'outline', iconName: 'bike', iconRight: false }),
        ]),
        el('div', { class: 'notfound-crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Page Not Found' }])),
      ])),
    ]),
    title: 'Page Not Found',
  };
}
