/**
 * Shared SVG rendering helpers, deterministic PRNG, and option utilities
 * for BİLSEM 3. Sınıf question generators.
 */

export const PALETTE = [
  { id: 'blue', name: 'Mavi', hex: '#2563EB', light: '#DBEAFE' },
  { id: 'red', name: 'Kırmızı', hex: '#DC2626', light: '#FEE2E2' },
  { id: 'green', name: 'Yeşil', hex: '#16A34A', light: '#DCFCE7' },
  { id: 'amber', name: 'Turuncu', hex: '#EA580C', light: '#FFEDD5' },
  { id: 'purple', name: 'Mor', hex: '#7C3AED', light: '#EDE9FE' },
  { id: 'teal', name: 'Turkuaz', hex: '#0D9488', light: '#CCFBF1' },
];

export const SHAPES = [
  { id: 'circle', name: 'daire' },
  { id: 'square', name: 'kare' },
  { id: 'triangle', name: 'üçgen' },
  { id: 'diamond', name: 'eşkenar dörtgen' },
  { id: 'star', name: 'yıldız' },
  { id: 'hexagon', name: 'altıgen' },
  { id: 'plus', name: 'artı' },
];

/**
 * Mulberry32 deterministic PRNG so daily missions stay consistent per date.
 */
export function createRng(seedInput) {
  let seed = 0;
  if (typeof seedInput === 'number') {
    seed = seedInput >>> 0;
  } else {
    const str = String(seedInput || Date.now());
    for (let i = 0; i < str.length; i++) {
      seed = (Math.imul(31, seed) + str.charCodeAt(i)) >>> 0;
    }
  }
  if (seed === 0) seed = 0x9e3779b9;

  return function rng() {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle(rng, arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickDistinct(rng, arr, count) {
  return shuffle(rng, arr).slice(0, count);
}

/**
 * Renders a geometric shape centered at (cx, cy) with radius r.
 * Supports fill styles: 'solid' | 'outline' | 'striped' | 'dot'
 */
export function renderShape(shapeId, {
  cx = 50,
  cy = 50,
  r = 30,
  color = '#2563EB',
  fillStyle = 'solid',
  rotation = 0,
  strokeWidth = 3.5,
} = {}) {
  const fill = fillStyle === 'solid' ? color : (fillStyle === 'outline' ? '#FFFFFF' : '#FFFFFF');
  const stroke = fillStyle === 'solid' ? '#0F172A' : color;
  const sw = fillStyle === 'solid' ? 2.2 : strokeWidth;

  let elem = '';
  switch (shapeId) {
    case 'circle':
      elem = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    case 'square': {
      const s = r * 1.65;
      elem = `<rect x="${(cx - s / 2).toFixed(1)}" y="${(cy - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'triangle': {
      const p1 = `${cx},${(cy - r * 1.08).toFixed(1)}`;
      const p2 = `${(cx + r * 1.02).toFixed(1)},${(cy + r * 0.85).toFixed(1)}`;
      const p3 = `${(cx - r * 1.02).toFixed(1)},${(cy + r * 0.85).toFixed(1)}`;
      elem = `<polygon points="${p1} ${p2} ${p3}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'diamond': {
      const p1 = `${cx},${(cy - r * 1.1).toFixed(1)}`;
      const p2 = `${(cx + r * 0.92).toFixed(1)},${cy}`;
      const p3 = `${cx},${(cy + r * 1.1).toFixed(1)}`;
      const p4 = `${(cx - r * 0.92).toFixed(1)},${cy}`;
      elem = `<polygon points="${p1} ${p2} ${p3} ${p4}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'star': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 1.12 : r * 0.48;
        pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
      }
      elem = `<polygon points="${pts.join(' ')}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'hexagon': {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(cx + Math.cos(ang) * r * 1.05).toFixed(1)},${(cy + Math.sin(ang) * r * 1.05).toFixed(1)}`);
      }
      elem = `<polygon points="${pts.join(' ')}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'plus': {
      const arm = r * 0.95;
      const w = r * 0.36;
      const d = [
        `M ${cx - w} ${cy - arm}`,
        `H ${cx + w} V ${cy - w} H ${cx + arm}`,
        `V ${cy + w} H ${cx + w} V ${cy + arm}`,
        `H ${cx - w} V ${cy + w} H ${cx - arm}`,
        `V ${cy - w} H ${cx - w} Z`,
      ].join(' ');
      elem = `<path d="${d}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'arrow': {
      const h = r * 1.05;
      const hw = r * 0.82;
      const sw2 = r * 0.32;
      const d = [
        `M ${cx} ${cy - h}`,
        `L ${cx + hw} ${cy - h * 0.05}`,
        `H ${cx + sw2} V ${cy + h}`,
        `H ${cx - sw2} V ${cy - h * 0.05}`,
        `H ${cx - hw} Z`,
      ].join(' ');
      elem = `<path d="${d}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'flag': {
      // Asymmetric shape ideal for rotation vs mirror puzzles
      const h = r * 0.95;
      const w = r * 0.85;
      const d = [
        `M ${cx - w * 0.55} ${cy + h}`,
        `V ${cy - h}`,
        `H ${cx + w * 0.85}`,
        `L ${cx + w * 0.25} ${cy - h * 0.35}`,
        `L ${cx + w * 0.85} ${cy + h * 0.15}`,
        `H ${cx - w * 0.2}`,
        `V ${cy + h} Z`,
      ].join(' ');
      elem = `<path d="${d}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
      break;
    }
    case 'lshape': {
      // Asymmetric L-block with corner dot for rotation/mirror tasks
      const s = r * 0.85;
      const t = r * 0.42;
      const d = [
        `M ${cx - s} ${cy - s}`,
        `H ${cx - s + t * 1.3} V ${cy + s - t * 1.3}`,
        `H ${cx + s} V ${cy + s}`,
        `H ${cx - s} Z`,
      ].join(' ');
      elem = `<path d="${d}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />` +
        `<circle cx="${(cx + s * 0.45).toFixed(1)}" cy="${(cy - s * 0.45).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="${color}" stroke="#0F172A" stroke-width="1.8" />`;
      break;
    }
    default:
      elem = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
  }

  let extra = '';
  if (fillStyle === 'dot') {
    extra = `<circle cx="${cx}" cy="${cy}" r="${(r * 0.28).toFixed(1)}" fill="${color}" />`;
  }

  if (rotation !== 0) {
    return `<g transform="rotate(${rotation} ${cx} ${cy})">${elem}${extra}</g>`;
  }
  return `${elem}${extra}`;
}

/**
 * Renders 1..4 small shapes nicely arranged inside a 100x100 cell.
 */
export function renderMultiShapes(shapeId, count, color, fillStyle = 'solid', rotation = 0) {
  const layouts = {
    1: [[50, 50, 28]],
    2: [[31, 50, 19], [69, 50, 19]],
    3: [[50, 29, 16], [30, 68, 16], [70, 68, 16]],
    4: [[32, 32, 15], [68, 32, 15], [32, 68, 15], [68, 68, 15]],
  };
  const coords = layouts[count] || layouts[1];
  return coords
    .map(([cx, cy, r]) => renderShape(shapeId, { cx, cy, r, color, fillStyle, rotation }))
    .join('');
}

export function wrapSvg(inner, width = 100, height = 100, extraClass = '') {
  return `<svg viewBox="0 0 ${width} ${height}" class="q-svg ${extraClass}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${inner}</svg>`;
}

/**
 * Builds 4 shuffled unique options from a correct item and candidate distractors.
 * Each item has { key, svg } (or { key, label }).
 */
export function finalizeOptions(rng, correctItem, distractorItems) {
  const seen = new Set([correctItem.key]);
  const chosen = [correctItem];

  for (const d of distractorItems) {
    if (chosen.length >= 4) break;
    if (!seen.has(d.key)) {
      seen.add(d.key);
      chosen.push(d);
    }
  }

  const shuffled = shuffle(rng, chosen);
  const correctIndex = shuffled.findIndex((item) => item.key === correctItem.key);
  return {
    options: shuffled.map(({ svg, label }) => ({ svg, label })),
    correctIndex,
  };
}
