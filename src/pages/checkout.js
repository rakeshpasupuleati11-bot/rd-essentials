// Checkout (/checkout): demo customer form with validation, order summary and place-order flow.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, field, setFieldError, clearFormErrors, emptyState, demoNote, toast } from '../components/ui.js';
import { formatPrice } from '../data/index.js';
import { cartLines, cartSubtotal, cartTotal, couponDiscount, getCoupon, placeOrder, getUser, getAddresses } from '../state/store.js';
import { navigateEvent } from './shared.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function renderCheckout() {
  const lines = cartLines();
  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'CHECKOUT'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Cart', href: '/cart' }, { label: 'Checkout' }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Secure Demo Checkout']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['Checkout ', el('span', { class: 'accent' }, 'Details.')]),
    ]),
  ]);

  if (!lines.length) {
    return {
      element: el('div', { class: 'checkout-view' }, [hero, el('section', { class: 'section section--cream checkout-page' }, el('div', { class: 'container' }, emptyState({
        iconName: 'cart',
        title: 'Your cart is empty',
        text: 'Add a product to your cart before checking out.',
        action: button('Browse Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
      })))]),
      title: 'Checkout',
    };
  }

  const user = getUser();
  const savedAddr = getAddresses()[0] || {};

  const form = el('form', { class: 'checkout-form', novalidate: true }, [
    el('div', { class: 'checkout-form__card' }, [
      el('h2', { class: 'checkout-form__title' }, [el('span', { class: 'checkout-form__step' }, '01'), 'Contact Information']),
      user ? el('p', { class: 'checkout-form__hint' }, [icon('user', { size: 15 }), el('span', {}, `Signed in as ${user.name} (${user.email}) — demo account.`)]) : el('p', { class: 'checkout-form__hint' }, [icon('info', { size: 15 }), el('span', {}, 'Checking out as a guest. You can create a demo account after placing the order.')]),
      el('div', { class: 'form-grid' }, [
        field({ label: 'Full Name', name: 'name', required: true, value: user?.name || savedAddr.name || '', placeholder: 'Your full name', autocomplete: 'name' }),
        field({ label: 'Email Address', name: 'email', type: 'email', required: true, value: user?.email || '', placeholder: 'you@example.com', autocomplete: 'email' }),
        field({ label: 'Phone Number', name: 'phone', type: 'tel', required: true, value: savedAddr.phone || '', placeholder: '10-digit mobile number', autocomplete: 'tel', attrs: { inputmode: 'numeric', maxlength: '14' } }),
      ]),
    ]),
    el('div', { class: 'checkout-form__card' }, [
      el('h2', { class: 'checkout-form__title' }, [el('span', { class: 'checkout-form__step' }, '02'), 'Shipping Address']),
      el('div', { class: 'form-grid' }, [
        el('div', { class: 'span-2' }, field({ label: 'Address', name: 'address', required: true, value: savedAddr.address || '', placeholder: 'House / flat, street, area', autocomplete: 'street-address' })),
        field({ label: 'City', name: 'city', required: true, value: savedAddr.city || '', placeholder: 'City', autocomplete: 'address-level2' }),
        field({ label: 'State', name: 'state', required: true, value: savedAddr.state || '', placeholder: 'State', autocomplete: 'address-level1' }),
        field({ label: 'PIN Code', name: 'pincode', required: true, value: savedAddr.pincode || '', placeholder: '6-digit PIN code', autocomplete: 'postal-code', attrs: { inputmode: 'numeric', maxlength: '6' } }),
        el('div', { class: 'span-2' }, field({ label: 'Order Notes (optional)', name: 'notes', rows: 3, placeholder: 'Anything the delivery team should know?' })),
        el('div', { class: 'span-2' }, field({ label: 'Save this address to my account for next time', name: 'saveAddress', type: 'checkbox', value: '' })),
      ]),
    ]),
    el('div', { class: 'checkout-form__card' }, [
      el('h2', { class: 'checkout-form__title' }, [el('span', { class: 'checkout-form__step' }, '03'), 'Payment Method']),
      el('div', { class: 'pay-options', role: 'radiogroup', 'aria-label': 'Payment method' }, [
        el('label', { class: 'pay-option is-active' }, [
          el('input', { type: 'radio', name: 'payment', value: 'Cash on Delivery (demo)', checked: true }),
          el('span', { class: 'pay-option__icon' }, icon('cash', { size: 20 })),
          el('span', {}, [el('strong', {}, 'Cash on Delivery'), el('span', {}, 'Demo payment option — no money is collected.')]),
        ]),
        el('label', { class: 'pay-option is-disabled' }, [
          el('input', { type: 'radio', name: 'payment', value: 'Online payment', disabled: true }),
          el('span', { class: 'pay-option__icon' }, icon('card', { size: 20 })),
          el('span', {}, [el('strong', {}, 'Online Payment'), el('span', {}, 'Payment gateway is pending approval — not available in this demo.')]),
        ]),
      ]),
      demoNote('Demo checkout — placing this order stores it in this browser only. No payment is collected and nothing is sent to a server.'),
    ]),
    el('div', { class: 'checkout-form__actions' }, [
      button('Back to Cart', { href: '/cart', variant: 'outline', iconName: 'arrowLeft', iconRight: false }),
      button('Place Demo Order', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'check', iconRight: false, attrs: { class: 'btn btn--primary btn--lg checkout-form__submit' } }),
    ]),
  ]);

  const summaryItems = el('ul', { class: 'summary-card__items' }, lines.map((l) => el('li', { class: 'summary-card__item' }, [
      el('span', { class: 'summary-card__thumb' }, el('img', { src: l.image, alt: l.title, width: '120', height: '120', loading: 'lazy', decoding: 'async' })),
    el('span', { class: 'summary-card__item-info' }, [
      el('span', { class: 'summary-card__item-title' }, l.title),
      l.variantTitle && l.variantTitle !== 'Default' ? el('span', { class: 'summary-card__item-variant' }, l.variantTitle) : null,
      el('span', { class: 'summary-card__item-qty' }, `Qty ${l.qty}`),
    ]),
    el('span', { class: 'summary-card__item-price' }, formatPrice(l.lineTotal)),
  ])));
  const subtotal = cartSubtotal();
  const activeCoupon = getCoupon();
  const discount = couponDiscount(subtotal);
  const total = cartTotal();
  const summary = el('aside', { class: 'summary-card checkout-summary', 'aria-label': 'Order summary' }, [
    el('h2', { class: 'summary-card__title' }, 'Order Summary'),
    summaryItems,
    el('dl', { class: 'summary-card__rows' }, [
      el('div', {}, [el('dt', {}, 'Subtotal'), el('dd', {}, formatPrice(subtotal))]),
      discount > 0 ? el('div', { class: 'summary-card__discount' }, [el('dt', {}, `Discount${activeCoupon ? ` (${activeCoupon.code})` : ''}`), el('dd', {}, `− ${formatPrice(discount)}`)]) : null,
      el('div', {}, [el('dt', {}, 'Shipping'), el('dd', {}, 'Free')]),
      el('div', { class: 'summary-card__total' }, [el('dt', {}, 'Total'), el('dd', {}, formatPrice(total))]),
    ]),
    el('p', { class: 'summary-card__tax' }, 'Inclusive of all taxes'),
    el('ul', { class: 'summary-card__assure' }, [
      ['shield', 'Genuine RD Essentials products'],
      ['truck', 'Ships within 1–3 working days'],
      ['refresh', '5-day return policy'],
    ].map(([ic, text]) => el('li', {}, [icon(ic, { size: 15 }), el('span', {}, text)]))),
    el('p', { class: 'summary-card__coupon-link' }, [icon('tag', { size: 15 }), el('span', {}, activeCoupon && discount > 0 ? `${activeCoupon.code} applied — ` : 'Have a demo code? '), el('a', { href: '/cart' }, 'Edit in cart')]),
    el('p', { class: 'summary-card__secure' }, [icon('lock', { size: 15 }), el('span', {}, 'Demo order — no real payment is collected.')]),
  ]);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFormErrors(form);
    const data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.replace(/[\s-]/g, ''),
      address: form.elements.address.value.trim(),
      city: form.elements.city.value.trim(),
      state: form.elements.state.value.trim(),
      pincode: form.elements.pincode.value.trim(),
      notes: form.elements.notes.value.trim(),
      payment: 'Cash on Delivery (demo)',
      saveAddress: Boolean(form.elements.saveAddress.checked),
    };
    let firstError = null;
    const fail = (name, msg) => {
      setFieldError(form, name, msg);
      if (!firstError) firstError = form.elements[name];
    };
    if (data.name.length < 2) fail('name', 'Please enter your full name.');
    if (!EMAIL_RE.test(data.email)) fail('email', 'Please enter a valid email address.');
    if (!/^[0-9]{10}$/.test(data.phone)) fail('phone', 'Please enter a valid 10-digit phone number.');
    if (data.address.length < 5) fail('address', 'Please enter your full shipping address.');
    if (data.city.length < 2) fail('city', 'Please enter your city.');
    if (data.state.length < 2) fail('state', 'Please enter your state.');
    if (!/^[0-9]{6}$/.test(data.pincode)) fail('pincode', 'Please enter a valid 6-digit PIN code.');
    if (firstError) {
      firstError.focus();
      toast('Please fix the highlighted fields', { type: 'error' });
      return;
    }
    const result = placeOrder(data);
    if (!result.ok) {
      toast(result.error || 'Could not place order', { type: 'error' });
      return;
    }
    navigateEvent(`/order-confirmation?id=${encodeURIComponent(result.order.id)}`, { replace: true });
  });

  // Keep the radio visual state in sync.
  form.querySelectorAll('input[name="payment"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      form.querySelectorAll('.pay-option').forEach((o) => o.classList.toggle('is-active', o.querySelector('input').checked));
    });
  });

  const body = el('section', { class: 'section section--cream checkout-page' }, el('div', { class: 'container checkout-layout' }, [form, summary]));

  const mobileSubmit = button('Place Demo Order', { variant: 'primary', iconName: 'check', iconRight: false, attrs: { class: 'btn btn--primary checkout-mobile-bar__cta' } });
  mobileSubmit.addEventListener('click', () => {
    if (typeof form.requestSubmit === 'function') form.requestSubmit();
    else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  const mobileBar = el('div', { class: 'checkout-mobile-bar', role: 'region', 'aria-label': 'Place order' }, [
    el('div', { class: 'checkout-mobile-bar__total' }, [el('span', {}, 'Total'), el('strong', {}, formatPrice(total))]),
    mobileSubmit,
  ]);

  return { element: el('div', { class: 'checkout-view' }, [hero, body, mobileBar]), title: 'Checkout' };
}
