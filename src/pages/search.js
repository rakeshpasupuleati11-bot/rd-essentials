// Search results (/search?q=): search field, popular searches, product grid.
import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button, emptyState, breadcrumbs } from '../components/ui.js';
import { searchProducts, listCategories } from '../data/index.js';
import { productGrid, go } from './shared.js';

const POPULAR = ['FlashX', 'Xpulse 200', 'Brake Pads', 'The Switch', 'The Harness', 'FuelX', 'R 1250 GS', 'Idle Control Valve', 'T-shirt'];

export function renderSearch({ query = {} } = {}) {
  const q = String(query.q || '').trim();
  const results = q ? searchProducts(q, { limit: 60 }) : [];

  const input = el('input', { type: 'search', name: 'q', value: q, placeholder: 'Search products, bikes or categories…', 'aria-label': 'Search products', autocomplete: 'off' });
  const form = el('form', { class: 'search-page__form', role: 'search' }, [
    el('div', { class: 'search-page__field' }, [icon('search', { size: 20 }), input]),
    el('button', { type: 'submit', class: 'btn btn--primary btn--lg' }, [el('span', {}, 'Search')]),
  ]);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const term = input.value.trim();
    go(term ? `/search?q=${encodeURIComponent(term)}` : '/search');
  });

  const popular = el('div', { class: 'search-page__popular' }, [
    el('span', { class: 'search-page__popular-label' }, 'Popular:'),
    ...POPULAR.map((term) => el('button', { type: 'button', class: 'chip chip--outline search-chip' }, term)),
  ]);
  popular.querySelectorAll('.search-chip').forEach((chip, i) => {
    chip.addEventListener('click', () => go(`/search?q=${encodeURIComponent(POPULAR[i])}`));
  });

  const hero = el('section', { class: 'page-hero page-hero--compact theme-dark' }, [
    el('span', { class: 'watermark', 'aria-hidden': 'true' }, 'FIND'),
    el('div', { class: 'container relative z-1' }, [
      el('div', { class: 'page-hero__crumbs' }, breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Search' }], { light: true })),
      el('p', { class: 'eyebrow eyebrow--light' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Search RD Essentials']),
      el('h1', { class: 'page-hero__title', 'data-hero-anim': 'true' }, q ? ['Results for ', el('span', { class: 'accent' }, `“${q}”.`)] : ['Search ', el('span', { class: 'accent' }, 'Products.')]),
      el('div', { class: 'search-page__bar' }, [form, popular]),
    ]),
  ]);

  const body = el('section', { class: 'section section--cream search-page' }, el('div', { class: 'container' }));
  const container = body.firstChild;

  if (!q) {
    const cats = listCategories();
    container.append(
      el('div', { class: 'search-page__head' }, [
        el('p', { class: 'eyebrow' }, [el('span', { class: 'eyebrow__slash', 'aria-hidden': 'true' }), 'Browse Instead']),
        el('h2', { class: 'section-title' }, ['Shop by ', el('span', { class: 'accent' }, 'Category.')]),
      ]),
      el('div', { class: 'search-cats' }, cats.map((c) => el('a', { class: 'search-cat', href: c.slug === 'merchandise' ? '/merchandise' : `/shop/${c.slug}` }, [
        el('span', { class: 'search-cat__name' }, c.label),
        el('span', { class: 'search-cat__count' }, `${c.count} products`),
        icon('arrowUpRight', { size: 18 }),
      ]))),
    );
  } else if (!results.length) {
    container.append(emptyState({
      iconName: 'search',
      title: `No results for “${q}”`,
      text: 'Check the spelling, try a broader term such as a product family or your motorcycle model, or browse all products.',
      action: button('Browse All Products', { href: '/shop', variant: 'primary', iconName: 'arrowRight' }),
    }));
  } else {
    container.append(
      el('div', { class: 'search-page__meta' }, [
        el('p', { class: 'search-page__count', 'aria-live': 'polite' }, `${results.length} result${results.length === 1 ? '' : 's'} for “${q}”`),
        button('Clear Search', { href: '/search', variant: 'outline', size: 'sm', iconName: 'close', iconRight: false }),
      ]),
      productGrid(results),
    );
  }

  return { element: el('div', { class: 'search-view' }, [hero, body]), title: q ? `Search: ${q}` : 'Search' };
}
