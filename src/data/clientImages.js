// Original client-supplied product imagery copied from
// "RD Essentials - Website Images" into /assets/images/client/.
export const CLIENT_IMAGES = {
  powertronic: '/assets/images/client/powertronic.jpg',
  fuelx: '/assets/images/client/fuelx.jpg',
  dieseltronic: '/assets/images/client/dieseltronic.jpg',
  r200: '/assets/images/client/r200.jpg',
  dyno: '/assets/images/client/dyno.png',
  ffm: '/assets/images/client/ffm.png',
  speedAdapter: '/assets/images/client/speed-adapter.png',
  speedGovernor: '/assets/images/client/speed-governor.png',
  track: '/assets/images/client/track.png',
  dieseltronicWide: '/assets/images/client/dieseltronic-wide.png',
  dynoWide: '/assets/images/client/dyno-wide.png',
  ffmWide: '/assets/images/client/ffm-wide.png',
  fuelxWide: '/assets/images/client/fuelx-wide.png',
  powertronicWide: '/assets/images/client/powertronic-wide.png',
  r200Wide: '/assets/images/client/r200-wide.png',
  vpmsWide: '/assets/images/client/vpms-wide.png',
  fuelxShopNow: '/assets/images/client/fuelx-shop-now.png',
  powertronicShopNow: '/assets/images/client/powertronic-shop-now.png',
  dieseltronicAlternate: '/assets/images/client/dieseltronic-alternate.png',
  flashProducts: '/assets/images/client/flash-products.png',
  harnessSwitch: '/assets/images/client/harness-switch.png',
  apparel: '/assets/images/client/apparel.png',
  merchandise: '/assets/images/client/merchandise.png',
  installedProduct: '/assets/images/client/installed-product.jpg',
};

export function clientCardImage(product) {
  if (!product) return '';
  if (product.slug === 'the-harness') return '/assets/images/client/harness-studio.jpg';
  const hay = `${product.title || ''} ${product.slug || ''}`.toLowerCase();
  if (hay.includes('powertronic') && product.category === 'fuelx-powertronic') {
    const variants = (product.variants || []).map((v) => String(v.title || '').toLowerCase());
    const hasFuelx = variants.some((v) => v.includes('fuelx'));
    const hasPower = variants.some((v) => v.includes('powertronic'));
    if (hasPower && !hasFuelx) return CLIENT_IMAGES.powertronic;
    if (hasFuelx && !hasPower) return CLIENT_IMAGES.fuelx;
  }
  if (product.category === 'fuelx-powertronic') {
    const variants = (product.variants || []).map((v) => String(v.title || '').toLowerCase());
    const hasFuelx = variants.some((v) => v.includes('fuelx'));
    const hasPower = variants.some((v) => v.includes('powertronic'));
    if (hasPower && !hasFuelx) return CLIENT_IMAGES.powertronic;
    if (hasFuelx) return CLIENT_IMAGES.fuelx;
    if (hay.includes('powertronic')) return CLIENT_IMAGES.powertronic;
    return CLIENT_IMAGES.fuelx;
  }
  return '';
}

export function clientVariantImage(product, variant) {
  if (!product || product.category !== 'fuelx-powertronic') return '';
  const title = String(variant?.title || '').toLowerCase();
  if (title.includes('powertronic')) return CLIENT_IMAGES.powertronic;
  if (title.includes('fuelx')) return CLIENT_IMAGES.fuelx;
  return '';
}
