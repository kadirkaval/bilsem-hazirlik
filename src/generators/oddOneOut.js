/**
 * Farklı Olanı Bulma & Dikkat (Odd One Out / Mental Rotation / Visual Rule)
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

export function generateOddOneOutQuestion(rng, difficulty = 'orta') {
  const r = rng();
  if (difficulty === 'kolay') {
    // Kolay seviyede önce iç-dış kuralı ve sayı dikkatiyle görsel tarama alışkanlığı kazandır
    if (r < 0.5) return generateNestedMatchOddOneOut(rng);
    return generateCountOddOneOut(rng);
  }
  if (r < 0.42) return generateMirrorOddOneOut(rng);
  if (r < 0.74) return generateNestedMatchOddOneOut(rng);
  return generateCountOddOneOut(rng);
}
