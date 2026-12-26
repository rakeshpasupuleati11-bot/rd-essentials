// Cart (/cart): line items, quantity updates, remove, totals and checkout link.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, qtyStepper, emptyState, demoNote, toast } from '../components/ui.js';
import { formatPrice } from '../data/index.js';
import {
  cartLines,
  updateCartQty,
  removeFromCart,
  cartSubtotal,
  cartTotal,
  couponDiscount,
  getCoupon,
  applyCoupon,
  removeCoupon,
  COUPONS,
  subscribe,
} from '../state/store.js';

export function renderCart() {
  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'CART'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Cart' }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Your Bag']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['Shopping ', el('span', { class: 'accent' }, 'Cart.')]),
    ]),
  ]);

  const body = el('section', { class: 'section section--cream cart-page' }, el('div', { class: 'container' }));
  const container = body.firstChild;
  const mobileBar = el('div', { class: 'cart-mobile-bar', role: 'region', 'aria-label': 'Checkout summary', hidden: true });

  function paint() {
    const lines = cartLines();
    if (!lines.length) {
      mobileBar.hidden = true;
      mobileBar.replaceChildren();
      container.replaceChildren(
        emptyState({
          iconName: 'cart',
          title: 'Your cart is empty',
          text: 'Explore RD Essentials performance upgrades, control components and official merch.',
          action: button('Start Shopping', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
        }),
        el('div', { class: 'cart-page__empty-note' }, demoNote('Demo prototype — cart contents are stored in this browser only.')),
      );
      return;
    }

    const rows = lines.map((line) => {
      const productUrl = `/product/${line.slug}`;
      const removeBtn = el('button', { type: 'button', class: 'cart-row__remove', 'aria-label': `Remove ${line.title} from cart` }, [icon('trash', { size: 16 }), el('span', {}, 'Remove')]);
      removeBtn.addEventListener('click', () => {
        const row = removeBtn.closest('.cart-row');
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!row || reduced) {
          removeFromCart(line.slug, line.variantId);
          toast('Item removed from cart');
          return;
        }
        if (row.classList.contains('is-removing')) return;
        row.classList.add('is-removing');
        window.setTimeout(() => {
          removeFromCart(line.slug, line.variantId);
          toast('Item removed from cart');
        }, 180);
      });
      const stepper = qtyStepper({
        value: line.qty,
        min: 1,
        max: 10,
        onChange: (qty) => {
          if (qty !== line.qty) updateCartQty(line.slug, line.variantId, qty);
        },
      });
      const lineTotal = el('span', { class: 'cart-row__total' }, formatPrice(line.lineTotal));
      return el('li', { class: 'cart-row' }, [
        el('a', { class: `cart-row__media${line.hasAlpha ? ' is-alpha' : ' is-photo'}`, href: productUrl, tabindex: '-1', 'aria-hidden': 'true' }, el('img', { src: line.image, alt: line.title, width: '200', height: '200', loading: 'lazy', decoding: 'async' })),
        el('div', { class: 'cart-row__info' }, [
          el('a', { class: 'cart-row__title', href: productUrl }, line.title),
          line.variantTitle && line.variantTitle !== 'Default' ? el('p', { class: 'cart-row__variant' }, line.variantTitle) : null,
          el('p', { class: 'cart-row__unit' }, `${formatPrice(line.price)} each`),
          el('div', { class: 'cart-row__controls' }, [stepper, removeBtn]),
        ]),
        lineTotal,
      ]);
    });

    const subtotal = cartSubtotal();
    const activeCoupon = getCoupon();
    const discount = couponDiscount(subtotal);
    const total = cartTotal();

    // Demo coupon block. Codes are clearly labelled demo-only; no real promotion backend exists.
    const couponMsg = el('p', { class: 'coupon__msg', id: 'cart-coupon-msg', role: 'status', 'aria-live': 'polite' });
    const couponForm = el('form', { class: 'coupon', novalidate: true }, [
      el('label', { class: 'coupon__label', for: 'cart-coupon' }, 'Coupon code'),
      el('div', { class: 'coupon__row' }, [
        el('input', { type: 'text', id: 'cart-coupon', name: 'coupon', class: 'coupon__input', placeholder: 'Enter demo code', autocomplete: 'off', maxlength: '20', 'aria-describedby': 'cart-coupon-msg' }),
        button('Apply', { type: 'submit', variant: 'dark', size: 'sm', attrs: { class: 'btn btn--dark btn--sm coupon__btn' } }),
      ]),
      couponMsg,
      el('p', { class: 'coupon__hint muted small' }, [
        'Demo codes: ',
        Object.values(COUPONS)
          .map((c) => `${c.code} (${c.label}${c.min ? `, min ${formatPrice(c.min)}` : ''})`)
          .join(' · '),
      ]),
    ]);
    couponForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = applyCoupon(couponForm.elements.coupon.value);
      if (!res.ok) {
        couponMsg.textContent = res.error;
        couponMsg.className = 'coupon__msg is-error';
        return;
      }
      toast(`${res.coupon.code} applied — ${res.coupon.label}`);
    });

    let couponBlock = couponForm;
    if (activeCoupon) {
      const removeBtn = el('button', { type: 'button', class: 'coupon__remove', 'aria-label': `Remove coupon ${activeCoupon.code}` }, 'Remove');
      removeBtn.addEventListener('click', () => {
        removeCoupon();
        toast('Coupon removed');
      });
      couponBlock = el('div', { class: 'coupon coupon--applied' }, [
        el('div', { class: 'coupon__applied' }, [
          el('span', { class: 'coupon__tag' }, [icon('tag', { size: 15 }), el('strong', {}, activeCoupon.code), el('span', {}, activeCoupon.label)]),
          removeBtn,
        ]),
        discount === 0
          ? el('p', { class: 'coupon__msg is-error' }, `Not applicable — minimum order ${formatPrice(activeCoupon.min)}.`)
          : null,
      ]);
    }

    const summary = el('aside', { class: 'summary-card', 'aria-label': 'Order summary' }, [
      el('h2', { class: 'summary-card__title' }, 'Order Summary'),
      el('dl', { class: 'summary-card__rows' }, [
        el('div', {}, [el('dt', {}, `Subtotal (${lines.reduce((n, l) => n + l.qty, 0)} items)`), el('dd', {}, formatPrice(subtotal))]),
        discount > 0 ? el('div', { class: 'summary-card__discount' }, [el('dt', {}, `Discount${activeCoupon ? ` (${activeCoupon.code})` : ''}`), el('dd', {}, `− ${formatPrice(discount)}`)]) : null,
        el('div', {}, [el('dt', {}, 'Shipping'), el('dd', {}, 'Free')]),
        el('div', { class: 'summary-card__total' }, [el('dt', {}, 'Total'), el('dd', {}, formatPrice(total))]),
      ]),
      couponBlock,
      el('p', { class: 'summary-card__tax' }, 'Inclusive of all taxes'),
      button('Proceed to Checkout', { href: '/checkout', variant: 'primary', size: 'lg', iconName: 'arrowRight', attrs: { class: 'btn btn--primary btn--lg btn--block' } }),
      button('Continue Shopping', { href: '/shop', variant: 'outline', attrs: { class: 'btn btn--outline btn--block' } }),
      el('ul', { class: 'summary-card__assure' }, [
        ['shield', 'Genuine RD Essentials products'],
        ['truck', 'Ships within 1–3 working days'],
        ['refresh', '5-day return policy'],
      ].map(([ic, text]) => el('li', {}, [icon(ic, { size: 15 }), el('span', {}, text)]))),
      demoNote('Demo prototype — coupon codes, orders and payments are simulated in this browser only.'),
    ]);

    container.replaceChildren(
      el('div', { class: 'cart-layout' }, [
        el('div', { class: 'cart-main' }, [
          el('div', { class: 'cart-main__head' }, [
            el('h2', { class: 'cart-main__title' }, `${lines.length} product${lines.length === 1 ? '' : 's'} in your cart`),
            button('Continue Shopping', { href: '/shop', variant: 'outline', size: 'sm', iconName: 'arrowLeft', iconRight: false }),
          ]),
          el('ul', { class: 'cart-rows' }, rows),
        ]),
        summary,
      ]),
    );
    mobileBar.hidden = false;
    mobileBar.replaceChildren(
      el('div', { class: 'cart-mobile-bar__total' }, [el('span', {}, 'Total'), el('strong', {}, formatPrice(total))]),
      button('Proceed to Checkout', { href: '/checkout', variant: 'primary', iconName: 'arrowRight', attrs: { class: 'btn btn--primary cart-mobile-bar__cta' } }),
    );
  }
  paint();

  const unsubscribe = subscribe((type) => {
    if (type === 'cart') paint();
  });
  const observer = new MutationObserver(() => {
    if (!document.body.contains(body)) {
      unsubscribe?.();
      observer.disconnect();
    }
  });
  queueMicrotask(() => observer.observe(document.querySelector('main') || document.body, { childList: true }));

  return { element: el('div', { class: 'cart-view' }, [hero, body, mobileBar]), title: 'Cart' };
}
