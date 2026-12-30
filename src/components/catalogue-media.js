import { el } from '../utils/dom.js';
import { CLIENT_IMAGES } from '../data/clientImages.js';

// The client photographed the harness and switch together. Window each
// package separately for category art without changing the SKU photography.
export function packageArt(key, className = '') {
  const src = key === 'flashx' ? CLIENT_IMAGES.flashProducts :
    ['the-switch', 'the-harness'].includes(key) ? CLIENT_IMAGES.harnessSwitch : null;
  return src && el('span', { class: 'pack-window pack-window--' + key, 'aria-hidden': 'true' },
    el('img', { src, class: className, alt: '', decoding: 'async' }));
}

// Remove only near-white paper connected to the outer edges. Interior labels,
// part numbers and the source image stay intact. Limit work to small masks.
const masks = new Map();
function edgeMask(img) {
  const scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  const w = canvas.width = Math.round(img.naturalWidth * scale);
  const h = canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return '';
  ctx.drawImage(img, 0, 0, w, h);
  const frame = ctx.getImageData(0, 0, w, h);
  const rgba = frame.data;
  const queue = new Uint32Array(w * h);
  let count = 0;
  function visit(n) {
    const i = n * 4;
    if (!rgba[i+3] || Math.min(rgba[i], rgba[i+1], rgba[i+2]) < 218) return;
    rgba[i+3] = 0;
    queue[count++] = n;
  }
  for (let x=0; x<w; x++) { visit(x); visit((h-1)*w+x); }
  for (let y=0; y<h; y++) { visit(y*w); visit(y*w+w-1); }
  for (let j=0; j<count; j++) {
    const n = queue[j];
    if (n%w) visit(n-1);
    if (n%w < w-1) visit(n+1);
    if (n>=w) visit(n-w);
    if (n<w*(h-1)) visit(n+w);
  }
  if (count < w*h*.015 || count > w*h*.93) return '';
  for (let i=0; i<rgba.length; i+=4) rgba[i]=rgba[i+1]=rgba[i+2]=0;
  ctx.putImageData(frame,0,0);
  return 'url(' + canvas.toDataURL() + ')';
}

export function applyStudioMask({ target: img }) {
  if (!(img instanceof HTMLImageElement)) return;
  if (img.style.maskImage) img.style.removeProperty('mask-image');
  const url = new URL(img.currentSrc || img.src);
  if (url.origin !== location.origin || !/\/(products\/(dp-brake-pads|flashx|the-switch|idle-control-valve)\/|client\/harness-studio\.jpg)/.test(url.pathname)) return;
  if (!img.closest('.product-banner__product,.shop-display,.product-zoom__frame,.product-hero__main,.race-photo,.quick-view__media,.kit__media')) return;
  if (!masks.has(url.href)) {
    if (masks.size >= 40) masks.delete(masks.keys().next().value);
    masks.set(url.href, edgeMask(img));
  }
  img.style.maskImage = masks.get(url.href);
}
