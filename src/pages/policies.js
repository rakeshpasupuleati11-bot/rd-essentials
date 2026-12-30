// Policies (/policies/:slug) and Warranty Registration (/warranty).
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, emptyState, field, setFieldError, clearFormErrors, demoNote, toast } from '../components/ui.js';
import { POLICIES, POLICY_ORDER, POLICY_ALIASES, WARRANTY_REGISTRATION, CONTACT } from '../data/content.js';
import { saveWarrantyRegistration } from '../state/store.js';
import { pageHero } from './shared.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAMILY_LABELS = {
  flashx: 'FlashX',
  'the-switch': 'The Switch',
  'the-harness': 'The Harness',
  'dp-brake-pads': 'DP Brake Pads',
  'idle-control-valve': 'Manual Idle Control Valve',
  'fuelx-powertronic': 'FuelX & PowerTRONIC',
  merchandise: 'Merchandise',
};

export function renderPolicies({ params = {}, path = '/warranty' } = {}) {
  if (path === '/warranty') return renderWarranty();
  return renderPolicy(params.slug || '');
}

/* -------------------------------- Policy page ------------------------------- */
function renderPolicy(slug) {
  const key = POLICY_ALIASES[String(slug).toLowerCase()] || null;
  const policy = key ? POLICIES[key] : null;

  if (!policy) {
    return {
      element: el('div', { class: 'policy-view' }, [
        pageHero({
          label: 'Policies',
          title: ['Policy ', el('span', { class: 'accent' }, 'not found.')],
          crumbs: [{ label: 'Home', href: '/' }, { label: 'Policies' }],
          watermark: 'POLICIES',
          compact: true,
        }),
        el('section', { class: 'section section--cream' }, el('div', { class: 'container' }, emptyState({
          iconName: 'info',
          title: 'Policy not found',
          text: 'The policy you are looking for does not exist. Choose one of our published policies instead.',
          action: button('View Shipping Policy', { href: '/policies/shipping', variant: 'primary', iconName: 'arrowRight' }),
        }))),
      ]),
      title: 'Policy Not Found',
    };
  }

  const hero = pageHero({
    label: policy.eyebrow || 'Policies',
    title: [policy.label],
    text: policy.intro || '',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Policies' }, { label: policy.label }],
    watermark: 'POLICIES',
    compact: true,
  });

  const sideNav = el('aside', { class: 'policy-side' }, [
    el('nav', { class: 'policy-nav', 'aria-label': 'Policies' }, [
      el('p', { class: 'policy-nav__title' }, 'Policies'),
      el('ul', {}, POLICY_ORDER.map((k) => {
        const p = POLICIES[k];
        const active = k === key;
        return el('li', {}, el('a', { href: `/policies/${p.slug}`, class: `policy-nav__link${active ? ' is-active' : ''}`, 'aria-current': active ? 'page' : null }, [
          el('span', {}, p.label), icon('arrowRight', { size: 15 }),
        ]));
      })),
    ]),
    el('div', { class: 'policy-side__card' }, [
      el('h3', {}, 'Need Help?'),
      el('p', {}, 'Questions about an order, return or warranty? Our support team can help.'),
      el('div', { class: 'policy-side__links' }, [
        el('a', { href: '/warranty', class: 'auth-link' }, [icon('shield', { size: 15 }), el('span', {}, 'Warranty Registration')]),
        el('a', { href: '/faq', class: 'auth-link' }, [icon('info', { size: 15 }), el('span', {}, 'Read FAQs')]),
        el('a', { href: '/contact', class: 'auth-link' }, [icon('headset', { size: 15 }), el('span', {}, 'Contact Support')]),
      ]),
    ]),
  ]);

  const article = el('article', { class: 'policy-article' }, [
    policy.updated ? el('p', { class: 'policy-article__updated' }, [icon('calendar', { size: 15 }), el('span', {}, policy.updated)]) : null,
    ...policy.sections.map((sec) => el('section', { class: 'policy-section' }, [
      el('h2', {}, sec.heading),
      ...(sec.body || []).map((p) => el('p', {}, p)),
      sec.list ? el('ul', { class: 'policy-list' }, sec.list.map((li) => el('li', {}, [icon('check', { size: 15 }), el('span', {}, li)]))) : null,
    ])),
    policy.note ? el('div', { class: 'policy-note' }, [icon('info', { size: 18 }), el('p', {}, policy.note)]) : null,
    el('div', { class: 'policy-article__foot' }, [
      el('p', {}, 'Questions about this policy?'),
      el('div', {}, [
        button('Contact Us', { href: '/contact', variant: 'primary', iconName: 'arrowRight' }),
        button('All Policies', { href: '/policies/shipping', variant: 'outline', iconName: 'arrowLeft', iconRight: false }),
      ]),
    ]),
  ]);

  return {
    element: el('div', { class: 'policy-view' }, [
      hero,
      el('section', { class: 'section section--cream policy-page' }, el('div', { class: 'container policy-layout' }, [sideNav, article])),
    ]),
    title: policy.label,
  };
}

/* ----------------------------- Warranty Registration ----------------------------- */
function renderWarranty() {
  const W = WARRANTY_REGISTRATION;
  const hero = pageHero({
    label: 'Warranty',
    title: ['Warranty ', el('span', { class: 'accent' }, 'Registration.')],
    text: W.intro,
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Warranty' }],
    watermark: 'WARRANTY',
  });

  const families = Object.keys(W.warrantyByFamily);
  const familyOptions = [{ value: '', label: 'Please select a product' }, ...families.map((f) => ({ value: f, label: FAMILY_LABELS[f] || f }))];
  const sourceOptions = W.purchaseSources.map((s, i) => ({ value: i === 0 ? '' : s, label: s }));

  const formWrap = el('div', { class: 'warranty-form-wrap' });
  const success = el('div', { class: 'warranty-success', hidden: true, role: 'status' });

  function buildForm() {
    const noteBox = el('div', { class: 'warranty-note', hidden: true });
    const form = el('form', { class: 'warranty-form', novalidate: true }, [
      el('h2', { class: 'warranty-form__title' }, 'Register Your Product'),
      el('p', { class: 'warranty-form__hint' }, 'Fields marked with * are required.'),
      el('div', { class: 'form-grid' }, [
        field({ label: 'Full Name', name: 'name', required: true, placeholder: 'Your full name', autocomplete: 'name' }),
        field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' }),
        field({ label: 'Phone Number', name: 'phone', type: 'tel', required: true, placeholder: '10-digit mobile number', autocomplete: 'tel', attrs: { inputmode: 'numeric', maxlength: '14' } }),
        el('div', { class: 'span-2' }, field({ label: 'Product', name: 'family', required: true, value: '', options: familyOptions })),
        field({ label: 'Purchase Source', name: 'purchaseSource', required: true, value: '', options: sourceOptions }),
        field({ label: 'Invoice / Order Number (optional)', name: 'invoiceNumber', placeholder: 'e.g. order ID or bill number' }),
        el('div', { class: 'span-2' }, field({ label: 'Invoice / Purchase Receipt (optional)', name: 'invoice', type: 'file', hint: 'JPG, PNG, WEBP or PDF up to 1 MB. Demo only — the file is not uploaded; only its file name is saved in this browser.', attrs: { accept: '.jpg,.jpeg,.png,.webp,.pdf' } })),
        el('div', { class: 'span-2' }, noteBox),
      ]),
      demoNote('Demo warranty registration — details are stored in this browser only and are not submitted to RD Essentials or any server.'),
      el('div', { class: 'form-actions' }, [
        button('Register Warranty', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'shield', iconRight: false }),
      ]),
    ]);

    form.elements.family.addEventListener('change', () => {
      const fam = form.elements.family.value;
      if (fam && W.warrantyByFamily[fam]) {
        noteBox.hidden = false;
        noteBox.replaceChildren(icon('shield', { size: 16 }), el('span', {}, [el('strong', {}, `${FAMILY_LABELS[fam] || fam}: `), W.warrantyByFamily[fam]]));
      } else {
        noteBox.hidden = true;
        noteBox.replaceChildren();
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearFormErrors(form);
      const data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        phone: form.elements.phone.value.replace(/[\s-]/g, ''),
        family: form.elements.family.value,
        purchaseSource: form.elements.purchaseSource.value,
        invoiceNumber: form.elements.invoiceNumber.value.trim(),
      };
      let firstError = null;
      const fail = (name, msg) => { setFieldError(form, name, msg); if (!firstError) firstError = form.elements[name]; };
      if (data.name.length < 2) fail('name', 'Please enter your full name.');
      if (!EMAIL_RE.test(data.email)) fail('email', 'Please enter a valid email address.');
      if (!/^[0-9]{10}$/.test(data.phone)) fail('phone', 'Please enter a valid 10-digit phone number.');
      if (!data.family) fail('family', 'Please select the product you purchased.');
      if (!data.purchaseSource) fail('purchaseSource', 'Please select where you purchased the product.');
      const file = form.elements.invoice.files && form.elements.invoice.files[0];
      if (file) {
        const okType = /\.(jpe?g|png|webp|pdf)$/i.test(file.name);
        if (!okType) fail('invoice', 'Please upload a JPG, PNG, WEBP or PDF file.');
        else if (file.size > 1024 * 1024) fail('invoice', 'File is larger than 1 MB. Please upload a smaller file.');
      }
      if (firstError) { firstError.focus(); toast('Please fix the highlighted fields', { type: 'error' }); return; }
      saveWarrantyRegistration({
        ...data,
        familyLabel: FAMILY_LABELS[data.family] || data.family,
        warranty: W.warrantyByFamily[data.family] || '',
        invoiceName: file ? file.name : '',
      });
      formWrap.hidden = true;
      success.hidden = false;
      success.replaceChildren(
        el('span', { class: 'contact-success__icon' }, icon('check', { size: 26 })),
        el('h2', {}, 'Warranty registration received (demo).'),
        el('p', {}, [`Thanks, ${data.name.split(' ')[0]}. Your registration for `, el('strong', {}, FAMILY_LABELS[data.family] || data.family), ' has been saved in this browser only. Nothing was sent to a server.'],
        ),
        el('p', {}, [el('strong', {}, 'Warranty: '), W.warrantyByFamily[data.family]]),
        el('p', { class: 'muted small' }, 'For real registrations or claims, contact ', el('a', { class: 'auth-link', href: `mailto:${CONTACT.email}` }, CONTACT.email), '.'),
        el('div', { class: 'form-actions' }, [
          button('Register Another Product', { variant: 'outline', iconName: 'arrowLeft', iconRight: false, onClick: () => {
            success.hidden = true;
            formWrap.hidden = false;
            formWrap.replaceChildren(buildForm());
            formWrap.querySelector('input')?.focus();
          } }),
          button('Back to Support', { href: '/support', variant: 'primary', iconName: 'arrowRight' }),
        ]),
      );
      toast('Warranty registration saved (demo)');
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return form;
  }
  formWrap.append(buildForm());

  const info = el('aside', { class: 'warranty-info' }, [
    el('div', { class: 'warranty-info__card' }, [
      el('h2', { class: 'warranty-info__title' }, [icon('shield', { size: 20 }), el('span', {}, 'Warranty by Product')]),
      el('ul', { class: 'warranty-info__list' }, families.map((f) => el('li', {}, [
        el('strong', {}, FAMILY_LABELS[f] || f),
        el('span', {}, W.warrantyByFamily[f]),
      ]))),
    ]),
    el('div', { class: 'warranty-info__card warranty-info__card--dark theme-dark' }, [
      el('h3', {}, 'FlashX Owners'),
      el('p', {}, 'Get 2 additional years of warranty — register your FlashX here.'),
      el('a', { class: 'auth-link auth-link--light', href: '/shop/flashx' }, [el('span', {}, 'View FlashX'), icon('arrowRight', { size: 15 })]),
    ]),
  ]);

  const body = el('section', { class: 'section section--cream warranty-page' }, el('div', { class: 'container warranty-layout' }, [
    el('div', { class: 'warranty-main' }, [formWrap, success]),
    info,
  ]));

  return { element: el('div', { class: 'warranty-view' }, [hero, body]), title: 'Warranty Registration' };
}
