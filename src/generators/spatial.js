/**
 * Küp Sayma & Simetri (3D Isometric Cube Counting & Mirror Symmetry)
 */
import {
  PALETTE,
  pick,
  randInt,
  shuffle,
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
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const alt = mirrored.map((row) => [...row]);
      alt[r][c] = alt[r][c] ? null : c1.hex;
      distractors.push(makeGridOpt(alt));
    }
  }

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

function generatePaperFolding(rng, difficulty = 'orta') {
  const modes = difficulty === 'kolay' ? ['vertical', 'horizontal'] : ['vertical', 'horizontal', 'both'];
  const foldMode = pick(rng, modes);

  // Virtual 4x4 hole grid (r: 0..3, c: 0..3)
  let r0, c0;
  let holes = [];
  if (foldMode === 'vertical') {
    r0 = pick(rng, [0, 1, 2, 3]);
    c0 = pick(rng, [0, 1]);
    holes = [[r0, c0], [r0, 3 - c0]];
  } else if (foldMode === 'horizontal') {
    r0 = pick(rng, [0, 1]);
    c0 = pick(rng, [0, 1, 2, 3]);
    holes = [[r0, c0], [3 - r0, c0]];
  } else {
    r0 = pick(rng, [0, 1]);
    c0 = pick(rng, [0, 1]);
    holes = [
      [r0, c0],
      [r0, 3 - c0],
      [3 - r0, c0],
      [3 - r0, 3 - c0],
    ];
  }

  const holesKey = (pts) =>
    pts
      .map(([r, c]) => `${r},${c}`)
      .sort()
      .join('|');

  const renderOpenedPaper = (pts) => {
    const pad = 10;
    const size = 80;
    const step = size / 4;
    let s = `<rect x="${pad}" y="${pad}" width="${size}" height="${size}" rx="6" fill="#FEFCE8" stroke="#0F172A" stroke-width="2.2" />`;
    if (foldMode === 'vertical' || foldMode === 'both') {
      s += `<line x1="${pad + size / 2}" y1="${pad}" x2="${pad + size / 2}" y2="${pad + size}" stroke="#CBD5E1" stroke-width="1.4" stroke-dasharray="4 3" />`;
    }
    if (foldMode === 'horizontal' || foldMode === 'both') {
      s += `<line x1="${pad}" y1="${pad + size / 2}" x2="${pad + size}" y2="${pad + size / 2}" stroke="#CBD5E1" stroke-width="1.4" stroke-dasharray="4 3" />`;
    }
    pts.forEach(([r, c]) => {
      const cx = pad + c * step + step / 2;
      const cy = pad + r * step + step / 2;
      s += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#0F172A" />`;
    });
    return wrapSvg(s, 100, 100);
  };

  // Build prompt SVG: [Full paper with fold line] -> [Folded with punch] -> [?]
  const pSize = 72;
  const pStep = pSize / 4;
  let promptInner = `<rect x="2" y="2" width="316" height="116" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;

  // Stage 1: Unfolded paper with red fold crease(s)
  const x1 = 16;
  const y1 = 22;
  promptInner += `<rect x="${x1}" y="${y1}" width="${pSize}" height="${pSize}" rx="5" fill="#FEFCE8" stroke="#0F172A" stroke-width="2" />`;
  if (foldMode === 'vertical' || foldMode === 'both') {
    promptInner += `<line x1="${x1 + pSize / 2}" y1="${y1 - 3}" x2="${x1 + pSize / 2}" y2="${y1 + pSize + 3}" stroke="#EF4444" stroke-width="2.2" stroke-dasharray="5 3" />`;
  }
  if (foldMode === 'horizontal' || foldMode === 'both') {
    promptInner += `<line x1="${x1 - 3}" y1="${y1 + pSize / 2}" x2="${x1 + pSize + 3}" y2="${y1 + pSize / 2}" stroke="#EF4444" stroke-width="2.2" stroke-dasharray="5 3" />`;
  }

  // Arrow 1: katla
  promptInner += `<text x="108" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#64748B">katla</text>`;
  promptInner += `<path d="M94 58 H120 M115 53 L121 58 L115 63" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`;

  // Stage 2: Folded paper + punched hole
  const x2 = 132;
  const y2 = 22;
  const fw = foldMode === 'horizontal' ? pSize : pSize / 2;
  const fh = foldMode === 'vertical' ? pSize : pSize / 2;
  const fx = x2 + (pSize - fw) / 2;
  const fy = y2 + (pSize - fh) / 2;
  promptInner += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="4" fill="#FEF9C3" stroke="#0F172A" stroke-width="2" />`;
  const hx = fx + c0 * pStep + pStep / 2;
  const hy = fy + r0 * pStep + pStep / 2;
  promptInner += `<circle cx="${hx}" cy="${hy}" r="5.5" fill="#0F172A" />`;

  // Arrow 2: aç
  promptInner += `<text x="218" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#64748B">aç</text>`;
  promptInner += `<path d="M206 58 H228 M223 53 L229 58 L223 63" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`;

  // Stage 3: ? box
  promptInner += `<rect x="236" y="22" width="${pSize}" height="${pSize}" rx="6" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.2" stroke-dasharray="5 4" />`;
  promptInner += `<text x="${236 + pSize / 2}" y="${22 + pSize / 2 + 11}" text-anchor="middle" font-size="30" font-weight="800" fill="#2563EB">?</text>`;

  // Build rich distinct distractors
  const wrongSets = [
    [[r0, c0]],
    [[r0, c0], [3 - r0, 3 - c0]],
    [[r0, c0], [r0, 3 - c0]],
    [[r0, c0], [3 - r0, c0]],
    [[3 - r0, c0], [3 - r0, 3 - c0]],
    [[r0, 3 - c0], [3 - r0, 3 - c0]],
    [[0, 0], [0, 3], [3, 0], [3, 3]],
    [[1, 1], [1, 2], [2, 1], [2, 2]],
    [[r0, (c0 + 1) % 2], [r0, 3 - ((c0 + 1) % 2)]],
    [[(r0 + 1) % 2, c0], [3 - ((r0 + 1) % 2), c0]],
    [[r0, c0], [r0, 3 - c0], [3 - r0, c0]],
  ];

  const correct = { key: holesKey(holes), svg: renderOpenedPaper(holes) };
  const distractors = wrongSets.map((pts) => ({ key: holesKey(pts), svg: renderOpenedPaper(pts) }));
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  const expText = foldMode === 'vertical'
    ? 'Kâğıt ortadan dikey katlandığı için delik, dikey katlama çizgisine göre sağ-sol simetrik olarak 2 kez açılır.'
    : foldMode === 'horizontal'
      ? 'Kâğıt ortadan yatay katlandığı için delik, yatay katlama çizgisine göre üst-alt simetrik olarak 2 kez açılır.'
      : 'Kâğıt hem dikey hem yatay (4 kat) katlandığı için açıldığında delik 4 çeyrekte de simetrik olarak toplam 4 kez görünür.';

  return {
    category: 'spatial',
    prompt: 'Kâğıt kırmızı çizgilerden katlanıp deliniyor. Kâğıt tamamen açılınca hangi görünüm oluşur?',
    promptSvg: wrapSvg(promptInner, 320, 120, 'paper-fold-svg'),
    options,
    correctIndex,
    explanation: expText,
  };
}

function generateCubeNetOpposite(rng) {
  // All 4 mathematically verified 6-face cube nets with exact opposite pairs
  const NETS = [
    {
      name: 'artı',
      cells: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [3, 1]],
      opposites: [[0, 4], [1, 3], [2, 5]],
    },
    {
      name: 'Z-tipi',
      cells: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]],
      opposites: [[1, 5], [0, 3], [2, 4]],
    },
    {
      name: '1-4-1',
      cells: [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]],
      opposites: [[1, 3], [2, 4], [0, 5]],
    },
    {
      name: 'merdiven',
      cells: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]],
      opposites: [[0, 3], [1, 4], [2, 5]],
    },
  ];

  const net = pick(rng, NETS);
  const useLetters = rng() > 0.5;
  const labels = shuffle(rng, useLetters ? ['K', 'L', 'M', 'N', 'P', 'R'] : ['1', '2', '3', '4', '5', '6']);
  const chosenPair = pick(rng, net.opposites);
  const [idxA, idxB] = rng() > 0.5 ? chosenPair : [chosenPair[1], chosenPair[0]];
  const targetLabel = labels[idxA];
  const answerLabel = labels[idxB];

  // Draw the net cleanly centered
  const maxR = Math.max(...net.cells.map(([r]) => r));
  const maxC = Math.max(...net.cells.map(([, c]) => c));
  const cell = 42;
  const w = (maxC + 1) * cell + 40;
  const h = (maxR + 1) * cell + 36;
  const offX = (w - (maxC + 1) * cell) / 2;
  const offY = (h - (maxR + 1) * cell) / 2;

  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;
  net.cells.forEach(([r, c], i) => {
    const x = offX + c * cell;
    const y = offY + r * cell;
    const isTarget = i === idxA;
    inner += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${isTarget ? '#DBEAFE' : '#FFFFFF'}" stroke="${isTarget ? '#2563EB' : '#0F172A'}" stroke-width="${isTarget ? 2.6 : 2}" />`;
    inner += `<text x="${x + cell / 2}" y="${y + cell / 2 + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="${isTarget ? '#1D4ED8' : '#0F172A'}">${labels[i]}</text>`;
  });

  const makeFaceOpt = (lbl) => ({
    key: String(lbl),
    svg: wrapSvg(
      `<rect x="16" y="16" width="68" height="68" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.5" />` +
      `<text x="50" y="61" text-anchor="middle" font-size="34" font-weight="800" fill="#1E293B">${lbl}</text>`,
      100,
      100
    ),
  });

  const otherLabels = labels.filter((l) => l !== targetLabel && l !== answerLabel);
  const { options, correctIndex } = finalizeOptions(
    rng,
    makeFaceOpt(answerLabel),
    otherLabels.map(makeFaceOpt)
  );

  return {
    category: 'spatial',
    prompt: `Bu açınım katlanıp küp yapıldığında "${targetLabel}" yüzünün TAM KARŞISINA hangi yüz gelir?`,
    promptSvg: wrapSvg(inner, w, h, 'cube-net-svg'),
    options,
    correctIndex,
    explanation: `Açınımda bir kare atlayarak (veya katlama kenarlarını sırayla kapatarak) baktığımızda "${targetLabel}" yüzünün tam karşısına "${answerLabel}" yüzü gelir.`,
  };
}

export function generateSpatialQuestion(rng, difficulty = 'orta') {
  const r = rng();
  if (r < 0.25) return generateCubeCounting(rng, difficulty);
  if (r < 0.45) return generateMirrorSymmetry(rng);
  if (r < 0.65) return generatePaperFolding(rng, difficulty);
  if (r < 0.85) return generateCubeNetOpposite(rng);
  return generateTopDownView(rng);
}
