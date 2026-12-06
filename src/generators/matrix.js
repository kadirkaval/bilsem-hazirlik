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

export function generateMatrixQuestion(rng, difficulty = 'orta') {
  if (difficulty === 'kolay') {
    const r = rng();
    if (r < 0.35) return generateTransform2x2(rng);
    if (r < 0.70) return generateCountMatrix3x3(rng);
    return generateSudoku4x4(rng);
  }
  const r = rng();
  if (r < 0.35) return generateLatin3x3(rng, difficulty);
  if (r < 0.60) return generateCountMatrix3x3(rng);
  if (r < 0.80) return generateSudoku4x4(rng);
  return generateTransform2x2(rng);
}
