import { clientVariantImage } from '../data/clientImages.js';
// Demo client-side store for the approval prototype.
// All state lives in localStorage under rd_demo_* keys and is explicitly demo-only:
// there is no backend, no real payment and no real account system.
import { STORAGE_KEYS, getProductBySlug, getFitmentMatches, formatPrice } from '../data/index.js';

const listeners = new Set();

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode) — state stays in memory for this page view */
  }
}

function emit(type) {
  listeners.forEach((fn) => {
    try {
      fn(type);
    } catch (err) {
      console.error(err);
    }
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* ---------------- Cart ---------------- */
function readCart() {
  const raw = read(STORAGE_KEYS.cart, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((line) => line && typeof line.slug === 'string' && line.qty > 0);
}

export function getCart() {
  return readCart();
}

export function cartLines() {
  const lines = [];
  for (const line of readCart()) {
    const product = getProductBySlug(line.slug);
    if (!product) continue;
    const variant = product.variants.find((v) => v.id === line.variantId) || product.variants[0];
    if (!variant) continue;
    lines.push({
      slug: product.slug,
      variantId: variant.id,
      variantTitle: product.variants.length > 1 || variant.title !== 'Default Title' ? variant.title : '',
      title: product.title,
      cardTitle: shortTitle(product),
      price: variant.price,
      qty: Math.min(10, Math.max(1, line.qty)),
      image: clientVariantImage(product, variant) || product.images[0],
      hasAlpha: product.hasAlpha,
      category: product.category,
      lineTotal: variant.price * Math.min(10, Math.max(1, line.qty)),
    });
  }
  return lines;
}

export function shortTitle(product) {
  if (product.category === 'the-switch') return 'The Switch';
  if (product.category === 'the-harness') return 'The Harness';
  if (product.category === 'flashx') return 'FlashX';
  if (product.category === 'idle-control-valve') return 'Manual Idle Control Valve';
  if (product.category === 'merchandise') return product.title.replace(/^Race Dynamics\s+/i, 'RD ');
  return product.title.replace(/^DP\s+(Sintered\s+)?Brake Pads\s+for\s+/i, 'DP Brake Pads — ');
}

export function cartCount() {
  return readCart().reduce((sum, l) => sum + (l.qty || 0), 0);
}

export function cartSubtotal() {
  return cartLines().reduce((sum, l) => sum + l.lineTotal, 0);
}

export function addToCart(slug, variantId, qty = 1) {
  const product = getProductBySlug(slug);
  if (!product) return false;
  const variant = product.variants.find((v) => v.id === String(variantId)) || product.variants[0];
  if (!variant) return false;
  const cart = readCart();
  const existing = cart.find((l) => l.slug === slug && l.variantId === variant.id);
  if (existing) {
    existing.qty = Math.min(10, existing.qty + qty);
  } else {
    cart.push({ slug, variantId: variant.id, qty: Math.min(10, Math.max(1, qty)) });
  }
  write(STORAGE_KEYS.cart, cart);
  emit('cart');
  return true;
}

export function updateCartQty(slug, variantId, qty) {
  let cart = readCart();
  if (qty <= 0) {
    cart = cart.filter((l) => !(l.slug === slug && l.variantId === variantId));
  } else {
    const line = cart.find((l) => l.slug === slug && l.variantId === variantId);
    if (line) line.qty = Math.min(10, qty);
  }
  write(STORAGE_KEYS.cart, cart);
  emit('cart');
}

export function removeFromCart(slug, variantId) {
  updateCartQty(slug, variantId, 0);
}

export function clearCart() {
  write(STORAGE_KEYS.cart, []);
  emit('cart');
}

/* ---------------- Demo offers (coupons) ---------------- */
// Demo-only offer codes for the prototype. Real promotions must be configured
// in the production commerce backend before launch.
export const COUPONS = {
  RIDE10: { code: 'RIDE10', label: '10% off up to ₹500', type: 'percent', value: 10, max: 500, min: 999 },
  RD200: { code: 'RD200', label: 'Flat ₹200 off', type: 'flat', value: 200, max: null, min: 2999 },
};

export function getCoupon() {
  const saved = read(STORAGE_KEYS.coupon, null);
  if (!saved || !saved.code || !COUPONS[saved.code]) return null;
  return COUPONS[saved.code];
}

export function applyCoupon(input) {
  const code = String(input || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'Enter a coupon code.' };
  const rule = COUPONS[code];
  if (!rule) return { ok: false, error: 'That code is not valid. Demo codes: RIDE10, RD200.' };
  const subtotal = cartSubtotal();
  if (subtotal <= 0) return { ok: false, error: 'Add a product to your cart first.' };
  if (subtotal < rule.min) return { ok: false, error: `${code} needs a minimum order of ${formatPrice(rule.min)}.` };
  write(STORAGE_KEYS.coupon, { code });
  emit('cart');
  return { ok: true, coupon: rule };
}

export function removeCoupon() {
  write(STORAGE_KEYS.coupon, null);
  emit('cart');
}

export function couponDiscount(subtotal = cartSubtotal()) {
  const rule = getCoupon();
  if (!rule || subtotal < rule.min) return 0;
  const raw = rule.type === 'percent' ? Math.round((subtotal * rule.value) / 100) : rule.value;
  return Math.min(raw, rule.max == null ? raw : rule.max, subtotal);
}

export function cartTotal() {
  const subtotal = cartSubtotal();
  return Math.max(0, subtotal - couponDiscount(subtotal));
}

/* ---------------- Wishlist ---------------- */
export function getWishlist() {
  const raw = read(STORAGE_KEYS.wishlist, []);
  return Array.isArray(raw) ? raw.filter((s) => typeof s === 'string' && getProductBySlug(s)) : [];
}

export function isWishlisted(slug) {
  return getWishlist().includes(slug);
}

export function toggleWishlist(slug) {
  if (!getProductBySlug(slug)) return false;
  const list = getWishlist();
  const idx = list.indexOf(slug);
  let added;
  if (idx >= 0) {
    list.splice(idx, 1);
    added = false;
  } else {
    list.push(slug);
    added = true;
  }
  write(STORAGE_KEYS.wishlist, list);
  emit('wishlist');
  return added;
}

export function removeWishlist(slug) {
  write(STORAGE_KEYS.wishlist, getWishlist().filter((s) => s !== slug));
  emit('wishlist');
}

/* ---------------- Demo account ---------------- */
export function getUser() {
  const user = read(STORAGE_KEYS.user, null);
  if (!user || typeof user !== 'object' || !user.email) return null;
  return user;
}

const emailOk = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());

function displayName(name, email) {
  if (name && name.trim()) return name.trim();
  const local = String(email).split('@')[0].replace(/[._-]+/g, ' ');
  return local.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function login({ email, password }) {
  if (!emailOk(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (!password || String(password).length < 4) return { ok: false, error: 'Password must be at least 4 characters.' };
  const prev = getUser();
  const user = {
    name: prev && prev.email === email ? prev.name : displayName('', email),
    email: email.trim().toLowerCase(),
    demo: true,
  };
  write(STORAGE_KEYS.user, user);
  emit('user');
  return { ok: true, user };
}

export function register({ name, email, password }) {
  if (!name || name.trim().length < 2) return { ok: false, error: 'Enter your full name.' };
  if (!emailOk(email)) return { ok: false, error: 'Enter a valid email address.' };
  if (!password || String(password).length < 4) return { ok: false, error: 'Password must be at least 4 characters.' };
  const user = { name: name.trim(), email: email.trim().toLowerCase(), demo: true };
  write(STORAGE_KEYS.user, user);
  emit('user');
  return { ok: true, user };
}

export function logout() {
  write(STORAGE_KEYS.user, null);
  emit('user');
}

/* ---------------- Orders (demo only) ---------------- */
export function getOrders() {
  const orders = read(STORAGE_KEYS.orders, []);
  return Array.isArray(orders) ? orders : [];
}

export function getOrder(id) {
  return getOrders().find((o) => o.id === id) || null;
}

export function lastOrder() {
  const orders = getOrders();
  return orders[0] || null;
}

export function placeOrder(customer) {
  const lines = cartLines();
  if (!lines.length) return { ok: false, error: 'Your cart is empty.' };
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const discount = couponDiscount(subtotal);
  const coupon = getCoupon();
  const orders = getOrders();
  const num = 1000 + orders.length + 1;
  const order = {
    id: `RD-DEMO-${num}`,
    createdAt: new Date().toISOString(),
    status: 'Confirmed (demo)',
    payment: 'Demo order — no payment was collected',
    items: lines.map((l) => ({
      slug: l.slug,
      variantId: l.variantId,
      title: l.title,
      variantTitle: l.variantTitle,
      price: l.price,
      qty: l.qty,
      image: l.image,
    })),
    subtotal,
    discount,
    coupon: discount > 0 && coupon ? coupon.code : null,
    shipping: 0,
    total: Math.max(0, subtotal - discount),
    customer: {
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      notes: customer.notes || '',
      payment: customer.payment || 'Cash on Delivery (demo)',
    },
  };
  write(STORAGE_KEYS.orders, [order, ...orders]);
  write(STORAGE_KEYS.cart, []);
  write(STORAGE_KEYS.coupon, null);
  if (customer.saveAddress) {
    saveAddress({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
    });
  }
  emit('cart');
  emit('orders');
  return { ok: true, order };
}

/* ---------------- Addresses ---------------- */
export function getAddresses() {
  const list = read(STORAGE_KEYS.address, []);
  return Array.isArray(list) ? list : [];
}

export function saveAddress(address) {
  const list = getAddresses();
  list.unshift({ ...address, id: `addr-${Date.now()}` });
  write(STORAGE_KEYS.address, list.slice(0, 5));
  emit('address');
}

export function removeAddress(id) {
  write(STORAGE_KEYS.address, getAddresses().filter((a) => a.id !== id));
  emit('address');
}

/* ---------------- Bike selection / My Garage ----------------
   Temporary finder selection is in-memory only (cleared on refresh).
   Explicitly saved garage bikes persist in localStorage under STORAGE_KEYS.garage.
   Saved bikes are never auto-activated after refresh. */
let activeBikeSelection = null;

function validBike(sel) {
  return Boolean(sel && typeof sel === 'object' && sel.make && sel.model);
}

function sameBike(a, b) {
  if (!validBike(a) || !validBike(b)) return false;
  return String(a.make) === String(b.make) && String(a.model) === String(b.model) && String(a.year || 'any') === String(b.year || 'any');
}

function normalizeBike(sel) {
  return {
    make: sel.make,
    makeLabel: sel.makeLabel || '',
    model: sel.model,
    year: sel.year || 'any',
    label: sel.label || '',
  };
}

export function getBikeSelection() {
  return validBike(activeBikeSelection) ? activeBikeSelection : null;
}

// Sets only the in-memory active selection (not persisted).
export function setBikeSelection(selection) {
  activeBikeSelection = validBike(selection) ? normalizeBike(selection) : null;
  emit('bike');
}

export function clearBikeSelection() {
  activeBikeSelection = null;
  emit('bike');
}

export function getGarageBikes() {
  const list = read(STORAGE_KEYS.garage, []);
  return Array.isArray(list) ? list.filter(validBike).map(normalizeBike) : [];
}

export function isBikeSaved(selection) {
  return getGarageBikes().some((b) => sameBike(b, selection));
}

export function saveGarageBike(selection) {
  if (!validBike(selection)) return null;
  const entry = normalizeBike(selection);
  const list = getGarageBikes();
  const idx = list.findIndex((b) => sameBike(b, entry));
  if (idx >= 0) list[idx] = { ...list[idx], ...entry };
  else list.push(entry);
  write(STORAGE_KEYS.garage, list.slice(0, 8));
  emit('garage');
  return entry;
}

export function removeGarageBike(selection) {
  if (!validBike(selection)) return;
  write(STORAGE_KEYS.garage, getGarageBikes().filter((b) => !sameBike(b, selection)));
  if (sameBike(activeBikeSelection, selection)) {
    activeBikeSelection = null;
    emit('bike');
  }
  emit('garage');
}

export function activateGarageBike(selection) {
  if (!validBike(selection)) return;
  activeBikeSelection = normalizeBike(selection);
  emit('bike');
}

export function clearActiveBikeSelection() {
  clearBikeSelection();
}

export function bikeMatches(selection) {
  return selection ? getFitmentMatches(selection) : [];
}

// One-time migration: legacy persisted active bike becomes a saved garage bike,
// never an auto-active selection after refresh.
try {
  const legacy = read(STORAGE_KEYS.bike, null);
  if (validBike(legacy)) {
    const list = getGarageBikes();
    if (!list.some((b) => sameBike(b, legacy))) {
      list.push(normalizeBike(legacy));
      write(STORAGE_KEYS.garage, list.slice(0, 8));
    }
    try { localStorage.removeItem(STORAGE_KEYS.bike); } catch { /* ignore */ }
  }
} catch { /* ignore storage errors */ }

/* ---------------- Demo enquiries (contact / installation / warranty) ---------------- */
function pushDemoRecord(key, record) {
  const list = read(key, []);
  const next = [{ ...record, id: `demo-${Date.now()}`, createdAt: new Date().toISOString() }, ...(Array.isArray(list) ? list : [])];
  write(key, next.slice(0, 20));
  return next[0];
}

export const saveContactMessage = (record) => pushDemoRecord(STORAGE_KEYS.contacts, record);
export const saveWarrantyRegistration = (record) => pushDemoRecord(STORAGE_KEYS.warranty, record);
export const saveInstallationBooking = (record) => pushDemoRecord(STORAGE_KEYS.installation, record);

export function listContactMessages() {
  const list = read(STORAGE_KEYS.contacts, []);
  return Array.isArray(list) ? list : [];
}

export function listWarrantyRegistrations() {
  const list = read(STORAGE_KEYS.warranty, []);
  return Array.isArray(list) ? list : [];
}

export function listInstallationBookings() {
  const list = read(STORAGE_KEYS.installation, []);
  return Array.isArray(list) ? list : [];
}

/* ---------------- Demo product reviews (browser only) ---------------- */
export function getReviews(slug) {
  const raw = read(STORAGE_KEYS.reviews, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r) => r && r.slug === slug && r.rating >= 1 && r.rating <= 5)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function getReviewStats(slug) {
  const list = getReviews(slug);
  if (!list.length) return { count: 0, average: 0 };
  const average = list.reduce((sum, r) => sum + Number(r.rating), 0) / list.length;
  return { count: list.length, average: Math.round(average * 10) / 10 };
}

export function addReview(slug, { name, rating, title, body }) {
  if (!getProductBySlug(slug)) return { ok: false, error: 'Product not found.' };
  const cleanName = String(name || '').trim();
  const cleanBody = String(body || '').trim();
  const stars = Number(rating);
  if (cleanName.length < 2) return { ok: false, error: 'Please enter your name.' };
  if (!(Number.isInteger(stars) && stars >= 1 && stars <= 5)) return { ok: false, error: 'Please choose a star rating.' };
  if (cleanBody.length < 10) return { ok: false, error: 'Please write at least 10 characters in your review.' };
  const raw = read(STORAGE_KEYS.reviews, []);
  const list = Array.isArray(raw) ? raw : [];
  const review = {
    id: `rev-${Date.now()}`,
    slug,
    name: cleanName.slice(0, 60),
    rating: stars,
    title: String(title || '').trim().slice(0, 80),
    body: cleanBody.slice(0, 800),
    createdAt: new Date().toISOString(),
    demo: true,
  };
  write(STORAGE_KEYS.reviews, [review, ...list].slice(0, 200));
  emit('reviews');
  return { ok: true, review };
}

/* ---------------- Recently viewed products (browser only) ---------------- */
export function getRecentlyViewed() {
  const raw = read(STORAGE_KEYS.recent, []);
  return Array.isArray(raw) ? raw.filter((s) => typeof s === 'string' && getProductBySlug(s)) : [];
}

export function pushRecentlyViewed(slug) {
  if (!getProductBySlug(slug)) return;
  const list = getRecentlyViewed().filter((s) => s !== slug);
  list.unshift(slug);
  write(STORAGE_KEYS.recent, list.slice(0, 8));
}

/* ---------------- Newsletter signup (demo, browser only) ---------------- */
export function subscribeNewsletter(email) {
  if (!emailOk(email)) return { ok: false, error: 'Enter a valid email address.' };
  const raw = read(STORAGE_KEYS.newsletter, []);
  const list = Array.isArray(raw) ? raw : [];
  const normalized = String(email).trim().toLowerCase();
  if (!list.includes(normalized)) write(STORAGE_KEYS.newsletter, [normalized, ...list].slice(0, 50));
  return { ok: true };
}
