// Approved dark footer: brand, Shop / Products / Support / Company columns, real contact details,
// warranty prompt and bottom bar with red slash marks.
import { el } from '../utils/dom.js';
import { icon } from './icons.js';
import { dividerSlash, toast, button } from './ui.js';
import { CONTACT } from '../data/content.js';
import { subscribeNewsletter } from '../state/store.js';

const SOCIALS = [
  { name: 'Instagram', iconName: 'instagram', href: 'https://www.instagram.com/racedynamicsindia/' },
  { name: 'YouTube', iconName: 'youtube', href: 'https://www.youtube.com/@RaceDynamicsIndia' },
  { name: 'Facebook', iconName: 'facebook', href: 'https://www.facebook.com/RaceDynamicsIndia' },
  { name: 'WhatsApp', iconName: 'whatsapp' },
];

let footerColSeq = 0;

function colHeader(title, panelId) {
  return el('h3', {}, el('button', { type: 'button', class: 'footer-col__toggle', 'aria-expanded': 'true', 'aria-controls': panelId }, [
    el('span', {}, title),
    icon('chevronDown', { size: 16, cls: 'footer-col__chev' }),
  ]));
}

function linkCol(title, links) {
  const panelId = `footer-col-${++footerColSeq}`;
  return el('div', { class: 'footer-col' }, [
    colHeader(title, panelId),
    el('ul', { id: panelId }, links.map((l) => el('li', {}, el('a', { href: l.href }, l.label)))),
  ]);
}

export function createSiteFooter() {
  const waNumber = (CONTACT.phones[0] || '').replace(/[^0-9]/g, '');
  const socials = el(
    'div',
    { class: 'footer-socials' },
    SOCIALS.map((s) => {
      if (s.name === 'WhatsApp' && waNumber) {
        return el('a', { href: `https://wa.me/${waNumber}`, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Chat with RD Essentials on WhatsApp', title: 'WhatsApp' }, icon(s.iconName, { size: 18 }));
      }
      return el('a', { href: s.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `RD Essentials on ${s.name}`, title: s.name }, icon(s.iconName, { size: 18 }));
    }),
  );

  // Newsletter signup — demo only, saved in localStorage, no emails are sent.
  const newsletterMsg = el('p', { class: 'footer-newsletter__msg', id: 'footer-newsletter-msg', role: 'status', 'aria-live': 'polite' });
  const newsletterInput = el('input', { type: 'email', id: 'footer-newsletter-email', class: 'footer-newsletter__input', placeholder: 'Your email address', autocomplete: 'email', 'aria-label': 'Email address for newsletter', 'aria-describedby': 'footer-newsletter-msg' });
  const newsletterForm = el('form', { class: 'footer-newsletter', novalidate: true }, [
    el('div', { class: 'footer-newsletter__copy' }, [
      el('strong', {}, 'Stay in the loop'),
      el('span', {}, 'Product drops, fitment updates and riding notes — occasional emails only.'),
    ]),
    el('div', { class: 'footer-newsletter__field' }, [
      newsletterInput,
      button('Subscribe', { type: 'submit', variant: 'primary', size: 'sm', attrs: { class: 'btn btn--primary btn--sm footer-newsletter__btn' } }),
    ]),
    el('div', { class: 'footer-newsletter__meta' }, [
      newsletterMsg,
      el('p', { class: 'footer-newsletter__note' }, 'Demo signup — stored in this browser only; no emails are sent.'),
    ]),
  ]);
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = subscribeNewsletter(newsletterInput.value);
    if (!res.ok) {
      newsletterInput.setAttribute('aria-invalid', 'true');
      newsletterMsg.textContent = res.error;
      newsletterMsg.className = 'footer-newsletter__msg is-error';
      return;
    }
    newsletterInput.removeAttribute('aria-invalid');
    newsletterInput.value = '';
    newsletterMsg.textContent = "You're on the list (demo) — no emails will be sent.";
    newsletterMsg.className = 'footer-newsletter__msg is-ok';
    toast('Newsletter signup saved (demo)');
  });

  const brand = el('div', { class: 'footer-brand' }, [
    el('a', { href: '/', 'aria-label': 'RD Essentials — home' }, el('img', { src: '/assets/images/brand/rd-logo-white.png', alt: 'RD Essentials', width: '140', height: '57', decoding: 'async' })),
    el('p', {}, 'Performance essentials for modern riders — engineered for performance, safety and control.'),
    socials,
    el('div', { class: 'footer-warranty' }, [
      el('strong', {}, 'Registered your FlashX?'),
      el('p', {}, 'Get 2 additional years of warranty by registering your FlashX purchase.'),
      el('a', { href: '/warranty' }, ['Register warranty', icon('arrowRight', { size: 14 })]),
    ]),
  ]);

  const cols = el('div', { class: 'footer-cols' }, [
    linkCol('Shop', [
      { label: 'All Products', href: '/shop' },
      { label: 'New Arrivals', href: '/shop?sort=newest' },
      { label: 'Best Sellers', href: '/shop?sort=featured' },
      { label: 'Merchandise', href: '/merchandise' },
    ]),
    linkCol('Products', [
      { label: 'FlashX', href: '/shop/flashx' },
      { label: 'DP Brake Pads', href: '/shop/dp-brake-pads' },
      { label: 'The Switch', href: '/product/the-switch' },
      { label: 'The Harness', href: '/product/the-harness' },
      { label: 'Idle Control Valve', href: '/shop/idle-control-valve' },
      { label: 'FuelX & PowerTRONIC', href: '/shop/fuelx-powertronic' },
    ]),
    linkCol('Support', [
      { label: 'FAQs', href: '/faq' },
      { label: 'Doorstep Installation', href: '/installation' },
      { label: 'Installation Guides', href: '/support#install' },
      { label: 'Warranty Registration', href: '/warranty' },
      { label: 'Shipping & Returns', href: '/policies/shipping' },
      { label: 'Returns & Refunds', href: '/policies/returns' },
    ]),
    linkCol('Company', [
      { label: 'About Us', href: '/about' },
      { label: 'Blogs', href: '/blog' },
      { label: 'Contact Us', href: '/contact' },
      { label: 'Privacy Policy', href: '/policies/privacy' },
      { label: 'Terms & Conditions', href: '/policies/terms' },
    ]),
  ]);

  const contact = el('div', { class: 'footer-col footer-col--contact' }, [
    colHeader('Contact', 'footer-col-contact'),
    el('ul', { class: 'footer-contact', id: 'footer-col-contact' }, [
      el('li', {}, [icon('mail', { size: 16 }), el('a', { href: `mailto:${CONTACT.email}` }, CONTACT.email)]),
      ...CONTACT.phones.map((phone) => el('li', {}, [icon('phone', { size: 16 }), el('a', { href: `tel:${phone.replace(/\s+/g, '')}` }, phone)])),
      el('li', {}, [icon('mapPin', { size: 16 }), el('span', {}, CONTACT.addressLines.map(line => line.replace(/,+$/, '')).join(', '))]),
      el('li', {}, [icon('clock', { size: 16 }), el('span', {}, 'Mon–Sat, 10 AM – 6 PM')]),
    ]),
  ]);

  // Mobile: three compact boxes (Shop / Support / Company) with shared expandable panel.
  const mobileGroups = [
    { id: 'shop', label: 'Shop', cols: [cols.children[0], cols.children[1]] },
    { id: 'support', label: 'Support', cols: [cols.children[2]], contact: true },
    { id: 'company', label: 'Company', cols: [cols.children[3]] },
  ];
  const mobilePanel = el('div', { class: 'footer-mnav__panel', id: 'footer-mnav-panel', hidden: true });
  const mobileButtons = mobileGroups.map((group) => el('button', {
    type: 'button',
    class: 'footer-mnav__btn',
    'aria-expanded': 'false',
    'aria-controls': 'footer-mnav-panel',
    dataset: { group: group.id },
  }, group.label));
  const mobileNav = el('nav', { class: 'footer-mnav', 'aria-label': 'Footer navigation' }, [
    el('div', { class: 'footer-mnav__tabs' }, mobileButtons),
    mobilePanel,
  ]);
  let openGroupId = '';
  function renderMobileGroup(group) {
    const list = el('ul', { class: 'footer-mnav__list' });
    group.cols.forEach((col) => {
      col.querySelectorAll('a').forEach((a) => list.append(el('li', {}, a.cloneNode(true))));
    });
    if (group.contact) {
      contact.querySelectorAll('.footer-contact li').forEach((li) => list.append(li.cloneNode(true)));
    }
    mobilePanel.replaceChildren(list);
  }
  mobileNav.addEventListener('click', (event) => {
    const btn = event.target.closest('.footer-mnav__btn');
    if (!btn) return;
    const id = btn.dataset.group;
    const group = mobileGroups.find((g) => g.id === id);
    if (!group) return;
    const nextOpen = openGroupId !== id;
    openGroupId = nextOpen ? id : '';
    mobileButtons.forEach((b) => {
      const on = b.dataset.group === openGroupId;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-expanded', String(on));
    });
    if (nextOpen) {
      renderMobileGroup(group);
      mobilePanel.hidden = false;
    } else {
      mobilePanel.hidden = true;
      mobilePanel.replaceChildren();
    }
  });

  const footer = el('footer', { class: 'site-footer' }, [
    el('div', { class: 'container' }, [
      el('div', { class: 'site-footer__top' }, [brand, mobileNav, cols, contact]),
      newsletterForm,
      el('div', { class: 'site-footer__bottom' }, [
        el('p', {}, '© 2026 RD Essentials. All rights reserved.'),
        el('p', { class: 'small' }, 'Interactive approval prototype — demo data, no real payments.'),
        dividerSlash(),
      ]),
    ]),
  ]);

  // Mobile footer link columns behave as accessible accordions with smooth transitions; desktop shows all.
  const footerMq = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 767px)') : null;
  let footerMobile = Boolean(footerMq && footerMq.matches);
  function setFooterCols(open) {
    footer.querySelectorAll('.footer-col').forEach((col) => {
      col.classList.toggle('is-open', open);
      const btn = col.querySelector('.footer-col__toggle');
      if (btn) btn.setAttribute('aria-expanded', String(open));
    });
  }
  setFooterCols(!footerMobile);
  footer.addEventListener('click', (event) => {
    const btn = event.target.closest('.footer-col__toggle');
    if (!btn || !footerMobile) return;
    const col = btn.closest('.footer-col');
    if (!col) return;
    const next = !col.classList.contains('is-open');
    col.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', String(next));
  });
  if (footerMq) {
    const onFooterMq = () => {
      const next = footerMq.matches;
      if (next === footerMobile) return;
      footerMobile = next;
      setFooterCols(!footerMobile);
    };
    if (typeof footerMq.addEventListener === 'function') footerMq.addEventListener('change', onFooterMq);
    else if (typeof footerMq.addListener === 'function') footerMq.addListener(onFooterMq);
  }
  return footer;
}
