/**
 * 3. Sınıf Sayı Örüntüsü & Terazi (Denge) Mantığı
 */
import {
  PALETTE,
  SHAPES,
  pick,
  pickDistinct,
  randInt,
  renderShape,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function makeNumberOption(n) {
  return {
    key: `num-${n}`,
    svg: wrapSvg(
      `<text x="50" y="62" text-anchor="middle" font-size="34" font-weight="800" fill="#0F172A">${n}</text>`,
      100,
      100,
      'text-option-svg'
    ),
    label: String(n),
  };
}

function generateNumberSequence(rng, difficulty) {
  let seq = [];
  let ans = 0;
  let exp = '';

  if (difficulty === 'kolay') {
    if (rng() > 0.4) {
      const start = randInt(rng, 2, 12);
      const step = pick(rng, [3, 4, 5, 6]);
      seq = [0, 1, 2, 3].map((i) => start + i * step);
      ans = start + 4 * step;
      exp = `Sayılar her adımda +${step} artıyor (${seq.join(' → ')}). ${seq[3]} + ${step} = ${ans} olur.`;
    } else {
      const start = pick(rng, [2, 3]);
      seq = [start, start * 2, start * 4, start * 8];
      ans = start * 16;
      exp = `Her sayı bir öncekinin 2 katı (${seq.join(' → ')}). ${seq[3]} × 2 = ${ans} olur.`;
    }
  } else if (difficulty === 'zor') {
    if (rng() > 0.5) {
      // x2 + 1
      const start = pick(rng, [1, 2, 3]);
      seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[i] * 2 + 1);
      ans = seq[3] * 2 + 1;
      exp = `Her adımda sayının 2 katına 1 ekleniyor. ${seq[3]} × 2 + 1 = ${ans} olur.`;
    } else {
      // +2, +4, +6, +8
      const start = randInt(rng, 2, 10);
      seq = [start, start + 2, start + 6, start + 12];
      ans = start + 20;
      exp = `Artış miktarı ikişer büyüyor (+2, +4, +6, +8). ${seq[3]} + 8 = ${ans} olur.`;
    }
  } else {
    // orta: +2, +3, +4, +5 OR +5, -2, +5, -2
    if (rng() > 0.45) {
      const start = randInt(rng, 2, 10);
      seq = [start, start + 2, start + 5, start + 9];
      ans = start + 14;
      exp = `Artış miktarı her adımda 1 artıyor (+2, +3, +4, +5). ${seq[3]} + 5 = ${ans} olur.`;
    } else {
      const start = randInt(rng, 5, 14);
      const up = pick(rng, [5, 6]);
      const down = pick(rng, [2, 3]);
      seq = [start, start + up, start + up - down, start + 2 * up - down];
      ans = seq[3] - down;
      exp = `Kural sırayla "+${up}, -${down}" şeklinde ilerliyor. Son adımda ${seq[3]} - ${down} = ${ans} olur.`;
    }
  }

  // Render number bubble strip
  const boxW = 68;
  const gap = 14;
  const pad = 14;
  const width = 5 * boxW + 4 * gap + pad * 2;
  const height = 96;
  let inner = `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;

  seq.forEach((num, i) => {
    const x = pad + i * (boxW + gap);
    inner += `<rect x="${x}" y="18" width="${boxW}" height="60" rx="14" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.2" />`;
    inner += `<text x="${x + boxW / 2}" y="56" text-anchor="middle" font-size="25" font-weight="800" fill="#0F172A">${num}</text>`;
    const ax = x + boxW + 3;
    inner += `<path d="M ${ax} 48 H ${ax + 8}" stroke="#64748B" stroke-width="2.5" stroke-linecap="round" />`;
  });

  const qx = pad + 4 * (boxW + gap);
  inner += `<rect x="${qx}" y="18" width="${boxW}" height="60" rx="14" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.8" stroke-dasharray="6 4" />`;
  inner += `<text x="${qx + boxW / 2}" y="58" text-anchor="middle" font-size="28" font-weight="800" fill="#2563EB">?</text>`;

  const correct = makeNumberOption(ans);
  const deltas = [-3, -2, -1, 1, 2, 3, 4];
  const distractors = deltas
    .map((d) => ans + d)
    .filter((v) => v > 0 && v !== ans)
    .map(makeNumberOption);

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors.sort(() => rng() - 0.5));
  return {
    category: 'logic',
    prompt: 'Sayı örüntüsündeki kurala göre (?) yerine hangi sayı gelmelidir?',
    promptSvg: wrapSvg(inner, width, height, 'sequence-svg'),
    options,
    correctIndex,
    explanation: exp,
  };
}

function drawBalanceRow(y, leftShapes, rightShapes, isQuestion = false) {
  let s = '';
  // Base triangle fulcrum
  s += `<polygon points="150,${y + 44} 138,${y + 62} 162,${y + 62}" fill="#64748B" />`;
  // Beam
  s += `<line x1="36" y1="${y + 44}" x2="264" y2="${y + 44}" stroke="#334155" stroke-width="4" stroke-linecap="round" />`;
  // Left & Right pans
  s += `<rect x="24" y="${y + 38}" width="92" height="8" rx="4" fill="#94A3B8" />`;
  s += `<rect x="184" y="${y + 38}" width="92" height="8" rx="4" fill="#94A3B8" />`;

  // Render left items
  const lStep = leftShapes.length > 1 ? 30 : 0;
  const lStart = 70 - ((leftShapes.length - 1) * lStep) / 2;
  leftShapes.forEach((it, idx) => {
    const cx = lStart + idx * lStep;
    s += `<g transform="translate(${cx - 16}, ${y + 6}) scale(0.32)">${renderShape(it.shape.id, { cx: 50, cy: 50, r: 34, color: it.color.hex })}</g>`;
  });

  // Render right items or ?
  if (isQuestion) {
    s += `<text x="230" y="${y + 30}" text-anchor="middle" font-size="24" font-weight="800" fill="#2563EB">? adet</text>`;
  } else {
    const rStep = rightShapes.length > 2 ? 25 : 30;
    const rStart = 230 - ((rightShapes.length - 1) * rStep) / 2;
    rightShapes.forEach((it, idx) => {
      const cx = rStart + idx * rStep;
      s += `<g transform="translate(${cx - 14}, ${y + 10}) scale(0.28)">${renderShape(it.shape.id, { cx: 50, cy: 50, r: 34, color: it.color.hex })}</g>`;
    });
  }
  return s;
}

function generateBalanceQuestion(rng, difficulty) {
  const [sA, sB, sC] = pickDistinct(rng, SHAPES, 3);
  const [cA, cB, cC] = pickDistinct(rng, PALETTE, 3);
  const A = { shape: sA, color: cA };
  const B = { shape: sB, color: cB };
  const C = { shape: sC, color: cC };

  let inner = '';
  let prompt = '';
  let ans = 0;
  let exp = '';

  if (difficulty === 'kolay') {
    const perA = pick(rng, [2, 3]);
    const askCount = pick(rng, [2, 3]);
    ans = perA * askCount;
    inner = `<rect x="2" y="2" width="296" height="156" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />` +
      drawBalanceRow(10, [A], Array(perA).fill(B), false) +
      drawBalanceRow(84, Array(askCount).fill(A), [], true);
    prompt = `Terazi dengede! ${askCount} tane ${cA.name.toLowerCase()} ${sA.name} kaç tane ${cB.name.toLowerCase()} ${sB.name} ağırlığındadır?`;
    exp = `1 tane ${cA.name.toLowerCase()} ${sA.name}, ${perA} tane ${cB.name.toLowerCase()} ${sB.name} ediyor. Öyleyse ${askCount} tanesi ${askCount} × ${perA} = ${ans} eder.`;
  } else {
    // 2-step chain: 1 A = k1 B, 1 C = k2 A => 1 C = k1 * k2 B
    const k1 = pick(rng, [2, 3]);
    const k2 = pick(rng, [2, 3]);
    ans = k1 * k2;
    inner = `<rect x="2" y="2" width="296" height="224" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />` +
      drawBalanceRow(6, [A], Array(k1).fill(B), false) +
      drawBalanceRow(76, [C], Array(k2).fill(A), false) +
      drawBalanceRow(148, [C], [], true);
    prompt = `1 tane ${cC.name.toLowerCase()} ${sC.name} kaç tane ${cB.name.toLowerCase()} ${sB.name} ile dengelenir?`;
    exp = `1 ${sC.name} = ${k2} ${sA.name} ve her ${sA.name} = ${k1} ${sB.name} ediyor. Yani 1 ${sC.name} = ${k2} × ${k1} = ${ans} tane ${cB.name.toLowerCase()} ${sB.name} eder.`;
  }

  const height = difficulty === 'kolay' ? 160 : 228;
  const correct = makeNumberOption(ans);
  const candidates = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3]
    .filter((n) => n >= 1 && n !== ans)
    .map(makeNumberOption);

  const { options, correctIndex } = finalizeOptions(rng, correct, candidates);
  return {
    category: 'logic',
    prompt,
    promptSvg: wrapSvg(inner, 300, height, 'balance-svg'),
    options,
    correctIndex,
    explanation: exp,
  };
}

export function generateLogicQuestion(rng, difficulty = 'orta') {
  return rng() > 0.48
    ? generateNumberSequence(rng, difficulty)
    : generateBalanceQuestion(rng, difficulty);
}
