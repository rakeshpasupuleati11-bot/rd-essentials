// Mock adapter: serves the real RD Essentials product data captured in catalogue.json
// with local image assets. Used only while DATA_SOURCE === 'mock' (approval prototype).
import catalogue from './catalogue-core.json';
import {
  MAKES,
  FEATURED_MAKE_IDS,
  getMake,
  getMakeByLabel,
  modelMatches,
  formatYearRange,
} from './bikes.js';

import { CLIENT_IMAGES, clientCardImage, clientVariantImage } from './clientImages.js';

function catalogueProduct(product) {
  const primary = clientCardImage(product);
  const poster = product.category === 'flashx' ? CLIENT_IMAGES.flashProducts : null;
  if (!primary && !poster) return product;
  const alternatives = product.variants.map(v => clientVariantImage(product, v)).filter(Boolean);
  return { ...product, images: [...new Set([primary, ...alternatives, ...product.images, poster].filter(Boolean))] };
}
const PRODUCTS = catalogue.products.map(catalogueProduct);
const CATEGORIES = catalogue.categories;
const CATEGORY_COUNTS = catalogue.categoryCounts || {};
const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
let fullCatalogueLoaded = false;
let fullCataloguePromise = null;

export function loadFullCatalogue() {
  if (fullCatalogueLoaded) return Promise.resolve();
  if (!fullCataloguePromise) {
    fullCataloguePromise = import('./catalogue-dp.json')
      .then((mod) => {
        const extra = (mod.default && mod.default.products) || [];
        for (const product of extra) {
          if (!BY_SLUG.has(product.slug)) {
            PRODUCTS.push(product);
            BY_SLUG.set(product.slug, product);
          }
        }
        fullCatalogueLoaded = true;
      })
      .catch((error) => {
        fullCataloguePromise = null;
        throw error;
      });
  }
  return fullCataloguePromise;
}

export const CATEGORY_ORDER = ['flashx', 'dp-brake-pads', 'idle-control-valve', 'fuelx-powertronic', 'the-switch', 'the-harness', 'merchandise'];

const FEATURED_SLUGS = [
  'the-switch',
  'the-harness',
  'dp-brake-pads-for-bmw-r1250gs',
  'flashx-for-royal-enfield-guerrilla-450',
  'manual-idle-control-valve-for-hero-xpulse-200-2v-xpulse-200-4v-honda-cbr-250',
  'flashx-for-ktm-adventure-2025-gen-2',
];

const NEW_ARRIVAL_SLUGS = [
  'manual-idle-control-valve-for-hero-xpulse-200-2v-xpulse-200-4v-honda-cbr-250',
  'flashx-for-royal-enfield-guerrilla-450',
  'flashx-for-hero-xpulse-210',
  'fuelx-aprilia-rs-457',
  'fuelx-autotune-royal-enfield-classic-650-2025',
  'the-switch',
  'the-harness',
  'race-dynamics-t-shirt-light-grey',
];

const BEST_SELLER_SLUGS = [
  'flashx-for-hero-xpulse-200',
  'dp-brake-pads-for-bmw-r1250gs',
  'the-switch',
  'the-harness',
  'flashx-for-royal-enfield-guerrilla-450',
  'manual-idle-control-valve-for-hero-xpulse-200-2v-xpulse-200-4v-honda-cbr-250',
  'race-dynamics-snapback-cap',
  'flashx-for-ktm-adventure-2025-gen-2',
];

function byRank(a, b) {
  const ra = CATEGORY_ORDER.indexOf(a.category);
  const rb = CATEGORY_ORDER.indexOf(b.category);
  return ra - rb || a.title.localeCompare(b.title);
}

export function listProducts() {
  return PRODUCTS.slice();
}

export function listCategories() {
  return CATEGORIES.map((c) => ({
    ...c,
    count: CATEGORY_COUNTS[c.slug] ?? PRODUCTS.filter((p) => p.category === c.slug).length,
  }));
}

export function getProductBySlug(slug) {
  return BY_SLUG.get(slug) || null;
}

export function getCategoryBySlug(slug) {
  return listCategories().find((c) => c.slug === slug) || null;
}

export function getProductsByCategory(category) {
  return PRODUCTS.filter((p) => p.category === category);
}

export function getProductsBySlugs(slugs) {
  return slugs.map((s) => BY_SLUG.get(s)).filter(Boolean);
}

export function getFeaturedProducts() {
  return getProductsBySlugs(FEATURED_SLUGS);
}

export function getBestSellers() {
  return getProductsBySlugs(BEST_SELLER_SLUGS);
}

export function getNewArrivals() {
  return getProductsBySlugs(NEW_ARRIVAL_SLUGS);
}

export function getRelatedProducts(product, limit = 6) {
  if (!product) return [];
  const picks = [];
  const seen = new Set([product.slug]);
  const push = (p) => {
    if (p && !seen.has(p.slug) && picks.length < limit) {
      seen.add(p.slug);
      picks.push(p);
    }
  };
  // Same category first (e.g. other DP compounds for the same bike)
  const same = PRODUCTS.filter((p) => p.category === product.category && p.slug !== product.slug);
  const sameBike = same.filter((p) => product.fitment.bikeText && p.fitment.bikeText === product.fitment.bikeText);
  sameBike.forEach(push);
  // Companion products from the other families
  getProductsBySlugs(FEATURED_SLUGS).forEach((p) => {
    if (p.universal && p.category !== product.category) push(p);
  });
  if (product.category === 'merchandise') same.forEach(push);
  PRODUCTS.filter((p) => p.category === 'merchandise').forEach(push);
  return picks.slice(0, limit);
}

export function getPriceBounds() {
  const prices = PRODUCTS.map((p) => p.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function getMakes() {
  return MAKES.map((m) => ({ ...m, featured: FEATURED_MAKE_IDS.includes(m.id) }));
}

export function getYearOptions(makeId, model) {
  const make = getMake(makeId);
  if (!make || !model) return [{ value: 'any', label: 'Any year' }];
  const ranges = new Map();
  for (const p of PRODUCTS) {
    if (p.category === 'merchandise') continue;
    if (!p.fitment.makes.some((m) => m.key === makeId)) continue;
    if (!modelMatches(p.fitment.bikeText, model)) continue;
    if (p.fitment.years) {
      const { min, max } = p.fitment.years;
      if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1900 || max > 2100) continue;
      for (let year = min; year <= max; year++) {
        const label = String(year);
        ranges.set(label, { value: label, label });
      }
    }
  }
  const options = [{ value: 'any', label: 'Any year' }];
  [...ranges.values()]
    .sort((a, b) => parseInt(b.value, 10) - parseInt(a.value, 10))
    .forEach((r) => options.push(r));
  return options;
}

export function parseYearValue(value) {
  if (value == null || value === '' || value === 'any') return null;
  const parts = String(value).split('-').map((n) => parseInt(n, 10)).filter((n) => !Number.isNaN(n));
  if (!parts.length) return null;
  return { min: Math.min(...parts), max: Math.max(...parts) };
}

function matchBike(product, { makeId, model, yearRange }) {
  if (product.category === 'merchandise') return false;
  if (product.universal) return true;
  if (!product.fitment.makes.some((m) => m.key === makeId)) return false;
  if (!model || !modelMatches(product.fitment.bikeText, model)) return false;
  if (yearRange && (!product.fitment.years || product.fitment.years.min > yearRange.min || product.fitment.years.max < yearRange.max)) return false;
  return true;
}

export function getFitmentMatches(selection = {}) {
  const make = getMakeByLabel(selection.make) || getMake(selection.make);
  if (!make) return [];
  const model = selection.model || '';
  if (!model) return [];
  let yearRange = null;
  if (selection.year && typeof selection.year === 'object') {
    yearRange = selection.year;
  } else if (selection.year && selection.year !== 'any') {
    yearRange = parseYearValue(selection.year);
  }
  const makeId = make.id;
  const matches = PRODUCTS.filter((p) => matchBike(p, { makeId, model, yearRange }));
  return matches.sort((a, b) => {
    if (a.universal !== b.universal) return a.universal ? 1 : -1;
    return byRank(a, b);
  });
}

export function getBestForFamily(makeId, model, family) {
  const matches = getFitmentMatches({ make: makeId, model, year: 'any' });
  return matches.find((p) => p.category === family) || null;
}

// Verified counts for a selected model, computed from the loaded catalogue only.
export function getModelSummary(makeId, model) {
  const make = getMake(makeId);
  if (!make || !model) return { count: 0, specificCount: 0, universalCount: 0, yearOptions: [{ value: 'any', label: 'Any year' }], hasYearData: false };
  const matches = getFitmentMatches({ make: makeId, model, year: 'any' });
  const specificCount = matches.filter((p) => !p.universal).length;
  const yearOptions = getYearOptions(makeId, model);
  return {
    count: matches.length,
    specificCount,
    universalCount: matches.length - specificCount,
    yearOptions,
    hasYearData: yearOptions.length > 1,
  };
}

// Accurate fitment status of one product against the rider's saved motorcycle.
// Uses the same matchBike rules as getFitmentMatches — nothing is guessed.
export function getFitmentStatus(product, selection = {}) {
  if (!product || product.category === 'merchandise') return { status: 'not-applicable', label: '', detail: '', bikeLabel: '' };
  const make = getMakeByLabel(selection.make) || getMake(selection.make);
  const model = selection.model || '';
  const bikeLabel = make && model ? `${make.label} ${model}` : '';
  if (product.universal) {
    return {
      status: 'universal',
      label: bikeLabel ? `Universal fit for your ${bikeLabel}` : 'Universal fit',
      detail: 'Universal products work across motorcycles without model-specific fitment.',
      bikeLabel,
    };
  }
  if (!make || !model) return { status: 'no-bike', label: '', detail: '', bikeLabel: '' };
  let yearRange = null;
  if (selection.year && typeof selection.year === 'object') yearRange = selection.year;
  else if (selection.year && selection.year !== 'any') yearRange = parseYearValue(selection.year);
  if (matchBike(product, { makeId: make.id, model, yearRange })) {
    const yearLabel = selection.year && selection.year !== 'any' ? String(selection.year).replace('-', ' – ') : '';
    return {
      status: 'compatible',
      label: yearLabel ? `Fits your ${bikeLabel} (${yearLabel})` : `Listed for ${bikeLabel} · Check model year`,
      detail: yearLabel
        ? 'Listed for your motorcycle and selected model year in the RD Essentials fitment catalogue.'
        : `Listed for your ${bikeLabel} in the RD Essentials fitment catalogue.`,
      bikeLabel,
    };
  }
  const modelOnlyMatch = Boolean(yearRange) && matchBike(product, { makeId: make.id, model, yearRange: null });
  if (modelOnlyMatch) {
    const years = product.fitment.years ? formatYearRange(product.fitment.years) : '';
    const selectedYear = String(selection.year).replace('-', ' – ');
    return {
      status: 'incompatible',
      label: `Not listed for your ${bikeLabel} (${selectedYear})`,
      detail: years
        ? `This product is listed for ${bikeLabel} model years ${years}, which does not match the year in your garage.`
        : 'Year not verified. Contact support to confirm fitment before ordering.',
      bikeLabel,
    };
  }
  return {
    status: 'incompatible',
    label: `Not listed for your ${bikeLabel}`,
    detail: 'This product is not listed as compatible with the motorcycle in your garage.',
    bikeLabel,
  };
}

// Bounded Levenshtein distance (returns max + 1 once the budget is exceeded).
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// Typo-tolerant token match: exact substring first, then edit distance on whole words
// (1 edit for 4–5 letter tokens, 2 edits for 6+ letters). Used only as a search fallback.
export function fuzzyTokenMatches(text, token) {
  if (!text || !token) return false;
  if (text.includes(token)) return true;
  if (token.length < 4) return false;
  const max = token.length >= 6 ? 2 : 1;
  const words = text.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  for (const w of words) {
    if (Math.abs(w.length - token.length) <= max && editDistance(w, token, max) <= max) return true;
    if (w.length > token.length && editDistance(w.slice(0, token.length), token, 1) <= 1) return true;
  }
  return false;
}

export function searchProducts(query, options = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const limit = options.limit || 60;

  const run = (fields, fuzzy) => {
    const scored = [];
    for (const p of PRODUCTS) {
      const values = {};
      let missing = false;
      for (const f of fields) {
        const v = f.get(p);
        if (v == null) missing = true;
        values[f.key] = v;
      }
      if (missing) continue;
      let score = 0;
      let all = true;
      for (const t of tokens) {
        let s = 0;
        for (const f of fields) {
          const text = values[f.key];
          const hit = fuzzy ? fuzzyTokenMatches(text, t) : text.includes(t);
          if (hit) s += f.weight;
        }
        if (s === 0) {
          all = false;
          break;
        }
        score += s;
      }
      if (!all) continue;
      // Prefer mainline accessories over long-tail DP variants for generic queries
      if (p.category !== 'dp-brake-pads') score += 1.5;
      if (p.inStock) score += 0.2;
      scored.push({ p, score });
    }
    scored.sort((a, b) => b.score - a.score || a.p.price - b.p.price);
    return scored.slice(0, limit).map((s) => s.p);
  };

  const fields = [
    { key: 'title', weight: 10, get: (p) => p.title.toLowerCase() },
    { key: 'cat', weight: 5, get: (p) => p.categoryLabel.toLowerCase() },
    { key: 'bike', weight: 7, get: (p) => (p.fitment.bikeText || '').toLowerCase() },
    { key: 'bullets', weight: 2, get: (p) => p.bullets.join(' ').toLowerCase() },
    { key: 'desc', weight: 0.5, get: (p) => p.description.toLowerCase() },
  ];
  const exact = run(fields, false);
  if (exact.length) return exact;
  // Fallback: only when the strict search returns nothing.
  return run(fields, true);
}

export function listMerchandise() {
  return PRODUCTS.filter((p) => p.category === 'merchandise');
}
