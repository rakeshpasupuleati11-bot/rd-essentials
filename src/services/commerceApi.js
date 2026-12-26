// Production commerce integration boundary.
// Demo flows stay in src/state/store.js (localStorage, rd_demo_* keys).
// Set VITE_COMMERCE_API_URL only when an approved backend is ready; never fabricate transactions.
const API_BASE = String(import.meta.env.VITE_COMMERCE_API_URL || '').replace(/\/+$/, '');

export const commerceConfig = {
  apiBase: API_BASE,
  mode: API_BASE ? 'live' : 'demo',
  isConfigured: Boolean(API_BASE),
};

export class BackendNotConfiguredError extends Error {
  constructor(capability) {
    super(`${capability} requires an approved commerce backend. No request was sent.`);
    this.name = 'BackendNotConfiguredError';
    this.code = 'BACKEND_NOT_CONFIGURED';
  }
}

async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  if (!API_BASE) throw new BackendNotConfiguredError(path);
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  let data = null;
  try { data = await response.json(); } catch { /* non-json response */ }
  if (!response.ok) {
    const error = new Error((data && data.message) || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const commerceApi = {
  // Orders & inventory
  createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
  getOrder: (id) => request(`/orders/${encodeURIComponent(id)}`),
  checkInventory: (items) => request('/inventory/check', { method: 'POST', body: { items } }),
  // Payments (requires approved gateway + credentials)
  createPaymentIntent: (payload) => request('/payments/intent', { method: 'POST', body: payload }),
  // Accounts
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  // Support & marketing
  submitWarranty: (payload) => request('/warranty-registrations', { method: 'POST', body: payload }),
  bookInstallation: (payload) => request('/installation-bookings', { method: 'POST', body: payload }),
  subscribeNewsletter: (email) => request('/newsletter/subscriptions', { method: 'POST', body: { email } }),
};
