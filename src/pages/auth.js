// Demo authentication pages: /login, /register, /reset-password (browser-local demo accounts only).
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, breadcrumbs, field, setFieldError, clearFormErrors, demoNote, toast } from '../components/ui.js';
import { login, register, getUser } from '../state/store.js';
import { go, navigateEvent } from './shared.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY = {
  '/login': { label: 'Login', title: ['Welcome ', el('span', { class: 'accent' }, 'Back.')], text: 'Log in to your demo account to view orders, saved addresses and your wishlist.', watermark: 'LOGIN' },
  '/register': { label: 'Create Account', title: ['Join the ', el('span', { class: 'accent' }, 'Ride.')], text: 'Create a demo account to keep track of demo orders, addresses and saved products in this browser.', watermark: 'JOIN' },
  '/reset-password': { label: 'Reset Password', title: ['Reset Your ', el('span', { class: 'accent' }, 'Password.')], text: 'Enter the email address for your demo account. This prototype does not send real emails.', watermark: 'RESET' },
};

function sidePanel(mode) {
  const items = [
    { icon: 'package', title: 'Track Demo Orders', text: 'Review every demo order placed in this browser.' },
    { icon: 'mapPin', title: 'Saved Addresses', text: 'Reuse your shipping details at demo checkout.' },
    { icon: 'heart', title: 'Wishlist & Cart', text: 'Keep your saved products close at hand.' },
  ];
  return el('aside', { class: 'auth-side theme-dark' }, [
    el('span', { class: 'watermark watermark--dark', 'aria-hidden': 'true' }, 'RD'),
    el('img', { class: 'auth-side__logo', src: '/assets/images/brand/rd-logo-white.png', alt: 'RD Essentials', width: '132', height: '54', loading: 'lazy', decoding: 'async' }),
    el('h2', { class: 'auth-side__title' }, mode === '/register' ? ['Ride smarter with ', el('span', { class: 'accent' }, 'RD Essentials.')] : ['Your garage, ', el('span', { class: 'accent' }, 'your account.')]),
    el('ul', { class: 'auth-side__list' }, items.map((it) => el('li', {}, [
      el('span', { class: 'circle-icon circle-icon--glass' }, icon(it.icon, { size: 18 })),
      el('span', {}, [el('strong', {}, it.title), el('span', {}, it.text)]),
    ]))),
    el('p', { class: 'auth-side__note' }, 'Demo accounts are stored in this browser only — no real account is created on any server.'),
  ]);
}

export function renderAuth({ path = '/login' } = {}) {
  const mode = COPY[path] ? path : '/login';
  const copy = COPY[mode];
  const currentUser = getUser();

  const form = el('form', { class: `auth-form auth-form--${mode === '/login' ? 'login' : mode === '/register' ? 'register' : 'reset'}`, novalidate: true });
  const msgBox = el('div', { class: 'auth-msg', hidden: true, role: 'status' });

  function showMsg(kind, html) {
    msgBox.hidden = false;
    msgBox.className = `auth-msg auth-msg--${kind}`;
    msgBox.replaceChildren(icon(kind === 'error' ? 'info' : 'check', { size: 16 }), el('span', {}, html));
  }
  function hideMsg() {
    msgBox.hidden = true;
    msgBox.replaceChildren();
  }

  if (mode === '/login') {
    form.append(
      el('div', { class: 'form-grid' }, [
        el('div', { class: 'span-2' }, field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' })),
        el('div', { class: 'span-2' }, field({ label: 'Password', name: 'password', type: 'password', required: true, placeholder: 'Minimum 4 characters', autocomplete: 'current-password' })),
      ]),
      el('div', { class: 'auth-form__row' }, [
        el('a', { href: '/reset-password', class: 'auth-link' }, 'Forgot password?'),
      ]),
      button('Log In', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'arrowRight', attrs: { class: 'btn btn--primary btn--lg btn--block' } }),
      el('p', { class: 'auth-form__switch' }, ['New to RD Essentials? ', el('a', { href: '/register', class: 'auth-link' }, 'Create an account')]),
      demoNote('Demo login — any valid email and a password of 4+ characters works. Try creating an account first.'),
    );
  } else if (mode === '/register') {
    form.append(
      el('div', { class: 'form-grid' }, [
        el('div', { class: 'span-2' }, field({ label: 'Full Name', name: 'name', required: true, placeholder: 'Your full name', autocomplete: 'name' })),
        el('div', { class: 'span-2' }, field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' })),
        field({ label: 'Password', name: 'password', type: 'password', required: true, placeholder: 'Min. 4 characters', autocomplete: 'new-password' }),
        field({ label: 'Confirm Password', name: 'confirm', type: 'password', required: true, placeholder: 'Repeat password', autocomplete: 'new-password' }),
      ]),
      button('Create Demo Account', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'arrowRight', attrs: { class: 'btn btn--primary btn--lg btn--block' } }),
      el('p', { class: 'auth-form__switch' }, ['Already have an account? ', el('a', { href: '/login', class: 'auth-link' }, 'Log in')]),
      demoNote('Demo registration — the account is stored in this browser only, not on a server.'),
    );
  } else {
    form.append(
      el('div', { class: 'form-grid' }, [
        el('div', { class: 'span-2' }, field({ label: 'Email Address', name: 'email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' })),
      ]),
      button('Send Reset Link', { type: 'submit', variant: 'primary', size: 'lg', iconName: 'mail', iconRight: false, attrs: { class: 'btn btn--primary btn--lg btn--block' } }),
      el('p', { class: 'auth-form__switch' }, ['Remembered your password? ', el('a', { href: '/login', class: 'auth-link' }, 'Back to login')]),
      demoNote('Demo password reset — no email is actually sent and no password is changed.'),
    );
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFormErrors(form);
    hideMsg();
    if (mode === '/login') {
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      let bad = false;
      if (!EMAIL_RE.test(email)) { setFieldError(form, 'email', 'Please enter a valid email address.'); bad = true; }
      if (password.length < 4) { setFieldError(form, 'password', 'Password must be at least 4 characters.'); bad = true; }
      if (bad) return;
      const result = login({ email, password });
      if (!result.ok) {
        showMsg('error', result.error || 'Could not log in.');
        setFieldError(form, 'password', result.error || 'Could not log in.');
        return;
      }
      toast(`Welcome back, ${result.user.name.split(' ')[0]}`);
      navigateEvent('/account');
    } else if (mode === '/register') {
      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      const confirm = form.elements.confirm.value;
      let bad = false;
      if (name.length < 2) { setFieldError(form, 'name', 'Please enter your full name.'); bad = true; }
      if (!EMAIL_RE.test(email)) { setFieldError(form, 'email', 'Please enter a valid email address.'); bad = true; }
      if (password.length < 4) { setFieldError(form, 'password', 'Password must be at least 4 characters.'); bad = true; }
      if (confirm !== password) { setFieldError(form, 'confirm', 'Passwords do not match.'); bad = true; }
      if (bad) return;
      const result = register({ name, email, password });
      if (!result.ok) {
        showMsg('error', result.error || 'Could not create account.');
        return;
      }
      toast('Demo account created');
      navigateEvent('/account');
    } else {
      const email = form.elements.email.value.trim();
      if (!EMAIL_RE.test(email)) {
        setFieldError(form, 'email', 'Please enter a valid email address.');
        return;
      }
      showMsg('ok', `Demo only: if ${email} had an account, a reset link would be sent. No email was sent and no password was changed.`);
      form.elements.email.value = '';
    }
  });

  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, copy.watermark),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: copy.label }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), copy.label]),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, copy.title),
      el('p', { class: 'page-hero__text', 'data-reveal': 'true' }, copy.text),
    ]),
  ]);

  const card = el('section', { class: 'section section--cream auth-page' }, el('div', { class: 'container auth-card' }, [
    el('div', { class: 'auth-card__form' }, [
      currentUser ? el('div', { class: 'auth-signed' }, [
        el('span', { class: 'auth-signed__icon' }, icon('user', { size: 20 })),
        el('p', {}, ['You are signed in as ', el('strong', {}, currentUser.name), '. ', el('a', { href: '/account', class: 'auth-link' }, 'Go to your account')]),
      ]) : null,
      el('h2', { class: 'auth-card__title' }, copy.label),
      msgBox,
      form,
    ]),
    sidePanel(mode),
  ]));

  return { element: el('div', { class: `auth-view auth-view--${mode === '/login' ? 'login' : mode === '/register' ? 'register' : 'reset'}` }, [hero, card]), title: copy.label };
}
