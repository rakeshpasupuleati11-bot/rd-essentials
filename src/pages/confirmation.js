// Order confirmation (/order-confirmation?id=RD-DEMO-…): reads the demo order from local state.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, emptyState, demoNote, dividerSlash, orderTimeline } from '../components/ui.js';
import { formatPrice } from '../data/index.js';
import { getOrder, lastOrder } from '../state/store.js';

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function renderConfirmation({ query = {} } = {}) {
  const order = (query.id && getOrder(query.id)) || lastOrder();

  if (!order) {
    return {
      element: el('section', { class: 'section section--cream confirmation-page' }, el('div', { class: 'container' }, emptyState({
        titleTag: 'h1',
        iconName: 'package',
        title: 'No order to show',
        text: 'Place a demo order from the checkout to see the confirmation here.',
        action: button('Browse Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
      }))),
      title: 'Order Confirmation',
    };
  }

  const c = order.customer || {};
  const summaryCard = el('div', { class: 'confirm-card' }, [
    el('div', { class: 'confirm-card__head' }, [
      el('span', { class: 'confirm-card__check' }, icon('check', { size: 26 })),
      el('div', {}, [
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Order Confirmed · Demo']),
        el('h1', { class: 'confirm-card__title' }, ['Thank you, ', el('span', { class: 'accent' }, `${(c.name || 'rider').split(' ')[0]}.`)]),
        el('p', { class: 'confirm-card__text' }, 'Your demo order has been recorded in this browser. No payment was collected and nothing was sent to a server.'),
      ]),
    ]),
    el('dl', { class: 'confirm-meta' }, [
      el('div', {}, [el('dt', {}, 'Order Number'), el('dd', {}, order.id)]),
      el('div', {}, [el('dt', {}, 'Date'), el('dd', {}, formatDate(order.createdAt))]),
      el('div', {}, [el('dt', {}, 'Status'), el('dd', {}, el('span', { class: 'status-chip' }, order.status || 'Confirmed (demo)'))]),
      el('div', {}, [el('dt', {}, 'Payment'), el('dd', {}, order.payment || 'Demo order — no payment was collected')]),
    ]),
    dividerSlash(),
    el('div', { class: 'confirm-grid' }, [
      el('div', { class: 'confirm-block' }, [
        el('h2', {}, 'Items Ordered'),
        el('ul', { class: 'confirm-items' }, order.items.map((it) => el('li', { class: 'confirm-item' }, [
          el('span', { class: 'confirm-item__thumb' }, el('img', { src: it.image, alt: it.title, width: '120', height: '120', loading: 'lazy', decoding: 'async' })),
          el('span', { class: 'confirm-item__info' }, [
            el('span', { class: 'confirm-item__title' }, it.title),
            it.variantTitle && it.variantTitle !== 'Default' ? el('span', { class: 'confirm-item__variant' }, it.variantTitle) : null,
            el('span', { class: 'confirm-item__qty' }, `Qty ${it.qty} × ${formatPrice(it.price)}`),
          ]),
          el('span', { class: 'confirm-item__price' }, formatPrice(it.price * it.qty)),
        ]))),
        el('dl', { class: 'confirm-totals' }, [
          el('div', {}, [el('dt', {}, 'Subtotal'), el('dd', {}, formatPrice(order.subtotal))]),
          order.discount > 0 ? el('div', { class: 'confirm-totals__discount' }, [el('dt', {}, `Discount${order.coupon ? ` (${order.coupon})` : ''}`), el('dd', {}, `− ${formatPrice(order.discount)}`)]) : null,
          el('div', {}, [el('dt', {}, 'Shipping'), el('dd', {}, order.shipping ? formatPrice(order.shipping) : 'Free')]),
          el('div', { class: 'confirm-totals__total' }, [el('dt', {}, 'Total'), el('dd', {}, formatPrice(order.total))]),
        ]),
        el('p', { class: 'summary-card__tax' }, 'Inclusive of all taxes'),
        orderTimeline(order),
      ]),
      el('div', { class: 'confirm-block' }, [
        el('h2', {}, 'Shipping To'),
        el('address', { class: 'confirm-address' }, [
          el('strong', {}, c.name),
          c.address ? el('span', {}, c.address) : null,
          el('span', {}, [c.city, c.state, c.pincode].filter(Boolean).join(', ')),
          c.phone ? el('span', {}, c.phone) : null,
          c.email ? el('span', {}, c.email) : null,
        ]),
        c.notes ? el('p', { class: 'confirm-note' }, [el('strong', {}, 'Order notes: '), c.notes]) : null,
        el('p', { class: 'confirm-payments' }, [icon('cash', { size: 16 }), el('span', {}, c.payment || 'Cash on Delivery (demo)')]),
      ]),
    ]),
  ]);

  const actions = el('div', { class: 'confirm-actions' }, [
    button('View My Orders', { href: '/account/orders', variant: 'primary', iconName: 'arrowRight' }),
    button('Continue Shopping', { href: '/shop', variant: 'outline', iconName: 'arrowLeft', iconRight: false }),
    button('Register Warranty', { href: '/warranty', variant: 'outline', iconName: 'shield', iconRight: false }),
  ]);

  return {
    element: el('div', { class: 'confirmation-view' }, [
      el('section', { class: 'page-hero page-hero--compact theme-dark' }, el('div', { class: 'container relative z-1' }, [
        el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Order Confirmation']),
        el('p', { class: 'page-hero__text' }, `Order ${order.id}`),
      ])),
      el('section', { class: 'section section--cream confirmation-page' }, el('div', { class: 'container' }, [summaryCard, actions, el('div', { class: 'confirmation-page__note' }, demoNote('Demo order — stored in this browser only. No real payment was collected and no order was sent.'))])),
    ]),
    title: 'Order Confirmation',
  };
}
