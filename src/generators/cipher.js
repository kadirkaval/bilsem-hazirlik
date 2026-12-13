/**
 * Şifreleme & Kodlama (Visual Symbol-to-Digit Cipher)
 */
import {
  PALETTE,
  SHAPES,
  pickDistinct,
  shuffle,
  renderShape,
  wrapSvg,
  finalizeOptions,
} from './svgHelpers.js';

function generateChainTableCipher(rng) {
  // Chained pair-reduction cipher (like BİLSEM Q29): AB = X, XC = Y -> ABC = ?
  const letters = pickDistinct(rng, ['A', 'B', 'C', 'D', 'E', 'G', 'H', 'K', 'M', 'P', 'R', 'S', 'T', 'V', 'Y', 'Z'], 10);
  const [l1, l2, l3, mid, ans, d1, d2, d3, n1, n2] = letters;
  const pairs = [
    [`${l1}${l2}`, mid],
    [`${l2}${l1}`, mid],
    [`${mid}${l3}`, ans],
    [`${l3}${mid}`, ans],
    [`${n1}${n2}`, d1],
    [`${n2}${n1}`, d1],
    [`${l1}${n1}`, d2],
    [`${n1}${l1}`, d2],
    [`${l2}${n2}`, d3],
    [`${n2}${l2}`, d3],
    [`${l3}${n1}`, n2],
    [`${n1}${l3}`, n2],
  ];
  const gridPairs = shuffle(rng, pairs);

  const w = 340;
  const h = 225;
  let inner = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;
  gridPairs.forEach(([lhs, rhs], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 14 + col * 106;
    const y = 14 + row * 40;
    inner += `<rect x="${x}" y="${y}" width="98" height="32" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.8" />`;
    inner += `<text x="${x + 49}" y="${y + 22}" text-anchor="middle" font-size="16" font-weight="800" fill="#0F172A">${lhs} = ${rhs}</text>`;
  });

  inner += `<rect x="85" y="178" width="170" height="34" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.2" />`;
  inner += `<text x="170" y="201" text-anchor="middle" font-size="20" font-weight="800" fill="#2563EB">${l1}${l2}${l3} = ?</text>`;

  const makeLetterOpt = (ch) => ({
    key: ch,
    label: ch,
    svg: wrapSvg(
      `<rect x="16" y="16" width="68" height="68" rx="14" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.5" />` +
      `<text x="50" y="62" text-anchor="middle" font-size="36" font-weight="800" fill="#0F172A">${ch}</text>`,
      100,
      100
    ),
  });

  const correct = makeLetterOpt(ans);
  const distractors = [d1, d2, d3, mid].map(makeLetterOpt);
  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);

  return {
    category: 'cipher',
    prompt: 'Tablodaki harf eşleştirmelerine göre en alttaki işlem neye eşittir?',
    promptSvg: wrapSvg(inner, w, h, 'chain-cipher-svg'),
    options,
    correctIndex,
    explanation: `Adım adım ilerleyelim: Önce tablodan ${l1}${l2} = ${mid} bulunur. Yerine yazıldığında ${l1}${l2}${l3} → ${mid}${l3} olur. Tablodan ${mid}${l3} = ${ans} bulunur.`,
  };
}

export function generateCipherQuestion(rng, difficulty = 'orta') {
  if (difficulty !== 'kolay' && rng() < 0.35) {
    return generateChainTableCipher(rng);
  }
  const rowLen = difficulty === 'kolay' ? 3 : 4;
  const symbolCount = rowLen + 1;
  const shapes = pickDistinct(rng, SHAPES, symbolCount);
  const colors = pickDistinct(rng, PALETTE, symbolCount);
  const digits = pickDistinct(rng, ['1', '2', '3', '4', '5', '6', '7', '8', '9'], symbolCount);

  const symbols = shapes.map((s, i) => ({
    id: i,
    shape: s,
    color: colors[i],
    digit: digits[i],
  }));

  // Build 3 clue rows ensuring every symbol appears at least once
  const clueRows = [];
  for (let r = 0; r < 3; r++) {
    const picked = [];
    for (let c = 0; c < rowLen; c++) {
      picked.push(symbols[(r * 2 + c) % symbolCount]);
    }
    clueRows.push(shuffle(rng, picked));
  }

  // Target row uses distinct symbols from the known set
  const targetRow = pickDistinct(rng, symbols, rowLen);
  const targetCode = targetRow.map((s) => s.digit).join(' ');

  // Render SVG table
  const cellW = 46;
  const rowH = 54;
  const leftW = rowLen * cellW + 24;
  const rightW = rowLen * 32 + 28;
  const arrowW = 44;
  const width = leftW + arrowW + rightW + 24;
  const height = 4 * rowH + 28;

  let inner = `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.2" />`;

  const renderRow = (row, y, isTarget) => {
    let s = '';
    const bg = isTarget ? '#EFF6FF' : '#FFFFFF';
    const border = isTarget ? '#2563EB' : '#E2E8F0';
    s += `<rect x="12" y="${y}" width="${width - 24}" height="${rowH - 8}" rx="12" fill="${bg}" stroke="${border}" stroke-width="${isTarget ? 2.4 : 1.8}" />`;

    row.forEach((sym, i) => {
      const gx = 20 + i * cellW;
      s += `<g transform="translate(${gx}, ${y + 3}) scale(0.4)">${renderShape(sym.shape.id, { cx: 50, cy: 50, r: 34, color: sym.color.hex })}</g>`;
    });

    const ax = 12 + leftW + 4;
    const ay = y + (rowH - 8) / 2;
    s += `<path d="M ${ax} ${ay} H ${ax + 24} M ${ax + 18} ${ay - 6} L ${ax + 25} ${ay} L ${ax + 18} ${ay + 6}" fill="none" stroke="${isTarget ? '#2563EB' : '#64748B'}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />`;

    const rx = 12 + leftW + arrowW + rightW / 2 - 4;
    const textVal = isTarget ? '? ? ?' : row.map((sym) => sym.digit).join('  ');
    s += `<text x="${rx}" y="${ay + 8}" text-anchor="middle" font-size="22" font-weight="800" letter-spacing="2" fill="${isTarget ? '#2563EB' : '#0F172A'}">${textVal}</text>`;
    return s;
  };

  clueRows.forEach((row, idx) => {
    inner += renderRow(row, 14 + idx * rowH, false);
  });
  inner += renderRow(targetRow, 14 + 3 * rowH + 4, true);

  // Build plausible numeric distractors (swapped digits or 1 wrong digit)
  const makeCodeSvg = (codeStr) =>
    wrapSvg(
      `<text x="50" y="58" text-anchor="middle" font-size="22" font-weight="800" letter-spacing="2" fill="#0F172A">${codeStr}</text>`,
      100,
      100,
      'text-option-svg'
    );

  const targetDigits = targetRow.map((s) => s.digit);
  const candidateCodes = new Set();

  // Swap two adjacent digits
  for (let i = 0; i < rowLen - 1; i++) {
    const copy = [...targetDigits];
    [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
    candidateCodes.add(copy.join(' '));
  }
  // Reverse
  candidateCodes.add([...targetDigits].reverse().join(' '));
  // Replace one digit with another used digit
  for (let i = 0; i < rowLen; i++) {
    const unused = digits.find((d) => !targetDigits.includes(d));
    if (unused) {
      const copy = [...targetDigits];
      copy[i] = unused;
      candidateCodes.add(copy.join(' '));
    }
  }

  candidateCodes.delete(targetCode);
  const correct = { key: targetCode, svg: makeCodeSvg(targetCode), label: targetCode };
  const distractors = [...candidateCodes].map((code) => ({
    key: code,
    svg: makeCodeSvg(code),
    label: code,
  }));

  const { options, correctIndex } = finalizeOptions(rng, correct, distractors);
  const mappingText = targetRow.map((s) => `${s.color.name} ${s.shape.name} = ${s.digit}`).join(', ');
  return {
    category: 'cipher',
    prompt: 'Üstteki şifre tablosuna göre son satırın şifresi nedir?',
    promptSvg: wrapSvg(inner, width, height, 'cipher-svg'),
    options,
    correctIndex,
    explanation: `Tablodaki her şekil aynı sıradaki rakamı temsil eder: ${mappingText}. Bu yüzden doğru şifre "${targetCode}" olur.`,
  };
}
