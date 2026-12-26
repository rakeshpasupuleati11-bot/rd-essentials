// Support pages: /support (Support Centre + Doorstep Installation), /contact, /faq.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, field, setFieldError, clearFormErrors, demoNote, toast } from '../components/ui.js';
import { CONTACT, INSTALLATION, FAQ_GROUPS } from '../data/content.js';
import { saveContactMessage } from '../state/store.js';
import { pageHero, inlineNote } from './shared.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function accordion(items, { openFirst = false } = {}) {
  const nodes = items.map((item, index) => {
    const open = openFirst && index === 0;
    const trigger = el('button', { type: 'button', class: 'accordion__trigger', 'aria-expanded': String(open) }, [
      el('span', {}, item.q),
      el('span', { class: 'accordion__icon', 'aria-hidden': 'true' }, icon(open ? 'minus' : 'plus', { size: 16 })),
    ]);
    const panel = el('div', { class: 'accordion__panel' }, el('div', { class: 'accordion__body' }, el('p', {}, item.a)));
    const wrap = el('div', { class: `accordion__item${open ? ' is-open' : ''}` }, [trigger, panel]);
    trigger.addEventListener('click', () => {
      const next = !wrap.classList.contains('is-open');
      wrap.classList.toggle('is-open', next);
      trigger.setAttribute('aria-expanded', String(next));
      trigger.querySelector('.accordion__icon').replaceChildren(icon(next ? 'minus' : 'plus', { size: 16 }));
    });
    return wrap;
  });
  return el('div', { class: 'accordion' }, nodes);
}

function supportCards() {
  const cards = [
    { icon: 'headset', title: 'Contact Us', text: 'Questions about a product, fitment or your order? Reach the RD Essentials team.', href: '/contact', cta: 'Contact Support' },
    { icon: 'tool', title: 'Doorstep Installation', text: INSTALLATION.intro.split('.')[0] + '.', href: '/installation', cta: 'Book Installation' },
    { icon: 'shield', title: 'Warranty Registration', text: 'Register your FlashX for 2 years additional warranty and view warranty details by product.', href: '/warranty', cta: 'Register Warranty' },
    { icon: 'info', title: 'FAQs', text: 'Answers on orders, shipping, returns, warranty, installation and fitment.', href: '/faq', cta: 'Read FAQs' },
  ];
  return el('div', { class: 'support-cards' }, cards.map((c) => el('a', { class: 'support-card', href: c.href }, [
    el('span', { class: 'support-card__icon' }, icon(c.icon, { size: 22 })),
    el('h3', { class: 'support-card__title' }, c.title),
    el('p', { class: 'support-card__text' }, c.text),
    el('span', { class: 'support-card__cta' }, [c.cta, icon('arrowRight', { size: 16 })]),
  ])));
}

function contactInfoCard() {
  return el('aside', { class: 'contact-info theme-dark' }, [
    el('span', { class: 'watermark watermark--dark', 'aria-hidden': 'true' }, 'RD'),
    el('h2', { class: 'contact-info__title' }, ['Talk to ', el('span', { class: 'accent' }, 'RD Essentials.')]),
    el('p', { class: 'contact-info__text' }, 'Reach Race Dynamics India Pvt Ltd for product, fitment, installation, warranty and order support.'),
    el('ul', { class: 'contact-info__list' }, [
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('mail', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Email'), el('a', { href: `mailto:${CONTACT.email}` }, CONTACT.email)]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('phone', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Phone'), ...CONTACT.phones.flatMap((p, i) => [i ? el('br') : null, el('a', { href: `tel:${p.replace(/\s/g, '')}` }, p)])]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('mapPin', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Address'), ...CONTACT.addressLines.map((line) => el('span', { class: 'contact-info__line' }, line))]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('clock', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Support Hours'), el('span', {}, 'Monday to Saturday, 10 AM – 6 PM (excluding public holidays).')]),
      ]),
    ]),
  ]);
}

export function renderSupport({ path = '/support', query = {} } = {}) {
  if (path === '/contact') return renderContact();
  if (path === '/faq') return renderFaq(query);
  return renderSupportCentre();
}

/* ------------------------------ Support Centre ------------------------------ */
function renderSupportCentre() {
  const hero = pageHero({
    label: 'Support Centre',
    title: ['Support ', el('span', { class: 'accent' }, 'Centre.')],
    text: 'Installation, warranty, product help and answers — everything you need to get the most from your RD Essentials upgrade.',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Support' }],
    watermark: 'SUPPORT',
  });

  const steps = [
    { n: '01', icon: 'search', title: 'Find Your Fitment', text: 'Select your motorcycle in Find My Bike to see compatible upgrades.' },
    { n: '02', icon: 'cart', title: 'Choose Your Upgrade', text: 'Shop by category or build a complete setup with the configurator.' },
    { n: '03', icon: 'sliders', title: 'Configure My Ride', text: 'Pick compatible products for your bike and add the full build to your cart.' },
    { n: '04', icon: 'shield', title: 'Register Your Warranty', text: 'Register FlashX for 2 years additional warranty after purchase.' },
  ];

  const install = el('section', { class: 'section section--cream support-install', id: 'install' }, el('div', { class: 'container' }, [
    el('div', { class: 'support-install__head', 'data-reveal': 'true' }, [
      el('div', {}, [
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Doorstep Installation']),
        el('h2', { class: 'section-title' }, ['Doorstep ', el('span', { class: 'accent' }, 'Installation.')]),
        el('p', { class: 'support-install__intro' }, INSTALLATION.intro),
      ]),
      el('div', { class: 'support-install__actions' }, [
        button('Book Installation', { href: '/installation', variant: 'primary', iconName: 'arrowRight' }),
        button('Call Support', { href: `tel:${CONTACT.phones[0].replace(/\s/g, '')}`, variant: 'outline', iconName: 'phone', iconRight: false }),
      ]),
    ]),
    el('div', { class: 'support-install__grid' }, [
      el('div', { class: 'install-charges' }, [
        el('h3', { class: 'install-charges__title' }, [icon('tag', { size: 18 }), el('span', {}, 'Installation Charges')]),
        el('ul', { class: 'install-charges__list' }, INSTALLATION.charges.map((c) => el('li', {}, [el('span', {}, c.label), el('strong', {}, c.value)]))),
        el('ul', { class: 'install-notes' }, INSTALLATION.notes.map((n) => el('li', {}, n))),
      ]),
      el('div', { class: 'install-details' }, [
        el('div', { class: 'install-detail' }, [
          el('span', { class: 'install-detail__icon' }, icon('clock', { size: 20 })),
          el('div', {}, [el('h3', {}, 'Availability'), el('p', {}, INSTALLATION.availability)]),
        ]),
        el('div', { class: 'install-detail' }, [
          el('span', { class: 'install-detail__icon' }, icon('tool', { size: 20 })),
          el('div', {}, [
            el('h3', {}, 'Products Covered'),
            el('ul', { class: 'chip-row' }, INSTALLATION.products.map((p) => el('li', { class: 'chip chip--outline' }, p))),
          ]),
        ]),
        el('div', { class: 'install-detail' }, [
          el('span', { class: 'install-detail__icon' }, icon('mapPin', { size: 20 })),
          el('div', {}, [el('h3', {}, 'Service Area'), el('p', {}, 'Bengaluru only. Installation charges apply based on distance.')]),
        ]),
      ]),
    ]),
    inlineNote('info', 'To schedule installation, share your bike details, preferred date and location using the installation booking form or call support.'),
  ]));

  const stepsSection = el('section', { class: 'section section--paper support-steps' }, el('div', { class: 'container' }, [
    el('div', { class: 'section-head' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'How It Works']),
      el('h2', { class: 'section-title' }, ['Get Support in ', el('span', { class: 'accent' }, 'Four Steps.')]),
    ]),
    el('div', { class: 'support-steps__grid', 'data-reveal-group': 'true' }, steps.map((s) => el('div', { class: 'support-step' }, [
      el('div', { class: 'support-step__top' }, [el('span', { class: 'support-step__n' }, s.n), el('span', { class: 'support-step__icon' }, icon(s.icon, { size: 20 }))]),
      el('h3', {}, s.title),
      el('p', {}, s.text),
    ]))),
  ]));

  const cardsSection = el('section', { class: 'section section--cream support-more' }, el('div', { class: 'container' }, [
    el('div', { class: 'section-head' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Support Options']),
      el('h2', { class: 'section-title' }, ['Where Do You Need ', el('span', { class: 'accent' }, 'Help?')]),
    ]),
    supportCards(),
  ]));

  return {
    element: el('div', { class: 'support-view' }, [hero, install, stepsSection, cardsSection]),
    title: 'Support Centre',
  };
}

/* --------------------------------- Contact --------------------------------- */
function renderContact() {
  const hero = pageHero({
    label: 'Contact',
    title: ['Contact ', el('span', { class: 'accent' }, 'Us.')],
    text: 'Questions about a product, fitment, installation, warranty or your order? Send us a message.',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Contact' }],
    watermark: 'CONTACT',
  });

  const formWrap = el('div', { class: 'contact-form-wrap' });
  const success = el('div', { class: 'contact-success', hidden: true, role: 'status' });

  function buildForm() {
    const form = el('form', { class: 'contact-form', novalidate: true }, [
      el('h2', { class: 'contact-form__title' }, 'Send a Message'),
      el('div', { class: 'form-grid' }, [
        field({ label: 'Full Name', name: 'name', required: true, placeholder: 'Your full name', autocomplete: 'name' }),
        field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' }),
        field({ label: 'Phone Number', name: 'phone', type: 'tel', placeholder: 'Optional — 10-digit mobile number', autocomplete: 'tel', attrs: { inputmode: 'numeric', maxlength: '14' } }),
        field({ label: 'Subject', name: 'subject', required: true, value: 'General Enquiry', options: ['General Enquiry', 'Product & Fitment', 'Doorstep Installation', 'Warranty', 'Order Support'] }),
        el('div', { class: 'span-2' }, field({ label: 'Message', name: 'message', required: true, rows: 5, placeholder: 'Tell us about your bike, product or question…' })),
      ]),
      demoNote('Demo contact form — your message is stored in this browser only and is not sent to RD Essentials or any server.'),
      el('div', { class: 'form-actions' }, [
        button('Send Message', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'arrowRight' }),
      ]),
    ]);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearFormErrors(form);
      const data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        phone: form.elements.phone.value.replace(/[\s-]/g, ''),
        subject: form.elements.subject.value,
        message: form.elements.message.value.trim(),
      };
      let firstError = null;
      const fail = (name, msg) => { setFieldError(form, name, msg); if (!firstError) firstError = form.elements[name]; };
      if (data.name.length < 2) fail('name', 'Please enter your full name.');
      if (!EMAIL_RE.test(data.email)) fail('email', 'Please enter a valid email address.');
      if (data.phone && !/^[0-9]{10}$/.test(data.phone)) fail('phone', 'Enter a valid 10-digit phone number or leave it blank.');
      if (data.message.length < 10) fail('message', 'Please enter a message of at least 10 characters.');
      if (firstError) { firstError.focus(); toast('Please fix the highlighted fields', { type: 'error' }); return; }
      saveContactMessage(data);
      formWrap.hidden = true;
      success.hidden = false;
      success.replaceChildren(
        el('span', { class: 'contact-success__icon' }, icon('check', { size: 26 })),
        el('h2', {}, 'Message received (demo).'),
        el('p', {}, [`Thanks, ${data.name.split(' ')[0]}. In this prototype your message is saved in this browser only — nothing was sent to a server. For real support, email `, el('a', { href: `mailto:${CONTACT.email}`, class: 'auth-link' }, CONTACT.email), '.']),
        button('Send Another Message', { variant: 'outline', iconName: 'arrowLeft', iconRight: false, onClick: () => {
          success.hidden = true;
          formWrap.hidden = false;
          formWrap.replaceChildren(buildForm());
          formWrap.querySelector('input')?.focus();
        } }),
      );
      toast('Message saved (demo)');
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return form;
  }

  const body = el('section', { class: 'section section--cream contact-page' }, el('div', { class: 'container contact-layout' }, [
    contactInfoCard(),
    el('div', { class: 'contact-main' }, [formWrap, success]),
  ]));
  formWrap.append(buildForm());

  return { element: el('div', { class: 'contact-view' }, [hero, body]), title: 'Contact' };
}

/* ----------------------------------- FAQ ----------------------------------- */
function renderFaq() {
  const hero = pageHero({
    label: 'FAQs',
    title: ['Frequently Asked ', el('span', { class: 'accent' }, 'Questions.')],
    text: 'Answers on orders, shipping, returns, warranty, installation and fitment — built from verified product and policy information.',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'FAQs' }],
    watermark: 'FAQS',
  });

  const total = FAQ_GROUPS.reduce((n, g) => n + g.items.length, 0);
  const state = { group: 'all', q: '' };
  const results = el('div', { class: 'faq-results' });
  const countEl = el('p', { class: 'faq-count', 'aria-live': 'polite' });

  const searchInput = el('input', { type: 'search', name: 'faq-q', class: 'faq-search__input', placeholder: 'Search questions…', 'aria-label': 'Search frequently asked questions', autocomplete: 'off' });
  const clearBtn = el('button', { type: 'button', class: 'faq-search__clear', 'aria-label': 'Clear search', hidden: true }, icon('close', { size: 16 }));

  const chips = el('div', { class: 'chip-row faq-chips', role: 'tablist', 'aria-label': 'FAQ categories' }, [
    el('button', { type: 'button', class: 'chip chip--filter is-active', role: 'tab', 'aria-selected': 'true', dataset: { group: 'all' } }, `All (${total})`),
    ...FAQ_GROUPS.map((g, i) => el('button', { type: 'button', class: 'chip chip--filter', role: 'tab', 'aria-selected': 'false', dataset: { group: String(i) } }, `${g.title} (${g.items.length})`)),
  ]);

  function paint() {
    const q = state.q.trim().toLowerCase();
    let shown = 0;
    const groups = FAQ_GROUPS.map((g, i) => ({ ...g, i }))
      .filter((g) => state.group === 'all' || state.group === String(g.i))
      .map((g) => ({ ...g, items: g.items.filter((it) => !q || `${it.q} ${it.a}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
    shown = groups.reduce((n, g) => n + g.items.length, 0);
    countEl.textContent = q || state.group !== 'all' ? `${shown} question${shown === 1 ? '' : 's'} found` : `${total} questions across ${FAQ_GROUPS.length} topics`;
    if (!groups.length) {
      results.replaceChildren(el('div', { class: 'faq-empty' }, [
        el('span', { class: 'faq-empty__icon' }, icon('search', { size: 24 })),
        el('h3', {}, 'No matching questions'),
        el('p', {}, 'Try a different search term or contact our support team directly.'),
        button('Contact Support', { href: '/contact', variant: 'primary', iconName: 'arrowRight' }),
      ]));
      return;
    }
    results.replaceChildren(...groups.map((g) => el('section', { class: 'faq-group' }, [
      el('h2', { class: 'faq-group__title' }, [el('span', { class: 'faq-group__n' }, String(g.i + 1).padStart(2, '0')), g.title]),
      accordion(g.items, { openFirst: q ? true : g.items.length === 1 }),
    ])));
  }

  searchInput.addEventListener('input', () => {
    state.q = searchInput.value;
    clearBtn.hidden = !state.q;
    paint();
  });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.q = '';
    clearBtn.hidden = true;
    paint();
    searchInput.focus();
  });
  chips.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-group]');
    if (!btn) return;
    state.group = btn.dataset.group;
    chips.querySelectorAll('[data-group]').forEach((c) => {
      const active = c === btn;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-selected', String(active));
    });
    paint();
  });

  const body = el('section', { class: 'section section--cream faq-page' }, el('div', { class: 'container faq-layout' }, [
    el('div', { class: 'faq-toolbar' }, [
      el('div', { class: 'faq-search' }, [icon('search', { size: 18 }), searchInput, clearBtn]),
      chips,
      countEl,
    ]),
    results,
    el('div', { class: 'faq-help' }, [
      el('div', {}, [el('h3', {}, 'Still need help?'), el('p', {}, 'Our team can help with fitment, installation, warranty and orders.')]),
      el('div', { class: 'faq-help__actions' }, [
        button('Contact Support', { href: '/contact', variant: 'primary', iconName: 'arrowRight' }),
        button('Warranty Registration', { href: '/warranty', variant: 'outline', iconName: 'shield', iconRight: false }),
      ]),
    ]),
  ]));
  paint();

  return { element: el('div', { class: 'faq-view' }, [hero, body]), title: 'FAQs' };
}
