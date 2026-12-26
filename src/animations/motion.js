// Section-specific motion layer. GSAP is lazy-loaded for showcase animations only;
// standard interactions use CSS transitions. Essential content is never hidden by default
// and all animations are skipped under prefers-reduced-motion.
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

function initHero(root, gsap) {
  const hero = root.querySelector('.home-hero--static');
  if (!hero) return;
  const bg = hero.querySelector('.home-hero__bg');
  const copy = Array.from(hero.querySelectorAll('.home-hero__copy > *'));
  if (bg) {
    gsap.fromTo(bg, { scale: 1.035, opacity: 0.94 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  if (copy.length) {
    gsap.fromTo(copy, { y: 12, opacity: 0.9 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out', delay: 0.02, clearProps: 'transform,opacity' });
  }
}

function initJournalReveal(root, gsap, addCleanup, ctx) {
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
        ctx.add(() => {
          gsap.fromTo(media, { opacity: 0.9, y: 6 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' });
        });
      });
    }, { threshold: 0.1 });
    io.observe(grid);
    return io;
  }).filter(Boolean);
  addCleanup(() => observers.forEach((io) => io.disconnect()));
}

export async function initMotion(root) {
  disposeMotion();
  if (!root || prefersReducedMotion()) return;
  const hasShowcase = Boolean(root.querySelector('.home-hero--static, .blog-grid'));
  if (!hasShowcase) return;
  const seq = motionSeq;
  const gsap = await loadGsap();
  if (seq !== motionSeq || !root.isConnected || !gsap) return;

  const ctx = gsap.context(() => {}, root);
  addCleanup(() => ctx.revert());
  ctx.add(() => {
    initHero(root, gsap);
    initJournalReveal(root, gsap, addCleanup, ctx);
  });
}

function addCleanup(fn) {
  cleanups.push(fn);
}
