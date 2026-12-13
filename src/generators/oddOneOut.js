/**
 * Farklı Olanı Bulma & Dikkat (Odd One Out / Mental Rotation / Visual Rule)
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

function generateMirrorOddOneOut(rng) {
  const shapeId = pick(rng, ['flag', 'lshape']);
  const color = pick(rng, PALETTE);
  const rots = pickDistinct(rng, [0, 90, 180, 270], 4);

  const normalDraw = (ang) =>
    wrapSvg(renderShape(shapeId, { cx: 50, cy: 50, r: 30, color: color.hex, rotation: ang }));
  const mirroredDraw = (ang) =>
    wrapSvg(
      `<g transform="translate(100, 0) scale(-1, 1)">${renderShape(shapeId, { cx: 50, cy: 50, r: 30, color: color.hex, rotation: ang })}</g>`
    );

  const correct = { key: 'mirrored', svg: mirroredDraw(rots[3]) };
  const distractors = [
    { key: `rot-${rots[0]}`, svg: normalDraw(rots[0]) },
    { key: `rot-${rots[1]}`, svg: normalDraw(rots[1]) },
    { key: `rot-${rots[2]}`, svg: normalDraw(rots[2]) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'odd',
    prompt: 'Döndürüldüğünde diğer üçüyle aynı OLMAYAN (farklı olan) şekil hangisidir?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: 'Diğer üç şekil aynı şeklin döndürülmüş halidir. Farklı olan seçenek ise ters çevrilmiş (ayna görüntüsü alınmış) şekildir.',
  };
}

function generateNestedMatchOddOneOut(rng) {
  const shapes = pickDistinct(rng, SHAPES, 5);
  const colors = pickDistinct(rng, PALETTE, 4);

  const drawNested = (outerS, innerS, c) =>
    wrapSvg(
      renderShape(outerS.id, { cx: 50, cy: 50, r: 36, color: c.hex, fillStyle: 'outline', strokeWidth: 4 }) +
      renderShape(innerS.id, { cx: 50, cy: 50, r: 17, color: c.hex, fillStyle: 'solid' })
    );

  // 3 have matching inner & outer shapes, 1 has mismatched inner & outer
  const correct = { key: 'mismatch', svg: drawNested(shapes[3], shapes[4], colors[3]) };
  const distractors = [
    { key: 'm0', svg: drawNested(shapes[0], shapes[0], colors[0]) },
    { key: 'm1', svg: drawNested(shapes[1], shapes[1], colors[1]) },
    { key: 'm2', svg: drawNested(shapes[2], shapes[2], colors[2]) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'odd',
    prompt: 'Diğerlerinden farklı kurala sahip olan şekil hangisidir?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Diğer üç seçenekte dıştaki şekil ile içteki şekil aynıdır. Farklı olan seçenekte ise dışta ${shapes[3].name}, içte ${shapes[4].name} vardır.`,
  };
}

function generateCountOddOneOut(rng) {
  const shapes = pickDistinct(rng, SHAPES, 4);
  const colors = pickDistinct(rng, PALETTE, 4);
  const baseCount = pick(rng, [2, 3, 4]);
  const oddCount = baseCount === 4 ? 3 : baseCount + 1;

  const correct = { key: 'odd-cnt', svg: wrapSvg(renderMultiShapes(shapes[3].id, oddCount, colors[3].hex)) };
  const distractors = [
    { key: 'c0', svg: wrapSvg(renderMultiShapes(shapes[0].id, baseCount, colors[0].hex)) },
    { key: 'c1', svg: wrapSvg(renderMultiShapes(shapes[1].id, baseCount, colors[1].hex)) },
    { key: 'c2', svg: wrapSvg(renderMultiShapes(shapes[2].id, baseCount, colors[2].hex)) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'odd',
    prompt: 'Aşağıdakilerden hangisi diğer üçünden farklıdır?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Diğer üç kutuda ${baseCount} adet şekil varken, farklı olan kutuda ${oddCount} adet şekil bulunmaktadır.`,
  };
}

function generateTargetCounting(rng) {
  const cols = pickDistinct(rng, PALETTE, 4).map((c) => c.hex);
  const dotPos = randInt(rng, 0, 3); // 0:TL, 1:TR, 2:BL, 3:BR
  const target = [0, 1, 2, 3].map((i) => (i === dotPos ? 'DOT' : cols[i % 3]));
  const tileKey = (t) => t.join('|');
  const targetKey = tileKey(target);

  const count = randInt(rng, 4, 7);
  const totalCells = 15; // 3 rows x 5 cols — clean & readable on tablet
  const tiles = Array.from({ length: count }, () => [...target]);

  // Create close distractors (dot moved or 1 color changed) guaranteed != target
  while (tiles.length < totalCells) {
    const t = [...target];
    const mode = randInt(rng, 0, 2);
    if (mode === 0) {
      // Move dot to another corner
      const newDot = (dotPos + randInt(rng, 1, 3)) % 4;
      t[dotPos] = cols[3];
      t[newDot] = 'DOT';
    } else if (mode === 1) {
      // Swap two colored cells
      const nonDot = [0, 1, 2, 3].filter((i) => i !== dotPos);
      const a = nonDot[0];
      const b = nonDot[1];
      [t[a], t[b]] = [t[b], t[a]];
    } else {
      // Replace one colored cell with 4th color
      const nonDot = [0, 1, 2, 3].filter((i) => i !== dotPos);
      t[pick(rng, nonDot)] = cols[3];
    }
    if (tileKey(t) !== targetKey) tiles.push(t);
  }
  const shuffledTiles = shuffle(rng, tiles);

  const drawTile = (t, x, y, s) => {
    const h = s / 2;
    let out = `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.6" />`;
    t.forEach((val, idx) => {
      const cx = x + (idx % 2) * h;
      const cy = y + Math.floor(idx / 2) * h;
      if (val === 'DOT') {
        out += `<rect x="${cx}" y="${cy}" width="${h}" height="${h}" fill="#FFFFFF" stroke="#0F172A" stroke-width="1" />`;
        out += `<circle cx="${cx + h / 2}" cy="${cy + h / 2}" r="${h * 0.27}" fill="#0F172A" />`;
      } else {
        out += `<rect x="${cx}" y="${cy}" width="${h}" height="${h}" fill="${val}" stroke="#0F172A" stroke-width="1" />`;
      }
    });
    return out;
  };

  // Layout: top banner with target example + 3x5 grid
  const w = 310;
  const h = 230;
  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;
  inner += `<text x="110" y="34" text-anchor="end" font-size="14" font-weight="800" fill="#334155">Örnek Şekil:</text>`;
  inner += `<rect x="118" y="10" width="44" height="44" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2" />`;
  inner += drawTile(target, 122, 14, 36);

  const tileSize = 44;
  const gap = 10;
  const startX = (w - (5 * tileSize + 4 * gap)) / 2;
  const startY = 68;
  shuffledTiles.forEach((t, idx) => {
    const r = Math.floor(idx / 5);
    const c = idx % 5;
    inner += drawTile(t, startX + c * (tileSize + gap), startY + r * (tileSize + gap), tileSize);
  });

  const makeNumOpt = (n) => ({
    key: String(n),
    svg: wrapSvg(
      `<rect x="16" y="16" width="68" height="68" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.5" />` +
      `<text x="50" y="61" text-anchor="middle" font-size="34" font-weight="800" fill="#1E293B">${n}</text>`,
      100,
      100
    ),
  });

  const cands = [count - 2, count - 1, count + 1, count + 2].filter((n) => n >= 1 && n !== count);
  const { options, correctIndex } = finalizeOptions(rng, makeNumOpt(count), cands.map(makeNumOpt));

  return {
    category: 'odd',
    prompt: 'Üstteki örnek şekilden (renkleri ve noktanın yeri birebir aynı) tabloda kaç tane vardır?',
    promptSvg: wrapSvg(inner, w, h, 'count-scan-svg'),
    options,
    correctIndex,
    explanation: `Tabloyu satır satır taradığımızda renklerin ve siyah noktanın konumu örnek şekille birebir aynı olan toplam ${count} adet şekil vardır.`,
  };
}

function generateOvalMirrorOddOneOut(rng) {
  // Asymmetric oval with perpendicular inner oval + 3 dots (like BİLSEM Q9):
  // 3 options are arbitrary rotations, 1 is a mirror reflection!
  const drawOvalFig = (angle, mirrored) => {
    const inner = `
      <ellipse cx="50" cy="50" rx="38" ry="20" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.4" />
      <ellipse cx="50" cy="50" rx="11" ry="20" fill="none" stroke="#0F172A" stroke-width="2.2" />
      <circle cx="50" cy="39" r="5" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2" />
      <circle cx="24" cy="56" r="5.2" fill="#0F172A" />
      <circle cx="75" cy="46" r="5.2" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2" />
    `;
    const flip = mirrored ? 'translate(100, 0) scale(-1, 1)' : '';
    return wrapSvg(
      `<g transform="rotate(${angle} 50 50) ${flip}">${inner}</g>`
    );
  };

  const angles = pickDistinct(rng, [0, 35, 70, 115, 155, 210, 250, 315], 4);
  const correct = { key: `oval-m-${angles[3]}`, svg: drawOvalFig(angles[3], true) };
  const distractors = [
    { key: `oval-n-${angles[0]}`, svg: drawOvalFig(angles[0], false) },
    { key: `oval-n-${angles[1]}`, svg: drawOvalFig(angles[1], false) },
    { key: `oval-n-${angles[2]}`, svg: drawOvalFig(angles[2], false) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'odd',
    prompt: 'Aşağıdaki şekillerden hangisi farklıdır?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: 'Ortadaki beyaz daireyi yukarı (saat 12 yönüne) çevirdiğimizde üç seçenekte siyah nokta solda, beyaz nokta sağdadır. Farklı olan seçenek ise ayna yansımasıdır (siyah nokta sağda kalır).',
  };
}

export function generateOddOneOutQuestion(rng, difficulty = 'orta') {
  const r = rng();
  if (difficulty === 'kolay') {
    if (r < 0.30) return generateNestedMatchOddOneOut(rng);
    if (r < 0.60) return generateCountOddOneOut(rng);
    if (r < 0.80) return generateTargetCounting(rng);
    return generateOvalMirrorOddOneOut(rng);
  }
  if (r < 0.28) return generateOvalMirrorOddOneOut(rng);
  if (r < 0.50) return generateMirrorOddOneOut(rng);
  if (r < 0.68) return generateNestedMatchOddOneOut(rng);
  if (r < 0.82) return generateCountOddOneOut(rng);
  return generateTargetCounting(rng);
}
