// Single entry point for catalogue data. UI modules import from here, never adapters directly.
import { DATA_SOURCE } from './config.js';
import * as mockAdapter from './mockAdapter.js';
import * as liveAdapter from './liveAdapter.js';

const adapter = DATA_SOURCE === 'live' ? liveAdapter : mockAdapter;

export { DATA_SOURCE, CURRENCY, DATA_STATUS, STORAGE_KEYS } from './config.js';
export {
  MAKES,
  FEATURED_MAKE_IDS,
  getMake,
  getMakeByLabel,
  getMakeCode,
  modelMatches,
  formatYearRange,
} from './bikes.js';

export const listProducts = () => adapter.listProducts();
export const listCategories = () => adapter.listCategories();
export const getProductBySlug = (slug) => adapter.getProductBySlug(slug);
export const getCategoryBySlug = (slug) => adapter.getCategoryBySlug(slug);
export const getProductsByCategory = (category) => adapter.getProductsByCategory(category);
export const getProductsBySlugs = (slugs) => adapter.getProductsBySlugs(slugs);
export const getFeaturedProducts = () => adapter.getFeaturedProducts();
export const getBestSellers = () => adapter.getBestSellers();
export const getNewArrivals = () => adapter.getNewArrivals();
export const getRelatedProducts = (product, limit) => adapter.getRelatedProducts(product, limit);
export const getPriceBounds = () => adapter.getPriceBounds();
export const getMakes = () => adapter.getMakes();
export const getYearOptions = (makeId, model) => adapter.getYearOptions(makeId, model);
export const parseYearValue = (value) => adapter.parseYearValue(value);
export const searchProducts = (query, options) => adapter.searchProducts(query, options);
export const getFitmentMatches = (selection) => adapter.getFitmentMatches(selection);
export const getFitmentStatus = (product, selection) => adapter.getFitmentStatus(product, selection);
export const getModelSummary = (makeId, model) => adapter.getModelSummary(makeId, model);
export const getBestForFamily = (makeId, model, family) => adapter.getBestForFamily(makeId, model, family);
export const listMerchandise = () => adapter.listMerchandise();
export const fuzzyTokenMatches = (text, token) => adapter.fuzzyTokenMatches(text, token);
export const loadFullCatalogue = () => (typeof adapter.loadFullCatalogue === 'function' ? adapter.loadFullCatalogue() : Promise.resolve());

// Shared money formatter for the Indian storefront (INR).
export function formatMoney(amount, currency) {
  const code = currency || 'INR';
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '';
  const isWhole = Number.isInteger(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount);
}

export const formatPrice = (amount) => formatMoney(amount, 'INR');

// "FlashX for Hero Xpulse 200" -> "Hero Xpulse 200" (short label for fitment chips)
export const formatBikeLabel = (makeLabel, model) => [makeLabel, model].filter(Boolean).join(' ');
