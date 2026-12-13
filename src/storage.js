/**
 * LocalStorage persistence & progress analytics for BİLSEM 3. Sınıf
 */

const STORAGE_KEY = 'bilsem_hazirlik_v1';
const SESSION_KEY = 'bilsem_hazirlik_active_session_v1';

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTurkishDate(date = new Date()) {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  }).format(date);
}

export function getDaysUntil(targetIsoDate) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = targetIsoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return Math.ceil((target - todayStart) / (1000 * 60 * 60 * 24));
}

function defaultState() {
  return {
    settings: {
      studentName: '',
      dailyCount: 15,
      autoRamp: true,
      instantFeedback: false,
      difficulty: 'orta',
      soundEnabled: true,
      autoSpeak: true,
      questionTimerSec: 60,
      hideVisualPrompts: true,
    },
    stars: 0,
    hintsUsed: 0,
    dailyHistory: {},
    dailyTasksDone: {},
    categoryStats: {},
    examHistory: [],
    diagnostic: null,
    adaptivePlan: null,
    stuckQuestions: [],
    recentMistakes: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      settings: {
        ...defaultState().settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetState() {
  const fresh = defaultState();
  saveState(fresh);
  clearActiveSession();
  return fresh;
}

export function saveActiveSession(sessionObj) {
  try {
    if (!sessionObj || !Array.isArray(sessionObj.questions) || sessionObj.questions.length === 0) return;
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionObj));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore errors
  }
}

export function saveStuckQuestion(state, item) {
  const next = structuredClone(state);
  if (!Array.isArray(next.stuckQuestions)) next.stuckQuestions = [];
  if (!next.stuckQuestions.some((s) => s.id === item.id)) {
    next.stuckQuestions.unshift({
      ...item,
      savedAt: getTodayKey(),
    });
    next.stuckQuestions = next.stuckQuestions.slice(0, 30);
    saveState(next);
  }
  return next;
}

export function removeStuckQuestion(state, id) {
  const next = structuredClone(state);
  next.stuckQuestions = (next.stuckQuestions || []).filter((s) => s.id !== id);
  saveState(next);
  return next;
}

export function removeRecentMistake(state, id) {
  const next = structuredClone(state);
  next.recentMistakes = (next.recentMistakes || []).filter((m) => m.id !== id);
  saveState(next);
  return next;
}

export function clearRecentMistakes(state) {
  const next = structuredClone(state);
  next.recentMistakes = [];
  saveState(next);
  return next;
}

export function incrementHintUsed(state) {
  const next = structuredClone(state);
  next.hintsUsed = (next.hintsUsed || 0) + 1;
  saveState(next);
  return next;
}

export function recordSessionResult(state, { mode, title, categoryId, questions, answers, durationSec }) {
  const next = structuredClone(state);
  let correctCount = 0;
  const today = getTodayKey();
  const stamp = Date.now();
  const sessionMistakes = [];

  questions.forEach((q, idx) => {
    const isCorrect = answers[idx] === q.correctIndex;
    if (isCorrect) {
      correctCount++;
    } else {
      sessionMistakes.push({
        id: `m-${stamp}-${idx}`,
        date: today,
        testTitle: title || (mode === 'daily' ? 'Bugünün Zorunlu Testi' : mode === 'exam' ? 'Süreli Mini Deneme' : 'Konu Pratiği'),
        qNum: idx + 1,
        category: q.category,
        prompt: q.prompt,
        audioStory: q.audioStory || '',
        promptSvg: q.promptSvg || '',
        memoryPreviewSvg: q.memoryPhase?.previewSvg || '',
        options: (q.options || []).map((o) => o.svg),
        correctIndex: q.correctIndex,
        pickedIndex: answers[idx],
        explanation: q.explanation || '',
      });
    }

    if (!next.categoryStats[q.category]) {
      next.categoryStats[q.category] = { attempted: 0, correct: 0 };
    }
    next.categoryStats[q.category].attempted += 1;
    if (isCorrect) next.categoryStats[q.category].correct += 1;
  });

  if (sessionMistakes.length > 0) {
    if (!Array.isArray(next.recentMistakes)) next.recentMistakes = [];
    next.recentMistakes = [...sessionMistakes, ...next.recentMistakes].slice(0, 30);
  }

  const earnedStars = correctCount * 2 + (mode === 'daily' ? 10 : mode === 'diagnostic' ? 15 : 5);
  next.stars += earnedStars;

  if (!next.dailyTasksDone) next.dailyTasksDone = {};
  if (!next.dailyTasksDone[today]) next.dailyTasksDone[today] = {};
  if (mode === 'daily') {
    next.dailyTasksDone[today].daily = { score: correctCount, total: questions.length };
  } else if (mode === 'category' && categoryId) {
    next.dailyTasksDone[today][`cat:${categoryId}`] = { score: correctCount, total: questions.length };
  } else if (mode === 'exam') {
    next.dailyTasksDone[today].exam = { score: correctCount, total: questions.length };
  }

  if (mode === 'diagnostic') {
    const catBreakdown = {};
    questions.forEach((q, idx) => {
      if (!catBreakdown[q.category]) catBreakdown[q.category] = { total: 0, correct: 0 };
      catBreakdown[q.category].total += 1;
      if (answers[idx] === q.correctIndex) catBreakdown[q.category].correct += 1;
    });

    const pct = Math.round((correctCount / questions.length) * 100);
    const recommendedDifficulty = pct < 50 ? 'kolay' : (pct >= 80 ? 'zor' : 'orta');
    const weights = {};
    const focusCategories = [];
    Object.entries(catBreakdown).forEach(([catId, b]) => {
      const cpct = b.correct / b.total;
      if (cpct <= 0.35) {
        weights[catId] = 3;
        focusCategories.push(catId);
      } else if (cpct < 0.8) {
        weights[catId] = 2;
      } else {
        weights[catId] = 1;
      }
    });

    next.diagnostic = {
      completed: true,
      date: today,
      score: correctCount,
      total: questions.length,
      pct,
      durationSec,
      recommendedDifficulty,
      catBreakdown,
    };
    next.adaptivePlan = {
      weights,
      focusCategories,
    };
    next.settings.difficulty = recommendedDifficulty;
  }

  if (mode === 'daily') {
    const prev = next.dailyHistory[today];
    next.dailyHistory[today] = {
      completed: true,
      score: Math.max(prev?.score || 0, correctCount),
      total: questions.length,
      durationSec,
      runs: (prev?.runs || 0) + 1,
    };
  }

  if (mode === 'exam') {
    next.examHistory.unshift({
      date: today,
      score: correctCount,
      total: questions.length,
      durationSec,
    });
    next.examHistory = next.examHistory.slice(0, 20);
  }

  saveState(next);
  return { state: next, correctCount, earnedStars };
}

export function computeStreak(dailyHistory) {
  const today = new Date();
  let streak = 0;
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // If today is not yet completed, check if yesterday was completed to keep streak alive
  if (!dailyHistory[getTodayKey(cursor)]?.completed) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (dailyHistory[getTodayKey(cursor)]?.completed) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getLastNDays(n = 28) {
  const days = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push({
      key: getTodayKey(d),
      dayNum: d.getDate(),
      label: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(d),
    });
  }
  return days;
}
