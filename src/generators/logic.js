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

function generateGridPathQuestion(rng, difficulty = 'orta') {
  const N = 4;
  const stepsCount = difficulty === 'kolay' ? 4 : 5;
  const dirs = [
    { dr: -1, dc: 0, sym: '↑' },
    { dr: 1, dc: 0, sym: '↓' },
    { dr: 0, dc: -1, sym: '←' },
    { dr: 0, dc: 1, sym: '→' },
  ];

  const sr = randInt(rng, 0, N - 1);
  const sc = randInt(rng, 0, N - 1);
  let r = sr;
  let c = sc;
  const arrows = [];

  for (let i = 0; i < stepsCount; i++) {
    const valid = dirs.filter((d) => {
      const nr = r + d.dr;
      const nc = c + d.dc;
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) return false;
      // On last step, ensure we don't end on start cell
      if (i === stepsCount - 1 && nr === sr && nc === sc) return false;
      return true;
    });
    const chosen = pick(rng, valid);
    r += chosen.dr;
    c += chosen.dc;
    arrows.push(chosen.sym);
  }
  const er = r;
  const ec = c;

  // Pick 4 distinct (shape, color) items: 1 at (er, ec), 3 at other non-start cells
  const shapes = pickDistinct(rng, SHAPES, 4);
  const colors = pickDistinct(rng, PALETTE, 4);
  const freeCells = [];
  for (let rr = 0; rr < N; rr++) {
    for (let cc = 0; cc < N; cc++) {
      if ((rr === sr && cc === sc) || (rr === er && cc === ec)) continue;
      freeCells.push([rr, cc]);
    }
  }
  const distractorCells = pickDistinct(rng, freeCells, 3);
  const placed = [
    { r: er, c: ec, shape: shapes[0], color: colors[0], isAnswer: true },
    { r: distractorCells[0][0], c: distractorCells[0][1], shape: shapes[1], color: colors[1], isAnswer: false },
    { r: distractorCells[1][0], c: distractorCells[1][1], shape: shapes[2], color: colors[2], isAnswer: false },
    { r: distractorCells[2][0], c: distractorCells[2][1], shape: shapes[3], color: colors[3], isAnswer: false },
  ];

  const cell = 42;
  const pad = 12;
  const gridSize = cell * N;
  const w = 320;
  const h = gridSize + pad * 2;
  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;

  for (let rr = 0; rr < N; rr++) {
    for (let cc = 0; cc < N; cc++) {
      const x = pad + cc * cell;
      const y = pad + rr * cell;
      inner += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#FFFFFF" stroke="#334155" stroke-width="1.6" />`;
    }
  }

  // Start badge
  const sx = pad + sc * cell + cell / 2;
  const sy = pad + sr * cell + cell / 2;
  inner += `<circle cx="${sx}" cy="${sy}" r="16" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />`;
  inner += `<text x="${sx}" y="${sy + 3.5}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#713F12">BAŞLA</text>`;

  // Placed shapes
  placed.forEach((p) => {
    const px = pad + p.c * cell + cell / 2;
    const py = pad + p.r * cell + cell / 2;
    inner += renderShape(p.shape.id, { cx: px, cy: py, size: 24, color: p.color.hex });
  });

  // Arrow sequence box on right
  const bx = pad + gridSize + 12;
  const bw = w - bx - 10;
  inner += `<rect x="${bx}" y="${h / 2 - 36}" width="${bw}" height="72" rx="10" fill="#FEFCE8" stroke="#EAB308" stroke-width="2" />`;
  inner += `<text x="${bx + bw / 2}" y="${h / 2 - 14}" text-anchor="middle" font-size="11" font-weight="700" fill="#854D0E">Yön Okları</text>`;
  inner += `<text x="${bx + bw / 2}" y="${h / 2 + 16}" text-anchor="middle" font-size="20" font-weight="800" fill="#0F172A" letter-spacing="2">${arrows.join(' ')}</text>`;

  const makeShapeOpt = (p, key) => ({
    key,
    svg: wrapSvg(renderShape(p.shape.id, { cx: 50, cy: 50, size: 54, color: p.color.hex }), 100, 100),
  });

  const correct = makeShapeOpt(placed[0], 'ans');
  const distractors = placed.slice(1).map((p, i) => makeShapeOpt(p, `d${i}`));
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'logic',
    prompt: 'BAŞLA kutusundan okları sırayla (her ok 1 kutu) takip edersen hangi şekle ulaşırsın?',
    promptSvg: wrapSvg(inner, w, h, 'grid-path-svg'),
    options,
    correctIndex,
    explanation: `BAŞLA kutusundan ${arrows.join(' ')} oklarını sırayla izlediğimizde ${er + 1}. satır, ${ec + 1}. sütundaki ${placed[0].color.name.toLowerCase()} ${placed[0].shape.name} şekline ulaşırız.`,
  };
}

function generateGearsQuestion(rng) {
  const n = pick(rng, [4, 5, 6, 7]);
  const cwCount = Math.ceil(n / 2); // Gear 1 is CW -> odd gears CW, even gears CCW

  const w = 320;
  const h = 115;
  const r = n >= 7 ? 17 : n === 6 ? 19 : 22;
  const step = r * 2 + 4;
  const startX = (w - (n - 1) * step) / 2;
  const cy = 62;

  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;
  const gearColors = ['#3B82F6', '#F59E0B', '#10B981', '#8B5CF6', '#EF4444', '#06B6D4', '#EC4899'];

  for (let i = 0; i < n; i++) {
    const cx = startX + i * step;
    const col = gearColors[i % gearColors.length];
    // Gear teeth
    for (let t = 0; t < 8; t++) {
      const ang = (t * 45) * (Math.PI / 180);
      const tx = cx + Math.cos(ang) * (r + 3);
      const ty = cy + Math.sin(ang) * (r + 3);
      inner += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.6" fill="${col}" stroke="#0F172A" stroke-width="1.2" />`;
    }
    inner += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#0F172A" stroke-width="2" />`;
    inner += `<circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5" />`;
    inner += `<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#0F172A">${i + 1}</text>`;
  }

  // Clockwise curved arrow above gear 1
  inner += `<path d="M${startX - 14} ${cy - r - 12} A16 16 0 0 1 ${startX + 14} ${cy - r - 12}" fill="none" stroke="#DC2626" stroke-width="2.6" stroke-linecap="round" />`;
  inner += `<path d="M${startX + 9} ${cy - r - 16} L${startX + 16} ${cy - r - 11} L${startX + 9} ${cy - r - 7}" fill="none" stroke="#DC2626" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`;
  inner += `<text x="${w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">1. çark saat yönünde (↻) dönüyor</text>`;

  const correct = makeNumberOption(cwCount);
  const candidates = [1, 2, 3, 4, 5, 6]
    .filter((k) => k !== cwCount && k <= n)
    .map(makeNumberOption);
  const { options, correctIndex } = finalizeOptions(rng, correct, candidates);

  return {
    category: 'logic',
    prompt: `1. çark saat yönünde (↻) dönerse, birbirine bağlı bu ${n} çarktan toplam kaç tanesi SAAT YÖNÜNDE döner?`,
    promptSvg: wrapSvg(inner, w, h, 'gears-svg'),
    options,
    correctIndex,
    explanation: `Birbirine değen çarklar zıt yönde döner. 1. çark saat yönünde döndüğüne göre tek numaralı çarklar (${Array.from({ length: cwCount }, (_, i) => i * 2 + 1).join(', ')}) saat yönünde döner: toplam ${cwCount} çark.`,
  };
}

function generateClockPatternQuestion(rng, difficulty = 'orta') {
  const stepMins = difficulty === 'kolay'
    ? pick(rng, [30, 60])
    : pick(rng, [30, 45, 60, 75]);
  const startHour = randInt(rng, 1, 8);
  const startMin = pick(rng, [0, 15, 30, 45]);
  const baseTotal = startHour * 60 + startMin;

  const times = [0, 1, 2, 3].map((k) => {
    const tot = (baseTotal + k * stepMins) % (12 * 60);
    const h = Math.floor(tot / 60) || 12;
    const m = tot % 60;
    return { h, m, tot };
  });

  const drawClock = (h, m, cx, cy, r) => {
    let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2" />`;
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * (Math.PI / 180);
      const r1 = i % 3 === 0 ? r - 6 : r - 3.5;
      s += `<line x1="${(cx + Math.cos(ang) * r1).toFixed(1)}" y1="${(cy + Math.sin(ang) * r1).toFixed(1)}" x2="${(cx + Math.cos(ang) * (r - 1)).toFixed(1)}" y2="${(cy + Math.sin(ang) * (r - 1)).toFixed(1)}" stroke="#334155" stroke-width="${i % 3 === 0 ? 2 : 1.2}" />`;
    }
    const minAng = (m * 6 - 90) * (Math.PI / 180);
    const hrAng = (((h % 12) + m / 60) * 30 - 90) * (Math.PI / 180);
    // Hour hand (black, shorter)
    s += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(hrAng) * (r * 0.52)).toFixed(1)}" y2="${(cy + Math.sin(hrAng) * (r * 0.52)).toFixed(1)}" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" />`;
    // Minute hand (red, longer)
    s += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(minAng) * (r * 0.76)).toFixed(1)}" y2="${(cy + Math.sin(minAng) * (r * 0.76)).toFixed(1)}" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round" />`;
    s += `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#0F172A" />`;
    return s;
  };

  const w = 320;
  const h = 104;
  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />`;
  [0, 1, 2].forEach((i) => {
    inner += drawClock(times[i].h, times[i].m, 44 + i * 76, 52, 30);
  });
  inner += `<circle cx="272" cy="52" r="30" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.4" stroke-dasharray="5 4" />`;
  inner += `<text x="272" y="62" text-anchor="middle" font-size="28" font-weight="800" fill="#2563EB">?</text>`;

  const fmt = (t) => `${t.h}:${String(t.m).padStart(2, '0')}`;
  const makeClockOpt = (t) => ({
    key: fmt(t),
    svg: wrapSvg(drawClock(t.h, t.m, 50, 50, 38), 100, 100),
  });

  const ans = times[3];
  const distOffsets = [-30, 15, 30, 45, 60, -45];
  const distractors = distOffsets.map((off) => {
    const tot = (ans.tot + off + 12 * 60) % (12 * 60);
    return makeClockOpt({ h: Math.floor(tot / 60) || 12, m: tot % 60, tot });
  });

  const { options, correctIndex } = finalizeOptions(rng, makeClockOpt(ans), distractors);
  const stepLabel = stepMins === 60 ? '1 saat' : stepMins === 75 ? '1 saat 15 dakika' : `${stepMins} dakika`;

  return {
    category: 'logic',
    prompt: 'Soru işareti (?) yerine hangi saat gelmelidir? (Kırmızı ibre dakikadır.)',
    promptSvg: wrapSvg(inner, w, h, 'clock-seq-svg'),
    options,
    correctIndex,
    explanation: `Saatler ${fmt(times[0])}, ${fmt(times[1])}, ${fmt(times[2])} şeklinde her adımda ${stepLabel} ilerliyor. Sıradaki saat ${fmt(ans)} olmalıdır.`,
  };
}

export function generateLogicQuestion(rng, difficulty = 'orta') {
  const r = rng();
  if (r < 0.28) return generateNumberSequence(rng, difficulty);
  if (r < 0.52) return generateBalanceQuestion(rng, difficulty);
  if (r < 0.72) return generateGridPathQuestion(rng, difficulty);
  if (r < 0.86) return generateGearsQuestion(rng);
  return generateClockPatternQuestion(rng, difficulty);
}
