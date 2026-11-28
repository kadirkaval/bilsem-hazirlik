/**
 * LocalStorage persistence & progress analytics for BİLSEM 3. Sınıf
 */

const STORAGE_KEY = 'bilsem_hazirlik_v1';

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
      difficulty: 'orta',
      soundEnabled: true,
    },
    stars: 0,
    dailyHistory: {},
    categoryStats: {},
    examHistory: [],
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
  return fresh;
}

export function recordSessionResult(state, { mode, questions, answers, durationSec }) {
  const next = structuredClone(state);
  let correctCount = 0;

  questions.forEach((q, idx) => {
    const isCorrect = answers[idx] === q.correctIndex;
    if (isCorrect) correctCount++;

    if (!next.categoryStats[q.category]) {
      next.categoryStats[q.category] = { attempted: 0, correct: 0 };
    }
    next.categoryStats[q.category].attempted += 1;
    if (isCorrect) next.categoryStats[q.category].correct += 1;
  });

  const earnedStars = correctCount * 2 + (mode === 'daily' ? 10 : 5);
  next.stars += earnedStars;

  const today = getTodayKey();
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
