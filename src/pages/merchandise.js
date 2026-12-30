// Official Merchandise (/merchandise): hero + policy note + full merch grid.
import { CLIENT_IMAGES } from '../data/clientImages.js';
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { breadcrumbs, button, demoNote } from '../components/ui.js';
import { listMerchandise } from '../data/index.js';
import { productGrid } from './shared.js';

export function renderMerchandise() {
  const merch = listMerchandise();
  const hero = el('section', { class: 'merch-final' }, [
    el('div', { class: 'container merch-final__grid' }, [
      el('div', { class: 'merch-final__copy' }, [
        breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Merchandise' }]),
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Official Merchandise']),
        el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['Ride in ', el('span', { class: 'accent' }, 'Your Style.')]),
        el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, 'Motorsport-inspired everyday essentials. Official RD Essentials and Race Dynamics apparel and accessories, made for everyday riding.'),
        el('div', { class: 'merch-hero__actions' }, [
          button('Shop Merchandise', { href: '#merch-grid', variant: 'primary', size: 'lg', iconName: 'arrowRight' }),
          button('Explore Upgrades', { href: '/shop', variant: 'outline', size: 'lg', iconName: 'bolt', iconRight: false }),
        ]),
        el('p', { class: 'merch-hero__note' }, [icon('info', { size: 16 }), el('span', {}, 'Please note: no exchange and no refund on merch.')]),
      ]),
      el('figure', { class: 'merch-final__media', 'data-reveal': 'true' }, [
        el('img', { src: CLIENT_IMAGES.apparel, alt: 'RD Essentials T-shirts', decoding: 'async' }),
        el('img', { src: CLIENT_IMAGES.merchandise, alt: 'Race Dynamics cap and face covering', decoding: 'async' }),
      ]),
    ]),
  ]);

  const gridSection = el('section', { class: 'section section--cream merch-page', id: 'merch-grid' }, el('div', { class: 'container' }, [
    el('div', { class: 'merch-page__head' }, [
      el('div', {}, [
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'The Collection']),
        el('h2', { class: 'section-title' }, ['Official ', el('span', { class: 'accent' }, 'RD Merch.')]),
      ]),
      el('p', { class: 'merch-page__policy' }, [icon('info', { size: 16 }), el('span', {}, 'No exchange and no refund on merch.')]),
    ]),
    productGrid(merch),
    el('div', { class: 'merch-page__foot' }, demoNote('Demo prototype â€” merchandise orders are simulated in this browser only. No exchange and no refund on merch.')),
  ]));

  return { element: el('div', { class: 'merch-view' }, [hero, gridSection]), title: 'Merchandise' };
}
