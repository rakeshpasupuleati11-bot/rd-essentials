// About (/about): verified company and catalogue facts only.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, sectionHead } from '../components/ui.js';
import { CONTACT, FAMILY_FEATURES } from '../data/content.js';
import { listCategories } from '../data/index.js';
import { pageHero } from './shared.js';

const FAMILY_ORDER = ['flashx', 'fuelx-powertronic', 'dp-brake-pads', 'the-switch', 'the-harness', 'idle-control-valve'];
const FAMILY_LINKS = {
  flashx: '/shop/flashx',
  'fuelx-powertronic': '/shop/fuelx-powertronic',
  'dp-brake-pads': '/shop/dp-brake-pads',
  'the-switch': '/shop/the-switch',
  'the-harness': '/shop/the-harness',
  'idle-control-valve': '/shop/idle-control-valve',
};
const FAMILY_ICONS = {
  flashx: 'bolt',
  'fuelx-powertronic': 'gauge',
  'dp-brake-pads': 'shield',
  'the-switch': 'grid',
  'the-harness': 'plug',
  'idle-control-valve': 'sliders',
};

export function renderAbout() {
  const hero = pageHero({
    label: 'About Us',
    title: ['Built for the ', el('span', { class: 'accent' }, 'Ride.')],
    text: 'RD Essentials is the online store of Race Dynamics India Pvt Ltd, Bengaluru — performance upgrades, control components and official merchandise for motorcycles.',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'About Us' }],
    watermark: 'ABOUT',
  });

  const categories = listCategories().filter((c) => c.slug !== 'merchandise');
  const families = FAMILY_ORDER.map((slug) => ({ slug, cat: categories.find((c) => c.slug === slug) })).filter((f) => f.cat);

  const intro = el('section', { class: 'section section--cream about-intro' }, el('div', { class: 'container about-intro__grid' }, [
    el('div', { class: 'about-intro__copy', 'data-reveal': 'true' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Who We Are']),
      el('h2', { class: 'section-title' }, ['Engineering for ', el('span', { class: 'accent' }, 'Every Ride.')]),
      el('p', {}, 'Race Dynamics India Pvt Ltd is based in Koramangala, Bengaluru. Through RD Essentials we offer products built around real riding needs — from plug-and-play electronics to brake pads, control components and riding merchandise.'),
      el('p', {}, ['Our catalogue spans ', el('strong', {}, `${families.length} product families`), ' with ', el('strong', {}, `${categories.reduce((n, c) => n + c.count, 0)} products`), ', each listed with its own specifications, warranty information and motorcycle fitment data.']),
      el('div', { class: 'about-intro__actions' }, [
        button('Explore Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
        button('Find My Bike', { href: '/find-my-bike', variant: 'outline', iconName: 'bike', iconRight: false }),
      ]),
    ]),
    el('figure', { class: 'about-intro__media', 'data-reveal': 'true' }, [
      el('img', { src: '/assets/images/hero/built-performance.jpg', alt: 'RD Essentials performance products', width: '912', height: '941', loading: 'lazy', decoding: 'async' }),
    ]),
  ]));

  const familiesSection = el('section', { class: 'section section--dark theme-dark about-families' }, [
    el('span', { class: 'watermark watermark--dark', 'aria-hidden': 'true' }, 'RD'),
    el('div', { class: 'container relative z-1' }, [
      sectionHead({
        label: 'What We Build',
        title: ['Product ', el('span', { class: 'accent' }, 'Families.')],
        text: 'Every RD Essentials family is made for a specific job on your motorcycle.',
        light: true,
      }),
      el('div', { class: 'about-families__grid', 'data-reveal-group': 'true' }, families.map(({ slug, cat }) => el('a', { class: 'about-family', href: FAMILY_LINKS[slug] || `/shop/${slug}` }, [
        el('div', { class: 'about-family__top' }, [
          el('span', { class: 'about-family__icon' }, icon(FAMILY_ICONS[slug] || 'package', { size: 22 })),
          el('span', { class: 'about-family__count' }, `${cat.count} product${cat.count === 1 ? '' : 's'}`),
        ]),
        el('h3', { class: 'about-family__title' }, cat.label),
        el('ul', { class: 'about-family__features' }, (FAMILY_FEATURES[slug] || []).slice(0, 3).map((f) => el('li', {}, f.title))),
        el('span', { class: 'about-family__cta' }, ['View Products', icon('arrowRight', { size: 16 })]),
      ]))),
    ]),
  ]);

  const values = el('section', { class: 'section section--paper about-values' }, el('div', { class: 'container' }, [
    sectionHead({
      label: 'How We Support You',
      title: ['Beyond the ', el('span', { class: 'accent' }, 'Box.')],
    }),
    el('div', { class: 'about-values__grid' }, [
      { icon: 'bike', title: 'Find My Bike', text: 'Check compatibility for your motorcycle make, model and year before you buy.', href: '/find-my-bike', cta: 'Check Fitment' },
      { icon: 'sliders', title: 'Configure Your Ride', text: 'Build a compatible setup across product families for your bike in one place.', href: '/configure', cta: 'Open Configurator' },
      { icon: 'tool', title: 'Doorstep Installation', text: 'Installation support available in Bengaluru, Monday to Saturday. Charges apply.', href: '/installation', cta: 'Book Installation' },
      { icon: 'shield', title: 'Warranty Registration', text: 'Register your FlashX for 2 years additional warranty and review warranty by product.', href: '/warranty', cta: 'Register Warranty' },
    ].map((v) => el('a', { class: 'about-value', href: v.href }, [
      el('span', { class: 'about-value__icon' }, icon(v.icon, { size: 22 })),
      el('h3', {}, v.title),
      el('p', {}, v.text),
      el('span', { class: 'about-value__cta' }, [v.cta, icon('arrowRight', { size: 16 })]),
    ]))),
  ]));

  const contact = el('section', { class: 'section section--cream about-contact' }, el('div', { class: 'container about-contact__card' }, [
    el('div', {}, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Visit or Reach Us']),
      el('h2', { class: 'section-title' }, ['Race Dynamics ', el('span', { class: 'accent' }, 'India Pvt Ltd.')]),
      el('address', { class: 'about-contact__address' }, CONTACT.addressLines.map((line, i) => (i === 0 ? el('strong', {}, line) : el('span', {}, line)))),
    ]),
    el('div', { class: 'about-contact__methods' }, [
      el('a', { class: 'about-contact__method', href: `mailto:${CONTACT.email}` }, [icon('mail', { size: 18 }), el('span', {}, [el('small', {}, 'Email'), el('strong', {}, CONTACT.email)])]),
      el('a', { class: 'about-contact__method', href: `tel:${CONTACT.phones[0].replace(/\s/g, '')}` }, [icon('phone', { size: 18 }), el('span', {}, [el('small', {}, 'Phone'), el('strong', {}, CONTACT.phones[0])])]),
      // el() does not flatten nested arrays: children below is one flat array.
      ...CONTACT.phones.slice(1).map((p) => el('a', { class: 'about-contact__method', href: `tel:${p.replace(/\s/g, '')}` }, [icon('phone', { size: 18 }), el('span', {}, [el('small', {}, 'Phone'), el('strong', {}, p)])])),
      el('div', { class: 'about-contact__actions' }, [
        button('Contact Us', { href: '/contact', variant: 'primary', iconName: 'arrowRight' }),
        button('Support Centre', { href: '/support', variant: 'outline', iconName: 'arrowRight' }),
      ]),
    ]),
  ]));

  return {
    element: el('div', { class: 'about-view' }, [hero, intro, familiesSection, values, contact]),
    title: 'About Us',
  };
}
