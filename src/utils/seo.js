// Client-side SEO head sync for the approval prototype.
// Production metadata will be rendered server-side from the headless WordPress source;
// this module keeps title, description, canonical, Open Graph, Twitter and JSON-LD in
// step with the active route during local review.
import { withBase } from './base.js';

const SITE_NAME = 'RD Essentials';
const DEFAULT_DESCRIPTION =
  'RD Essentials — performance upgrades, control components, brake pads and official merchandise for motorcycles by Race Dynamics India Pvt Ltd.';
const LOGO_PATH = '/assets/images/brand/rd-logo-dark.png';
const CONTACT_EMAIL = 'flashx@racedynamics.com';
const CONTACT_PHONE = '+91 7349279292';

function upsertMeta(attr, key) {
  let node = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attr, key);
    document.head.appendChild(node);
  }
  return node;
}

function upsertLink(rel) {
  let node = document.head.querySelector(`link[rel="${rel}"]`);
  if (!node) {
    node = document.createElement('link');
    node.setAttribute('rel', rel);
    document.head.appendChild(node);
  }
  return node;
}

function absolute(pathOrUrl, origin) {
  if (!pathOrUrl) return '';
  try {
    return new URL(pathOrUrl, origin).href;
  } catch {
    return '';
  }
}

function siteGraph(origin) {
  const root = `${origin}${withBase('/')}`;
  return [
    {
      '@type': 'Organization',
      '@id': `${root}#organization`,
      name: SITE_NAME,
      url: root,
      logo: absolute(withBase(LOGO_PATH), origin),
      description: DEFAULT_DESCRIPTION,
      parentOrganization: { '@type': 'Organization', name: 'Race Dynamics India Pvt Ltd' },
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: CONTACT_EMAIL,
        telephone: CONTACT_PHONE,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${root}#website`,
      name: SITE_NAME,
      url: root,
      publisher: { '@id': `${root}#organization` },
    },
  ];
}

export function applySeo({ title, description, path, image, type = 'website', jsonLd = null, noindex = false } = {}) {
  const origin = window.location.origin;
  const fullTitle = title ? `${title} — ${SITE_NAME}` : SITE_NAME;
  const desc = String(description || DEFAULT_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 160);
  const cleanPath = String(path || '/').split('?')[0].split('#')[0] || '/';
  const canonical = `${origin}${withBase(cleanPath === '/' ? '/' : cleanPath.replace(/\/+$/, ''))}`;

  document.title = fullTitle;

  upsertMeta('name', 'description').setAttribute('content', desc);
  upsertMeta('name', 'robots').setAttribute('content', noindex ? 'noindex, nofollow' : 'index, follow');
  upsertLink('canonical').setAttribute('href', canonical);

  upsertMeta('property', 'og:site_name').setAttribute('content', SITE_NAME);
  upsertMeta('property', 'og:type').setAttribute('content', type || 'website');
  upsertMeta('property', 'og:title').setAttribute('content', fullTitle);
  upsertMeta('property', 'og:description').setAttribute('content', desc);
  upsertMeta('property', 'og:url').setAttribute('content', canonical);
  const ogImage = image ? absolute(image, origin) : '';
  if (ogImage) {
    upsertMeta('property', 'og:image').setAttribute('content', ogImage);
    upsertMeta('name', 'twitter:image').setAttribute('content', ogImage);
  } else {
    document.head.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach((n) => n.remove());
  }

  upsertMeta('name', 'twitter:card').setAttribute('content', 'summary_large_image');
  upsertMeta('name', 'twitter:title').setAttribute('content', fullTitle);
  upsertMeta('name', 'twitter:description').setAttribute('content', desc);

  let script = document.getElementById('rd-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'rd-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  const pageNodes = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [...siteGraph(origin), ...pageNodes] });
}

// Static meta descriptions for routes that do not supply their own SEO payload.
export const PAGE_DESCRIPTIONS = {
  home: DEFAULT_DESCRIPTION,
  shop: 'Browse the full RD Essentials catalogue — FlashX hazard flash modules, DP brake pads, FuelX & PowerTRONIC, idle control valves, The Switch, The Harness and official merchandise.',
  category: 'Shop RD Essentials products by category — filter by bike, price and availability.',
  compatibility: 'Find RD Essentials products that fit your motorcycle. Select your brand, model and year to see compatible upgrades and accessories.',
  configurator: 'Configure your RD Essentials ride setup with compatible products for your motorcycle.',
  merchandise: 'Official RD Essentials and Race Dynamics merchandise — apparel, caps and riding gear.',
  search: 'Search RD Essentials products, fitment and accessories.',
  wishlist: 'Your saved RD Essentials products.',
  cart: 'Review your RD Essentials cart and proceed to demo checkout.',
  checkout: 'Demo checkout for RD Essentials — no payment is collected and no order is sent.',
  confirmation: 'RD Essentials demo order confirmation.',
  auth: 'Log in or create a demo RD Essentials account stored in this browser only.',
  account: 'Manage your demo RD Essentials orders, saved addresses, wishlist and profile.',
  support: 'RD Essentials support — FAQs, installation guides, warranty and contact options.',
  installation: 'Book professional doorstep installation for RD Essentials products in Bengaluru — transparent charges and flexible slots.',
  blog: 'RD Essentials blogs — rider guides, product deep-dives and tuning notes on FlashX, FuelX, PowerTRONIC and motorcycle performance upgrades.',
  'blog-post': 'RD Essentials blogs — rider guides, product deep-dives and tuning notes.',
  about: 'About RD Essentials and Race Dynamics — performance essentials engineered for performance, safety and control.',
  policies: 'RD Essentials store policies — shipping, returns, privacy, terms and warranty.',
};
