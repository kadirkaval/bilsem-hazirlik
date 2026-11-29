/**
 * Unified BİLSEM 3. Sınıf Question Registry & Session Builders
 */
import { createRng, shuffle } from './svgHelpers.js';
import { DAILY_PLAN } from '../plan.js';
import { generateMatrixQuestion } from './matrix.js';
import { generateSequenceQuestion } from './sequence.js';
import { generateAnalogyQuestion } from './analogy.js';
import { generateCipherQuestion } from './cipher.js';
import { generateSpatialQuestion } from './spatial.js';
import { generateMemoryQuestion } from './memory.js';
import { generateOddOneOutQuestion } from './oddOneOut.js';
import { generateShadowPartQuestion } from './shadowPart.js';
import { generateLogicQuestion } from './logic.js';
import { generateAuditoryQuestion } from './auditory.js';

export const CATEGORIES = [
  {
    id: 'matrix',
    name: 'Matris Tamamlama',
    shortName: 'Matris',
    icon: '🧩',
    color: '#2563EB',
    bg: '#EFF6FF',
    desc: '2×2 ve 3×3 şekil tablolarında kuralı bul',
    generator: generateMatrixQuestion,
  },
  {
    id: 'sequence',
    name: 'Şekil Örüntüsü',
    shortName: 'Örüntü',
    icon: '🔄',
    color: '#7C3AED',
    bg: '#F5F3FF',
    desc: 'Dönen, ilerleyen ve tekrar eden diziler',
    generator: generateSequenceQuestion,
  },
  {
    id: 'analogy',
    name: 'Görsel Benzeşim',
    shortName: 'Benzeşim',
    icon: '🔗',
    color: '#0D9488',
    bg: '#F0FDFA',
    desc: 'İki şekil arasındaki ilişkiyi diğerine uygula',
    generator: generateAnalogyQuestion,
  },
  {
    id: 'cipher',
    name: 'Şifreleme & Kodlama',
    shortName: 'Şifreleme',
    icon: '🔐',
    color: '#D97706',
    bg: '#FFFBEB',
    desc: 'Şekil-rakam eşleştirme bulmacaları',
    generator: generateCipherQuestion,
  },
  {
    id: 'spatial',
    name: 'Küp Sayma & Simetri',
    shortName: 'Küp & Simetri',
    icon: '🧊',
    color: '#0284C7',
    bg: '#F0F9FF',
    desc: '3B küp yapıları ve ayna simetrisi',
    generator: generateSpatialQuestion,
  },
  {
    id: 'memory',
    name: 'Görsel Hafıza',
    shortName: 'Hafıza',
    icon: '👀',
    color: '#DB2777',
    bg: '#FDF2F8',
    desc: 'Kısa süre bak, şekilleri ve yerlerini hatırla',
    generator: generateMemoryQuestion,
  },
  {
    id: 'odd',
    name: 'Farklı Olanı Bul',
    shortName: 'Dikkat',
    icon: '🔎',
    color: '#16A34A',
    bg: '#F0FDF4',
    desc: 'Döndürme, dikkat ve kural dışı şekli yakala',
    stage: 1,
    generator: generateOddOneOutQuestion,
  },
  {
    id: 'shadow',
    name: 'Gölge & Parça-Bütün',
    shortName: 'Gölge',
    icon: '🖼️',
    color: '#0F766E',
    bg: '#F0FDFA',
    desc: 'Şeklin gölgesini ve eksik desen parçasını bul',
    stage: 1,
    generator: generateShadowPartQuestion,
  },
  {
    id: 'logic',
    name: 'Sayı & Terazi Mantığı',
    shortName: 'Mantık',
    icon: '⚖️',
    color: '#4F46E5',
    bg: '#EEF2FF',
    desc: '3. sınıf sayı örüntüleri ve denge terazisi',
    stage: 1,
    generator: generateLogicQuestion,
  },
  {
    id: 'auditory',
    name: 'Sesli Hikaye (2. Aşama)',
    shortName: 'Sesli',
    icon: '🎧',
    color: '#E11D48',
    bg: '#FFF1F2',
    desc: '2. aşama (bireysel değerlendirme) için dinleme egzersizi',
    stage: 2,
    generator: generateAuditoryQuestion,
  },
];

export const STAGE1_CATEGORIES = CATEGORIES.filter((c) => c.stage !== 2);
export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

/**
 * Returns a gentle, child-friendly guiding hint without revealing the answer.
 */
export function getQuestionHint(q) {
  switch (q.category) {
    case 'matrix':
      return 'Önce üstteki satırlara soldan sağa bak. Her satırda ve sütunda hangi şekil, renk veya sayı kuralı eksik?';
    case 'sequence':
      return 'Şeklin bir kareden diğerine nasıl değiştiğine (dönme yönü, konum hareketi veya renk sırası) adım adım bak.';
    case 'analogy':
      return 'Soldaki ilk şekil ikinci şekle nasıl dönüşmüş? Aynı kuralı sağdaki şekle uygula!';
    case 'cipher':
      return 'Üstteki satırlarda her şeklin aynı sıradaki rakamına bak. Son satırdaki şekillerin rakamlarını sırayla yan yana getir.';
    case 'spatial':
      return q.prompt.toLowerCase().includes('küp')
        ? 'Önce en alt katta (yerde) kaç küp olduğunu say, sonra 2. kat ve en üst katı ekle. Yüksek kulelerin altında görünmeyen destek küpleri vardır!'
        : 'Mavi kesikli çizgiyi ayna gibi düşün. Çizgiye yakın olan kareler, karşı tarafta da çizgiye yakın olmalıdır.';
    case 'memory':
      return 'Önce en iyi hatırladığın bir şeklin yerini ve rengini kontrol ederek yanlış tabloları ele!';
    case 'odd':
      return 'Üç seçenek aynı kuralı paylaşıyor (aynı sayı, aynı iç-dış şekil kuralı veya döndürülmüş aynı şekil). Kuralı bozan tek seçeneği yakala!';
    case 'shadow':
      return 'Gölge sorularında üstteki çıkıntının yönüne, yan kanada ve ayak sayısına tek tek bak! Parça-bütün sorularında desenin simetrisini takip et.';
    case 'logic':
      return 'Sayı örüntüsünde iki sayı arasındaki farkı bul. Terazi sorularında 1 şeklin kaç küçük şekle eşit olduğunu adım adım çarp!';
    case 'auditory':
      return 'Hikayeyi tekrar dinlerken çocuğun adını, gittiği şehri, bindiği aracı ve renkleri gözünde canlandırmaya çalış!';
    default:
      return 'Şekillerin rengine, sayısına ve yönüne dikkatlice bakarak kuralı bulmaya çalış.';
  }
}

/**
 * Generates a balanced daily mission deterministically seeded by YYYY-MM-DD.
 * Uses DAILY_PLAN weights (coach updates) merged with diagnostic adaptiveWeights.
 */
export function generateDailyMission(dateStr, count = 15, difficulty = 'orta', adaptiveWeights = null) {
  const rng = createRng(`bilsem-daily-${dateStr}-${difficulty}-${DAILY_PLAN.updatedAt}`);
  const questions = [];

  // Build weighted category pool strictly from Stage 1 (Ön Değerlendirme) categories
  const weightedPool = [];
  for (const cat of STAGE1_CATEGORIES) {
    const planW = DAILY_PLAN.categoryWeights?.[cat.id] ?? 1;
    const diagW = adaptiveWeights?.[cat.id] ?? 1;
    const w = Math.max(1, Math.round(planW > 1 ? planW : diagW));
    for (let k = 0; k < w; k++) {
      weightedPool.push(cat);
    }
  }
  const catOrder = shuffle(rng, weightedPool);

  for (let i = 0; i < count; i++) {
    const cat = catOrder[i % catOrder.length];
    const catDiff = DAILY_PLAN.categoryDifficulty?.[cat.id] || difficulty;
    const q = cat.generator(rng, catDiff);
    questions.push({ ...q, difficulty: catDiff, id: `daily-${dateStr}-${i}` });
  }
  return shuffle(rng, questions);
}

/**
 * Generates a Diagnostic / Placement Test covering all Stage 1 categories:
 * 3 questions per category (1 kolay, 1 orta, 1 zor).
 */
export function generateDiagnosticTest(seed = Date.now()) {
  const rng = createRng(`bilsem-diagnostic-${seed}`);
  const levels = ['kolay', 'orta', 'zor'];
  const questions = [];

  for (const cat of STAGE1_CATEGORIES) {
    for (const diff of levels) {
      const q = cat.generator(rng, diff);
      questions.push({
        ...q,
        difficulty: diff,
        id: `diag-${cat.id}-${diff}`,
      });
    }
  }
  return shuffle(rng, questions);
}

/**
 * Generates a focused practice session for a single category.
 */
export function generateCategoryQuiz(categoryId, count = 10, difficulty = 'orta', seed = Date.now()) {
  const cat = CATEGORY_MAP[categoryId] || CATEGORIES[0];
  const rng = createRng(`bilsem-cat-${categoryId}-${seed}`);
  const questions = [];
  for (let i = 0; i < count; i++) {
    questions.push({ ...cat.generator(rng, difficulty), id: `cat-${categoryId}-${i}` });
  }
  return questions;
}

/**
 * Generates a timed mock exam simulating BİLSEM 1. Aşama Ön Değerlendirme.
 */
export function generateMockExam(count = 20, difficulty = 'orta', seed = Date.now()) {
  const rng = createRng(`bilsem-exam-${seed}`);
  const questions = [];
  const catOrder = shuffle(rng, STAGE1_CATEGORIES);
  for (let i = 0; i < count; i++) {
    const cat = catOrder[i % catOrder.length];
    questions.push({ ...cat.generator(rng, difficulty), id: `exam-${i}` });
  }
  return shuffle(rng, questions);
}
