// Central route manifest for the RD Essentials approval prototype.
// Every route below is a real, deep-linkable page rendered by the shared shell.

export const ROUTES = [
  { id: 'home', path: '/', template: 'home', title: 'Home' },

  { id: 'shop', path: '/shop', template: 'shop', title: 'Shop', nav: 'Shop' },
  { id: 'category', path: '/shop/:category', template: 'category', title: 'Shop' },
  { id: 'product', path: '/product/:slug', template: 'product', title: 'Product' },
  { id: 'find-my-bike', path: '/find-my-bike', template: 'compatibility', title: 'Find My Bike' },
  { id: 'configure', path: '/configure', template: 'configurator', title: 'Configure Your Ride' },
  { id: 'merchandise', path: '/merchandise', template: 'merchandise', title: 'Merchandise' },
  { id: 'search', path: '/search', template: 'search', title: 'Search' },
  { id: 'wishlist', path: '/wishlist', template: 'wishlist', title: 'Wishlist' },
  { id: 'cart', path: '/cart', template: 'cart', title: 'Cart' },
  { id: 'checkout', path: '/checkout', template: 'checkout', title: 'Checkout' },
  { id: 'order-confirmation', path: '/order-confirmation', template: 'confirmation', title: 'Order Confirmation' },
  { id: 'login', path: '/login', template: 'auth', title: 'Login' },
  { id: 'register', path: '/register', template: 'auth', title: 'Register' },
  { id: 'reset-password', path: '/reset-password', template: 'auth', title: 'Reset Password' },
  { id: 'account', path: '/account', template: 'account', title: 'Account' },
  { id: 'account-section', path: '/account/:section', template: 'account', title: 'Account' },
  { id: 'support', path: '/support', template: 'support', title: 'Support' },
  { id: 'contact', path: '/contact', template: 'support', title: 'Contact' },
  { id: 'faq', path: '/faq', template: 'support', title: 'FAQ' },
  { id: 'installation', path: '/installation', template: 'installation', title: 'Doorstep Installation' },
  { id: 'blog', path: '/blog', template: 'blog', title: 'Blogs' },
  { id: 'blog-post', path: '/blog/:slug', template: 'blog-post', title: 'Blogs' },
  { id: 'about', path: '/about', template: 'about', title: 'About Us' },
  { id: 'policies', path: '/policies/:slug', template: 'policies', title: 'Policies' },
  { id: 'warranty', path: '/warranty', template: 'policies', title: 'Warranty' },
];

// Primary navigation (desktop header + mobile drawer). Dropdown groups are defined in the header.
export const NAV_ITEMS = [
  {
    label: 'Shop',
    path: '/shop',
    dropdown: [
      { label: 'All Products', href: '/shop' },
      { label: 'FlashX', href: '/shop/flashx' },
      { label: 'DP Brake Pads', href: '/shop/dp-brake-pads' },
      { label: 'The Switch', href: '/shop/the-switch' },
      { label: 'The Harness', href: '/shop/the-harness' },
      { label: 'Manual Idle Control Valve', href: '/shop/idle-control-valve' },
      { label: 'FuelX & PowerTRONIC', href: '/shop/fuelx-powertronic' },
      { label: 'Merchandise', href: '/merchandise' },
    ],
  },
  {
    label: 'Find My Bike',
    path: '/find-my-bike',
    dropdown: [
      { label: 'Find My Bike', href: '/find-my-bike' },
      { label: 'Configure Your Ride', href: '/configure' },
    ],
  },
  {
    label: 'Support',
    path: '/support',
    dropdown: [
      { label: 'Warranty Registration', href: '/warranty' },
      { label: 'Doorstep Installation', href: '/installation' },
      { label: 'Installation Guides', href: '/support#install' },
      { label: 'FAQs', href: '/faq' },
      { label: 'Contact Us', href: '/contact' },
    ],
  },
  { label: 'Blogs', path: '/blog' },
];

export function getPrimaryNav() {
  return ROUTES.filter((route) => route.nav).map((route) => ({
    path: route.path,
    label: route.nav,
  }));
}

export function getRouteById(id) {
  return ROUTES.find((route) => route.id === id) ?? null;
}
