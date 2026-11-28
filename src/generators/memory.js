/**
 * Görsel Hafıza (Short-Term Visual Memory Recall)
 */
import {
  PALETTE,
  SHAPES,
  pickDistinct,
  randInt,
  renderShape,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawMemoryGrid(items) {
  // items: array of 9 entries (null or { shape, color })
  const cell = 64;
  const pad = 10;
  const total = cell * 3 + pad * 2;
  let inner = `<rect x="2" y="2" width="${total - 4}" height="${total - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      const item = items[r * 3 + c];
      inner += `<rect x="${x + 3}" y="${y + 3}" width="${cell - 6}" height="${cell - 6}" rx="9" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />`;
      if (item) {
        inner += `<g transform="translate(${x}, ${y}) scale(${cell / 100})">${renderShape(item.shape.id, { cx: 50, cy: 50, r: 30, color: item.color.hex })}</g>`;
      }
    }
  }
  return wrapSvg(inner, total, total, 'memory-grid-svg');
}

function gridKey(items) {
  return items.map((it) => (it ? `${it.shape.id}:${it.color.id}` : '_')).join('|');
}

export function generateMemoryQuestion(rng, difficulty = 'orta') {
  const itemCount = difficulty === 'kolay' ? 3 : (difficulty === 'zor' ? 5 : 4);
  const durationSec = difficulty === 'kolay' ? 7 : (difficulty === 'zor' ? 5 : 6);

  const shapes = pickDistinct(rng, SHAPES, itemCount + 1);
  const colors = pickDistinct(rng, PALETTE, itemCount + 1);
  const positions = pickDistinct(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8], itemCount);

  const baseGrid = Array(9).fill(null);
  positions.forEach((pos, idx) => {
    baseGrid[pos] = { shape: shapes[idx], color: colors[idx] };
  });

  // Distractor 1: swap two items' positions
  const d1 = [...baseGrid];
  [d1[positions[0]], d1[positions[1]]] = [d1[positions[1]], d1[positions[0]]];

  // Distractor 2: move one item to an empty cell
  const emptyPositions = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((p) => !baseGrid[p]);
  const d2 = [...baseGrid];
  d2[emptyPositions[0]] = d2[positions[itemCount - 1]];
  d2[positions[itemCount - 1]] = null;

  // Distractor 3: change color of one item
  const d3 = baseGrid.map((it) => (it ? { ...it } : null));
  d3[positions[0]] = { shape: shapes[0], color: colors[itemCount] };

  // Distractor 4: change shape of one item
  const d4 = baseGrid.map((it) => (it ? { ...it } : null));
  const targetPos = positions[randInt(rng, 0, itemCount - 1)];
  d4[targetPos] = { shape: shapes[itemCount], color: d4[targetPos].color };

  const correct = { key: gridKey(baseGrid), svg: drawMemoryGrid(baseGrid) };
  const distractors = [d1, d2, d3, d4].map((g) => ({ key: gridKey(g), svg: drawMemoryGrid(g) }));

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'memory',
    memoryPhase: {
      durationSec,
      previewSvg: drawMemoryGrid(baseGrid),
      instruction: `Şekillerin yerlerini ve renklerini ${durationSec} saniye boyunca aklında tut!`,
    },
    prompt: 'Az önce gördüğün tablo aşağıdakilerden hangisiydi?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: 'Doğru tabloda tüm şekiller ilk gösterilen karelerde ve aynı renklerde yer alıyor. Diğer seçeneklerde bir şeklin yeri, rengi veya kendisi değiştirilmişti.',
  };
}
