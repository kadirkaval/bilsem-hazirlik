/**
 * Sesli Hafıza & İşitsel Dikkat (BİLSEM Listening & Auditory Working Memory)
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

function drawMiniStrip(items) {
  const n = items.length;
  const cell = 44;
  const gap = 4;
  const w = n * cell + (n - 1) * gap + 8;
  const h = 54;
  let inner = '';
  items.forEach((it, i) => {
    const x = 4 + i * (cell + gap);
    inner += `<rect x="${x}" y="5" width="${cell}" height="${cell}" rx="8" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.6" />`;
    inner += `<g transform="translate(${x}, 5) scale(${cell / 100})">${renderShape(it.shape.id, { cx: 50, cy: 50, r: 30, color: it.color.hex })}</g>`;
  });
  return wrapSvg(inner, w, h, 'audio-strip-svg');
}

function generateSpokenSequence(rng, difficulty) {
  const len = difficulty === 'kolay' ? 2 : (difficulty === 'zor' ? 4 : 3);
  const shapes = pickDistinct(rng, SHAPES, len + 1);
  const colors = pickDistinct(rng, PALETTE, len + 1);
  const seq = Array.from({ length: len }, (_, i) => ({ shape: shapes[i], color: colors[i] }));

  const spokenItems = seq.map((it) => `${it.color.name.toLowerCase()} ${it.shape.name}`).join(', sonra ');
  const speechText = `Dikkatlice dinle ve doğru sırayı bul: Önce ${spokenItems}.`;

  const makeKey = (arr) => arr.map((it) => `${it.color.id}-${it.shape.id}`).join('|');
  const correct = { key: makeKey(seq), svg: drawMiniStrip(seq) };

  // Distractor 1: swap first two
  const d1 = [...seq];
  [d1[0], d1[1]] = [d1[1], d1[0]];

  // Distractor 2: reverse or swap last two
  const d2 = len >= 3 ? [...seq] : [seq[1], { shape: shapes[len], color: colors[1] }];
  if (len >= 3) [d2[len - 2], d2[len - 1]] = [d2[len - 1], d2[len - 2]];

  // Distractor 3: change color of one item
  const d3 = seq.map((it, idx) => (idx === 0 ? { shape: it.shape, color: colors[len] } : it));

  // Distractor 4: change shape of last item
  const d4 = seq.map((it, idx) => (idx === len - 1 ? { shape: shapes[len], color: it.color } : it));

  const distractors = [d1, d2, d3, d4].map((arr) => ({ key: makeKey(arr), svg: drawMiniStrip(arr) }));
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'auditory',
    audioPrompt: speechText,
    prompt: '🎧 Sesli yönergeyi dinle ve söylenen sırayı işaretle!',
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Sesli olarak söylenen doğru sıra: ${seq.map((it) => `${it.color.name} ${it.shape.name}`).join(' → ')}.`,
  };
}

function generateReverseDigits(rng, difficulty) {
  const len = difficulty === 'kolay' ? 3 : 4;
  const digits = pickDistinct(rng, ['1', '2', '3', '4', '5', '6', '7', '8', '9'], len + 1);
  const seq = digits.slice(0, len);
  const reversed = [...seq].reverse();

  const speechText = `Söyleyeceğim rakamları aklında tut ve tersten okunuşunu bul: ${seq.join(', ')}. Tekrar ediyorum: ${seq.join(', ')}.`;

  const makeNumSvg = (arr) =>
    wrapSvg(
      `<text x="50" y="60" text-anchor="middle" font-size="24" font-weight="800" letter-spacing="2" fill="#0F172A">${arr.join(' ')}</text>`,
      100,
      100,
      'text-option-svg'
    );

  const ansStr = reversed.join(' ');
  const correct = { key: ansStr, svg: makeNumSvg(reversed) };

  const d1 = [...seq]; // forward (not reversed!)
  const d2 = [...reversed];
  [d2[0], d2[1]] = [d2[1], d2[0]];
  const d3 = [...reversed];
  [d3[len - 2], d3[len - 1]] = [d3[len - 1], d3[len - 2]];
  const d4 = [...reversed];
  d4[1] = digits[len];

  const distractors = [d1, d2, d3, d4].map((arr) => ({ key: arr.join(' '), svg: makeNumSvg(arr) }));
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'auditory',
    audioPrompt: speechText,
    prompt: '🎧 Söylenen rakamların TERSTEN (sondan başa) yazılışı hangisidir?',
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Söylenen dizi "${seq.join(' ')}" idi. Sondan başa (tersten) yazdığımızda "${ansStr}" olur.`,
  };
}

function generateSpokenComposite(rng) {
  // "İçinde [c2] [s2] olan [c1] [s1] hangisidir?"
  const [s1, s2, s3] = pickDistinct(rng, SHAPES, 3);
  const [c1, c2, c3] = pickDistinct(rng, PALETTE, 3);

  const drawNested = (outerS, outerC, innerS, innerC) =>
    wrapSvg(
      renderShape(outerS.id, { cx: 50, cy: 50, r: 36, color: outerC.hex, fillStyle: 'solid' }) +
      renderShape(innerS.id, { cx: 50, cy: 50, r: 16, color: innerC.hex, fillStyle: 'solid' })
    );

  const speechText = `İçinde ${c2.name.toLowerCase()} ${s2.name} bulunan ${c1.name.toLowerCase()} ${s1.name} şeklini işaretle.`;

  const correct = { key: 'ans', svg: drawNested(s1, c1, s2, c2) };
  const distractors = [
    { key: 'd1', svg: drawNested(s2, c2, s1, c1) },
    { key: 'd2', svg: drawNested(s1, c2, s2, c1) },
    { key: 'd3', svg: drawNested(s1, c1, s3, c2) },
    { key: 'd4', svg: drawNested(s1, c1, s2, c3) },
  ];

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'auditory',
    audioPrompt: speechText,
    prompt: '🎧 Sesli yönergeyi dinle ve tarif edilen şekli bul!',
    promptSvg: '',
    options,
    correctIndex,
    explanation: `Dışta ${c1.name.toLowerCase()} ${s1.name}, içinde ise ${c2.name.toLowerCase()} ${s2.name} olan seçenek doğrudur.`,
  };
}

export function generateAuditoryQuestion(rng, difficulty = 'orta') {
  const mode = pick(rng, ['seq', 'reverse', 'composite']);
  if (mode === 'seq') return generateSpokenSequence(rng, difficulty);
  if (mode === 'reverse') return generateReverseDigits(rng, difficulty);
  return generateSpokenComposite(rng);
}
