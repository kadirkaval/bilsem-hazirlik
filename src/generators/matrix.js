/**
 * Matris & Örüntü Tamamlama (2x2 & 3x3 Raven-style visual matrices)
 */
import {
  PALETTE,
  SHAPES,
  pick,
  pickDistinct,
  randInt,
  shuffle,
  renderShape,
  renderMultiShapes,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawMatrixFrame(cells, size) {
  const cellSize = 96;
  const pad = 10;
  const total = size * cellSize + pad * 2;
  let inner = `<rect x="2" y="2" width="${total - 4}" height="${total - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.5" />`;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const x = pad + c * cellSize;
      const y = pad + r * cellSize;
      const idx = r * size + c;
      const isMissing = idx === size * size - 1;
      inner += `<rect x="${x + 4}" y="${y + 4}" width="${cellSize - 8}" height="${cellSize - 8}" rx="12" fill="${isMissing ? '#EFF6FF' : '#FFFFFF'}" stroke="${isMissing ? '#2563EB' : '#E2E8F0'}" stroke-width="${isMissing ? 2.8 : 2}" ${isMissing ? 'stroke-dasharray="6 4"' : ''} />`;
      if (isMissing) {
        inner += `<text x="${x + cellSize / 2}" y="${y + cellSize / 2 + 13}" text-anchor="middle" font-size="38" font-weight="800" fill="#2563EB">?</text>`;
      } else {
        inner += `<g transform="translate(${x}, ${y}) scale(${cellSize / 100})">${cells[idx]}</g>`;
      }
    }
  }
  return wrapSvg(inner, total, total, 'matrix-svg');
}

function generateLatin3x3(rng, difficulty) {
  const shapes = pickDistinct(rng, SHAPES, 3);
  const colors = pickDistinct(rng, PALETTE, 3);
  const fills = difficulty === 'zor' ? ['solid', 'outline', 'dot'] : ['solid', 'solid', 'solid'];

  // Standard 3x3 Latin square shifts
  const shapeIdx = (r, c) => (r + c) % 3;
  const colorIdx = (r, c) => (r * 2 + c) % 3;
  const fillIdx = (r, c) => (r + c * 2) % 3;

  const cellContent = (s, col, f) =>
    renderShape(s.id, { cx: 50, cy: 50, r: 28, color: col.hex, fillStyle: f });

  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push(cellContent(shapes[shapeIdx(r, c)], colors[colorIdx(r, c)], fills[fillIdx(r, c)]));
    }
  }

  const ansS = shapes[shapeIdx(2, 2)];
  const ansC = colors[colorIdx(2, 2)];
  const ansF = fills[fillIdx(2, 2)];
  const makeOpt = (s, col, f) => ({
    key: `${s.id}-${col.id}-${f}`,
    svg: wrapSvg(cellContent(s, col, f)),
  });

  const correct = makeOpt(ansS, ansC, ansF);
  const distractors = [];
  for (const s of shapes) {
    for (const col of colors) {
      for (const f of new Set(fills)) {
        if (s.id !== ansS.id || col.id !== ansC.id || f !== ansF) {
          distractors.push(makeOpt(s, col, f));
        }
      }
    }
  }

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors.sort(() => rng() - 0.5));
  return {
    category: 'matrix',
    prompt: 'Soru işareti (?) yerine hangi şekil gelmelidir?',
    promptSvg: drawMatrixFrame(cells, 3),
    options,
    correctIndex,
    explanation: `Her satırda ve sütunda 3 farklı şekil ve 3 farklı renk birer kez bulunur. Son karede eksik olan şekil ${ansC.name.toLowerCase()} ${ansS.name} olmalıdır.`,
  };
}

function generateCountMatrix3x3(rng) {
  const shapes = pickDistinct(rng, SHAPES, 3);
  const colors = pickDistinct(rng, PALETTE, 3);
  // Row determines shape & color, column determines count (1, 2, 3) or reversed
  const counts = rng() > 0.5 ? [1, 2, 3] : [3, 2, 1];
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push(renderMultiShapes(shapes[r].id, counts[c], colors[r].hex));
    }
  }

  const ansS = shapes[2];
  const ansC = colors[2];
  const ansCount = counts[2];
  const makeOpt = (s, col, cnt) => ({
    key: `${s.id}-${col.id}-${cnt}`,
    svg: wrapSvg(renderMultiShapes(s.id, cnt, col.hex)),
  });

  const correct = makeOpt(ansS, ansC, ansCount);
  const distractors = [
    makeOpt(ansS, ansC, counts[0]),
    makeOpt(ansS, ansC, counts[1]),
    makeOpt(ansS, ansC, 4),
    makeOpt(shapes[0], ansC, ansCount),
    makeOpt(ansS, colors[1], ansCount),
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  const dirText = counts[0] === 1 ? '1, 2, 3 şeklinde artıyor' : '3, 2, 1 şeklinde azalıyor';
  return {
    category: 'matrix',
    prompt: 'Tablodaki kurala göre (?) yerine hangisi gelmelidir?',
    promptSvg: drawMatrixFrame(cells, 3),
    options,
    correctIndex,
    explanation: `Her satırda aynı şekil ve renk kullanılmış, soldan sağa şekil sayısı ${dirText}. Bu yüzden ${ansCount} adet ${ansC.name.toLowerCase()} ${ansS.name} gelmelidir.`,
  };
}

function generateTransform2x2(rng) {
  const [s1, s2, s3] = pickDistinct(rng, SHAPES, 3);
  const [c1, c2, c3] = pickDistinct(rng, PALETTE, 3);
  const rule = pick(rng, ['fill', 'count', 'color']);

  let cells = [];
  let correct;
  let distractors = [];
  let explanation = '';

  if (rule === 'fill') {
    cells = [
      renderShape(s1.id, { color: c1.hex, fillStyle: 'solid' }),
      renderShape(s1.id, { color: c1.hex, fillStyle: 'outline' }),
      renderShape(s2.id, { color: c2.hex, fillStyle: 'solid' }),
      '',
    ];
    correct = { key: 'ans', svg: wrapSvg(renderShape(s2.id, { color: c2.hex, fillStyle: 'outline' })) };
    distractors = [
      { key: 'd1', svg: wrapSvg(renderShape(s2.id, { color: c2.hex, fillStyle: 'solid' })) },
      { key: 'd2', svg: wrapSvg(renderShape(s1.id, { color: c2.hex, fillStyle: 'outline' })) },
      { key: 'd3', svg: wrapSvg(renderShape(s2.id, { color: c1.hex, fillStyle: 'outline' })) },
      { key: 'd4', svg: wrapSvg(renderShape(s3.id, { color: c2.hex, fillStyle: 'outline' })) },
    ];
    explanation = `Üst satırda içi dolu şekil içi boş hale gelmiş. Alt satırda da ${c2.name.toLowerCase()} ${s2.name} içi boş olmalıdır.`;
  } else if (rule === 'count') {
    cells = [
      renderMultiShapes(s1.id, 1, c1.hex),
      renderMultiShapes(s1.id, 2, c1.hex),
      renderMultiShapes(s2.id, 2, c2.hex),
      '',
    ];
    correct = { key: 'ans', svg: wrapSvg(renderMultiShapes(s2.id, 4, c2.hex)) };
    distractors = [
      { key: 'd1', svg: wrapSvg(renderMultiShapes(s2.id, 3, c2.hex)) },
      { key: 'd2', svg: wrapSvg(renderMultiShapes(s2.id, 1, c2.hex)) },
      { key: 'd3', svg: wrapSvg(renderMultiShapes(s1.id, 4, c2.hex)) },
      { key: 'd4', svg: wrapSvg(renderMultiShapes(s2.id, 4, c1.hex)) },
    ];
    explanation = `Üst satırda şekil sayısı iki katına çıkmış (1 → 2). Alt satırda 2 şekil iki katına çıkarak 4 adet ${c2.name.toLowerCase()} ${s2.name} olur.`;
  } else {
    cells = [
      renderShape(s1.id, { color: c1.hex }),
      renderShape(s1.id, { color: c2.hex }),
      renderShape(s2.id, { color: c1.hex }),
      '',
    ];
    correct = { key: 'ans', svg: wrapSvg(renderShape(s2.id, { color: c2.hex })) };
    distractors = [
      { key: 'd1', svg: wrapSvg(renderShape(s2.id, { color: c1.hex })) },
      { key: 'd2', svg: wrapSvg(renderShape(s2.id, { color: c3.hex })) },
      { key: 'd3', svg: wrapSvg(renderShape(s1.id, { color: c2.hex })) },
      { key: 'd4', svg: wrapSvg(renderShape(s3.id, { color: c2.hex })) },
    ];
    explanation = `Soldan sağa geçerken şekil aynı kalıyor, rengi ${c1.name.toLowerCase()} iken ${c2.name.toLowerCase()} oluyor. Alt satırda da ${c2.name.toLowerCase()} ${s2.name} gelmelidir.`;
  }

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'matrix',
    prompt: 'Soru işareti (?) yerine hangi şekil gelmelidir?',
    promptSvg: drawMatrixFrame(cells, 2),
    options,
    correctIndex,
    explanation,
  };
}

function generateSudoku4x4(rng) {
  const colors = pickDistinct(rng, PALETTE, 4);
  // Base valid 4x4 Latin square, then permute rows & cols
  const base = [
    [0, 1, 2, 3],
    [2, 3, 0, 1],
    [1, 0, 3, 2],
    [3, 2, 1, 0],
  ];
  const rowOrder = shuffle(rng, [0, 1, 2, 3]);
  const colOrder = shuffle(rng, [0, 1, 2, 3]);
  const grid = rowOrder.map((r) => colOrder.map((c) => base[r][c]));

  const tr = randInt(rng, 0, 3);
  const tc = randInt(rng, 0, 3);
  const ansIdx = grid[tr][tc];

  // Keep all other cells in row tr and col tc visible (except optionally 1 duplicate color) so target is uniquely forced
  const hidden = new Set([`${tr},${tc}`]);
  const otherCells = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (r !== tr && c !== tc) otherCells.push(`${r},${c}`);
    }
  }
  shuffle(rng, otherCells).slice(0, 4).forEach((k) => hidden.add(k));

  const cell = 44;
  const pad = 12;
  const size = cell * 4 + pad * 2;
  let inner = `<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      const isTarget = r === tr && c === tc;
      inner += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${isTarget ? '#EFF6FF' : '#FFFFFF'}" stroke="${isTarget ? '#2563EB' : '#334155'}" stroke-width="${isTarget ? 2.4 : 1.6}" />`;
      if (isTarget) {
        inner += `<text x="${x + cell / 2}" y="${y + cell / 2 + 10}" text-anchor="middle" font-size="26" font-weight="800" fill="#2563EB">?</text>`;
      } else if (!hidden.has(`${r},${c}`)) {
        inner += `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="14" fill="${colors[grid[r][c]].hex}" stroke="#0F172A" stroke-width="1.8" />`;
      }
    }
  }

  const makeCircleOpt = (colObj, key) => ({
    key,
    svg: wrapSvg(`<circle cx="50" cy="50" r="28" fill="${colObj.hex}" stroke="#0F172A" stroke-width="2.5" />`, 100, 100),
  });

  const correct = makeCircleOpt(colors[ansIdx], colors[ansIdx].id);
  const distractors = colors
    .filter((_, idx) => idx !== ansIdx)
    .map((c) => makeCircleOpt(c, c.id));
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'matrix',
    prompt: 'Her satır ve sütunda her renk sadece 1 kez olmalıdır. Soru işareti (?) yerine hangi renk gelmelidir?',
    promptSvg: wrapSvg(inner, size, size, 'sudoku-svg'),
    options,
    correctIndex,
    explanation: `Her satırda ve sütunda 4 farklı renk birer kez yer alır. Soru işaretinin satır ve sütununda diğer 3 renk bulunduğu için boş kutuya ${colors[ansIdx].name.toLowerCase()} daire gelmelidir.`,
  };
}

function generateHexXor(rng) {
  // Regular flat-top hexagon vertices in 100x100 space:
  // 0:L(14,50), 1:TL(32,19), 2:TR(68,19), 3:R(86,50), 4:BR(68,81), 5:BL(32,81)
  const pts = [
    [14, 50],
    [32, 19],
    [68, 19],
    [86, 50],
    [68, 81],
    [32, 81],
  ];
  const allChords = [
    [0, 3], // horizontal main diagonal
    [1, 4], // TL-BR main diagonal
    [2, 5], // TR-BL main diagonal
    [0, 2], // L-TR
    [0, 4], // L-BR
    [1, 3], // TL-R
    [1, 5], // TL-BL
    [2, 4], // TR-BR
    [3, 5], // R-BL
  ];
  const chordKey = (idxList) => [...idxList].sort((a, b) => a - b).join(',');

  const makeRow = () => {
    const picked = pickDistinct(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8], 5);
    // 2 common chords cancel out; 2 unique in A, 1 unique in B -> 3 in result
    const common = picked.slice(0, 2);
    const onlyA = picked.slice(2, 4);
    const onlyB = picked.slice(4, 5);
    const setA = [...common, ...onlyA];
    const setB = [...common, ...onlyB];
    const res = [...onlyA, ...onlyB];
    return { setA, setB, res, common };
  };

  const rows = [makeRow(), makeRow(), makeRow()];
  const targetRow = rows[2];
  const hexPoly = pts.map((p) => p.join(',')).join(' ');
  const drawHex = (chordIndices, stroke = '#1D4ED8') => {
    let s = `<polygon points="${hexPoly}" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" />`;
    for (const ci of chordIndices) {
      const [a, b] = allChords[ci];
      s += `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />`;
    }
    return s;
  };

  const w = 330;
  const h = 290;
  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;
  rows.forEach((row, rIdx) => {
    const y = 10 + rIdx * 92;
    inner += `<g transform="translate(14, ${y}) scale(0.84)">${drawHex(row.setA)}</g>`;
    inner += `<text x="108" y="${y + 49}" text-anchor="middle" font-size="24" font-weight="800" fill="#334155">+</text>`;
    inner += `<g transform="translate(122, ${y}) scale(0.84)">${drawHex(row.setB)}</g>`;
    inner += `<text x="216" y="${y + 49}" text-anchor="middle" font-size="24" font-weight="800" fill="#334155">=</text>`;
    if (rIdx === 2) {
      inner += `<rect x="234" y="${y + 6}" width="78" height="72" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5" stroke-dasharray="6 4" />`;
      inner += `<text x="273" y="${y + 52}" text-anchor="middle" font-size="34" font-weight="800" fill="#2563EB">?</text>`;
    } else {
      inner += `<g transform="translate(230, ${y}) scale(0.84)">${drawHex(row.res)}</g>`;
    }
  });

  const makeOpt = (chords) => ({
    key: chordKey(chords),
    svg: wrapSvg(drawHex(chords)),
  });

  const correct = makeOpt(targetRow.res);
  // Plausible distractors: forgetting to cancel 1 common line, taking union, taking only common lines, or swapping 1 line
  const unionSet = [...new Set([...targetRow.setA, ...targetRow.setB])];
  const distractors = [
    makeOpt([...targetRow.res, targetRow.common[0]]),
    makeOpt([...targetRow.res, targetRow.common[1]]),
    makeOpt(unionSet),
    makeOpt([targetRow.res[0], targetRow.res[1], targetRow.common[0]]),
    makeOpt([targetRow.res[0], targetRow.common[0], targetRow.common[1]]),
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'matrix',
    prompt: 'İki altıgen üst üste konduğunda ortak çizgiler silinir. (?) yerine hangisi gelmelidir?',
    promptSvg: wrapSvg(inner, w, h, 'hex-xor-svg'),
    options,
    correctIndex,
    explanation: 'Kural: Soldaki ve ortadaki altıgen birleştirilirken her ikisinde de ortak bulunan çizgiler birbirini siler, sadece tek şekilde bulunan çizgiler kalır.',
  };
}

function generateSquareXorMatrix3x3(rng) {
  // 8 geometric line segments inside a 100x100 cell:
  // 0: outer square, 1: horizontal midline, 2: vertical midline,
  // 3: TL-BR diag, 4: TR-BL diag, 5: left chevron <, 6: right chevron >, 7: top V
  const segSvg = [
    `<rect x="16" y="16" width="68" height="68" fill="none" stroke="#0F172A" stroke-width="3.2" />`,
    `<line x1="16" y1="50" x2="84" y2="50" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" />`,
    `<line x1="50" y1="16" x2="50" y2="84" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" />`,
    `<line x1="16" y1="16" x2="84" y2="84" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" />`,
    `<line x1="84" y1="16" x2="16" y2="84" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" />`,
    `<polyline points="50,16 16,50 50,84" fill="none" stroke="#0F172A" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />`,
    `<polyline points="50,16 84,50 50,84" fill="none" stroke="#0F172A" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />`,
    `<polyline points="16,16 50,50 84,16" fill="none" stroke="#0F172A" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />`,
  ];
  const drawCell = (ids) => ids.map((id) => segSvg[id]).join('');
  const keyOf = (ids) => [...ids].sort((a, b) => a - b).join(',');

  const makeXorRow = () => {
    const pool = pickDistinct(rng, [0, 1, 2, 3, 4, 5, 6, 7], 4);
    const common = [pool[0]];
    const onlyA = [pool[1]];
    const onlyB = [pool[2], pool[3]];
    return {
      a: [...common, ...onlyA],
      b: [...common, ...onlyB],
      c: [...onlyA, ...onlyB],
      common: pool[0],
      onlyA: pool[1],
      onlyB,
    };
  };

  const rows = [makeXorRow(), makeXorRow(), makeXorRow()];
  const cells = [];
  for (const r of rows) {
    cells.push(drawCell(r.a), drawCell(r.b), drawCell(r.c));
  }

  const t = rows[2];
  const makeOpt = (ids) => ({ key: keyOf(ids), svg: wrapSvg(drawCell(ids)) });
  const correct = makeOpt(t.c);
  const distractors = [
    makeOpt([...t.c, t.common]), // forgot to cancel common line!
    makeOpt([...t.onlyB]), // missed A's line
    makeOpt([t.onlyA, t.onlyB[0], t.common]),
    makeOpt([t.onlyA, t.common]),
    makeOpt([t.onlyB[0], t.onlyB[1], (t.common + 1) % 8]),
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'matrix',
    prompt: 'Her satırda ilk iki şekil birleşirken ortak çizgiler siliniyor. (?) yerine hangisi gelir?',
    promptSvg: drawMatrixFrame(cells, 3),
    options,
    correctIndex,
    explanation: 'Her satırda 1. ve 2. karedeki şekiller üst üste konduğunda her ikisinde de bulunan ortak çizgi silinir, farklı olan çizgiler 3. karede kalır.',
  };
}

export function generateMatrixQuestion(rng, difficulty = 'orta') {
  if (difficulty === 'kolay') {
    const r = rng();
    if (r < 0.30) return generateTransform2x2(rng);
    if (r < 0.60) return generateCountMatrix3x3(rng);
    if (r < 0.80) return generateSudoku4x4(rng);
    return generateSquareXorMatrix3x3(rng);
  }
  const r = rng();
  if (r < 0.24) return generateHexXor(rng);
  if (r < 0.46) return generateSquareXorMatrix3x3(rng);
  if (r < 0.66) return generateLatin3x3(rng, difficulty);
  if (r < 0.80) return generateCountMatrix3x3(rng);
  if (r < 0.92) return generateSudoku4x4(rng);
  return generateTransform2x2(rng);
}
