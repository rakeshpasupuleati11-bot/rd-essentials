// Curated motorcycle makes/models used by the bike selector, compatibility finder
// and configurator. Every model listed here is matched against real catalogue fitment
// text (see mockAdapter.getFitmentMatches) — nothing is matched by guesswork.

export const MAKES = [
  {
    id: 'bmw',
    label: 'BMW',
    representative: 'BMW G 310 GS',
    image: '/assets/images/bikes/bmw.webp',
    models: ['R 1250 GS', 'R 1250 GSA', 'R 1250 R', 'R 1250 RS', 'R 1200 GS', 'R 1200 GSA', 'R 1200 R', 'R 1200 RS', 'F 750 GS', 'F 850 GS', 'F 850 GSA', 'F 900 GS', 'F 900 GSA', 'F 900 XR', 'F 900 RC', 'G 310 R', 'S 1000 R', 'S 1000 RR', 'S 1000 XR', 'M 1000 RR'],
  },
  {
    id: 'royal-enfield',
    label: 'Royal Enfield',
    representative: 'Royal Enfield Continental GT 650',
    image: '/assets/images/bikes/royal-enfield.webp',
    models: ['Classic 350', 'Classic 650', 'Himalayan 411', 'Himalayan 450', 'Scram 411', 'Meteor 350', 'Super Meteor 650', 'Interceptor 650', 'Continental GT 650', 'Guerrilla 450', 'Shotgun 650', 'Bear 650', 'Electra 350'],
  },
  {
    id: 'ktm',
    label: 'KTM',
    representative: 'KTM Duke 390',
    image: '/assets/images/bikes/ktm.webp',
    models: ['Adventure 390', 'Adventure 250', 'Duke 390'],
  },
  {
    id: 'triumph',
    label: 'Triumph',
    representative: 'Triumph Scrambler 400 X',
    image: '/assets/images/bikes/triumph.webp',
    models: ['Speed 400', 'Scrambler 400X', 'Street Triple 675', 'Street Triple 765 RS', 'Street Twin', 'Street Scrambler 900', 'Bonneville T100', 'Bonneville T120', 'Trident 660', 'Tiger 660', 'Tiger 800', 'Tiger 850', 'Tiger 900', 'Tiger 1200'],
  },
  {
    id: 'kawasaki',
    label: 'Kawasaki',
    representative: 'Kawasaki Z900',
    image: '/assets/images/bikes/kawasaki.webp',
    models: ['Ninja 300', 'Ninja 400', 'Ninja 650', 'Ninja 1000', 'Ninja H2', 'Z 650', 'Z 650 RS', 'Z 800', 'Z 900', 'Z 1000', 'Versys 300', 'Versys 650', 'Versys 1000', 'ER-6n', 'ZX 6R', 'ZX 10R', 'ZX 14R'],
  },
  {
    id: 'hero',
    label: 'Hero',
    representative: 'Hero XPulse 210',
    image: '/assets/images/bikes/hero.webp',
    models: ['Xpulse 200', 'Xpulse 210'],
  },
  {
    id: 'honda',
    label: 'Honda',
    representative: 'Honda CB350RS',
    image: '/assets/images/bikes/honda.webp',
    models: ['CBR 250', 'CB 350 RS', 'CB 350 H\'Ness', 'CBR 650 F', 'CBR 650 R', 'CBR 1000 RR', 'Africa Twin', 'XL 750 Transalp'],
  },
  {
    id: 'bajaj',
    label: 'Bajaj',
    representative: 'Bajaj Dominar 400',
    image: '/assets/images/bikes/bajaj.webp',
    models: ['Dominar 400', 'Pulsar 220F', 'Pulsar 150', 'Pulsar N250', 'NS 125', 'NS 160', 'NS 200', 'Avenger 160 Street', 'Avenger 220 Cruise'],
  },
  {
    id: 'yamaha',
    label: 'Yamaha',
    representative: 'Yamaha MT-15',
    image: '/assets/images/bikes/yamaha.webp',
    models: ['FZ 16', 'FZ 25', 'Fazer 25', 'MT-15', 'R15 V3', 'R15 V4', 'R3', 'R1', 'R6'],
  },
  {
    id: 'suzuki',
    label: 'Suzuki',
    representative: 'Suzuki V-Strom SX 250',
    image: '/assets/images/bikes/suzuki.webp',
    models: ['Gixxer 150', 'Gixxer 250', 'Hayabusa', 'V-Strom 250 SX', 'V-Strom 650', 'V-Strom 800 DE', 'GSX 750', 'GSX 1000'],
  },
  {
    id: 'tvs',
    label: 'TVS',
    representative: 'TVS Apache RTR 200 4V',
    image: '/assets/images/bikes/tvs.webp',
    models: ['RTR 160', 'RTR 200', 'RR 310'],
  },
  {
    id: 'aprilia',
    label: 'Aprilia',
    representative: 'Aprilia RS 457',
    image: '/assets/images/bikes/aprilia.webp',
    imageUnavailable: true,
    models: ['RS 457', 'SR 125', 'SR 160', 'SXR 160'],
  },
  {
    id: 'ducati',
    label: 'Ducati',
    representative: 'Ducati Monster 821',
    image: '/assets/images/bikes/ducati.webp',
    models: ['Panigale V4', 'Panigale 959', 'Panigale 899', 'Monster 821', 'Monster 937', 'Scrambler 800', 'Scrambler 1100', 'Multistrada V4', 'Multistrada V2 937', 'Desert X', 'Diavel 1260', 'Hypermotard 950', 'Super Sport 937'],
  },
  {
    id: 'harley-davidson',
    label: 'Harley-Davidson',
    representative: 'Harley-Davidson Iron 883',
    image: '/assets/images/bikes/harley-davidson.webp',
    imageUnavailable: true,
    models: ['Forty Eight', 'Iron 883', 'Street 750'],
  },
  {
    id: 'benelli',
    label: 'Benelli',
    representative: 'Benelli TRK 502',
    image: '/assets/images/bikes/benelli.webp',
    imageUnavailable: true,
    models: ['TRK 502', 'TRK 502X', 'Leoncino 500', 'TNT 600i', 'TNT 899', 'BN 302'],
  },
  {
    id: 'husqvarna',
    label: 'Husqvarna',
    representative: 'Husqvarna Svartpilen',
    image: '/assets/images/bikes/husqvarna.webp',
    imageUnavailable: true,
    models: ['Svartpilen'],
  },
  {
    id: 'jawa',
    label: 'Jawa',
    representative: 'Jawa 42',
    image: '/assets/images/bikes/jawa.webp',
    models: ['Jawa 42'],
  },
  {
    id: 'mahindra',
    label: 'Mahindra',
    representative: 'Mahindra Mojo 300',
    image: '/assets/images/bikes/mahindra.webp',
    imageUnavailable: true,
    models: ['Mojo 300'],
  },
];

// Makes shown as quick chips in the finder hero (in reference order).
export const FEATURED_MAKE_IDS = ['royal-enfield', 'ktm', 'triumph', 'bmw', 'kawasaki'];

// Consistent two-letter typographic brand marks (not third-party logos).
const MAKE_CODES = {
  bmw: 'BM',
  'royal-enfield': 'RE',
  ktm: 'KT',
  triumph: 'TR',
  kawasaki: 'KW',
  hero: 'HE',
  honda: 'HO',
  bajaj: 'BA',
  yamaha: 'YA',
  suzuki: 'SU',
  tvs: 'TV',
  aprilia: 'AP',
  ducati: 'DU',
  'harley-davidson': 'HD',
  benelli: 'BE',
  husqvarna: 'HV',
  jawa: 'JA',
  mahindra: 'MA',
};

export function getMakeCode(makeId) {
  if (!makeId) return '';
  return MAKE_CODES[makeId] || String(makeId).slice(0, 2).toUpperCase();
}

export function getMake(makeId) {
  return MAKES.find((m) => m.id === makeId) || null;
}

export function getMakeByLabel(label) {
  if (!label) return null;
  const wanted = String(label).toLowerCase().trim();
  return MAKES.find((m) => m.id === wanted || m.label.toLowerCase() === wanted) || null;
}

export function modelPattern(model) {
  const tokens = String(model || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!tokens.length) return null;
  const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${tokens.map(escape).join('[\\s-]*')}(?![a-z0-9])`, 'i');
}

export function modelMatches(text, model) {
  const pattern = modelPattern(model);
  return pattern ? pattern.test(String(text || '')) : false;
}

export function formatYearRange(range) {
  if (!range) return '';
  return range.min === range.max ? String(range.min) : `${range.min} – ${range.max}`;
}

export function rangeOverlaps(a, b) {
  if (!a || !b) return true;
  return a.min <= b.max && b.min <= a.max;
}
