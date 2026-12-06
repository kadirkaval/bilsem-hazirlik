/**
 * Gölge (Silüet) & Parça-Bütün (1. Aşama BİLSEM Görsel Algı)
 */
import {
  PALETTE,
  pick,
  pickDistinct,
  randInt,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawCompositeFigure(cfg, isShadow = false) {
  const c1 = isShadow ? '#1E293B' : cfg.c1;
  const c2 = isShadow ? '#1E293B' : cfg.c2;
  const c3 = isShadow ? '#1E293B' : cfg.c3;
  const stroke = isShadow ? '#1E293B' : '#0F172A';
  const sw = isShadow ? 1.2 : 2.2;

  let s = '';
  // Base body (house/robot/tower)
  s += `<rect x="30" y="42" width="40" height="38" rx="4" fill="${c1}" stroke="${stroke}" stroke-width="${sw}" />`;

  // Roof / top piece
  if (cfg.roof === 'triangle') {
    s += `<polygon points="24,42 50,16 76,42" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;
  } else if (cfg.roof === 'dome') {
    s += `<path d="M 30 42 A 20 20 0 0 1 70 42 Z" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
  } else {
    s += `<rect x="36" y="22" width="28" height="20" rx="3" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
  }

  // Asymmetric top-side chimney / antenna (left or right)
  if (cfg.chimneySide === 'left') {
    s += `<rect x="32" y="16" width="8" height="20" rx="2" fill="${c3}" stroke="${stroke}" stroke-width="${sw}" />`;
  } else {
    s += `<rect x="60" y="16" width="8" height="20" rx="2" fill="${c3}" stroke="${stroke}" stroke-width="${sw}" />`;
  }

  // Asymmetric side arm / wing (left or right, high or low)
  const armY = cfg.armPos === 'high' ? 48 : 62;
  if (cfg.armSide === 'left') {
    s += `<polygon points="30,${armY} 14,${armY + 7} 30,${armY + 14}" fill="${c3}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;
  } else {
    s += `<polygon points="70,${armY} 86,${armY + 7} 70,${armY + 14}" fill="${c3}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;
  }

  // Bottom legs (2 or 3)
  if (cfg.legs === 2) {
    s += `<rect x="35" y="80" width="9" height="12" rx="2" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
    s += `<rect x="56" y="80" width="9" height="12" rx="2" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
  } else {
    s += `<rect x="33" y="80" width="8" height="12" rx="2" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
    s += `<rect x="46" y="80" width="8" height="12" rx="2" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
    s += `<rect x="59" y="80" width="8" height="12" rx="2" fill="${c2}" stroke="${stroke}" stroke-width="${sw}" />`;
  }

  return s;
}

function cfgKey(c) {
  return `${c.roof}-${c.chimneySide}-${c.armSide}-${c.armPos}-${c.legs}`;
}

function generateShadowQuestion(rng) {
  const [c1, c2, c3] = pickDistinct(rng, PALETTE, 3);
  const base = {
    c1: c1.hex,
    c2: c2.hex,
    c3: c3.hex,
    roof: pick(rng, ['triangle', 'dome', 'box']),
    chimneySide: pick(rng, ['left', 'right']),
    armSide: pick(rng, ['left', 'right']),
    armPos: pick(rng, ['high', 'low']),
    legs: pick(rng, [2, 3]),
  };

  const flipSide = (s) => (s === 'left' ? 'right' : 'left');
  const altRoof = ['triangle', 'dome', 'box'].find((r) => r !== base.roof);

  const d1 = { ...base, chimneySide: flipSide(base.chimneySide), armSide: flipSide(base.armSide) }; // mirrored
  const d2 = { ...base, armSide: flipSide(base.armSide) }; // wrong wing side
  const d3 = { ...base, legs: base.legs === 2 ? 3 : 2 }; // wrong leg count
  const d4 = { ...base, roof: altRoof }; // wrong roof
  const d5 = { ...base, chimneySide: flipSide(base.chimneySide) }; // wrong chimney side

  const correct = { key: cfgKey(base), svg: wrapSvg(drawCompositeFigure(base, true)) };
  const distractors = [d1, d2, d3, d4, d5].map((d) => ({
    key: cfgKey(d),
    svg: wrapSvg(drawCompositeFigure(d, true)),
  }));

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  const promptFrame = `<rect x="4" y="4" width="132" height="132" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" /><g transform="translate(20, 20)">${drawCompositeFigure(base, false)}</g>`;

  return {
    category: 'shadow',
    prompt: 'Yukarıdaki şeklin doğru gölgesi (silüeti) hangisidir?',
    promptSvg: wrapSvg(promptFrame, 140, 140, 'shadow-svg'),
    options,
    correctIndex,
    explanation: 'Gölgeye bakarken üstteki çıkıntının yönüne, yandaki üçgenin tarafına ve alttaki ayak sayısına dikkat ettiğimizde birebir eşleşen tek gölge ortaya çıkar.',
  };
}

function generatePartWholeQuestion(rng) {
  // 4x4 colorful quilt pattern with a symmetric/repeating rule; bottom-right 2x2 cutout is missing!
  const [c1, c2, c3] = pickDistinct(rng, PALETTE, 3);
  // Create a 4-way symmetric 4x4 pattern so the missing 2x2 quadrant is uniquely deducible!
  const q = [
    [c1.hex, c2.hex],
    [c3.hex, pick(rng, [c1.hex, c2.hex, c3.hex])],
  ];
  // Ensure asymmetric quadrant so rotations/flips differ
  if (q[0][0] === q[0][1] && q[1][0] === q[1][1]) q[0][1] = c3.hex;

  // Build 4x4 mirrored horizontally & vertically (kaleidoscope symmetry!)
  const full = [
    [q[0][0], q[0][1], q[0][1], q[0][0]],
    [q[1][0], q[1][1], q[1][1], q[1][0]],
    [q[1][0], q[1][1], q[1][1], q[1][0]],
    [q[0][0], q[0][1], q[0][1], q[0][0]],
  ];

  // Missing piece is bottom-right 2x2: rows 2..3, cols 2..3
  const missing = [
    [full[2][2], full[2][3]],
    [full[3][2], full[3][3]],
  ];

  const draw2x2 = (m) => {
    let s = '';
    const sz = 38;
    const off = 12;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        s += `<rect x="${off + c * sz}" y="${off + r * sz}" width="${sz}" height="${sz}" rx="5" fill="${m[r][c]}" stroke="#0F172A" stroke-width="2" />`;
      }
    }
    return s;
  };

  const mKey = (m) => m.flat().join('|');
  const rot90 = (m) => [[m[1][0], m[0][0]], [m[1][1], m[0][1]]];
  const flipH = (m) => [[m[0][1], m[0][0]], [m[1][1], m[1][0]]];
  const flipV = (m) => [[m[1][0], m[1][1]], [m[0][0], m[0][1]]];
  const swapColors = (m) => [[m[0][0], c1.hex === m[0][1] ? c2.hex : c1.hex], [m[1][0], m[1][1]]];

  const correct = { key: mKey(missing), svg: wrapSvg(draw2x2(missing)) };
  const distractors = [rot90(missing), flipH(missing), flipV(missing), rot90(rot90(missing)), swapColors(missing)]
    .map((m) => ({ key: mKey(m), svg: wrapSvg(draw2x2(m)) }));

  // Draw 4x4 full pattern with bottom-right 2x2 missing
  const cell = 36;
  const pad = 12;
  const size = cell * 4 + pad * 2;
  let inner = `<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (r >= 2 && c >= 2) continue;
      inner += `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" rx="4" fill="${full[r][c]}" stroke="#0F172A" stroke-width="1.8" />`;
    }
  }
  inner += `<rect x="${pad + 2 * cell}" y="${pad + 2 * cell}" width="${cell * 2}" height="${cell * 2}" rx="8" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.8" stroke-dasharray="6 4" />`;
  inner += `<text x="${pad + 3 * cell}" y="${pad + 3 * cell + 12}" text-anchor="middle" font-size="34" font-weight="800" fill="#2563EB">?</text>`;

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'shadow',
    prompt: 'Simetrik deseni tamamlamak için eksik (?) yere hangi parça gelmelidir?',
    promptSvg: wrapSvg(inner, size, size, 'part-whole-svg'),
    options,
    correctIndex,
    explanation: 'Desen hem sağ-sol hem de yukarı-aşağı simetriktir. Köşelerdeki ve ortadaki renklerin simetrisini takip ettiğimizde eksik parça tam yerine oturur.',
  };
}

function generateSubgridSearch(rng) {
  const colors = pickDistinct(rng, PALETTE, 4).map((c) => c.hex);
  const N = 5;
  const grid = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => pick(rng, colors))
  );

  const subKey = (m) => m.flat().join('|');
  const existingKeys = new Set();
  for (let r = 0; r <= N - 2; r++) {
    for (let c = 0; c <= N - 2; c++) {
      existingKeys.add(subKey([
        [grid[r][c], grid[r][c + 1]],
        [grid[r + 1][c], grid[r + 1][c + 1]],
      ]));
    }
  }

  const tr = randInt(rng, 0, N - 2);
  const tc = randInt(rng, 0, N - 2);
  const target = [
    [grid[tr][tc], grid[tr][tc + 1]],
    [grid[tr + 1][tc], grid[tr + 1][tc + 1]],
  ];

  const draw2x2 = (m) => {
    let s = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        s += `<rect x="${12 + c * 38}" y="${12 + r * 38}" width="38" height="38" rx="4" fill="${m[r][c]}" stroke="#0F172A" stroke-width="2" />`;
      }
    }
    return wrapSvg(s, 100, 100);
  };

  // Generate distractors guaranteed NOT to appear anywhere in the 5x5 grid
  const distractors = [];
  const seenDist = new Set([subKey(target)]);
  for (let tries = 0; tries < 200 && distractors.length < 6; tries++) {
    const cand = [
      [pick(rng, colors), pick(rng, colors)],
      [pick(rng, colors), pick(rng, colors)],
    ];
    const k = subKey(cand);
    if (!existingKeys.has(k) && !seenDist.has(k)) {
      seenDist.add(k);
      distractors.push({ key: k, svg: draw2x2(cand) });
    }
  }

  // Draw 5x5 big pattern
  const cell = 34;
  const pad = 10;
  const size = cell * N + pad * 2;
  let inner = `<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      inner += `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" rx="3" fill="${grid[r][c]}" stroke="#FFFFFF" stroke-width="1.8" />`;
    }
  }
  inner += `<rect x="${pad}" y="${pad}" width="${cell * N}" height="${cell * N}" rx="3" fill="none" stroke="#0F172A" stroke-width="2" />`;

  const correct = { key: subKey(target), svg: draw2x2(target) };
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'shadow',
    prompt: 'Aşağıdaki 2×2 parçalardan hangisi büyük desenin içinde AYNEN vardır?',
    promptSvg: wrapSvg(inner, size, size, 'subgrid-svg'),
    options,
    correctIndex,
    explanation: `Büyük desende ${tr + 1}. satır, ${tc + 1}. sütundan başlayan 2×2 bölümde bu parça renk sırası değişmeden birebir yer almaktadır.`,
  };
}

export function generateShadowPartQuestion(rng) {
  const r = rng();
  if (r < 0.36) return generateShadowQuestion(rng);
  if (r < 0.68) return generatePartWholeQuestion(rng);
  return generateSubgridSearch(rng);
}
