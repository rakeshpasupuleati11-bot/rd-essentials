// Production data adapter boundary for approved WordPress/WooCommerce integration.
// Configure VITE_WOOCOMMERCE_URL (and credentials on the approved server proxy) before enabling.
// Never silently fall back to mock data.
const WOO_BASE = String(import.meta.env.VITE_WOOCOMMERCE_URL || '').replace(/\/+$/, '');
const NOT_CONFIGURED = 'Live WooCommerce/WordPress data source is not configured. No mock data fallback is allowed.';

function fail() {
  throw new Error(NOT_CONFIGURED);
}

export const integrationConfig = {
  wooBase: WOO_BASE,
  configured: Boolean(WOO_BASE),
};

export const listProducts = fail;
export const listCategories = fail;
export const getProductBySlug = fail;
export const getCategoryBySlug = fail;
export const getProductsByCategory = fail;
export const getProductsBySlugs = fail;
export const searchProducts = fail;
export const getFitmentMatches = fail;
export const getFitmentStatus = fail;
export const getModelSummary = fail;
export const getBestForFamily = fail;
export const getFeaturedProducts = fail;
export const getBestSellers = fail;
export const getNewArrivals = fail;
export const getRelatedProducts = fail;
export const getPriceBounds = fail;
export const getMakes = fail;
export const getYearOptions = fail;
export const parseYearValue = fail;
export const listMerchandise = fail;
export const fuzzyTokenMatches = fail;
export const loadFullCatalogue = () => Promise.reject(new Error(NOT_CONFIGURED));
