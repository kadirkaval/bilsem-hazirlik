/**
 * Şekil & Konum Örüntüsü (Visual Sequence Patterns)
 */
import {
  PALETTE,
  SHAPES,
  pick,
  pickDistinct,
  renderShape,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawSequenceStrip(tiles) {
  const tileSize = 86;
  const gap = 10;
  const pad = 12;
  const count = tiles.length + 1;
  const width = count * tileSize + (count - 1) * gap + pad * 2;
  const height = tileSize + pad * 2;

  let inner = `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;
  tiles.forEach((tile, i) => {
    const x = pad + i * (tileSize + gap);
    inner += `<rect x="${x}" y="${pad}" width="${tileSize}" height="${tileSize}" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />`;
    inner += `<g transform="translate(${x}, ${pad}) scale(${tileSize / 100})">${tile}</g>`;
  });

  const qx = pad + tiles.length * (tileSize + gap);
  inner += `<rect x="${qx}" y="${pad}" width="${tileSize}" height="${tileSize}" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.6" stroke-dasharray="6 4" />`;
  inner += `<text x="${qx + tileSize / 2}" y="${pad + tileSize / 2 + 13}" text-anchor="middle" font-size="36" font-weight="800" fill="#2563EB">?</text>`;

  return wrapSvg(inner, width, height, 'sequence-svg');
}

function generateRotationSequence(rng) {
  const color = pick(rng, PALETTE);
  const shapeId = pick(rng, ['arrow', 'flag', 'lshape']);
  const startAngle = pick(rng, [0, 90, 180, 270]);
  const step = pick(rng, [90, -90]);

  const angles = [0, 1, 2, 3].map((i) => ((startAngle + i * step) % 360 + 360) % 360);
  const nextAngle = ((startAngle + 4 * step) % 360 + 360) % 360;

  const drawTile = (ang) => renderShape(shapeId, { cx: 50, cy: 50, r: 30, color: color.hex, rotation: ang });
  const tiles = angles.map(drawTile);

  const correct = { key: `ang-${nextAngle}`, svg: wrapSvg(drawTile(nextAngle)) };
  const distractors = [0, 90, 180, 270]
    .filter((a) => a !== nextAngle)
    .map((a) => ({ key: `ang-${a}`, svg: wrapSvg(drawTile(a)) }));

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  const dirLabel = step > 0 ? 'saat yönünde' : 'saat yönünün tersine';
  return {
    category: 'sequence',
    prompt: 'Örüntüye göre sıradaki şekil hangisi olmalıdır?',
    promptSvg: drawSequenceStrip(tiles),
    options,
    correctIndex,
    explanation: `Şekil her adımda ${dirLabel} 90 derece (çeyrek tur) dönüyor. 4. adımdan sonra bir çeyrek tur daha döndüğünde doğru seçenek oluşur.`,
  };
}

function generateMovingDotSequence(rng) {
  // Dot moving around the 4 corners of a 2x2 grid or perimeter of 3x3 grid
  const color = pick(rng, PALETTE);
  const altColor = pick(rng, PALETTE.filter((c) => c.id !== color.id));
  const corners = [
    [0, 0], [1, 0], [1, 1], [0, 1],
  ];
  const startIdx = Math.floor(rng() * 4);
  const dir = rng() > 0.5 ? 1 : -1;

  const drawBox = (cornerIdx, extraCornerIdx = null) => {
    let s = `<rect x="14" y="14" width="72" height="72" rx="8" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5" />`;
    s += `<line x1="50" y1="14" x2="50" y2="86" stroke="#CBD5E1" stroke-width="2" />`;
    s += `<line x1="14" y1="50" x2="86" y2="50" stroke="#CBD5E1" stroke-width="2" />`;
    const [cx, cy] = corners[cornerIdx];
    s += `<circle cx="${32 + cx * 36}" cy="${32 + cy * 36}" r="11" fill="${color.hex}" stroke="#0F172A" stroke-width="2" />`;
    if (extraCornerIdx !== null) {
      const [ex, ey] = corners[extraCornerIdx];
      s += `<rect x="${24 + ex * 36}" y="${24 + ey * 36}" width="16" height="16" rx="3" fill="${altColor.hex}" stroke="#0F172A" stroke-width="2" />`;
    }
    return s;
  };

  const seq = [0, 1, 2, 3].map((i) => ((startIdx + i * dir) % 4 + 4) % 4);
  const ansIdx = ((startIdx + 4 * dir) % 4 + 4) % 4;
  // Add a second shape moving opposite direction half the time for richer challenge
  const hasSecond = rng() > 0.45;
  const start2 = (startIdx + 2) % 4;
  const seq2 = [0, 1, 2, 3].map((i) => ((start2 - i * dir) % 4 + 4) % 4);
  const ansIdx2 = ((start2 - 4 * dir) % 4 + 4) % 4;

  const tiles = seq.map((pos, i) => drawBox(pos, hasSecond ? seq2[i] : null));
  const correct = {
    key: `dot-${ansIdx}-${hasSecond ? ansIdx2 : 'n'}`,
    svg: wrapSvg(drawBox(ansIdx, hasSecond ? ansIdx2 : null)),
  };

  const distractors = [];
  for (let p1 = 0; p1 < 4; p1++) {
    if (!hasSecond) {
      if (p1 !== ansIdx) distractors.push({ key: `dot-${p1}-n`, svg: wrapSvg(drawBox(p1, null)) });
    } else {
      for (let p2 = 0; p2 < 4; p2++) {
        if (p1 !== p2 && (p1 !== ansIdx || p2 !== ansIdx2)) {
          distractors.push({ key: `dot-${p1}-${p2}`, svg: wrapSvg(drawBox(p1, p2)) });
        }
      }
    }
  }

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors.sort(() => rng() - 0.5));
  return {
    category: 'sequence',
    prompt: 'Kare içindeki şekillerin hareketine göre sıradaki hangisidir?',
    promptSvg: drawSequenceStrip(tiles),
    options,
    correctIndex,
    explanation: hasSecond
      ? `${color.name} daire ${dir > 0 ? 'saat yönünde' : 'saat yönünün tersine'}, ${altColor.name.toLowerCase()} kare ise ters yönde her adımda bir kutu ilerliyor.`
      : `${color.name} daire her adımda ${dir > 0 ? 'saat yönünde' : 'saat yönünün tersine'} bir kutu ilerliyor.`,
  };
}

function generateDualCycleSequence(rng) {
  // Shape repeats every 2 (A, B, A, B, ?->A), color repeats every 3 (C1, C2, C3, C1, ?->C2)
  const [s1, s2, s3] = pickDistinct(rng, SHAPES, 3);
  const [c1, c2, c3] = pickDistinct(rng, PALETTE, 3);
  const shapeCycle = [s1, s2];
  const colorCycle = [c1, c2, c3];

  const draw = (s, c) => renderShape(s.id, { cx: 50, cy: 50, r: 28, color: c.hex });
  const tiles = [0, 1, 2, 3].map((i) => draw(shapeCycle[i % 2], colorCycle[i % 3]));

  const ansS = shapeCycle[4 % 2]; // s1
  const ansC = colorCycle[4 % 3]; // c2

  const correct = { key: `${ansS.id}-${ansC.id}`, svg: wrapSvg(draw(ansS, ansC)) };
  const distractors = [
    { key: `${s2.id}-${ansC.id}`, svg: wrapSvg(draw(s2, ansC)) },
    { key: `${ansS.id}-${c3.id}`, svg: wrapSvg(draw(ansS, c3)) },
    { key: `${ansS.id}-${c1.id}`, svg: wrapSvg(draw(ansS, c1)) },
    { key: `${s3.id}-${ansC.id}`, svg: wrapSvg(draw(s3, ansC)) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'sequence',
    prompt: 'Hem şekil hem renk kuralına göre (?) yerine hangisi gelmelidir?',
    promptSvg: drawSequenceStrip(tiles),
    options,
    correctIndex,
    explanation: `Şekiller "${s1.name} - ${s2.name}" şeklinde ikişerli, renkler ise "${c1.name} - ${c2.name} - ${c3.name}" şeklinde üçerli tekrar ediyor. 5. sırada ${ansC.name.toLowerCase()} ${ansS.name} olmalıdır.`,
  };
}

export function generateSequenceQuestion(rng) {
  const r = rng();
  if (r < 0.36) return generateRotationSequence(rng);
  if (r < 0.72) return generateMovingDotSequence(rng);
  return generateDualCycleSequence(rng);
}
