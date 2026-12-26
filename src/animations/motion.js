// Section-specific motion layer. GSAP is lazy-loaded for homepage hero/showcase only;
// general reveals use lightweight IntersectionObserver + CSS (motion.css).
// Essential content is never hidden unless JS arms it, and all motion is skipped
// under prefers-reduced-motion.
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

function initReveals(root, addCleanup) {
  if (!('IntersectionObserver' in window)) return;
  const nodes = Array.from(root.querySelectorAll('[data-reveal], [data-reveal-group] > *')).filter((el) => {
    if (el.closest('.home-hero--static, .home-blog, .cat-showcase')) return false;
    if (el.classList.contains('rd-reveal')) return false;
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
  // Safety net: never leave content hidden if intersection callbacks do not fire.
  const safety = window.setTimeout(() => {
    nodes.forEach((el) => el.classList.add('is-inview'));
  }, 1800);
  addCleanup(() => {
    io.disconnect();
    window.clearTimeout(safety);
    nodes.forEach((el) => el.classList.remove('rd-reveal', 'is-inview'));
  });
}

function initRails(root, addCleanup) {
  const rails = Array.from(root.querySelectorAll('.home-blog .blog-grid, .product-related__grid, .recent__grid'));
  rails.forEach((rail) => {
    if (!rail.hasAttribute('tabindex')) rail.setAttribute('tabindex', '0');
    rail.setAttribute('aria-label', rail.getAttribute('aria-label') || 'Scrollable product carousel — use left and right arrow keys');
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
  const copy = Array.from(hero.querySelectorAll('.home-hero__copy > *'));
  if (bg) {
    gsap.fromTo(bg, { scale: 1.035, opacity: 0.94 }, { scale: 1, opacity: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  if (copy.length) {
    gsap.fromTo(copy, { y: 12, opacity: 0.9 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, ease: 'power3.out', delay: 0.02, clearProps: 'transform,opacity' });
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
        gsap.fromTo(media, { opacity: 0.9, y: 6 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' });
      });
    }, { threshold: 0.1 });
    io.observe(grid);
    return io;
  }).filter(Boolean);
  cleanups.push(() => observers.forEach((io) => io.disconnect()));
}

export async function initMotion(root) {
  disposeMotion();
  if (!root) return;
  initRails(root, (fn) => cleanups.push(fn));
  if (prefersReducedMotion()) return;
  const seq = motionSeq;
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
