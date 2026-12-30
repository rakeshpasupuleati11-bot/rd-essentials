// Data source configuration for the approval prototype.
// 'mock' = real RD product data captured in src/data/catalogue.json (images served locally).
// 'live' = reserved for the production headless WordPress/Next.js integration.
export const DATA_SOURCE = import.meta.env.VITE_DATA_SOURCE === 'live' ? 'live' : 'mock';
export const CURRENCY = 'INR';

export const DATA_STATUS = {
  PENDING: 'pending-approval',
  AVAILABLE: 'available',
};

// Prototype-only store keys. Everything saved here stays in this browser (localStorage).
export const STORAGE_KEYS = {
  cart: 'rd_demo_cart_v1',
  wishlist: 'rd_demo_wishlist_v1',
  user: 'rd_demo_user_v1',
  orders: 'rd_demo_orders_v1',
  bike: 'rd_demo_bike_v1',
  garage: 'rd_demo_garage_v1',
  address: 'rd_demo_address_v1',
  contacts: 'rd_demo_contacts_v1',
  warranty: 'rd_demo_warranty_v1',
  installation: 'rd_demo_installation_v1',
  coupon: 'rd_demo_coupon_v1',
  reviews: 'rd_demo_reviews_v1',
  recent: 'rd_demo_recent_v1',
  newsletter: 'rd_demo_newsletter_v1',
};
