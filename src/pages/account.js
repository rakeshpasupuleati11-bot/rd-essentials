// Account area (/account and /account/:section): demo gate + orders, addresses, wishlist, profile.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, emptyState, field, setFieldError, clearFormErrors, demoNote, toast, orderTimeline } from '../components/ui.js';
import { formatPrice, getProductsBySlugs } from '../data/index.js';
import {
  getUser,
  getOrders,
  getAddresses,
  saveAddress,
  removeAddress,
  getWishlist,
  logout,
  subscribe,
} from '../state/store.js';
import { go, navigateEvent, productGrid } from './shared.js';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: 'grid', href: '/account' },
  { id: 'orders', label: 'My Orders', icon: 'package', href: '/account/orders' },
  { id: 'addresses', label: 'Addresses', icon: 'mapPin', href: '/account/addresses' },
  { id: 'wishlist', label: 'Wishlist', icon: 'heart', href: '/account/wishlist' },
  { id: 'profile', label: 'Profile', icon: 'user', href: '/account/profile' },
];

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function heroBlock(label, title, text) {
  return el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'ACCOUNT'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: label }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'My Account']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, title),
      text ? el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, text) : null,
    ]),
  ]);
}

export function renderAccount({ params = {} } = {}) {
  const user = getUser();
  const rawSection = params.section || 'overview';

  /* ---------- Logged-out gate ---------- */
  if (!user) {
    const gate = el('section', { class: 'section section--cream account-gate' }, el('div', { class: 'container' }, el('div', { class: 'account-gate__card' }, [
      el('span', { class: 'account-gate__icon' }, icon('lock', { size: 28 })),
      el('h2', { class: 'account-gate__title' }, ['Log in to view your ', el('span', { class: 'accent' }, 'Account.')]),
      el('p', { class: 'account-gate__text' }, 'Sign in to your demo account to see demo orders, saved addresses and your wishlist. Demo accounts live in this browser only.'),
      el('div', { class: 'account-gate__actions' }, [
        button('Log In', { href: '/login', variant: 'primary', size: 'lg', iconName: 'user', iconRight: false }),
        button('Create Account', { href: '/register', variant: 'outline', size: 'lg', iconName: 'arrowRight' }),
      ]),
      demoNote('Demo account — no real login or server account is involved.'),
    ])));
    return {
      element: el('div', { class: 'account-view' }, [
        el('section', { class: 'page-hero page-hero--compact theme-dark' }, el('div', { class: 'container relative z-1' }, [
          el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Account' }], { light: true })),
          el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'My Account']),
          el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, ['My ', el('span', { class: 'accent' }, 'Account.')]),
        ])),
        gate,
      ]),
      title: 'Account',
    };
  }

  /* ---------- Logged-in ---------- */
  const validSection = SECTIONS.some((s) => s.id === rawSection) ? rawSection : null;
  if (!validSection) {
    return {
      element: el('div', { class: 'account-view' }, [
        heroBlock('Account', ['Account ', el('span', { class: 'accent' }, 'section not found.')]),
        el('section', { class: 'section section--cream' }, el('div', { class: 'container' }, emptyState({
          iconName: 'search',
          title: 'Account section not found',
          text: 'That account section does not exist. Head back to your account overview.',
          action: button('Go to Account', { href: '/account', variant: 'primary', iconName: 'arrowRight' }),
        }))),
      ]),
      title: 'Account',
    };
  }

  const sectionLabels = { overview: 'Overview', orders: 'My Orders', addresses: 'Addresses', wishlist: 'Wishlist', profile: 'Profile' };
  const hero = heroBlock('Account', ['My ', el('span', { class: 'accent' }, 'Account.')], `Welcome back, ${user.name}. Manage your demo orders, addresses, wishlist and profile.`);

  const content = el('div', { class: 'account-content' });
  const sidebar = el('aside', { class: 'account-side' }, [
    el('div', { class: 'account-side__user' }, [
      el('span', { class: 'account-side__avatar' }, icon('user', { size: 22 })),
      el('div', {}, [el('strong', {}, user.name), el('span', {}, user.email), el('span', { class: 'chip chip--green account-side__chip' }, 'Demo account')]),
    ]),
    el('nav', { class: 'account-nav', 'aria-label': 'Account sections' }, SECTIONS.map((s) => el('a', { href: s.href, class: `account-nav__link${s.id === validSection ? ' is-active' : ''}`, 'aria-current': s.id === validSection ? 'page' : null }, [icon(s.icon, { size: 18 }), el('span', {}, s.label)]))),
    (() => {
      const b = el('button', { type: 'button', class: 'btn btn--outline btn--block account-side__logout' }, [icon('logout', { size: 17 }), el('span', {}, 'Log Out')]);
      b.addEventListener('click', () => {
        logout();
        toast('Logged out of demo account');
        navigateEvent('/login');
      });
      return b;
    })(),
  ]);

  function paint() {
    const u = getUser();
    if (!u) return;
    const section = validSection;
    content.replaceChildren(el('div', { class: 'account-panel' }, [
      el('h2', { class: 'account-panel__title' }, sectionLabels[section]),
      builders[section](u),
    ]));
  }

  const builders = {
    overview(u) {
      const orders = getOrders();
      const addresses = getAddresses();
      const wishlist = getWishlist();
      const stats = [
        { icon: 'package', label: 'Demo Orders', value: String(orders.length), href: '/account/orders' },
        { icon: 'mapPin', label: 'Saved Addresses', value: String(addresses.length), href: '/account/addresses' },
        { icon: 'heart', label: 'Wishlist Items', value: String(wishlist.length), href: '/account/wishlist' },
      ];
      const latest = orders[0];
      return el('div', {}, [
        el('div', { class: 'account-stats' }, stats.map((s) => el('a', { class: 'account-stat', href: s.href }, [
          el('span', { class: 'account-stat__icon' }, icon(s.icon, { size: 20 })),
          el('strong', { class: 'account-stat__value' }, s.value),
          el('span', { class: 'account-stat__label' }, s.label),
          icon('arrowRight', { size: 16 }),
        ]))),
        el('div', { class: 'account-overview__grid' }, [
          el('div', { class: 'account-card' }, [
            el('h3', {}, 'Recent Order'),
            latest ? orderCard(latest, true) : el('p', { class: 'muted' }, 'No demo orders yet. Add products to your cart and check out to see them here.'),
          ]),
          el('div', { class: 'account-card' }, [
            el('h3', {}, 'Account Details'),
            el('dl', { class: 'account-details' }, [
              el('div', {}, [el('dt', {}, 'Name'), el('dd', {}, u.name)]),
              el('div', {}, [el('dt', {}, 'Email'), el('dd', {}, u.email)]),
              el('div', {}, [el('dt', {}, 'Account Type'), el('dd', {}, 'Demo account (browser local)')]),
            ]),
            el('a', { class: 'auth-link', href: '/account/profile' }, 'View profile'),
          ]),
        ]),
      ]);
    },

    orders() {
      const orders = getOrders();
      if (!orders.length) {
        return emptyState({
          iconName: 'package',
          title: 'No demo orders yet',
          text: 'Orders placed through the demo checkout appear here. Nothing is charged and nothing leaves this browser.',
          action: button('Start Shopping', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
        });
      }
      return el('div', { class: 'orders-list' }, orders.map((o) => orderCard(o, false)));
    },

    addresses() {
      const list = el('div', { class: 'address-list' });
      const form = el('form', { class: 'account-card address-form', novalidate: true }, [
        el('h3', {}, 'Add New Address'),
        el('div', { class: 'form-grid' }, [
          field({ label: 'Full Name', name: 'name', required: true, value: u.name, autocomplete: 'name' }),
          field({ label: 'Phone Number', name: 'phone', type: 'tel', required: true, placeholder: '10-digit mobile number', attrs: { inputmode: 'numeric', maxlength: '14' } }),
          el('div', { class: 'span-2' }, field({ label: 'Address', name: 'address', required: true, placeholder: 'House / flat, street, area', autocomplete: 'street-address' })),
          field({ label: 'City', name: 'city', required: true, placeholder: 'City' }),
          field({ label: 'State', name: 'state', required: true, placeholder: 'State' }),
          field({ label: 'PIN Code', name: 'pincode', required: true, placeholder: '6-digit PIN code', attrs: { inputmode: 'numeric', maxlength: '6' } }),
        ]),
        el('div', { class: 'form-actions' }, [
          button('Save Address', { type: 'submit', variant: 'primary', iconName: 'check', iconRight: false }),
        ]),
      ]);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearFormErrors(form);
        const data = {
          name: form.elements.name.value.trim(),
          phone: form.elements.phone.value.replace(/[\s-]/g, ''),
          address: form.elements.address.value.trim(),
          city: form.elements.city.value.trim(),
          state: form.elements.state.value.trim(),
          pincode: form.elements.pincode.value.trim(),
        };
        let bad = false;
        if (data.name.length < 2) { setFieldError(form, 'name', 'Please enter the recipient name.'); bad = true; }
        if (!/^[0-9]{10}$/.test(data.phone)) { setFieldError(form, 'phone', 'Enter a valid 10-digit phone number.'); bad = true; }
        if (data.address.length < 5) { setFieldError(form, 'address', 'Enter the full address.'); bad = true; }
        if (data.city.length < 2) { setFieldError(form, 'city', 'Enter the city.'); bad = true; }
        if (data.state.length < 2) { setFieldError(form, 'state', 'Enter the state.'); bad = true; }
        if (!/^[0-9]{6}$/.test(data.pincode)) { setFieldError(form, 'pincode', 'Enter a valid 6-digit PIN code.'); bad = true; }
        if (bad) return;
        saveAddress(data);
        toast('Address saved');
        paint();
      });

      function paintAddresses() {
        const list2 = getAddresses();
        if (!list2.length) {
          list.replaceChildren(el('p', { class: 'muted' }, 'No saved addresses yet. Add one below — it will prefill at demo checkout.'));
          return;
        }
        list.replaceChildren(...list2.map((a) => el('div', { class: 'address-card' }, [
          el('div', { class: 'address-card__info' }, [
            el('strong', {}, a.name),
            el('span', {}, a.address),
            el('span', {}, [a.city, a.state, a.pincode].filter(Boolean).join(', ')),
            el('span', {}, a.phone),
          ]),
          (() => {
            const b = el('button', { type: 'button', class: 'btn btn--outline btn--sm address-card__remove' }, [icon('trash', { size: 15 }), el('span', {}, 'Remove')]);
            b.addEventListener('click', () => {
              removeAddress(a.id);
              toast('Address removed');
              paintAddresses();
            });
            return b;
          })(),
        ])));
      }
      paintAddresses();
      return el('div', { class: 'account-addresses' }, [
        el('div', { class: 'account-card' }, [el('h3', {}, 'Saved Addresses'), list]),
        form,
      ]);
    },

    wishlist() {
      const products = getProductsBySlugs(getWishlist());
      if (!products.length) {
        return emptyState({
          iconName: 'heart',
          title: 'Your wishlist is empty',
          text: 'Save products with the heart button and they will appear here.',
          action: button('Browse Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
        });
      }
      return el('div', {}, [productGrid(products), el('div', { class: 'account-panel__foot' }, button('Open Full Wishlist', { href: '/wishlist', variant: 'outline', iconName: 'arrowRight' }))]);
    },

    profile(u) {
      return el('div', { class: 'account-card' }, [
        el('h3', {}, 'Profile Details'),
        el('dl', { class: 'account-details' }, [
          el('div', {}, [el('dt', {}, 'Full Name'), el('dd', {}, u.name)]),
          el('div', {}, [el('dt', {}, 'Email Address'), el('dd', {}, u.email)]),
          el('div', {}, [el('dt', {}, 'Account Type'), el('dd', {}, 'Demo account — stored in this browser only')]),
        ]),
        el('p', { class: 'muted' }, 'Profile editing, password change and real account management are not part of this approval prototype.'),
        demoNote('Demo profile — no data is sent to a server.'),
      ]);
    },
  };

  function orderCard(order, compact) {
    return el('article', { class: `order-card${compact ? ' order-card--compact' : ''}` }, [
      el('div', { class: 'order-card__head' }, [
        el('div', {}, [
          el('strong', { class: 'order-card__id' }, order.id),
          el('span', { class: 'order-card__date' }, formatDate(order.createdAt)),
        ]),
        el('span', { class: 'status-chip' }, order.status || 'Confirmed (demo)'),
        el('strong', { class: 'order-card__total' }, formatPrice(order.total)),
      ]),
      el('ul', { class: 'order-card__items' }, order.items.map((it) => el('li', {}, [
        el('span', { class: 'order-card__thumb' }, el('img', { src: it.image, alt: it.title, width: '120', height: '120', loading: 'lazy', decoding: 'async' })),
        el('span', { class: 'order-card__item-title' }, it.title),
        it.variantTitle && it.variantTitle !== 'Default' ? el('span', { class: 'order-card__variant' }, it.variantTitle) : null,
        el('span', { class: 'order-card__qty' }, `Qty ${it.qty}`),
        el('span', { class: 'order-card__price' }, formatPrice(it.price * it.qty)),
      ]))),
      el('div', { class: 'order-card__foot' }, [
        el('span', { class: 'order-card__pay' }, [icon('info', { size: 14 }), el('span', {}, order.payment || 'Demo order — no payment was collected')]),
        compact ? el('a', { class: 'auth-link', href: '/account/orders' }, 'View all orders') : el('span', { class: 'order-card__ship' }, `${order.customer?.city || ''}${order.customer?.pincode ? ` – ${order.customer.pincode}` : ''}`),
      ]),
      compact ? null : orderTimeline(order),
    ]);
  }

  paint();
  const unsubscribe = subscribe((type) => {
    if (type === 'user') {
      if (!getUser()) navigateEvent('/login', { replace: true });
    }
    else if (['orders', 'address', 'wishlist'].includes(type)) paint();
  });
  const observer = new MutationObserver(() => {
    if (!document.body.contains(content)) {
      unsubscribe?.();
      observer.disconnect();
    }
  });
  queueMicrotask(() => observer.observe(document.querySelector('main') || document.body, { childList: true }));

  const body = el('section', { class: 'section section--cream account-page' }, el('div', { class: 'container account-layout' }, [sidebar, content]));

  return {
    element: el('div', { class: 'account-view' }, [hero, body]),
    title: sectionLabels[validSection] === 'Overview' ? 'Account' : `Account — ${sectionLabels[validSection]}`,
  };
}
