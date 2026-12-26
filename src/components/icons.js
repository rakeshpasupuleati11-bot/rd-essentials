// Inline SVG line-icon set (no icon font, no external requests).
const NS = 'http://www.w3.org/2000/svg';

// Each icon is a list of [tag, attrs] primitives on a 24x24 grid, drawn with currentColor strokes.
const ICONS = {
  search: [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'M21 21l-4.3-4.3' }]],
  user: [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4 21c0-4 3.6-7 8-7s8 3 8 7' }]],
  cart: [
    ['path', { d: 'M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6.2' }],
    ['circle', { cx: 10, cy: 20.3, r: 1.2 }],
    ['circle', { cx: 17.5, cy: 20.3, r: 1.2 }],
  ],
  heart: [['path', { d: 'M12 20.3 4.7 13a4.8 4.8 0 0 1 6.8-6.8l.5.5.5-.5A4.8 4.8 0 0 1 19.3 13z' }]],
  chevronDown: [['path', { d: 'M6 9l6 6 6-6' }]],
  chevronLeft: [['path', { d: 'M15 5l-7 7 7 7' }]],
  chevronRight: [['path', { d: 'M9 5l7 7-7 7' }]],
  arrowRight: [['path', { d: 'M4 12h15M13 6l6 6-6 6' }]],
  arrowLeft: [['path', { d: 'M20 12H5M11 6l-6 6 6 6' }]],
  arrowUpRight: [['path', { d: 'M7 17L17 7M8 7h9v9' }]],
  close: [['path', { d: 'M6 6l12 12M18 6L6 18' }]],
  menu: [['path', { d: 'M4 7h16M4 12h16M4 17h16' }]],
  truck: [
    ['path', { d: 'M2 6h11v10H2zM13 9h4l4 3v4h-8z' }],
    ['circle', { cx: 6.5, cy: 18, r: 1.8 }],
    ['circle', { cx: 17, cy: 18, r: 1.8 }],
  ],
  shield: [['path', { d: 'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z' }], ['path', { d: 'M8.5 12l2.5 2.5 4.5-5' }]],
  check: [['path', { d: 'M4.5 12.5l5 5 10-11' }]],
  bolt: [['path', { d: 'M13 2L4 14h7l-1 8 9-12h-7z' }]],
  plug: [['path', { d: 'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5' }]],
  droplet: [['path', { d: 'M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z' }]],
  spark: [['path', { d: 'M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z' }], ['path', { d: 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z' }]],
  layers: [['path', { d: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5' }]],
  grid: [
    ['rect', { x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 13.5, y: 3.5, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 13.5, y: 13.5, width: 7, height: 7, rx: 1.5 }],
  ],
  sliders: [
    ['path', { d: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0' }],
    ['circle', { cx: 16, cy: 6, r: 2 }],
    ['circle', { cx: 10, cy: 12, r: 2 }],
    ['circle', { cx: 18, cy: 18, r: 2 }],
  ],
  refresh: [['path', { d: 'M20 11a8 8 0 0 0-14.3-4.3L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.3L20 16M20 20v-4h-4' }]],
  info: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 11v5' }], ['circle', { cx: 12, cy: 7.6, r: 0.6, fill: 'currentColor' }]],
  phone: [['path', { d: 'M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z' }]],
  mail: [['rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 }], ['path', { d: 'M3 7l9 6 9-6' }]],
  mapPin: [['path', { d: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z' }], ['circle', { cx: 12, cy: 10, r: 2.5 }]],
  clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3.5 2' }]],
  play: [['path', { d: 'M8 5l11 7-11 7z', fill: 'currentColor' }]],
  plus: [['path', { d: 'M12 5v14M5 12h14' }]],
  minus: [['path', { d: 'M5 12h14' }]],
  trash: [['path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' }]],
  filter: [['path', { d: 'M3 5h18l-7 8v6l-4-2v-4z' }]],
  bike: [
    ['circle', { cx: 5.5, cy: 17, r: 3.2 }],
    ['circle', { cx: 18.5, cy: 17, r: 3.2 }],
    ['path', { d: 'M5.5 17l4-7h5l2 7M9.5 10l-1.5-3h3M14.5 10l3-4h2.5M14.5 10h4v7' }],
  ],
  gauge: [['path', { d: 'M4 16a8 8 0 1 1 16 0' }], ['path', { d: 'M12 16l4-5' }], ['circle', { cx: 12, cy: 16, r: 1.3 }]],
  flag: [['path', { d: 'M5 21V4M5 4h12l-2 4 2 4H5' }]],
  lightbulb: [['path', { d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5.5 1.1.5 2.1h6c0-1-.1-1.6.5-2.1A6 6 0 0 0 12 3z' }]],
  package: [['path', { d: 'M12 2l9 5v10l-9 5-9-5V7zM12 22V12M3 7l9 5 9-5' }]],
  lock: [['rect', { x: 5, y: 11, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8 11V8a4 4 0 0 1 8 0v3' }]],
  instagram: [['rect', { x: 3.5, y: 3.5, width: 17, height: 17, rx: 5 }], ['circle', { cx: 12, cy: 12, r: 4 }], ['circle', { cx: 17.2, cy: 6.8, r: 0.7, fill: 'currentColor' }]],
  youtube: [['rect', { x: 2.5, y: 6, width: 19, height: 12, rx: 4 }], ['path', { d: 'M10 9.5l5 2.5-5 2.5z', fill: 'currentColor' }]],
  facebook: [['path', { d: 'M14 21v-8h3l.5-4H14V7.5c0-1 .3-1.5 1.5-1.5H18V2.5h-3c-3 0-5 1.8-5 5V9H7v4h3v8z' }]],
  whatsapp: [['path', { d: 'M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2A8 8 0 1 1 20 11.5z' }], ['path', { d: 'M9 8.5c0 3.5 2.5 6 6 6l1-1.5-2-1-1 1c-1-.5-1.8-1.3-2.3-2.3l1-1-1-2z' }]],
  headset: [['path', { d: 'M4 13a8 8 0 0 1 16 0M4 13v4a2 2 0 0 0 2 2h2v-6H4M20 13v4a2 2 0 0 1-2 2h-2v-6h4' }]],
  award: [['circle', { cx: 12, cy: 9, r: 6 }], ['path', { d: 'M8.5 14.5L7 22l5-2.5L17 22l-1.5-7.5' }]],
  zoom: [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'M21 21l-4.3-4.3M8 11h6M11 8v6' }]],
  calendar: [['rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }], ['path', { d: 'M3 10h18M8 3v4M16 3v4' }]],
  upload: [['path', { d: 'M12 16V4M7 9l5-5 5 5M4 20h16' }]],
  logout: [['path', { d: 'M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9' }]],
  card: [['rect', { x: 2.5, y: 5, width: 19, height: 14, rx: 2 }], ['path', { d: 'M2.5 10h19M6 15h4' }]],
  cash: [['rect', { x: 2.5, y: 6, width: 19, height: 12, rx: 2 }], ['circle', { cx: 12, cy: 12, r: 2.5 }], ['path', { d: 'M6 9.5v5M18 9.5v5' }]],
  flame: [['path', { d: 'M12 22c4 0 7-2.8 7-6.5 0-4.5-4.5-6.5-4-11.5-3 1.5-5 4-5 6.5-1-.5-1.5-1.5-1.5-2.5C6.5 10 5 12.5 5 15.5 5 19.2 8 22 12 22z' }]],
  star: [['path', { d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' }]],
  eye: [['path', { d: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  tag: [['path', { d: 'M3 12V4h8l10 10-8 8z' }], ['circle', { cx: 7.5, cy: 8.5, r: 1.3 }]],
  tool: [['path', { d: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z' }]],
  home: [['path', { d: 'M3 11l9-8 9 8M5 10v10h14V10' }]],
  share: [['circle', { cx: 18, cy: 5, r: 2.2 }], ['circle', { cx: 6, cy: 12, r: 2.2 }], ['circle', { cx: 18, cy: 19, r: 2.2 }], ['path', { d: 'M8 11l8-4.6M8 13l8 4.6' }]],
};

export function icon(name, { size = 20, cls = '', strokeWidth = 1.8 } = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', strokeWidth);
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', `icon ${cls}`.trim());
  for (const [tag, attrs] of ICONS[name] || ICONS.info) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
  }
  return svg;
}

export const iconNames = Object.keys(ICONS);
