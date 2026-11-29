/**
 * Küp Sayma & Simetri (3D Isometric Cube Counting & Mirror Symmetry)
 */
import {
  PALETTE,
  pick,
  randInt,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawIsometricCube(cx, cy, s, palette) {
  // s = side scale; isometric projection
  const dx = s * 0.866;
  const dy = s * 0.5;
  const top = `${cx},${cy - s} ${cx + dx},${cy - dy} ${cx},${cy} ${cx - dx},${cy - dy}`;
  const left = `${cx - dx},${cy - dy} ${cx},${cy} ${cx},${cy + s} ${cx - dx},${cy + dy}`;
  const right = `${cx},${cy} ${cx + dx},${cy - dy} ${cx + dx},${cy + dy} ${cx},${cy + s}`;
  return `
    <polygon points="${top}" fill="${palette.top}" stroke="#0F172A" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points="${left}" fill="${palette.left}" stroke="#0F172A" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points="${right}" fill="${palette.right}" stroke="#0F172A" stroke-width="1.6" stroke-linejoin="round" />
  `;
}

function generateCubeCounting(rng, difficulty) {
  const cubeThemes = [
    { top: '#93C5FD', left: '#3B82F6', right: '#1D4ED8' },
    { top: '#FDE68A', left: '#F59E0B', right: '#B45309' },
    { top: '#86EFAC', left: '#22C55E', right: '#15803D' },
    { top: '#DDD6FE', left: '#8B5CF6', right: '#5B21B6' },
  ];
  const theme = pick(rng, cubeThemes);

  // 3x3 base grid with monotonic heights (back-to-front non-increasing)
  // Guarantees NO hidden ambiguous columns behind taller ones!
  const maxH = difficulty === 'kolay' ? 2 : (difficulty === 'zor' ? 4 : 3);
  const grid = Array.from({ length: 3 }, () => [0, 0, 0]);

  let total = 0;
  let attempts = 0;
  while ((total < 5 || total > (difficulty === 'kolay' ? 10 : 15)) && attempts < 20) {
    attempts++;
    total = 0;
    for (let x = 0; x < 3; x++) {
      for (let y = 0; y < 3; y++) {
        let cap = maxH;
        if (x > 0) cap = Math.min(cap, grid[x - 1][y]);
        if (y > 0) cap = Math.min(cap, grid[x][y - 1]);
        const minH = (x === 0 && y === 0) ? Math.max(2, maxH - 1) : 0;
        const h = cap === 0 ? 0 : randInt(rng, Math.min(minH, cap), cap);
        grid[x][y] = h;
        total += h;
      }
    }
  }

  const s = 26;
  const dx = s * 0.866;
  const dy = s * 0.5;
  const originX = 140;
  const originY = 112;

  let cubesSvg = '';
  // Painter's algorithm: back-to-front (x + y increasing, z increasing)
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) {
      for (let z = 0; z < grid[x][y]; z++) {
        const cx = originX + (y - x) * dx;
        const cy = originY + (x + y) * dy - z * s;
        cubesSvg += drawIsometricCube(cx, cy, s, theme);
      }
    }
  }

  const frame = `<rect x="4" y="4" width="272" height="212" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />${cubesSvg}`;

  const makeNumOpt = (n) => ({
    key: `n-${n}`,
    svg: wrapSvg(
      `<text x="50" y="62" text-anchor="middle" font-size="38" font-weight="800" fill="#0F172A">${n}</text>`,
      100,
      100,
      'text-option-svg'
    ),
    label: `${n} küp`,
  });

  const correct = makeNumOpt(total);
  const candidates = [total - 2, total - 1, total + 1, total + 2, total + 3]
    .filter((n) => n >= 3)
    .map(makeNumOpt);

  const { options, correctIndex } = finalizeOptions(rng, correct, candidates);

  // Build layer breakdown explanation
  const layerCounts = [];
  for (let z = 1; z <= maxH; z++) {
    let c = 0;
    for (let x = 0; x < 3; x++) {
      for (let y = 0; y < 3; y++) {
        if (grid[x][y] >= z) c++;
      }
    }
    if (c > 0) layerCounts.push(`${z}. katta ${c}`);
  }

  return {
    category: 'spatial',
    prompt: 'Şekilde toplam kaç tane küp vardır? (Alttaki görünmeyen küpleri unutma!)',
    promptSvg: wrapSvg(frame, 280, 220, 'cube-svg'),
    options,
    correctIndex,
    explanation: `Kat kat sayalım: ${layerCounts.join(', ')} küp var. Toplam ${total} küp eder.`,
  };
}

function renderColorGrid(matrix, cellSize = 26, offsetX = 11, offsetY = 11) {
  const n = matrix.length;
  let s = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const fill = matrix[r][c] || '#FFFFFF';
      s += `<rect x="${offsetX + c * cellSize}" y="${offsetY + r * cellSize}" width="${cellSize}" height="${cellSize}" rx="4" fill="${fill}" stroke="#94A3B8" stroke-width="1.8" />`;
    }
  }
  return s;
}

function mirrorHorizontal(matrix) {
  return matrix.map((row) => [...row].reverse());
}

function mirrorVertical(matrix) {
  return [...matrix].reverse().map((row) => [...row]);
}

function gridKey(matrix) {
  return matrix.map((r) => r.map((v) => v || '_').join(',')).join('|');
}

function generateMirrorSymmetry(rng) {
  const n = 3;
  const c1 = pick(rng, PALETTE);
  const c2 = pick(rng, PALETTE.filter((c) => c.id !== c1.id));

  // Generate an asymmetric 3x3 colored pattern
  let grid;
  let mirrored;
  let tries = 0;
  do {
    tries++;
    grid = Array.from({ length: n }, () => [null, null, null]);
    const filledCount = randInt(rng, 4, 5);
    let placed = 0;
    while (placed < filledCount) {
      const r = randInt(rng, 0, n - 1);
      const c = randInt(rng, 0, n - 1);
      if (!grid[r][c]) {
        grid[r][c] = placed < 3 ? c1.hex : c2.hex;
        placed++;
      }
    }
    mirrored = mirrorHorizontal(grid);
  } while (gridKey(grid) === gridKey(mirrored) && tries < 20);

  // Prompt SVG: grid on left, dashed mirror line in middle, question box on right
  const promptInner = `
    <rect x="3" y="3" width="234" height="114" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />
    ${renderColorGrid(grid, 28, 16, 18)}
    <line x1="120" y1="12" x2="120" y2="108" stroke="#2563EB" stroke-width="3.2" stroke-dasharray="7 5" />
    <rect x="138" y="18" width="84" height="84" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.4" stroke-dasharray="6 4" />
    <text x="180" y="72" text-anchor="middle" font-size="36" font-weight="800" fill="#2563EB">?</text>
  `;

  const makeGridOpt = (m) => ({
    key: gridKey(m),
    svg: wrapSvg(renderColorGrid(m, 26, 11, 11), 100, 100),
  });

  const correct = makeGridOpt(mirrored);
  const vFlipped = mirrorVertical(grid);
  const bothFlipped = mirrorVertical(mirrored);
  // Also create a 1-cell mutated distractor
  const mutated = mirrored.map((row) => [...row]);
  outer: for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mutated[r][c] && !mutated[r][(c + 1) % n]) {
        mutated[r][(c + 1) % n] = mutated[r][c];
        mutated[r][c] = null;
        break outer;
      }
    }
  }

  const distractors = [
    makeGridOpt(grid),
    makeGridOpt(vFlipped),
    makeGridOpt(bothFlipped),
    makeGridOpt(mutated),
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'spatial',
    prompt: 'Mavi kesikli çizgiye (aynaya) göre şeklin simetrisi hangisidir?',
    promptSvg: wrapSvg(promptInner, 240, 120, 'symmetry-svg'),
    options,
    correctIndex,
    explanation: 'Ayna simetrisinde çizgiye yakın olan kareler yine çizgiye yakın, uzak olanlar ise uzak tarafta görünür (sağ ve sol yer değiştirir).',
  };
}

function generateTopDownView(rng) {
  const theme = { top: '#93C5FD', left: '#3B82F6', right: '#1D4ED8' };
  // Build an asymmetric 3x3 base footprint of 4-6 occupied cells
  let grid;
  let footprint;
  let tries = 0;
  do {
    tries++;
    grid = Array.from({ length: 3 }, () => [0, 0, 0]);
    const count = randInt(rng, 4, 6);
    let placed = 0;
    while (placed < count) {
      const x = randInt(rng, 0, 2);
      const y = randInt(rng, 0, 2);
      if (grid[x][y] === 0) {
        grid[x][y] = randInt(rng, 1, 2);
        placed++;
      }
    }
    footprint = grid.map((row) => row.map((v) => (v > 0 ? '#3B82F6' : null)));
  } while (gridKey(footprint) === gridKey(mirrorHorizontal(footprint)) && tries < 20);

  const s = 26;
  const dx = s * 0.866;
  const dy = s * 0.5;
  const originX = 140;
  const originY = 104;
  let cubesSvg = '';
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) {
      for (let z = 0; z < grid[x][y]; z++) {
        const cx = originX + (y - x) * dx;
        const cy = originY + (x + y) * dy - z * s;
        cubesSvg += drawIsometricCube(cx, cy, s, theme);
      }
    }
  }
  const frame = `<rect x="4" y="4" width="272" height="202" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />${cubesSvg}`;

  const makeFootOpt = (m) => ({
    key: gridKey(m),
    svg: wrapSvg(renderColorGrid(m, 26, 11, 11), 100, 100),
  });

  const rot90 = (m) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => m[2 - c][r]));
  const candidates = [
    mirrorHorizontal(footprint),
    mirrorVertical(footprint),
    rot90(footprint),
    rot90(rot90(footprint)),
  ];
  // Add guaranteed distinct 1-cell mutations so we always have 4 unique options
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const m = footprint.map((row) => [...row]);
      m[r][c] = m[r][c] ? null : '#3B82F6';
      candidates.push(m);
    }
  }

  const correct = makeFootOpt(footprint);
  const distractors = candidates.map(makeFootOpt);

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'spatial',
    prompt: 'Bu küp yapısına tam ÜSTTEN (kuşbakışı) bakıldığında hangi şekil görünür?',
    promptSvg: wrapSvg(frame, 280, 210, 'cube-svg'),
    options,
    correctIndex,
    explanation: 'Küp yapısına tam üstten baktığımızda küplerin yüksekliği değil, tabanda hangi karelerin dolu olduğu görünür.',
  };
}

export function generateSpatialQuestion(rng, difficulty = 'orta') {
  const r = rng();
  if (r < 0.42) return generateCubeCounting(rng, difficulty);
  if (r < 0.72) return generateMirrorSymmetry(rng);
  return generateTopDownView(rng);
}
