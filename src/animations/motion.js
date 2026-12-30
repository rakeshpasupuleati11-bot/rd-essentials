// Scroll-choreographed motion layer. Content is never hidden unless JS arms it;
// all effects are skipped under prefers-reduced-motion and include a safety reveal.
let cleanups = [];
let motionSeq = 0;
let gsapPromise = null;

export function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function loadGsap() {
  if (!gsapPromise) {
    gsapPromise = import('gsap')
      .then((mod) => mod.gsap || mod.default || null)
      .catch(() => {
        gsapPromise = null;
        return null;
      });
  }
  return gsapPromise;
}

export function disposeMotion() {
  motionSeq += 1;
  cleanups.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore teardown errors */
    }
  });
  cleanups = [];
}

export function refreshMotion() {}

function splitHeading(el) {
  if (!el || el.dataset.rdSplit) return null;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let wordCount = 0;
  nodes.forEach((node) => {
    const text = node.textContent;
    if (!text || !text.trim()) return;
    const frag = document.createDocumentFragment();
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.append(document.createTextNode(part));
      } else {
        const span = document.createElement('span');
        span.className = 'rd-word';
        span.textContent = part;
        frag.append(span);
        wordCount += 1;
      }
    });
    node.replaceWith(frag);
  });
  if (!wordCount) return null;
  el.dataset.rdSplit = '1';
  el.classList.add('rd-words');
  const words = Array.from(el.querySelectorAll('.rd-word'));
  const lines = new Map();
  words.forEach((w) => {
    const top = Math.round(w.offsetTop);
    if (!lines.has(top)) lines.set(top, lines.size);
  });
  words.forEach((w) => {
    const top = Math.round(w.offsetTop);
    const line = lines.size > 1 ? lines.get(top) : 0;
    w.style.setProperty('--rd-delay', `${Math.min(line, 5) * 70}ms`);
  });
  return el;
}

function initCinematic(root, addCleanup) {
  if (!('IntersectionObserver' in window)) return;
  const scope = document;
  const armed = new WeakSet();
  const animEls = [];
  const wordEls = [];
  let observer = null;

  const reveal = (el) => {
    el.classList.add('is-inview');
    if (observer) observer.unobserve(el);
  };

  const arm = (el, type, delay = 0, extraClass = '') => {
    if (!el || armed.has(el)) return;
    if (el.classList.contains('rd-reveal')) return;
    armed.add(el);
    el.classList.add('rd-anim', `rd-${type}`);
    if (extraClass) el.classList.add(extraClass);
    el.style.setProperty('--rd-delay', `${delay}ms`);
    animEls.push(el);
  };

  const armOne = (selector, type, delay = 0, extra = '') => arm(scope.querySelector(selector), type, delay, extra);

  const armAll = (selector, type, { stagger = 65, start = 0, max = 8, alternate = false } = {}) => {
    Array.from(scope.querySelectorAll(selector)).slice(0, 30).forEach((el, i) => {
      const t = alternate ? (i % 2 === 0 ? 'left' : 'right') : type;
      arm(el, t, start + Math.min(i, max) * stagger);
    });
  };

  try {
    // Headings: line-aware word reveal
    const headings = new Set(scope.querySelectorAll(
      '.home-hero--static .hero__title, .section-title, .page-hero__title, .product-hero__title, .blog-article__title, .merch-final .page-hero__title'
    ));
    headings.forEach((h) => {
      const split = splitHeading(h);
      if (split) wordEls.push(split);
    });

    // Homepage: Find Your Bike (new finder)
    armOne('.finder__head', 'up', 0);
    armOne('.finder__panel', 'up', 60);
    armOne('.finder__note', 'up', 100);
    armAll('.find-bike .bike-picker__step', 'left', { stagger: 60 });
    armAll('.find-bike .make-chip', 'up', { stagger: 50, max: 5 });
    armAll('.find-bike .bike-picker__selects .bike-combo__control, .find-bike .bike-picker__selects select', 'left', { stagger: 90, start: 60 });
    armOne('.find-bike .bike-picker__actions', 'up', 180);
    armOne('.find-bike .bike-picker__figure', 'right', 100);
    armOne('.find-bike__foot', 'up', 230);
    armOne('.find-bike .section-text', 'up', 60);

    // Homepage: Merchandise hero (when present)
    armOne('.merch-final__media', 'scale', 80);

    // Homepage: Categories
    armOne('.shop-cats .cat-showcase__stage', 'mask', 0);
    armOne('.shop-cats .section-text', 'up', 80);

    // Homepage: Configure Your Ride
    armOne('.config-showcase .eyebrow', 'left', 0);
    armOne('.config-showcase .section-text', 'left', 70);
    armOne('.config-showcase__media', 'right', 30);
    armAll('.config-showcase .config-step', 'up', { stagger: 80, start: 80 });
    armOne('.config-showcase__actions', 'up', 320);

    // Homepage: Rider Journal
    armAll('.home-blog .blog-card', 'up', { stagger: 80, max: 4 });
    armAll('.home-blog .blog-card__media', 'mask', { stagger: 80, max: 4 });

    // Homepage: Trust & Support
    armAll('.trust-section .support-strip__grid > li', 'up', { stagger: 70, max: 4 });
    armOne('.trust-section .section-text', 'up', 60);

    // Footer (persistent element)
    armOne('.site-footer .footer-brand', 'up', 0);
    armOne('.site-footer .footer-mnav', 'up', 70);
    armOne('.site-footer .footer-newsletter', 'up', 110);

    // Find My Bike page
    if (scope.querySelector('.fmb-view')) {
      armAll('.page-hero--picker .bike-picker__step', 'left', { stagger: 60 });
      armAll('.page-hero--picker .make-chip', 'up', { stagger: 50, max: 5 });
      armAll('.page-hero--picker .bike-picker__selects .bike-combo__control, .page-hero--picker .bike-picker__selects select', 'left', { stagger: 90, start: 60 });
      armOne('.page-hero--picker .bike-picker__actions', 'up', 170);
      armOne('.page-hero--picker .bike-picker__figure', 'right', 80);
      armOne('.page-hero--picker .section-text', 'up', 40);
      armOne('.fmb-banner', 'up', 0);
      armAll('.support-cards .support-card', 'up', { stagger: 70, max: 4 });
      armAll('.fmb-grid .product-card', 'up', { stagger: 55, max: 8 });
    }

    // Shop / search / wishlist / category product grids
    armAll('.product-grid > .product-card', 'up', { stagger: 55, max: 10 });
    armOne('.shop-hero', 'down', 0);
    armOne('.shop-quick-search', 'up', 0);
    armOne('.shop-toolbar', 'up', 60);
    armOne('.wishlist-page .empty-state', 'scale', 0);
    armOne('.cart-view .empty-state', 'scale', 0);
    armOne('.search-page__bar', 'down', 0);

    // Product detail
    if (scope.querySelector('.product-view')) {
      const small = window.matchMedia('(max-width: 959px)').matches;
      armOne('.product-banner', 'scale', 0);
      armOne('.product-hero__gallery', small ? 'up' : 'left', 0);
      armOne('.product-hero__info', small ? 'up' : 'right', small ? 90 : 20);
      armOne('.product-features__list', 'up', 40);
      armOne('.product-tabs__card', 'up', 0);
      armOne('.kit__card', 'up', 0);
      armAll('.product-related .product-card', 'up', { stagger: 65, max: 4 });
    }

    // Configure page
    if (scope.querySelector('.config-view')) {
      const small = window.matchMedia('(max-width: 1023px)').matches;
      armOne('.config-left__card', small ? 'up' : 'left', 0);
      armOne('.config-left__features li', 'up', 60);
      armOne('.config-panel__title', 'up', 40);
      armOne('.config-panel__sub', 'up', 80);
      armAll('.config-tile', 'up', { stagger: 45, max: 5 });
      armOne('.build-summary', 'up', 140);
    }

    // Cart / checkout
    armAll('.cart-row', 'up', { stagger: 60, max: 6 });
    armOne('.cart-view .summary-card', 'right', 40);
    armAll('.checkout-form__card', 'up', { stagger: 80, max: 4 });
    armOne('.checkout-summary', 'right', 80);

    // Account / auth
    armOne('.account-nav', 'up', 0);
    armOne('.account-panel', 'up', 80);
    armOne('.auth-card', 'up', 0);
    armOne('.auth-side', 'right', 40);

    // Blogs
    if (scope.querySelector('.blog-view')) {
      armAll('.blog-view .blog-card', 'up', { stagger: 80, max: 8, alternate: true });
      armAll('.blog-view .blog-card__media', 'mask', { stagger: 80, max: 8 });
      armOne('.blog-article', 'up', 0);
      armOne('.blog-article__media', 'mask', 40);
    }

    // Support / contact / FAQ / installation / warranty / about / policies
    armAll('.support-cards .support-card', 'up', { stagger: 70, max: 4 });
    armAll('.support-steps__grid > *', 'up', { stagger: 70, max: 4 });
    armAll('.about-family, .about-value', 'up', { stagger: 55, max: 6 });
    armOne('.about-intro__copy', 'left', 0);
    armOne('.about-intro__media', 'right', 60);
    armOne('.about-contact__card', 'up', 0);
    armOne('.contact-info', 'left', 0);
    armOne('.contact-form', 'right', 60);
    armOne('.install-charges', 'left', 0);
    armOne('.install-details', 'right', 60);
    armOne('.install-form', 'up', 60);
    armAll('.policy-card', 'up', { stagger: 80, max: 4 });
    armOne('.faq-search, .support-search', 'up', 0);

    // Extra page-level choreography
    armAll('.search-cat', 'up', { stagger: 55, max: 6 });
    armAll('.policy-links a', 'left', { stagger: 40, max: 6 });
    armAll('.faq-group', 'up', { stagger: 70, max: 4 });

    // Empty states everywhere
    armAll('.empty-state', 'scale', { stagger: 0, max: 1 });
    armAll('.fmb-prompt', 'up', { stagger: 0, max: 1 });
  } catch {
    // If anything fails while arming, reveal immediately rather than hiding content.
    animEls.concat(wordEls).forEach((el) => el.classList.add('is-inview'));
  }

  if (!animEls.length && !wordEls.length) return;

  observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) reveal(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  document.documentElement.classList.add('rd-motion');
  void root.offsetWidth;
  animEls.forEach((el) => observer.observe(el));
  wordEls.forEach((el) => observer.observe(el));

  // Safety: content must never stay hidden if intersection callbacks are delayed/unavailable.
  const safety = window.setTimeout(() => {
    [...animEls, ...wordEls].forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) reveal(el);
    });
  }, 2200);

  // Dynamic product lists (filters, sort, load more, configurator/cart rerenders).
  const mutation = new MutationObserver((mutations) => {
    const added = [];
    mutations.forEach((m) => {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches('.product-card, .cart-row')) added.push(node);
        node.querySelectorAll?.('.product-card, .cart-row').forEach((n) => added.push(n));
      });
    });
    if (!added.length) return;
    added.slice(0, 14).forEach((el, i) => {
      if (armed.has(el)) return;
      arm(el, 'up', Math.min(i, 6) * 50);
      if (!document.documentElement.classList.contains('rd-motion')) document.documentElement.classList.add('rd-motion');
      observer.observe(el);
    });
  });
  const observeTarget = root.querySelector('.product-view, .shop-page, .fmb-results, .cart-page, .wishlist-page, .search-page') || root;
  mutation.observe(observeTarget, { childList: true, subtree: true });

  addCleanup(() => {
    observer.disconnect();
    mutation.disconnect();
    window.clearTimeout(safety);
    animEls.forEach((el) => {
      el.classList.remove('rd-anim', 'is-inview', 'rd-up', 'rd-down', 'rd-left', 'rd-right', 'rd-scale', 'rd-mask');
      el.style.removeProperty('--rd-delay');
    });
    wordEls.forEach((el) => el.classList.remove('is-inview'));
  });
}

function initReveals(root, addCleanup) {
  if (!('IntersectionObserver' in window)) return;
  const nodes = Array.from(root.querySelectorAll('[data-reveal], [data-reveal-group] > *')).filter((el) => {
    if (el.closest('.home-hero--static, .home-blog, .cat-showcase')) return false;
    if (el.classList.contains('rd-reveal') || el.classList.contains('rd-anim') || el.classList.contains('rd-words')) return false;
    if (el.querySelector('.rd-anim, .rd-words')) return false;
    if (el.closest('.rd-anim, .rd-words')) return false;
    return true;
  }).slice(0, 80);
  if (!nodes.length) return;
  document.documentElement.classList.add('rd-motion');
  nodes.forEach((el) => {
    el.classList.add('rd-reveal');
    const group = el.parentElement && el.parentElement.hasAttribute('data-reveal-group') ? el.parentElement : null;
    if (group) {
      const idx = Array.from(group.children).indexOf(el);
      el.style.setProperty('--rd-delay', `${Math.min(idx, 6) * 55}ms`);
    }
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-inview');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  nodes.forEach((el) => io.observe(el));
  const safety = window.setTimeout(() => {
    nodes.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-inview');
    });
  }, 1800);
  addCleanup(() => {
    io.disconnect();
    window.clearTimeout(safety);
    nodes.forEach((el) => el.classList.remove('rd-reveal', 'is-inview', 'rd-anim', 'rd-words'));
  });
}

function initRails(root, addCleanup) {
  const rails = Array.from(document.querySelectorAll('.home-blog .blog-grid, .product-related__grid, .recent__grid'));
  rails.forEach((rail) => {
    if (!rail.hasAttribute('tabindex')) rail.setAttribute('tabindex', '0');
    rail.setAttribute('aria-label', rail.getAttribute('aria-label') || 'Scrollable carousel — use left and right arrow keys');
    const onKey = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const step = Math.max(220, rail.clientWidth * 0.75);
      rail.scrollBy({ left: event.key === 'ArrowRight' ? step : -step, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    };
    rail.addEventListener('keydown', onKey);
    addCleanup(() => {
      rail.removeEventListener('keydown', onKey);
      rail.removeAttribute('tabindex');
    });
  });
}

function initHero(root, gsap) {
  const hero = root.querySelector('.home-hero--static');
  if (!hero) return;
  const bg = hero.querySelector('.home-hero__bg');
  const copy = Array.from(hero.querySelectorAll('.home-hero__copy > *')).filter((el) => !el.matches('.hero__title, .hero__actions'));
  const actions = Array.from(hero.querySelectorAll('.hero__actions .btn'));
  if (bg) {
    gsap.fromTo(bg, { scale: 1.06, opacity: 0.92 }, { scale: 1, opacity: 1, duration: 1.1, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  if (copy.length) {
    gsap.fromTo(copy, { y: 16, opacity: 0.85 }, { y: 0, opacity: 1, duration: 0.65, stagger: 0.09, ease: 'power3.out', delay: 0.12, clearProps: 'transform,opacity' });
  }
  if (actions.length) {
    gsap.fromTo(actions, { y: 14, opacity: 0.8 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.1, ease: 'power3.out', delay: 0.34, clearProps: 'transform,opacity' });
  }
}

function initJournalReveal(root, gsap) {
  if (!('IntersectionObserver' in window)) return;
  const grids = Array.from(root.querySelectorAll('.blog-grid'));
  if (!grids.length) return;
  const observers = grids.map((grid) => {
    const media = Array.from(grid.querySelectorAll('.blog-card__media'));
    if (!media.length) return null;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (!grid.isConnected) return;
        gsap.fromTo(media, { opacity: 0.92, y: 6 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,opacity' });
      });
    }, { threshold: 0.1 });
    io.observe(grid);
    return io;
  }).filter(Boolean);
  cleanups.push(() => observers.forEach((io) => io.disconnect()));
}

function initStudioMotion(root) {
  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const running = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const el = entry.target;
      if (!entry.isIntersecting || entry.intersectionRatio < .12) continue;
      observer.unobserve(el);
      if (prefersReducedMotion()) continue;
      if (el.matches('.finder__head')) el.classList.add('dial-ready');
      const card = el.matches('.race-card');
      const index = Array.from(el.parentElement.children).indexOf(el);
      const delay = card ? (index % 2) * 100 : 0;
      const play = (target, start, duration, offset = 0) => {
        if (!target) return;
        const anim = target.animate([start, { translate: '0px 0px', scale: '1', opacity: 1 }], {
          duration, delay: delay + offset, fill: 'backwards', easing: 'cubic-bezier(.19,1,.22,1)'
        });
        running.add(anim);
        anim.onfinish = anim.oncancel = () => running.delete(anim);
      };
      if (card) {
        play(el, {translate:'0px 28px', opacity:.58}, 720);
        play(el.querySelector('.race-photo'), {translate:'-12px 0px', scale:'.83', opacity:.7}, 860, 75);
        play(el.querySelector('svg'), {translate:'-18px 0px', opacity:.4}, 600, 160);
      } else if (el.matches('.finder__panel')) {
        el.querySelectorAll('.finder-field').forEach((field,i) =>
          play(field, { translate:'0px 14px', opacity:.6 }, 550, i * 90));
      } else {
        play(el, {translate:'0px 20px', opacity:.55}, 720);
      }
    }
  }, { threshold: .12 });
  root.querySelectorAll('.race-card,.race-head,.finder__panel,.finder__head,.product-hero__main-img,.product-hero__title,.hero__title,.shop-hero h1').forEach(el => observer.observe(el));
  cleanups.push(() => {
    observer.disconnect();
    running.forEach(anim => anim.cancel());
  });
}

export async function initMotion(root) {
  disposeMotion();
  if (!root) return;
  initRails(root, (fn) => cleanups.push(fn));
  if (prefersReducedMotion()) return;
  initStudioMotion(root);
  const seq = motionSeq;
  initCinematic(root, (fn) => cleanups.push(fn));
  initReveals(root, (fn) => cleanups.push(fn));
  const hasShowcase = Boolean(root.querySelector('.home-hero--static, .blog-grid'));
  if (!hasShowcase) return;
  const gsap = await loadGsap();
  if (seq !== motionSeq || !root.isConnected || !gsap) return;
  const ctx = gsap.context(() => {}, root);
  cleanups.push(() => ctx.revert());
  ctx.add(() => {
    initHero(root, gsap);
    initJournalReveal(root, gsap);
  });
}
