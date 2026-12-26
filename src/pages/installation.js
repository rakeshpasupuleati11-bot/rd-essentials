import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, field, setFieldError, clearFormErrors, demoNote, toast } from '../components/ui.js';
import { CONTACT, INSTALLATION } from '../data/content.js';
import { saveInstallationBooking } from '../state/store.js';
import { pageHero } from './shared.js';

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

const FAQ_ITEMS = [
  {
    q: 'Where is doorstep installation available?',
    a: 'Doorstep installation is available in Bengaluru only, Monday to Saturday (excluding public holidays), between 10 AM and 6 PM.',
  },
  {
    q: 'What are the doorstep installation charges?',
    a: 'Fixed installation charges are Rs 999. Distance-based charges are Rs 299 for 1-20 km and Rs 599 for 21-40 km. Installation charges are applicable.',
  },
  {
    q: 'Which products can be installed at my doorstep?',
    a: `Doorstep installation is offered for all RD Essentials products, including ${INSTALLATION.products.join(', ')}.`,
  },
  {
    q: 'How do I book an installation slot?',
    a: 'Fill out the booking form on this page with your contact, bike and product details. Our team will get in touch with you shortly to schedule your doorstep installation.',
  },
];

function buildSeo() {
  const origin = window.location.origin;
  return {
    title: 'Doorstep Installation',
    description: 'Book professional doorstep installation for RD Essentials products in Bengaluru. Fixed charges Rs 999; 1-20 km Rs 299; 21-40 km Rs 599.',
    path: '/installation',
    jsonLd: [
      {
        '@type': 'Service',
        name: 'RD Essentials Doorstep Installation',
        serviceType: 'Motorcycle accessory installation',
        provider: { '@type': 'Organization', name: 'Race Dynamics India Pvt Ltd' },
        areaServed: { '@type': 'City', name: 'Bengaluru' },
        url: `${origin}/installation`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Doorstep Installation', item: `${origin}/installation` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((it) => ({
          '@type': 'Question',
          name: it.q,
          acceptedAnswer: { '@type': 'Answer', text: it.a },
        })),
      },
    ],
  };
}

export function renderInstallation() {
  const hero = pageHero({
    label: 'Doorstep Installation',
    title: ['Doorstep ', el('span', { class: 'accent' }, 'Installation.')],
    text: INSTALLATION.intro,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Doorstep Installation' }],
    watermark: 'INSTALL',
  });

  const pricing = el('section', { class: 'section section--cream support-install', id: 'charges' }, el('div', { class: 'container' }, [
    el('div', { class: 'support-install__head', 'data-reveal': 'true' }, [
      el('div', {}, [
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Charges & Coverage']),
        el('h2', { class: 'section-title' }, ['Simple ', el('span', { class: 'accent' }, 'Pricing.')]),
        el('p', { class: 'support-install__intro' }, 'Professional installation at your doorstep, with transparent charges confirmed by our team when you book.'),
      ]),
      el('div', { class: 'support-install__actions' }, [
        button('Book a Slot', { href: '#book', variant: 'primary', iconName: 'calendar', iconRight: false }),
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
          el('span', { class: 'install-detail__icon' }, icon('mapPin', { size: 20 })),
          el('div', {}, [el('h3', {}, 'Service Area'), el('p', {}, 'Bengaluru only. Installation charges apply based on distance.')]),
        ]),
        el('div', { class: 'install-detail' }, [
          el('span', { class: 'install-detail__icon' }, icon('tool', { size: 20 })),
          el('div', {}, [
            el('h3', {}, 'Products Covered'),
            el('ul', { class: 'chip-row' }, INSTALLATION.products.map((p) => el('li', { class: 'chip chip--outline' }, p))),
          ]),
        ]),
      ]),
    ]),
  ]));

  const stepsData = [
    { n: '01', icon: 'calendar', title: 'Book Your Slot', text: 'Fill in the booking form with your contact, bike and product details.' },
    { n: '02', icon: 'headset', title: 'We Confirm', text: 'Our team gets in touch with you shortly to confirm your slot and charges.' },
    { n: '03', icon: 'tool', title: 'Doorstep Installation', text: 'A technician visits your location between 10 AM and 6 PM, Monday to Saturday.' },
  ];
  const stepsSection = el('section', { class: 'section section--paper support-steps install-steps' }, el('div', { class: 'container' }, [
    el('div', { class: 'section-head' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'How It Works']),
      el('h2', { class: 'section-title' }, ['Installed in ', el('span', { class: 'accent' }, 'Three Steps.')]),
    ]),
    el('div', { class: 'support-steps__grid support-steps__grid--three', 'data-reveal-group': 'true' }, stepsData.map((s) => el('div', { class: 'support-step' }, [
      el('div', { class: 'support-step__top' }, [el('span', { class: 'support-step__n' }, s.n), el('span', { class: 'support-step__icon' }, icon(s.icon, { size: 20 }))]),
      el('h3', {}, s.title),
      el('p', {}, s.text),
    ]))),
  ]));

  const formWrap = el('div', { class: 'contact-form-wrap' });
  const success = el('div', { class: 'contact-success', hidden: true, role: 'status' });

  function buildForm() {
    const productOptions = [...INSTALLATION.products, 'Other / Multiple products'];
    const form = el('form', { class: 'contact-form install-form', novalidate: true, id: 'installation-booking-form' }, [
      el('h2', { class: 'contact-form__title' }, 'Book Your Installation Slot'),
      el('p', { class: 'warranty-form__hint' }, 'Fields marked with * are required.'),
      el('div', { class: 'form-grid' }, [
        field({ label: 'Full Name', name: 'name', required: true, placeholder: 'Your full name', autocomplete: 'name' }),
        field({ label: 'Phone Number', name: 'phone', type: 'tel', required: true, placeholder: '10-digit mobile number', autocomplete: 'tel', attrs: { inputmode: 'numeric', maxlength: '14' } }),
        field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' }),
        field({ label: 'City', name: 'city', required: true, value: 'Bengaluru', placeholder: 'City', autocomplete: 'address-level2' }),
        field({ label: 'PIN Code', name: 'pincode', required: true, placeholder: '6-digit PIN code', autocomplete: 'postal-code', attrs: { inputmode: 'numeric', maxlength: '6' } }),
        field({ label: 'Product', name: 'product', required: true, value: '', options: [{ value: '', label: 'Select a product' }, ...productOptions] }),
        field({ label: 'Bike Make', name: 'bikeMake', required: true, placeholder: 'e.g. Royal Enfield' }),
        field({ label: 'Bike Model', name: 'bikeModel', required: true, placeholder: 'e.g. Interceptor 650' }),
        field({ label: 'Preferred Date (optional)', name: 'preferredDate', type: 'date' }),
        el('div', { class: 'span-2' }, field({ label: 'Address & Notes (optional)', name: 'notes', rows: 3, placeholder: 'Locality, landmark and anything else our team should know' })),
      ]),
      demoNote('Demo booking form — your request is stored in this browser only and is not sent to RD Essentials or any server.'),
      el('div', { class: 'form-actions' }, [
        button('Request Installation Slot', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'calendar', iconRight: false }),
      ]),
    ]);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearFormErrors(form);
      const data = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.replace(/[\s-]/g, ''),
        email: form.elements.email.value.trim(),
        city: form.elements.city.value.trim(),
        pincode: form.elements.pincode.value.trim(),
        product: form.elements.product.value,
        bikeMake: form.elements.bikeMake.value.trim(),
        bikeModel: form.elements.bikeModel.value.trim(),
        preferredDate: form.elements.preferredDate.value,
        notes: form.elements.notes.value.trim(),
      };
      let firstError = null;
      const fail = (name, msg) => {
        setFieldError(form, name, msg);
        if (!firstError) firstError = form.elements[name];
      };
      if (data.name.length < 2) fail('name', 'Please enter your full name.');
      if (!/^[0-9]{10}$/.test(data.phone)) fail('phone', 'Please enter a valid 10-digit phone number.');
      if (!EMAIL_RE.test(data.email)) fail('email', 'Please enter a valid email address.');
      if (data.city.length < 2) fail('city', 'Please enter your city.');
      if (!/^[1-9][0-9]{5}$/.test(data.pincode)) fail('pincode', 'Enter a valid 6-digit Indian PIN code.');
      if (!data.product) fail('product', 'Please select the product to install.');
      if (data.bikeMake.length < 2) fail('bikeMake', 'Please enter your bike make.');
      if (data.bikeModel.length < 2) fail('bikeModel', 'Please enter your bike model.');
      if (data.preferredDate) {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (data.preferredDate < today) fail('preferredDate', 'Please choose today or a future date.');
      }
      if (firstError) {
        firstError.focus();
        toast('Please fix the highlighted fields', { type: 'error' });
        return;
      }
      saveInstallationBooking(data);
      formWrap.hidden = true;
      success.hidden = false;
      success.replaceChildren(
        el('span', { class: 'contact-success__icon' }, icon('check', { size: 26 })),
        el('h2', {}, 'Installation request received (demo).'),
        el('p', {}, [`Thanks, ${data.name.split(' ')[0]}. Your request for `, el('strong', {}, data.product), ' on your ', el('strong', {}, `${data.bikeMake} ${data.bikeModel}`), ' has been saved in this browser only. Nothing was sent to a server.'],
        ),
        el('p', {}, `Our team will get in touch with you shortly to schedule your doorstep installation in ${data.city}. Doorstep installation is available in Bengaluru only, Monday to Saturday, 10 AM – 6 PM (excluding public holidays).`),
        el('p', { class: 'muted small' }, 'For real bookings, call ', el('a', { class: 'auth-link', href: `tel:${CONTACT.phones[0].replace(/\s/g, '')}` }, CONTACT.phones[0]), ' or email ', el('a', { class: 'auth-link', href: `mailto:${CONTACT.email}` }, CONTACT.email), '.'),
        el('div', { class: 'form-actions' }, [
          button('Book Another Slot', { variant: 'outline', iconName: 'arrowLeft', iconRight: false, onClick: () => {
            success.hidden = true;
            formWrap.hidden = false;
            formWrap.replaceChildren(buildForm());
            formWrap.querySelector('input')?.focus();
          } }),
          button('Continue Shopping', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
        ]),
      );
      toast('Installation request saved (demo)');
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return form;
  }
  formWrap.append(buildForm());

  const side = el('aside', { class: 'contact-info theme-dark' }, [
    el('span', { class: 'watermark watermark--dark', 'aria-hidden': 'true' }, 'RD'),
    el('h2', { class: 'contact-info__title' }, ['Book Your ', el('span', { class: 'accent' }, 'Slot.')]),
    el('p', { class: 'contact-info__text' }, 'Share your details and our team will get in touch with you shortly to schedule your doorstep installation.'),
    el('ul', { class: 'contact-info__list' }, [
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('tag', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Charges'), ...INSTALLATION.charges.map((c) => el('span', { class: 'contact-info__line' }, `${c.label}: ${c.value}`))]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('clock', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Availability'), el('span', {}, INSTALLATION.availability)]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('mapPin', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Service Area'), el('span', {}, 'Bengaluru only. Charges apply based on distance.')]),
      ]),
      el('li', {}, [
        el('span', { class: 'circle-icon circle-icon--glass' }, icon('phone', { size: 17 })),
        el('span', {}, [el('strong', {}, 'Call Us'), ...CONTACT.phones.flatMap((p, i) => [i ? el('br') : null, el('a', { href: `tel:${p.replace(/\s/g, '')}` }, p)])]),
      ]),
    ]),
  ]);

  const booking = el('section', { class: 'section section--paper install-booking', id: 'book' }, el('div', { class: 'container' }, [
    el('div', { class: 'section-head' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Book Installation']),
      el('h2', { class: 'section-title' }, ['Schedule Your ', el('span', { class: 'accent' }, 'Doorstep Slot.')]),
    ]),
    el('div', { class: 'contact-layout' }, [side, el('div', { class: 'contact-main' }, [formWrap, success])]),
  ]));

  const faqSection = el('section', { class: 'section section--cream install-faq' }, el('div', { class: 'container install-faq__inner' }, [
    el('div', { class: 'section-head' }, [
      el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Installation FAQs']),
      el('h2', { class: 'section-title' }, ['Doorstep Installation ', el('span', { class: 'accent' }, 'FAQs.')]),
    ]),
    accordion(FAQ_ITEMS, { openFirst: true }),
  ]));

  return {
    element: el('div', { class: 'installation-view' }, [hero, pricing, stepsSection, booking, faqSection]),
    title: 'Doorstep Installation',
    seo: buildSeo(),
  };
}
