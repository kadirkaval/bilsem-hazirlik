/**
 * Görsel Benzeşim (Visual Analogies: A → B, C → ?)
 */
import {
  PALETTE,
  SHAPES,
  pick,
  pickDistinct,
  renderShape,
  renderMultiShapes,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function drawAnalogyPrompt(a, b, c) {
  const w = 440;
  const h = 114;
  const box = (x, content, isQ = false) => `
    <rect x="${x}" y="12" width="90" height="90" rx="14" fill="${isQ ? '#EFF6FF' : '#FFFFFF'}" stroke="${isQ ? '#2563EB' : '#CBD5E1'}" stroke-width="${isQ ? 2.8 : 2.2}" ${isQ ? 'stroke-dasharray="6 4"' : ''} />
    ${isQ
      ? `<text x="${x + 45}" y="70" text-anchor="middle" font-size="38" font-weight="800" fill="#2563EB">?</text>`
      : `<g transform="translate(${x}, 12) scale(0.9)">${content}</g>`}
  `;
  const arrow = (x) => `<path d="M ${x} 57 H ${x + 20} M ${x + 14} 50 L ${x + 21} 57 L ${x + 14} 64" fill="none" stroke="#64748B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />`;
  const sep = `<line x1="220" y1="22" x2="220" y2="92" stroke="#CBD5E1" stroke-width="2.5" stroke-dasharray="4 4" />`;

  const inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />` +
    box(10, a) + arrow(104) + box(128, b) + sep + box(232, c) + arrow(326) + box(348, '', true);
  return wrapSvg(inner, w, h, 'analogy-svg');
}

export function generateAnalogyQuestion(rng) {
  const rule = pick(rng, ['nestedSwap', 'rotate180', 'fillSwap', 'doubleCount', 'bwInvert', 'ringSwap']);
  const [s1, s2, s3, s4] = pickDistinct(rng, SHAPES, 4);
  const [c1, c2, c3, c4] = pickDistinct(rng, PALETTE, 4);

  if (rule === 'bwInvert') {
    // Black <-> White symbol inversion inside a square/hexagon (like BİLSEM Q23 & Q32)
    const positions = [
      [30, 30],
      [70, 30],
      [50, 50],
      [30, 70],
      [70, 70],
    ];
    const makeItems = () =>
      positions.map(([x, y]) => ({
        x,
        y,
        kind: pick(rng, ['circle', 'triangle', 'square']),
        filled: rng() > 0.5,
      }));
    const drawBoard = (items, invert = false) => {
      let s = `<rect x="12" y="12" width="76" height="76" rx="10" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.4" />`;
      for (const it of items) {
        const isBlack = invert ? !it.filled : it.filled;
        const fill = isBlack ? '#0F172A' : '#FFFFFF';
        if (it.kind === 'circle') {
          s += `<circle cx="${it.x}" cy="${it.y}" r="7.5" fill="${fill}" stroke="#0F172A" stroke-width="2.2" />`;
        } else if (it.kind === 'square') {
          s += `<rect x="${it.x - 7}" y="${it.y - 7}" width="14" height="14" fill="${fill}" stroke="#0F172A" stroke-width="2.2" />`;
        } else {
          s += `<polygon points="${it.x},${it.y - 8} ${it.x + 8},${it.y + 7} ${it.x - 8},${it.y + 7}" fill="${fill}" stroke="#0F172A" stroke-width="2.2" stroke-linejoin="round" />`;
        }
      }
      return s;
    };

    const items1 = makeItems();
    const items2 = makeItems();
    const a = drawBoard(items1, false);
    const b = drawBoard(items1, true);
    const c = drawBoard(items2, false);

    const flipOne = (items, idx) =>
      items.map((it, i) => (i === idx ? { ...it, filled: !it.filled } : it));
    const ansItems = items2.map((it) => ({ ...it, filled: !it.filled }));
    const keyOf = (items) => items.map((it) => `${it.kind[0]}${it.filled ? 1 : 0}`).join('');

    const correct = { key: keyOf(ansItems), svg: wrapSvg(drawBoard(ansItems, false)) };
    const distractors = [
      { key: keyOf(items2), svg: wrapSvg(drawBoard(items2, false)) },
      { key: keyOf(flipOne(ansItems, 0)), svg: wrapSvg(drawBoard(flipOne(ansItems, 0), false)) },
      { key: keyOf(flipOne(ansItems, 2)), svg: wrapSvg(drawBoard(flipOne(ansItems, 2), false)) },
      { key: keyOf(flipOne(ansItems, 4)), svg: wrapSvg(drawBoard(flipOne(ansItems, 4), false)) },
    ];
    const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
    return {
      category: 'analogy',
      prompt: 'İlk iki şekil arasındaki ilişkiye göre (?) yerine hangisi gelmelidir?',
      promptSvg: drawAnalogyPrompt(a, b, c),
      options,
      correctIndex,
      explanation: 'İlk iki şekil arasında siyah olan semboller beyaza, beyaz olan semboller siyaha dönmüş (yerleri sabit). Aynı renk tersine çevirme kuralı sağdaki şekle uygulanır.',
    };
  }

  if (rule === 'ringSwap') {
    // 3 concentric shapes: outer and inner colors swap, middle stays the same (like BİLSEM Q33)
    const drawConcentric = (shapeKind, outerHex, midHex, innerHex) => {
      if (shapeKind === 'square') {
        return (
          `<rect x="14" y="14" width="72" height="72" fill="${outerHex}" stroke="#0F172A" stroke-width="2.2" />` +
          `<rect x="25" y="25" width="50" height="50" fill="${midHex}" stroke="#0F172A" stroke-width="2.2" />` +
          `<rect x="36" y="36" width="28" height="28" fill="${innerHex}" stroke="#0F172A" stroke-width="2.2" />`
        );
      }
      return (
        `<circle cx="50" cy="50" r="36" fill="${outerHex}" stroke="#0F172A" stroke-width="2.2" />` +
        `<circle cx="50" cy="50" r="25" fill="${midHex}" stroke="#0F172A" stroke-width="2.2" />` +
        `<circle cx="50" cy="50" r="14" fill="${innerHex}" stroke="#0F172A" stroke-width="2.2" />`
      );
    };

    const a = drawConcentric('square', c1.hex, c2.hex, c3.hex);
    const b = drawConcentric('square', c3.hex, c2.hex, c1.hex);
    const c = drawConcentric('circle', c4.hex, c1.hex, c2.hex);

    const correct = { key: 'ans', svg: wrapSvg(drawConcentric('circle', c2.hex, c1.hex, c4.hex)) };
    const distractors = [
      { key: 'd1', svg: wrapSvg(drawConcentric('circle', c4.hex, c2.hex, c1.hex)) },
      { key: 'd2', svg: wrapSvg(drawConcentric('circle', c1.hex, c4.hex, c2.hex)) },
      { key: 'd3', svg: wrapSvg(drawConcentric('circle', c2.hex, c4.hex, c1.hex)) },
      { key: 'd4', svg: wrapSvg(drawConcentric('circle', c4.hex, c1.hex, c2.hex)) },
    ];
    const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
    return {
      category: 'analogy',
      prompt: 'İlk iki şekil arasındaki renk değişimine göre (?) yerine hangisi gelmelidir?',
      promptSvg: drawAnalogyPrompt(a, b, c),
      options,
      correctIndex,
      explanation: `İlk ikilide en dış renk ile en iç renk yer değiştirmiş, ortadaki renk sabit kalmış. Dairede de dış (${c4.name.toLowerCase()}) ve iç (${c2.name.toLowerCase()}) yer değiştirir.`,
    };
  }

  if (rule === 'nestedSwap') {
    // Outer shape + inner shape swap roles!
    const drawNested = (outerS, outerC, innerS, innerC) =>
      renderShape(outerS.id, { cx: 50, cy: 50, r: 36, color: outerC.hex, fillStyle: 'solid' }) +
      renderShape(innerS.id, { cx: 50, cy: 50, r: 16, color: innerC.hex, fillStyle: 'solid' });

    const a = drawNested(s1, c1, s2, c2);
    const b = drawNested(s2, c2, s1, c1);
    const c = drawNested(s3, c3, s4, c4);

    const correct = { key: 'ans', svg: wrapSvg(drawNested(s4, c4, s3, c3)) };
    const distractors = [
      { key: 'd1', svg: wrapSvg(drawNested(s3, c4, s4, c3)) },
      { key: 'd2', svg: wrapSvg(drawNested(s4, c3, s3, c4)) },
      { key: 'd3', svg: wrapSvg(drawNested(s3, c3, s4, c4)) },
      { key: 'd4', svg: wrapSvg(drawNested(s4, c4, s1, c1)) },
    ];
    const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
    return {
      category: 'analogy',
      prompt: 'İlk iki şekil arasındaki ilişkiye göre (?) yerine hangisi gelmelidir?',
      promptSvg: drawAnalogyPrompt(a, b, c),
      options,
      correctIndex,
      explanation: `İlk ikilide dıştaki ve içteki şekiller renkleriyle birlikte yer değiştirmiş. İkinci ikilide de içteki ${c4.name.toLowerCase()} ${s4.name} dışa, dıştaki ${c3.name.toLowerCase()} ${s3.name} içe geçmelidir.`,
    };
  }

  if (rule === 'rotate180') {
    const [asym1, asym2] = pickDistinct(rng, ['arrow', 'flag', 'lshape', 'triangle'], 2);
    const rot1 = pick(rng, [0, 90]);
    const rot2 = pick(rng, [0, 90, 270]);
    const a = renderShape(asym1, { color: c1.hex, rotation: rot1 });
    const b = renderShape(asym1, { color: c1.hex, rotation: (rot1 + 180) % 360 });
    const c = renderShape(asym2, { color: c2.hex, rotation: rot2 });
    const ansRot = (rot2 + 180) % 360;

    const correct = { key: `r-${ansRot}`, svg: wrapSvg(renderShape(asym2, { color: c2.hex, rotation: ansRot })) };
    const distractors = [0, 90, 180, 270]
      .filter((r) => r !== ansRot)
      .map((r) => ({ key: `r-${r}`, svg: wrapSvg(renderShape(asym2, { color: c2.hex, rotation: r })) }));

    const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
    return {
      category: 'analogy',
      prompt: 'İlk iki şekil arasındaki ilişkiye göre (?) yerine hangisi gelmelidir?',
      promptSvg: drawAnalogyPrompt(a, b, c),
      options,
      correctIndex,
      explanation: 'İlk şekil tam ters yöne (180 derece) dönmüş. İkinci şekli de 180 derece döndürdüğümüzde doğru seçeneğe ulaşırız.',
    };
  }

  if (rule === 'fillSwap') {
    const a = renderShape(s1.id, { color: c1.hex, fillStyle: 'solid' });
    const b = renderShape(s1.id, { color: c1.hex, fillStyle: 'dot' });
    const c = renderShape(s2.id, { color: c2.hex, fillStyle: 'solid' });

    const correct = { key: 'ans', svg: wrapSvg(renderShape(s2.id, { color: c2.hex, fillStyle: 'dot' })) };
    const distractors = [
      { key: 'd1', svg: wrapSvg(renderShape(s2.id, { color: c2.hex, fillStyle: 'outline' })) },
      { key: 'd2', svg: wrapSvg(renderShape(s2.id, { color: c2.hex, fillStyle: 'solid' })) },
      { key: 'd3', svg: wrapSvg(renderShape(s2.id, { color: c1.hex, fillStyle: 'dot' })) },
      { key: 'd4', svg: wrapSvg(renderShape(s1.id, { color: c2.hex, fillStyle: 'dot' })) },
    ];
    const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
    return {
      category: 'analogy',
      prompt: 'İlk iki şekil arasındaki ilişkiye göre (?) yerine hangisi gelmelidir?',
      promptSvg: drawAnalogyPrompt(a, b, c),
      options,
      correctIndex,
      explanation: `İlk şeklin içi boşalıp ortasına nokta eklenmiş. Aynı kuralı ${c2.name.toLowerCase()} ${s2.name} şekline uyguladığımızda ortası noktalı içi boş ${s2.name} elde edilir.`,
    };
  }

  // doubleCount: 1 -> 3 or 2 -> 4
  const a = renderMultiShapes(s1.id, 1, c1.hex);
  const b = renderMultiShapes(s1.id, 3, c1.hex);
  const c = renderMultiShapes(s2.id, 2, c2.hex);
  const correct = { key: 'ans', svg: wrapSvg(renderMultiShapes(s2.id, 4, c2.hex)) };
  const distractors = [
    { key: 'd1', svg: wrapSvg(renderMultiShapes(s2.id, 3, c2.hex)) },
    { key: 'd2', svg: wrapSvg(renderMultiShapes(s2.id, 1, c2.hex)) },
    { key: 'd3', svg: wrapSvg(renderMultiShapes(s1.id, 4, c2.hex)) },
    { key: 'd4', svg: wrapSvg(renderMultiShapes(s2.id, 4, c1.hex)) },
  ];
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  return {
    category: 'analogy',
    prompt: 'İlk iki şekil arasındaki ilişkiye göre (?) yerine hangisi gelmelidir?',
    promptSvg: drawAnalogyPrompt(a, b, c),
    options,
    correctIndex,
    explanation: `İlk ikilide şekil sayısına +2 eklenmiş (1 → 3). İkinci ikilide 2 şekle +2 eklendiğinde 4 adet ${c2.name.toLowerCase()} ${s2.name} olur.`,
  };
}
