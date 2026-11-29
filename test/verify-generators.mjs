/**
 * Automated verification for all 7 BİLSEM question generators.
 * Checks uniqueness of 4 options, valid correctIndex, non-empty SVGs,
 * and deterministic daily mission generation.
 */
import assert from 'node:assert/strict';
import {
  CATEGORIES,
  STAGE1_CATEGORIES,
  generateDailyMission,
  generateCategoryQuiz,
  generateMockExam,
  generateDiagnosticTest,
} from '../src/generators/index.js';

const difficulties = ['kolay', 'orta', 'zor'];
let totalChecked = 0;

for (const cat of CATEGORIES) {
  for (const diff of difficulties) {
    const qs = generateCategoryQuiz(cat.id, 30, diff, 12345 + diff.length);
    assert.equal(qs.length, 30, `${cat.id}/${diff} count`);
    for (const q of qs) {
      assert.equal(q.category, cat.id);
      assert.ok(q.prompt && q.prompt.length > 5, 'prompt present');
      assert.ok(q.explanation && q.explanation.length > 10, 'explanation present');
      assert.equal(q.options.length, 4, `${cat.id}/${diff} must have 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, 'valid correctIndex');

      const svgs = q.options.map((o) => o.svg);
      const uniqueSvgs = new Set(svgs);
      assert.equal(uniqueSvgs.size, 4, `${cat.id}/${diff} options must be 4 distinct SVGs`);
      for (const s of svgs) {
        assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'), 'valid option SVG');
      }
      if (cat.id === 'memory') {
        assert.ok(q.memoryPhase && q.memoryPhase.previewSvg.startsWith('<svg'), 'memoryPhase preview');
      }
      totalChecked++;
    }
  }
}

// Verify deterministic daily mission
const d1 = generateDailyMission('2026-11-28', 15, 'orta');
const d2 = generateDailyMission('2026-11-28', 15, 'orta');
assert.equal(d1.length, 15);
assert.deepEqual(d1, d2, 'daily mission should be deterministic per date');

// Verify mock exam (strictly Stage 1 categories)
const exam = generateMockExam(20, 'orta', 999);
assert.equal(exam.length, 20);
const catsCovered = new Set(exam.map((q) => q.category));
assert.equal(catsCovered.size, STAGE1_CATEGORIES.length, 'mock exam should cover all Stage 1 categories');

// Verify diagnostic placement test (3 per Stage 1 category across 3 difficulties)
const diag = generateDiagnosticTest(777);
assert.equal(diag.length, STAGE1_CATEGORIES.length * 3, 'diagnostic test should have 3 questions per Stage 1 category');
const diagCounts = {};
for (const q of diag) {
  diagCounts[q.category] = (diagCounts[q.category] || 0) + 1;
  assert.equal(q.options.length, 4);
}
for (const cat of STAGE1_CATEGORIES) {
  assert.equal(diagCounts[cat.id], 3, `diagnostic must have 3 questions for ${cat.id}`);
}

console.log(`ALL CHECKS PASSED! Verified ${totalChecked} category questions + daily mission + mock exam + ${diag.length}-question diagnostic test.`);
