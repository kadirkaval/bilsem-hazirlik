/**
 * Main SPA controller for BİLSEM 3. Sınıf Günlük Tablet Çalışma Sistemi
 */
import {
  CATEGORIES,
  CATEGORY_MAP,
  generateDailyMission,
  generateCategoryQuiz,
  generateMockExam,
  generateDiagnosticTest,
} from './generators/index.js';
import {
  loadState,
  saveState,
  resetState,
  saveActiveSession,
  loadActiveSession,
  clearActiveSession,
  saveStuckQuestion,
  removeStuckQuestion,
  removeRecentMistake,
  clearRecentMistakes,
  recordSessionResult,
  computeStreak,
  getTodayKey,
  formatTurkishDate,
  getDaysUntil,
  getLastNDays,
} from './storage.js';
import { playCorrect, playWrong, playComplete } from './sound.js';
import { speakTurkish, stopSpeaking, isSpeechSupported } from './speech.js';
import { DAILY_PLAN, getTargetQuestionCount } from './plan.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

let appState = loadState();
if (DAILY_PLAN.defaultQuestionTimerSec && appState.lastAppliedPlan !== DAILY_PLAN.updatedAt) {
  appState.settings.questionTimerSec = DAILY_PLAN.defaultQuestionTimerSec;
  if (typeof DAILY_PLAN.defaultHideVisualPrompts === 'boolean') {
    appState.settings.hideVisualPrompts = DAILY_PLAN.defaultHideVisualPrompts;
  }
  appState.lastAppliedPlan = DAILY_PLAN.updatedAt;
  saveState(appState);
}
let view = 'home'; // 'home' | 'quiz' | 'results' | 'parent'
let session = null;
let lastResult = null;
let memoryTimerId = null;
let examTimerId = null;
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (view === 'home') render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  if (view === 'home') render();
});

function persistActiveSession() {
  if (!session) return;
  const activeElapsed = Math.max(0, Math.round((Date.now() - session.startedAt) / 1000));
  saveActiveSession({
    ...session,
    elapsedBeforePauseSec: (session.elapsedBeforePauseSec || 0) + activeElapsed,
    savedAt: Date.now(),
  });
}

window.addEventListener('pagehide', () => {
  if (session && view === 'quiz') persistActiveSession();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && session && view === 'quiz') {
    persistActiveSession();
  }
});

const root = document.getElementById('app');

function clearTimers() {
  stopSpeaking();
  if (memoryTimerId) {
    clearInterval(memoryTimerId);
    memoryTimerId = null;
  }
  if (examTimerId) {
    clearInterval(examTimerId);
    examTimerId = null;
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatClock(totalSec) {
  const m = Math.floor(Math.max(0, totalSec) / 60);
  const s = Math.max(0, totalSec) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getEffectiveDailyCount() {
  if (appState.settings.autoRamp !== false) {
    return getTargetQuestionCount(getTodayKey());
  }
  return appState.settings.dailyCount || 15;
}

function getEffectiveExamCount() {
  return Math.max(20, getEffectiveDailyCount());
}

function computeMistakeDrivenWeights() {
  const weights = { ...(appState.adaptivePlan?.weights || {}) };
  // Boost categories with lower overall accuracy
  CATEGORIES.forEach((cat) => {
    if (cat.id === 'auditory') return;
    const st = appState.categoryStats?.[cat.id];
    if (st && st.attempted >= 4) {
      const pct = Math.round((st.correct / st.attempted) * 100);
      if (pct < 72) weights[cat.id] = Math.max(weights[cat.id] || 1, 3);
      else if (pct < 78) weights[cat.id] = Math.max(weights[cat.id] || 1, 2);
    }
  });
  // Extra boost for categories missed in recent tests
  const recentCounts = {};
  (appState.recentMistakes || []).slice(0, 15).forEach((m) => {
    recentCounts[m.category] = (recentCounts[m.category] || 0) + 1;
  });
  Object.entries(recentCounts).forEach(([catId, cnt]) => {
    if (catId === 'auditory') return;
    weights[catId] = Math.min(4, Math.max(weights[catId] || 1, cnt >= 2 ? 3 : 2));
  });
  return Object.keys(weights).length > 0 ? weights : null;
}

function startSession(mode, opts = {}) {
  clearTimers();
  const dailyCount = getEffectiveDailyCount();
  const { difficulty } = appState.settings;
  let questions = [];
  let title = '';
  let timeLimitSec = null;

  if (mode === 'diagnostic') {
    questions = generateDiagnosticTest(Date.now());
    title = 'Seviye Belirleme Testi';
  } else if (mode === 'daily') {
    const today = getTodayKey();
    const isBonus = Boolean(opts.bonus);
    const adaptiveWeights = computeMistakeDrivenWeights();
    questions = isBonus
      ? generateMockExam(dailyCount, difficulty, Date.now())
      : generateDailyMission(today, dailyCount, difficulty, adaptiveWeights);
    title = isBonus ? 'Ekstra Çalışma Seti' : 'Bugünün Zorunlu Testi';
  } else if (mode === 'category') {
    const cat = CATEGORY_MAP[opts.categoryId] || CATEGORIES[0];
    const catDiff = DAILY_PLAN.categoryDifficulty?.[cat.id] || difficulty;
    questions = generateCategoryQuiz(cat.id, 10, catDiff, Date.now());
    title = cat.name;
  } else if (mode === 'exam') {
    const count = opts.count || getEffectiveExamCount();
    questions = generateMockExam(count, difficulty, Date.now());
    title = 'Süreli BİLSEM Denemesi';
    timeLimitSec = appState.settings.questionTimerSec || 60; // per-question timer
  }

  session = {
    mode,
    categoryId: opts.categoryId || null,
    title,
    questions,
    currentIdx: 0,
    answers: Array(questions.length).fill(null),
    hintsShown: Array(questions.length).fill(false),
    promptRevealed: Array(questions.length).fill(false),
    savedStuck: Array(questions.length).fill(false),
    audioTranscriptShown: Array(questions.length).fill(false),
    memoryRevealed: questions.map((q) => !q.memoryPhase),
    memoryRemaining: 0,
    startedAt: Date.now(),
    elapsedBeforePauseSec: 0,
    perQuestionLimit: timeLimitSec,
    questionRemainingSec: timeLimitSec,
  };

  persistActiveSession();
  view = 'quiz';
  render();
  initCurrentQuestionTimers();
}

function resumeSavedSession() {
  const saved = loadActiveSession();
  if (!saved) {
    view = 'home';
    render();
    return;
  }
  clearTimers();
  session = {
    ...saved,
    startedAt: Date.now(),
    elapsedBeforePauseSec: saved.elapsedBeforePauseSec || 0,
  };
  view = 'quiz';
  render();
  initCurrentQuestionTimers();
}

function startPerQuestionTimer() {
  if (examTimerId) {
    clearInterval(examTimerId);
    examTimerId = null;
  }
  if (!session || session.mode !== 'exam' || !session.perQuestionLimit) return;
  session.questionRemainingSec = session.perQuestionLimit;
  updatePerQuestionTimerUI();

  examTimerId = setInterval(() => {
    if (!session || view !== 'quiz') return;
    // Pause per-question countdown while memory preview is still showing
    const q = session.questions[session.currentIdx];
    if (q.memoryPhase && !session.memoryRevealed[session.currentIdx]) return;

    session.questionRemainingSec -= 1;
    updatePerQuestionTimerUI();
    if (session.questionRemainingSec <= 0) {
      clearInterval(examTimerId);
      examTimerId = null;
      if (session.currentIdx < session.questions.length - 1) {
        session.currentIdx += 1;
        persistActiveSession();
        render();
        initCurrentQuestionTimers();
      } else {
        finishSession();
      }
    }
  }, 1000);
}

function updatePerQuestionTimerUI() {
  if (!session) return;
  const el = document.getElementById('exam-timer-val');
  const chip = document.getElementById('exam-timer-chip');
  if (el) el.textContent = `${Math.max(0, session.questionRemainingSec)} sn`;
  if (chip) {
    chip.classList.toggle('timer-warn', session.questionRemainingSec <= 10 && session.questionRemainingSec > 5);
    chip.classList.toggle('timer-danger', session.questionRemainingSec <= 5);
  }
}

function speakCurrentQuestion() {
  if (!session) return;
  const q = session.questions[session.currentIdx];
  if (!q || !q.audioPrompt) return;
  speakTurkish(q.audioPrompt, { rate: 0.9 });
}

function initCurrentQuestionTimers() {
  stopSpeaking();
  if (memoryTimerId) {
    clearInterval(memoryTimerId);
    memoryTimerId = null;
  }
  if (!session) return;
  if (session.mode === 'exam') {
    startPerQuestionTimer();
  }
  const q = session.questions[session.currentIdx];
  if (q.memoryPhase && !session.memoryRevealed[session.currentIdx]) {
    session.memoryRemaining = q.memoryPhase.durationSec;
    updateMemoryCountdownUI();
    memoryTimerId = setInterval(() => {
      session.memoryRemaining -= 1;
      if (session.memoryRemaining <= 0) {
        clearInterval(memoryTimerId);
        memoryTimerId = null;
        session.memoryRevealed[session.currentIdx] = true;
        render();
      } else {
        updateMemoryCountdownUI();
      }
    }, 1000);
  } else if (q.audioPrompt) {
    speakCurrentQuestion();
  }
}

function updateMemoryCountdownUI() {
  const numEl = document.getElementById('mem-sec');
  const barEl = document.getElementById('mem-bar');
  if (!session) return;
  const q = session.questions[session.currentIdx];
  if (!q?.memoryPhase) return;
  if (numEl) numEl.textContent = `${session.memoryRemaining} sn`;
  if (barEl) {
    const pct = Math.max(0, (session.memoryRemaining / q.memoryPhase.durationSec) * 100);
    barEl.style.width = `${pct}%`;
  }
}

function finishSession() {
  if (!session) return;
  clearTimers();
  clearActiveSession();
  const activeElapsed = Math.max(0, Math.round((Date.now() - session.startedAt) / 1000));
  const durationSec = Math.max(1, (session.elapsedBeforePauseSec || 0) + activeElapsed);
  const { state, correctCount, earnedStars } = recordSessionResult(appState, {
    mode: session.mode,
    title: session.title,
    categoryId: session.categoryId,
    questions: session.questions,
    answers: session.answers,
    durationSec,
  });
  appState = state;
  lastResult = {
    mode: session.mode,
    categoryId: session.categoryId,
    title: session.title,
    questions: session.questions,
    answers: session.answers,
    correctCount,
    total: session.questions.length,
    earnedStars,
    durationSec,
  };
  session = null;
  view = 'results';
  playComplete(appState.settings.soundEnabled);
  render();
}

function renderHome() {
  const today = getTodayKey();
  const todayRecord = appState.dailyHistory[today];
  const streak = computeStreak(appState.dailyHistory);
  const daysToCard = getDaysUntil('2026-12-15');
  const daysToExam = getDaysUntil('2026-12-21');
  const name = appState.settings.studentName.trim() || DAILY_PLAN.defaultStudentName || '';
  const greeting = name ? `Merhaba ${escapeHtml(name)}!` : 'Merhaba Şampiyon!';

  // Build Today's Step-by-Step Routine Card
  const dayOfWeek = new Date().getDay(); // 0=Pazar..6=Cumartesi
  const todaySched = DAILY_PLAN.weeklySchedule?.[dayOfWeek];
  const doneMap = appState.dailyTasksDone?.[today] || {};
  const isTaskDone = (t) => {
    if (t.type === 'daily') return Boolean(doneMap.daily || todayRecord?.completed);
    if (t.type === 'category') return Boolean(doneMap[`cat:${t.categoryId}`]);
    if (t.type === 'exam') return Boolean(doneMap.exam);
    return false;
  };
  const taskScoreText = (t) => {
    const rec = t.type === 'daily'
      ? (doneMap.daily || (todayRecord?.completed ? todayRecord : null))
      : t.type === 'category'
        ? doneMap[`cat:${t.categoryId}`]
        : doneMap.exam;
    return rec ? `${rec.score}/${rec.total}` : '';
  };

  const effectiveDaily = getEffectiveDailyCount();
  const effectiveExam = getEffectiveExamCount();
  const todayTasks = todaySched?.tasks || [];
  const allTodayDone = todayTasks.length > 0 && todayTasks.every(isTaskDone);

  const weeklyRowsHtml = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const sc = DAILY_PLAN.weeklySchedule?.[d];
    if (!sc) return '';
    const isTodayRow = d === dayOfWeek;
    const summary = sc.tasks.map((t) => `${t.icon} ${t.label}`).join('  +  ');
    return `
      <div class="week-row ${isTodayRow ? 'week-today' : ''}">
        <strong>${sc.dayName}${isTodayRow ? ' (Bugün)' : ''}</strong>
        <span>${summary}</span>
      </div>
    `;
  }).join('');

  const routineCardHtml = todaySched
    ? `
      <section class="routine-card ${allTodayDone ? 'routine-done' : ''}">
        <div class="routine-head">
          <div>
            <span class="hero-tag ${allTodayDone ? 'tag-done' : 'tag-todo'}">
              ${allTodayDone ? `🏆 Harikasın ${escapeHtml(name || 'Şampiyon')}! Bugünün Programı Bitti!` : `📋 ${todaySched.dayName} Çalışma Sırası (${escapeHtml(name || 'Öğrenci')})`}
            </span>
            <h2>Bugün Sırayla Ne Çözeceğim?</h2>
          </div>
          <span class="routine-progress">${todayTasks.filter(isTaskDone).length} / ${todayTasks.length} tamamlandı</span>
        </div>
        <div class="routine-steps">
          ${todayTasks.map((t, idx) => {
            const done = isTaskDone(t);
            const score = taskScoreText(t);
            const actionAttr = t.type === 'daily'
              ? 'data-action="start-daily"'
              : t.type === 'exam'
                ? 'data-action="start-exam"'
                : `data-action="start-cat" data-cat="${t.categoryId}"`;
            const liveDetail = t.type === 'daily'
              ? `${effectiveDaily} soru · 1. aşama karma`
              : t.type === 'exam'
                ? `${effectiveExam} soru · soru başı ${appState.settings.questionTimerSec || 60} sn · geri dönüşsüz`
                : t.detail;
            return `
              <div class="routine-step ${done ? 'step-done' : ''}">
                <div class="step-num">${done ? '✅' : idx + 1}</div>
                <div class="step-info">
                  <strong>${t.icon} ${escapeHtml(t.label)}</strong>
                  <span>${done ? `Tamamlandı (${score} doğru)` : escapeHtml(liveDetail)}</span>
                </div>
                <button class="btn ${done ? 'btn-ghost btn-sm' : 'btn-primary'}" ${actionAttr}>
                  ${done ? '🔄 Tekrarla' : 'Başlat →'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <details class="week-details">
          <summary>📅 Haftalık Çalışma Programını Gör (7 Gün)</summary>
          <div class="week-list">${weeklyRowsHtml}</div>
        </details>
      </section>
    `
    : '';

  const countdownHtml = daysToExam > 0
    ? `
      <section class="countdown-strip" aria-label="BİLSEM Takvim Geri Sayımı">
        <div class="countdown-item">
          <span class="cd-icon">🪪</span>
          <div>
            <strong>${daysToCard > 0 ? `${daysToCard} gün` : 'Yayımlandı'}</strong>
            <span>Giriş Belgesi (15 Aralık)</span>
          </div>
        </div>
        <div class="countdown-divider"></div>
        <div class="countdown-item">
          <span class="cd-icon">🎯</span>
          <div>
            <strong>${daysToExam} gün</strong>
            <span>Ön Değerlendirme Başlangıcı (21 Aralık)</span>
          </div>
        </div>
      </section>
    `
    : '';

  const categoryCards = CATEGORIES.map((cat) => {
    const stat = appState.categoryStats[cat.id];
    const pct = stat && stat.attempted > 0 ? Math.round((stat.correct / stat.attempted) * 100) : null;
    return `
      <button class="cat-card" data-action="start-cat" data-cat="${cat.id}" style="--cat-color:${cat.color}; --cat-bg:${cat.bg};">
        <div class="cat-top">
          <span class="cat-icon">${cat.icon}</span>
          ${pct !== null ? `<span class="cat-badge">${pct}%</span>` : '<span class="cat-badge cat-badge-new">Yeni</span>'}
        </div>
        <h3>${cat.name}</h3>
        <p>${cat.desc}</p>
      </button>
    `;
  }).join('');

  const diagDone = Boolean(appState.diagnostic?.completed);
  const focusIds = appState.adaptivePlan?.focusCategories || [];
  const focusBadges = focusIds.length > 0
    ? `<div class="focus-chips"><span class="focus-label">Odak:</span>${focusIds.map((id) => {
        const c = CATEGORY_MAP[id];
        return c ? `<span class="focus-chip">${c.icon} ${c.shortName}</span>` : '';
      }).join('')}</div>`
    : '';

  const diagnosticBannerHtml = !diagDone
    ? `
      <section class="hero-card hero-diagnostic">
        <div class="hero-tag tag-diag">🧭 1. Adım · Başlangıç Ölçümü (Önerilen)</div>
        <h2>${greeting} Önce Seviyeni Keşfedelim!</h2>
        <p>Tüm 7 BİLSEM konusundan (her konudan kolay, orta ve zor 3'er soru) oluşan <strong>21 soruluk Seviye Belirleme Testi</strong> ile hangi konularda güçlü olduğunu bulalım ve <strong>her gün çözmen gereken testi</strong> sana özel hazırlayalım.</p>
        <div class="hero-actions">
          <button class="btn btn-purple btn-lg" data-action="start-diagnostic">🧭 Seviye Belirleme Testini Başlat (21 Soru)</button>
        </div>
      </section>
    `
    : '';

  const dailyTagClass = todayRecord?.completed ? 'tag-done' : 'tag-todo';
  const dailyTagText = todayRecord?.completed
    ? '✅ Bugünün Zorunlu Testi Tamamlandı!'
    : '📌 Her Gün Zorunlu Test · Bugün Henüz Çözülmedi';

  const savedSession = loadActiveSession();
  const resumeBannerHtml = savedSession
    ? (() => {
        const answeredCount = (savedSession.answers || []).filter((a) => a !== null).length;
        const totalQ = savedSession.questions.length;
        return `
          <section class="tip-card" style="margin-bottom:16px; background:linear-gradient(135deg, #FEF3C7, #EFF6FF); border-color:#F59E0B;">
            <div>
              <strong>▶️ Yarım Kalan Çalışman Var: ${escapeHtml(savedSession.title || 'Test')}</strong>
              <p style="margin:4px 0 0;">Soru <strong>${(savedSession.currentIdx || 0) + 1} / ${totalQ}</strong> (${answeredCount} soru işaretlendi). Kaldığın yerden devam edebilirsin!</p>
            </div>
            <div class="fb-actions">
              <button class="btn btn-primary" data-action="resume-session">▶️ Devam Et</button>
              <button class="btn btn-ghost btn-sm" data-action="discard-session">🗑️ İptal</button>
            </div>
          </section>
        `;
      })()
    : '';

  const recentMistakesCount = (appState.recentMistakes || []).length;
  const totalBadgeCount = recentMistakesCount + (appState.stuckQuestions?.length || 0);
  const recentMistakesBannerHtml = recentMistakesCount > 0
    ? `
      <section class="tip-card" style="margin-bottom:16px;">
        <div>
          <strong>🔍 Son Testlerden İncelenmeyi Bekleyen ${recentMistakesCount} Yanlış Soru Var</strong>
          <p style="margin:4px 0 0;">Testten çıkılsa bile tüm yanlış sorular 4 şıkkı ve çözümüyle otomatik kaydedilir. İstediğiniz zaman açıp birlikte inceleyebilirsiniz.</p>
        </div>
        <button class="btn btn-primary" data-action="open-parent">🔍 Yanlışları İncele</button>
      </section>
    `
    : '';

  return `
    <div class="page-shell">
      <header class="top-header">
        <div class="brand">
          <div class="brand-logo" aria-hidden="true">★</div>
          <div>
            <h1>BİLSEM 3. Sınıf</h1>
            <p class="subtitle">${formatTurkishDate()}</p>
          </div>
        </div>
        <div class="header-actions">
          <div class="stat-pill" title="Ardışık gün serisi">🔥 <strong>${streak}</strong> gün</div>
          <div class="stat-pill" title="Toplam yıldız">⭐ <strong>${appState.stars}</strong></div>
          <button class="btn btn-ghost" data-action="open-parent">
            📊 Veli Raporu${totalBadgeCount > 0 ? ` <span class="stuck-badge">${totalBadgeCount}</span>` : ''}
          </button>
        </div>
      </header>

      ${countdownHtml}
      ${resumeBannerHtml}
      ${diagnosticBannerHtml}
      ${routineCardHtml}
      ${recentMistakesBannerHtml}

      <section class="hero-grid">
        <article class="hero-card hero-daily">
          <div class="hero-tag ${dailyTagClass}">${dailyTagText}</div>
          <h2>${diagDone ? greeting : 'Bugünün Zorunlu Testi'}</h2>
          <p>
            ${todayRecord?.completed
              ? `Bugünkü zorunlu testte <strong>${todayRecord.score}/${todayRecord.total}</strong> doğru yaptın. İstersen ekstra bir set daha çözebilirsin!`
              : `Seviyene göre hazırlanmış <strong>${effectiveDaily} soruluk</strong> günlük zorunlu test seni bekliyor.${appState.settings.autoRamp !== false ? ' <em>(2 günde bir +5 soru artarak 70 soruya ulaşır)</em>' : ''}`}
          </p>
          ${focusBadges}
          ${DAILY_PLAN.coachNote ? `<p class="coach-note">🎯 ${escapeHtml(DAILY_PLAN.coachNote)}</p>` : ''}
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" data-action="start-daily">
              ${todayRecord?.completed ? '🔄 Bugünkü Testi Tekrarla' : '🚀 Günlük Zorunlu Testi Başlat'}
            </button>
            ${todayRecord?.completed
              ? '<button class="btn btn-secondary btn-lg" data-action="start-bonus">✨ Ekstra Set Çöz</button>'
              : ''}
          </div>
        </article>

        <article class="hero-card hero-exam">
          <div class="hero-tag">⏱️ Gerçek 1. Aşama Provası</div>
          <h2>Süreli Mini Deneme</h2>
          <p>Gerçek BİLSEM tablet sınavı gibi <strong>her soru ${appState.settings.questionTimerSec || 60} sn · geri dönüşsüz</strong> (${effectiveExam} soru · süre dolunca sıradaki soruya geçer, yanlış doğruyu götürmez).</p>
          <div class="hero-actions">
            <button class="btn btn-amber btn-lg" data-action="start-exam">📝 Denemeyi Başlat</button>
          </div>
        </article>
      </section>

      <section class="section-block">
        <div class="section-head">
          <h2>Beceriye Göre Çalış</h2>
          <span class="section-hint">Her set 10 sorudan oluşur · Zorluk: <strong>${appState.settings.difficulty.toUpperCase()}</strong></span>
        </div>
        <div class="cat-grid">
          ${categoryCards}
        </div>
      </section>

      <footer class="home-footer">
        ${deferredInstallPrompt
          ? '<button class="btn btn-primary" data-action="trigger-install">📲 Tablete Uygulama Olarak Kur</button>'
          : '<button class="link-btn" data-action="open-install">📲 Tabletin Ana Ekranına Nasıl Eklenir?</button>'}
      </footer>
    </div>
  `;
}

function renderQuiz() {
  const q = session.questions[session.currentIdx];
  const cat = CATEGORY_MAP[q.category];
  const total = session.questions.length;
  const answered = session.answers[session.currentIdx];
  const isStrictExam = session.mode === 'exam';
  const isDeferred = isStrictExam || session.mode === 'diagnostic' || !appState.settings.instantFeedback;
  const showFeedback = !isDeferred && answered !== null;
  const isMemoryPreview = q.memoryPhase && !session.memoryRevealed[session.currentIdx];
  const progressPct = ((session.currentIdx + 1) / total) * 100;

  const examNavHtml = isDeferred
    ? `
      <div class="exam-pills" role="navigation" aria-label="Soru numaraları">
        ${session.questions.map((_, i) => {
          const isCur = i === session.currentIdx;
          const isAns = session.answers[i] !== null;
          if (isStrictExam) {
            return `<span class="pill-num ${isCur ? 'current' : ''} ${isAns ? 'answered' : ''}" aria-current="${isCur ? 'step' : 'false'}">${i + 1}</span>`;
          }
          return `<button class="pill-num ${isCur ? 'current' : ''} ${isAns ? 'answered' : ''}" data-action="jump-q" data-idx="${i}">${i + 1}</button>`;
        }).join('')}
      </div>
    `
    : '';

  let bodyHtml = '';
  if (isMemoryPreview) {
    bodyHtml = `
      <div class="memory-stage">
        <div class="memory-banner">
          <span>👀 ${escapeHtml(q.memoryPhase.instruction)}</span>
          <strong id="mem-sec">${session.memoryRemaining} sn</strong>
        </div>
        <div class="memory-bar-track">
          <div id="mem-bar" class="memory-bar-fill" style="width:100%"></div>
        </div>
        <div class="memory-preview-box">${q.memoryPhase.previewSvg}</div>
        <button class="btn btn-primary btn-lg" data-action="skip-memory">✅ Hazırım, Soruyu Göster!</button>
      </div>
    `;
  } else {
    const hasPromptSvg = Boolean(q.promptSvg);
    const optionsHtml = q.options.map((opt, idx) => {
      let stateClass = '';
      if (showFeedback) {
        if (idx === q.correctIndex) stateClass = 'opt-correct';
        else if (idx === answered) stateClass = 'opt-wrong';
        else stateClass = 'opt-dim';
      } else if (isDeferred && answered === idx) {
        stateClass = 'opt-selected';
      }
      return `
        <button class="option-card ${stateClass}" data-action="pick-opt" data-idx="${idx}" ${showFeedback ? 'disabled' : ''}>
          <span class="opt-letter">${OPTION_LETTERS[idx]}</span>
          <div class="opt-visual">${opt.svg}</div>
        </button>
      `;
    }).join('');

    const isPracticeMode = session.mode === 'daily' || session.mode === 'category';
    const isSavedStuck = session.savedStuck[session.currentIdx];
    const feedbackHtml = showFeedback
      ? `
        <div class="feedback-box ${answered === q.correctIndex ? 'fb-good' : 'fb-bad'}">
          <div class="fb-content">
            <strong>${answered === q.correctIndex ? '🎉 Harika! Doğru cevap!' : `💡 Doğru cevap ${OPTION_LETTERS[q.correctIndex]} seçeneğiydi.`}</strong>
            <p>${escapeHtml(q.explanation)}</p>
          </div>
          <div class="fb-actions">
            <button class="btn btn-ghost btn-sm" data-action="save-stuck-quiz" ${isSavedStuck ? 'disabled' : ''}>
              ${isSavedStuck ? '✅ Veli Listesine Eklendi' : '📌 Anlamadım, Veliyle Bak'}
            </button>
            <button class="btn btn-primary btn-lg" data-action="next-q">
              ${session.currentIdx === total - 1 ? '🏁 Sonuçları Gör' : 'Sonraki Soru →'}
            </button>
          </div>
        </div>
      `
      : '';

    const examFooterHtml = isDeferred
      ? (isStrictExam
          ? `
            <div class="exam-controls">
              <span class="muted" style="margin:0; align-self:center;">🔒 Gerçek BİLSEM sınavı gibi önceki soruya dönülmez · Boş bırakma!</span>
              ${session.currentIdx === total - 1
                ? `<button class="btn btn-amber btn-lg" data-action="finish-exam">🏁 Sınavı Bitir</button>`
                : `<button class="btn btn-primary btn-lg" data-action="next-q">İleri →</button>`}
            </div>
          `
          : `
            <div class="exam-controls">
              <button class="btn btn-secondary" data-action="prev-q" ${session.currentIdx === 0 ? 'disabled' : ''}>← Önceki</button>
              <button class="btn btn-amber" data-action="finish-exam">🏁 Testi Bitir</button>
              ${session.currentIdx === total - 1
                ? `<button class="btn btn-primary" data-action="finish-exam">Sonuçları Gör →</button>`
                : `<button class="btn btn-primary" data-action="next-q">Sonraki →</button>`}
            </div>
          `)
      : '';

    const audioControlsHtml = q.audioPrompt
      ? `<div class="audio-controls">
          <button class="btn btn-audio btn-lg" data-action="speak-q">🔊 Hikayeyi Dinle / Tekrar Dinle</button>
          ${isPracticeMode
            ? `<button class="btn btn-ghost btn-sm" data-action="toggle-transcript">${session.audioTranscriptShown[session.currentIdx] ? '🙈 Metni Gizle' : '📝 Hikayeyi Göster'}</button>`
            : ''}
        </div>
        ${session.audioTranscriptShown[session.currentIdx] ? `<div class="audio-transcript">“${escapeHtml(q.audioPrompt)}”</div>` : ''}`
      : '';

    const canHidePrompt = hasPromptSvg && !q.audioPrompt && q.category !== 'memory';
    const isPromptRevealed = Boolean(session.promptRevealed?.[session.currentIdx]);
    const hidePromptNow = canHidePrompt && (isStrictExam || appState.settings.hideVisualPrompts !== false) && !isPromptRevealed;

    const promptHeaderHtml = hidePromptNow
      ? (isPracticeMode
          ? `<div style="display:flex; justify-content:flex-end; width:100%; margin-bottom:4px;"><button class="btn btn-ghost btn-sm" data-action="toggle-prompt">💬 Açıklamayı Göster</button></div>`
          : '')
      : `<p class="prompt-text">${escapeHtml(q.prompt)}</p>`;

    bodyHtml = `
      <div class="quiz-workspace ${hasPromptSvg ? 'has-visual' : 'options-only'}">
        <div class="prompt-panel">
          ${promptHeaderHtml}
          ${audioControlsHtml}
          ${hasPromptSvg ? `<div class="prompt-visual">${q.promptSvg}</div>` : ''}
        </div>
        <div class="options-panel">
          <div class="options-grid">
            ${optionsHtml}
          </div>
        </div>
      </div>
      ${feedbackHtml}
      ${examFooterHtml}
    `;
  }

  return `
    <div class="quiz-shell">
      <header class="quiz-topbar">
        <button class="btn btn-ghost btn-sm" data-action="exit-quiz">✕ Çık</button>
        <div class="quiz-meta">
          <span class="cat-chip" style="--cat-color:${cat.color}; --cat-bg:${cat.bg};">${cat.icon} ${cat.shortName}</span>
          <span class="q-counter">Soru <strong>${session.currentIdx + 1}</strong> / ${total}</span>
        </div>
        ${session.mode === 'exam'
          ? `<div id="exam-timer-chip" class="timer-chip">⏱️ <strong id="exam-timer-val">${Math.max(0, session.questionRemainingSec)} sn</strong></div>`
          : `<div class="session-title">${escapeHtml(session.title)}</div>`}
      </header>

      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style="width:${progressPct}%"></div>
      </div>

      ${examNavHtml}

      <main class="quiz-main">
        ${bodyHtml}
      </main>
    </div>
  `;
}

function renderResults() {
  const r = lastResult;
  const pct = Math.round((r.correctCount / r.total) * 100);
  const mins = Math.floor(r.durationSec / 60);
  const secs = r.durationSec % 60;
  const timeText = mins > 0 ? `${mins} dk ${secs} sn` : `${secs} sn`;

  let headline = 'Harika Çalışma!';
  let emoji = '🌟';
  if (pct >= 90) { headline = 'Muhteşem Performans!'; emoji = '🏆'; }
  else if (pct >= 70) { headline = 'Çok İyi Gidiyorsun!'; emoji = '🎉'; }
  else if (pct >= 50) { headline = 'Güzel Çaba, Devam!'; emoji = '💪'; }
  else { headline = 'Her Deneme Seni Güçlendirir!'; emoji = '🚀'; }

  // Per-category breakdown for this session
  const breakdown = {};
  r.questions.forEach((q, idx) => {
    if (!breakdown[q.category]) breakdown[q.category] = { total: 0, correct: 0 };
    breakdown[q.category].total++;
    if (r.answers[idx] === q.correctIndex) breakdown[q.category].correct++;
  });

  const breakdownHtml = Object.entries(breakdown).map(([catId, b]) => {
    const cat = CATEGORY_MAP[catId];
    const cpct = Math.round((b.correct / b.total) * 100);
    return `
      <div class="res-cat-row">
        <span class="res-cat-name">${cat.icon} ${cat.name}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${cpct}%; background:${cat.color}"></div></div>
        <span class="res-cat-val">${b.correct}/${b.total}</span>
      </div>
    `;
  }).join('');

  const mistakes = r.questions
    .map((q, idx) => ({ q, idx, picked: r.answers[idx] }))
    .filter((item) => item.picked !== item.q.correctIndex);

  const mistakesHtml = mistakes.length === 0
    ? '<div class="perfect-banner">✨ Hiç yanlışın yok! Tüm soruları doğru çözdün!</div>'
    : `
      <section class="mistakes-section">
        <h3>🔍 Yanlış ve Boş Soruları İncele (${mistakes.length})</h3>
        <div class="mistakes-list">
          ${mistakes.map(({ q, idx, picked }) => {
            const cat = CATEGORY_MAP[q.category];
            const pickedText = picked === null ? 'Boş bırakıldı' : `${OPTION_LETTERS[picked]} seçeneği`;
            const alreadySaved = (appState.stuckQuestions || []).some((s) => s.id === q.id);
            const allOptionsHtml = q.options.map((opt, optIdx) => {
              const isCorrect = optIdx === q.correctIndex;
              const isPicked = optIdx === picked;
              const cls = isCorrect ? 'mopt-correct' : isPicked ? 'mopt-wrong' : 'mopt-neutral';
              const tag = isCorrect
                ? '<span class="mopt-tag mopt-tag-ok">✅ Doğru Cevap</span>'
                : isPicked
                  ? '<span class="mopt-tag mopt-tag-bad">❌ Senin Cevabın</span>'
                  : '';
              return `
                <div class="mistake-opt-card ${cls}">
                  <div class="mopt-top">
                    <span class="mopt-letter">${OPTION_LETTERS[optIdx]}</span>
                    ${tag}
                  </div>
                  <div class="mopt-svg">${opt.svg}</div>
                </div>
              `;
            }).join('');
            return `
              <article class="mistake-card">
                <div class="mistake-head">
                  <span class="cat-chip" style="--cat-color:${cat.color}; --cat-bg:${cat.bg};">${cat.icon} Soru ${idx + 1} · ${cat.shortName}</span>
                  <div class="fb-actions">
                    <span class="mistake-badge">Senin cevabın: <strong>${pickedText}</strong> · Doğru: <strong>${OPTION_LETTERS[q.correctIndex]}</strong></span>
                    <button class="btn btn-ghost btn-sm" data-action="save-stuck-result" data-qidx="${idx}" ${alreadySaved ? 'disabled' : ''}>
                      ${alreadySaved ? '✅ Kaydedildi' : '📌 Veliyle Bak'}
                    </button>
                  </div>
                </div>
                <p class="mistake-prompt">${escapeHtml(q.prompt)}</p>
                ${q.audioStory ? `<div class="mistake-story">📖 ${escapeHtml(q.audioStory)}</div>` : ''}
                ${q.memoryPhase?.previewSvg ? `
                  <div class="mistake-question-stage">
                    <span class="mistake-stage-label">👀 Gösterilen Hafıza Görseli</span>
                    <div class="mistake-q-svg">${q.memoryPhase.previewSvg}</div>
                  </div>
                ` : ''}
                ${q.promptSvg ? `
                  <div class="mistake-question-stage">
                    <div class="mistake-q-svg">${q.promptSvg}</div>
                  </div>
                ` : ''}
                <div class="mistake-options-grid">${allOptionsHtml}</div>
                <div class="mistake-exp">
                  <strong>💡 Çözüm Açıklaması:</strong> ${escapeHtml(q.explanation)}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;

  const diagSummaryHtml = r.mode === 'diagnostic' && appState.diagnostic
    ? `
      <div class="tip-card">
        <div>
          <strong>🧭 Seviye Belirleme Tamamlandı · Önerilen Seviye: ${appState.diagnostic.recommendedDifficulty.toUpperCase()}</strong>
          <p>Her gün çözülmesi gereken <strong>Günlük Zorunlu Test</strong> bu sonuçlara göre otomatik olarak kişiselleştirildi. Raporu kopyalayıp gönderdiğinizde günlük testleri birlikte daha da hassas güncelleyebiliriz.</p>
        </div>
        <button class="btn btn-primary" data-action="copy-report">📋 Seviye Raporunu Kopyala</button>
      </div>
    `
    : '';

  return `
    <div class="page-shell">
      <section class="result-hero">
        <div class="res-emoji">${emoji}</div>
        <h1>${headline}</h1>
        <p class="res-subtitle">${escapeHtml(r.title)} tamamlandı</p>
        <div class="res-stats">
          <div class="res-kpi"><strong>${r.correctCount} / ${r.total}</strong><span>Doğru</span></div>
          <div class="res-kpi"><strong>%${pct}</strong><span>Başarı</span></div>
          <div class="res-kpi"><strong>+${r.earnedStars} ⭐</strong><span>Yıldız</span></div>
          <div class="res-kpi"><strong>${timeText}</strong><span>Süre</span></div>
        </div>
        <div class="res-actions">
          <button class="btn btn-primary btn-lg" data-action="go-home">🏠 Ana Sayfaya Dön</button>
          <button class="btn btn-secondary btn-lg" data-action="copy-report">📋 Değerlendirme Raporunu Kopyala</button>
          <button class="btn btn-ghost btn-lg" data-action="retry-mode">🔄 Yeni Set Çöz</button>
        </div>
      </section>

      ${diagSummaryHtml}

      <section class="card-panel">
        <h3>Beceri Dağılımı</h3>
        <div class="res-cat-list">${breakdownHtml}</div>
      </section>

      ${mistakesHtml}
    </div>
  `;
}

function renderParent() {
  const streak = computeStreak(appState.dailyHistory);
  let totalAttempted = 0;
  let totalCorrect = 0;
  Object.values(appState.categoryStats).forEach((s) => {
    totalAttempted += s.attempted;
    totalCorrect += s.correct;
  });
  const overallPct = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  // Find weakest categories with at least 3 attempts
  const ranked = CATEGORIES.map((cat) => {
    const st = appState.categoryStats[cat.id] || { attempted: 0, correct: 0 };
    const pct = st.attempted > 0 ? Math.round((st.correct / st.attempted) * 100) : null;
    return { cat, ...st, pct };
  });

  const practiced = ranked.filter((r) => r.attempted >= 3).sort((a, b) => a.pct - b.pct);
  const weakTip = practiced.length > 0
    ? `
      <div class="tip-card">
        <div>
          <strong>📌 Öncelikli Çalışma Önerisi: ${practiced[0].cat.icon} ${practiced[0].cat.name} (%${practiced[0].pct})</strong>
          <p>Bu kategoride biraz daha pratik yapmak ön değerlendirmede büyük avantaj sağlar.</p>
        </div>
        <button class="btn btn-primary" data-action="start-cat" data-cat="${practiced[0].cat.id}">Şimdi Çalış</button>
      </div>
    `
    : `<div class="tip-card"><div><strong>📌 İpucu</strong><p>Çocuğunuz ilk günlük görevini tamamladığında hangi becerilerde güçlü, hangilerinde desteğe ihtiyacı olduğunu burada görebileceksiniz.</p></div></div>`;

  const catBarsHtml = ranked.map(({ cat, attempted, correct, pct }) => `
    <div class="res-cat-row">
      <span class="res-cat-name">${cat.icon} ${cat.name}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${pct ?? 0}%; background:${cat.color}"></div>
      </div>
      <span class="res-cat-val">${pct !== null ? `%${pct} (${correct}/${attempted})` : 'Henüz yok'}</span>
    </div>
  `).join('');

  const last28 = getLastNDays(28);
  const calendarHtml = last28.map((d) => {
    const rec = appState.dailyHistory[d.key];
    return `
      <div class="cal-day ${rec?.completed ? 'done' : ''}" title="${d.label}${rec?.completed ? ` — ${rec.score}/${rec.total}` : ''}">
        <span>${d.dayNum}</span>
      </div>
    `;
  }).join('');

  const examsHtml = appState.examHistory.length === 0
    ? '<p class="muted">Henüz süreli mini deneme çözülmedi. Hafta sonu 1 deneme çözülmesi önerilir.</p>'
    : `
      <div class="exam-list">
        ${appState.examHistory.slice(0, 6).map((ex) => `
          <div class="exam-row">
            <span>📅 ${ex.date}</span>
            <strong>${ex.score} / ${ex.total} (%${Math.round((ex.score / ex.total) * 100)})</strong>
            <span>⏱️ ${Math.floor(ex.durationSec / 60)} dk ${ex.durationSec % 60} sn</span>
          </div>
        `).join('')}
      </div>
    `;

  return `
    <div class="page-shell">
      <header class="top-header">
        <button class="btn btn-ghost" data-action="go-home">← Ana Sayfa</button>
        <h1>📊 Veli Takip Paneli</h1>
        <div class="header-actions">
          <button class="btn btn-primary" data-action="copy-report">📋 Raporu Kopyala</button>
          <button class="btn btn-ghost" data-action="open-install">📲 Tablete Kur</button>
        </div>
      </header>

      <section class="kpi-grid">
        <div class="kpi-card"><strong>🔥 ${streak}</strong><span>Günlük Seri</span></div>
        <div class="kpi-card"><strong>${totalAttempted}</strong><span>Toplam Soru</span></div>
        <div class="kpi-card"><strong>%${overallPct}</strong><span>Genel Başarı</span></div>
        <div class="kpi-card"><strong>⭐ ${appState.stars}</strong><span>Toplam Yıldız</span></div>
      </section>

      ${weakTip}

      <section class="card-panel">
        <div class="mistake-head" style="margin-bottom:12px;">
          <h3 style="margin:0;">🔍 Son Testlerdeki Yanlışlar (${(appState.recentMistakes || []).length})</h3>
          ${(appState.recentMistakes || []).length > 0
            ? '<button class="btn btn-ghost btn-sm" data-action="clear-recent-mistakes">🗑️ Tümünü Temizle</button>'
            : ''}
        </div>
        ${(appState.recentMistakes || []).length === 0
          ? '<p class="muted">Henüz kaydedilmiş yanlış soru yok. Bundan sonra biten her testteki yanlış ve boş sorular testten çıkılsa bile tüm şıkları ve açıklamasıyla otomatik olarak burada saklanacak.</p>'
          : `<div class="mistakes-list">
              ${appState.recentMistakes.map((m) => {
                const cat = CATEGORY_MAP[m.category] || CATEGORIES[0];
                const pickedText = m.pickedIndex === null || m.pickedIndex === undefined ? 'Boş' : `${OPTION_LETTERS[m.pickedIndex]} seçeneği`;
                const optsHtml = Array.isArray(m.options) && m.options.length > 0
                  ? `<div class="mistake-options-grid">${m.options.map((svg, optIdx) => {
                      const isCorrect = optIdx === m.correctIndex;
                      const isPicked = optIdx === m.pickedIndex;
                      const cls = isCorrect ? 'mopt-correct' : isPicked ? 'mopt-wrong' : 'mopt-neutral';
                      const tag = isCorrect
                        ? '<span class="mopt-tag mopt-tag-ok">✅ Doğru Cevap</span>'
                        : isPicked
                          ? '<span class="mopt-tag mopt-tag-bad">❌ Seçilen</span>'
                          : '';
                      return `
                        <div class="mistake-opt-card ${cls}">
                          <div class="mopt-top">
                            <span class="mopt-letter">${OPTION_LETTERS[optIdx]}</span>
                            ${tag}
                          </div>
                          <div class="mopt-svg">${svg}</div>
                        </div>
                      `;
                    }).join('')}</div>`
                  : '';
                return `
                  <article class="mistake-card">
                    <div class="mistake-head">
                      <span class="cat-chip" style="--cat-color:${cat.color}; --cat-bg:${cat.bg};">${cat.icon} ${cat.shortName} · ${escapeHtml(m.testTitle)} (${m.date})</span>
                      <div class="fb-actions">
                        <span class="mistake-badge">Seçilen: <strong>${pickedText}</strong> · Doğru: <strong>${OPTION_LETTERS[m.correctIndex]}</strong></span>
                        <button class="btn btn-secondary btn-sm" data-action="remove-recent-mistake" data-mid="${escapeHtml(m.id)}">✅ İncelendi</button>
                      </div>
                    </div>
                    <p class="mistake-prompt">${escapeHtml(m.prompt)}</p>
                    ${m.audioStory ? `<div class="mistake-story">📖 ${escapeHtml(m.audioStory)}</div>` : ''}
                    ${m.memoryPreviewSvg ? `
                      <div class="mistake-question-stage">
                        <span class="mistake-stage-label">👀 Gösterilen Hafıza Görseli</span>
                        <div class="mistake-q-svg">${m.memoryPreviewSvg}</div>
                      </div>
                    ` : ''}
                    ${m.promptSvg ? `
                      <div class="mistake-question-stage">
                        <div class="mistake-q-svg">${m.promptSvg}</div>
                      </div>
                    ` : ''}
                    ${optsHtml}
                    <div class="mistake-exp"><strong>💡 Çözüm Açıklaması:</strong> ${escapeHtml(m.explanation)}</div>
                  </article>
                `;
              }).join('')}
            </div>`}
      </section>

      <section class="card-panel">
        <h3>📌 Birlikte İncelenecek Sorular (${(appState.stuckQuestions || []).length})</h3>
        ${(appState.stuckQuestions || []).length === 0
          ? '<p class="muted">Şu an işaretlenmiş "Anlamadım" sorusu yok. Çocuğunuz zorlandığı bir soruda "📌 Anlamadım, Veliyle Bak" butonuna bastığında soru tüm görseli ve açıklamasıyla burada birikir.</p>'
          : `<div class="mistakes-list">
              ${appState.stuckQuestions.map((sq) => {
                const cat = CATEGORY_MAP[sq.category] || CATEGORIES[0];
                const stuckOptsHtml = Array.isArray(sq.options) && sq.options.length > 0
                  ? `<div class="mistake-options-grid">${sq.options.map((svg, optIdx) => {
                      const isCorrect = optIdx === sq.correctIndex;
                      const isPicked = optIdx === sq.pickedIndex;
                      const cls = isCorrect ? 'mopt-correct' : isPicked ? 'mopt-wrong' : 'mopt-neutral';
                      const tag = isCorrect
                        ? '<span class="mopt-tag mopt-tag-ok">✅ Doğru Cevap</span>'
                        : isPicked
                          ? '<span class="mopt-tag mopt-tag-bad">❌ Seçilen</span>'
                          : '';
                      return `
                        <div class="mistake-opt-card ${cls}">
                          <div class="mopt-top">
                            <span class="mopt-letter">${OPTION_LETTERS[optIdx]}</span>
                            ${tag}
                          </div>
                          <div class="mopt-svg">${svg}</div>
                        </div>
                      `;
                    }).join('')}</div>`
                  : `<div class="mistake-visuals">
                      <div class="mistake-ans-box">
                        <span class="ans-label">Doğru Cevap (${sq.correctLetter})</span>
                        ${sq.correctOptionSvg}
                      </div>
                    </div>`;
                return `
                  <article class="mistake-card">
                    <div class="mistake-head">
                      <span class="cat-chip" style="--cat-color:${cat.color}; --cat-bg:${cat.bg};">${cat.icon} ${cat.name} · ${sq.savedAt}</span>
                      <button class="btn btn-secondary btn-sm" data-action="remove-stuck" data-sid="${escapeHtml(sq.id)}">✅ Anlaşıldı, Kaldır</button>
                    </div>
                    <p class="mistake-prompt">${escapeHtml(sq.prompt)}</p>
                    ${sq.audioStory ? `<div class="mistake-story">📖 ${escapeHtml(sq.audioStory)}</div>` : ''}
                    ${sq.memoryPreviewSvg ? `
                      <div class="mistake-question-stage">
                        <span class="mistake-stage-label">👀 Gösterilen Hafıza Görseli</span>
                        <div class="mistake-q-svg">${sq.memoryPreviewSvg}</div>
                      </div>
                    ` : ''}
                    ${sq.promptSvg ? `
                      <div class="mistake-question-stage">
                        <div class="mistake-q-svg">${sq.promptSvg}</div>
                      </div>
                    ` : ''}
                    ${stuckOptsHtml}
                    <div class="mistake-exp"><strong>💡 Çözüm Açıklaması:</strong> ${escapeHtml(sq.explanation)}</div>
                  </article>
                `;
              }).join('')}
            </div>`}
      </section>

      <section class="card-panel">
        <h3>🧭 Seviye Belirleme Testi (21 Soru)</h3>
        ${appState.diagnostic?.completed
          ? `<div class="exam-row">
              <span>📅 ${appState.diagnostic.date} · Önerilen Seviye: <strong>${appState.diagnostic.recommendedDifficulty.toUpperCase()}</strong></span>
              <strong>${appState.diagnostic.score} / ${appState.diagnostic.total} (%${appState.diagnostic.pct})</strong>
              <button class="btn btn-secondary btn-sm" data-action="start-diagnostic">🔄 Tekrar Çöz</button>
            </div>`
          : `<p class="muted">Henüz başlangıç seviye testi çözülmedi. Çocuğunuzun 7 konudaki seviyesini ölçmek için önce bu testi çözmesi önerilir.</p>
             <button class="btn btn-purple" data-action="start-diagnostic">🧭 Seviye Belirleme Testini Başlat</button>`}
      </section>

      <section class="card-panel">
        <h3>Beceri Bazlı Gelişim</h3>
        <div class="res-cat-list">${catBarsHtml}</div>
      </section>

      <section class="card-panel">
        <h3>Son 28 Gün Çalışma Takvimi</h3>
        <p class="muted">Yeşil günler günlük görevin tamamlandığı günleri gösterir.</p>
        <div class="cal-grid">${calendarHtml}</div>
      </section>

      <section class="card-panel">
        <h3>Süreli Mini Deneme Geçmişi</h3>
        ${examsHtml}
      </section>

      <section class="card-panel">
        <h3>⚙️ Çalışma Ayarları</h3>
        <div class="settings-form">
          <label class="field">
            <span>Öğrenci Adı (İsteğe bağlı)</span>
            <input type="text" id="set-name" value="${escapeHtml(appState.settings.studentName)}" placeholder="Örn: Zeynep" maxlength="24" />
          </label>
          <label class="field">
            <span>Günlük Görev Soru Sayısı</span>
            <select id="set-count">
              <option value="10" ${appState.settings.dailyCount === 10 ? 'selected' : ''}>10 Soru (~10 dk)</option>
              <option value="15" ${appState.settings.dailyCount === 15 ? 'selected' : ''}>15 Soru (~15 dk — Önerilen)</option>
              <option value="20" ${appState.settings.dailyCount === 20 ? 'selected' : ''}>20 Soru (~20 dk)</option>
            </select>
          </label>
          <label class="field">
            <span>Zorluk Seviyesi</span>
            <select id="set-diff">
              <option value="kolay" ${appState.settings.difficulty === 'kolay' ? 'selected' : ''}>Kolay (Başlangıç)</option>
              <option value="orta" ${appState.settings.difficulty === 'orta' ? 'selected' : ''}>Orta (3. Sınıf Standart)</option>
              <option value="zor" ${appState.settings.difficulty === 'zor' ? 'selected' : ''}>Zor (İleri Seviye)</option>
            </select>
          </label>
          <label class="field">
            <span>Denemede Soru Başına Süre</span>
            <select id="set-qtimer">
              <option value="30" ${(appState.settings.questionTimerSec || 60) === 30 ? 'selected' : ''}>30 Saniye (Hızlı Tempo)</option>
              <option value="45" ${(appState.settings.questionTimerSec || 60) === 45 ? 'selected' : ''}>45 Saniye (BİLSEM Standart)</option>
              <option value="60" ${(appState.settings.questionTimerSec || 60) === 60 ? 'selected' : ''}>60 Saniye (Rahat Tempo)</option>
            </select>
          </label>
          <label class="field-check">
            <input type="checkbox" id="set-autoramp" ${appState.settings.autoRamp !== false ? 'checked' : ''} />
            <span>Soru sayısını 2 günde bir +5 otomatik artır (70 soruya kadar)</span>
          </label>
          <label class="field-check">
            <input type="checkbox" id="set-instant" ${appState.settings.instantFeedback ? 'checked' : ''} />
            <span>Soruyu işaretleyince cevabı anında göster (kapalı = sınav sonunda göster)</span>
          </label>
          <label class="field-check">
            <input type="checkbox" id="set-hideprompts" ${appState.settings.hideVisualPrompts !== false ? 'checked' : ''} />
            <span>Gerçek BİLSEM modu: Görsel sorularda yazılı açıklamayı gizle (sadece şekil ve ? göster)</span>
          </label>
          <label class="field-check">
            <input type="checkbox" id="set-sound" ${appState.settings.soundEnabled ? 'checked' : ''} />
            <span>Ses efektleri açık</span>
          </label>
          <label class="field-check">
            <input type="checkbox" id="set-autospeak" ${appState.settings.autoSpeak !== false ? 'checked' : ''} />
            <span>Soruları otomatik sesli oku (Türkçe)</span>
          </label>
          <div class="settings-actions">
            <button class="btn btn-primary" data-action="save-settings">💾 Ayarları Kaydet</button>
            <button class="btn btn-danger-outline" data-action="confirm-reset">🗑️ İlerlemeyi Sıfırla</button>
          </div>
        </div>
      </section>
    </div>
  `;
}

function buildParentReport() {
  const today = getTodayKey();
  const streak = computeStreak(appState.dailyHistory);
  const todayRec = appState.dailyHistory[today];
  const lines = [
    `BİLSEM 3. Sınıf Günlük Raporu (${today})`,
    `Zorluk: ${appState.settings.difficulty} | Seri: ${streak} gün | Yıldız: ${appState.stars}`,
  ];
  if (appState.diagnostic?.completed) {
    const d = appState.diagnostic;
    lines.push(`Seviye Belirleme (${d.date}): ${d.score}/${d.total} (%${d.pct}) | Önerilen Seviye: ${d.recommendedDifficulty}`);
    const diagCats = Object.entries(d.catBreakdown || {})
      .map(([id, b]) => `${CATEGORY_MAP[id]?.shortName || id}: ${b.correct}/${b.total}`)
      .join(', ');
    if (diagCats) lines.push(`Seviye Testi Dağılımı: ${diagCats}`);
  }
  if (todayRec?.completed) {
    lines.push(`Bugünün Görevi: ${todayRec.score}/${todayRec.total} doğru (${Math.round((todayRec.score / todayRec.total) * 100)}%) — Süre: ${todayRec.durationSec} sn`);
  }
  const todayExams = (appState.examHistory || []).filter((ex) => ex.date === today);
  if (todayExams.length > 0) {
    todayExams.forEach((ex, i) => {
      const ep = Math.round((ex.score / ex.total) * 100);
      const label = todayExams.length > 1 ? `Bugünün Süreli Mini Denemesi #${todayExams.length - i}` : 'Bugünün Süreli Mini Denemesi';
      lines.push(`${label}: ${ex.score}/${ex.total} doğru (%${ep}) — Süre: ${ex.durationSec} sn`);
    });
  } else if ((appState.examHistory || []).length > 0) {
    const latestEx = appState.examHistory[0];
    const ep = Math.round((latestEx.score / latestEx.total) * 100);
    lines.push(`Son Süreli Mini Deneme (${latestEx.date}): ${latestEx.score}/${latestEx.total} (%${ep}) — Süre: ${latestEx.durationSec} sn`);
  }
  if (lastResult) {
    const lp = Math.round((lastResult.correctCount / lastResult.total) * 100);
    lines.push(`Son Set (${lastResult.title}): ${lastResult.correctCount}/${lastResult.total} (%${lp}) — Süre: ${lastResult.durationSec} sn`);
    const missedCats = {};
    lastResult.questions.forEach((q, i) => {
      if (lastResult.answers[i] !== q.correctIndex) {
        const name = CATEGORY_MAP[q.category]?.shortName || q.category;
        missedCats[name] = (missedCats[name] || 0) + 1;
      }
    });
    const missedList = Object.entries(missedCats).map(([k, v]) => `${k}: ${v}`).join(', ');
    if (missedList) lines.push(`Son Setteki Yanlışlar: ${missedList}`);
  }
  lines.push(`Birlikte İncelenecek (Anlamadım) Soru: ${(appState.stuckQuestions || []).length}`);
  if ((appState.stuckQuestions || []).length > 0) {
    const stuckCats = {};
    appState.stuckQuestions.forEach((sq) => {
      const name = CATEGORY_MAP[sq.category]?.shortName || sq.category;
      stuckCats[name] = (stuckCats[name] || 0) + 1;
    });
    lines.push(`Anlamadım İşaretlenen Konular: ${Object.entries(stuckCats).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
  }
  lines.push('Genel Kategori Başarısı:');
  CATEGORIES.forEach((cat) => {
    const st = appState.categoryStats[cat.id];
    if (st && st.attempted > 0) {
      const pct = Math.round((st.correct / st.attempted) * 100);
      lines.push(`- ${cat.name}: %${pct} (${st.correct}/${st.attempted})`);
    } else {
      lines.push(`- ${cat.name}: henüz çözülmedi`);
    }
  });
  return lines.join('\n');
}

function render() {
  if (view === 'home') root.innerHTML = renderHome();
  else if (view === 'quiz') root.innerHTML = renderQuiz();
  else if (view === 'results') root.innerHTML = renderResults();
  else if (view === 'parent') root.innerHTML = renderParent();
}

// Delegated event handling
root.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'start-diagnostic') startSession('diagnostic');
  else if (action === 'start-daily') startSession('daily');
  else if (action === 'start-bonus') startSession('daily', { bonus: true });
  else if (action === 'start-exam') startSession('exam');
  else if (action === 'start-cat') startSession('category', { categoryId: btn.dataset.cat });
  else if (action === 'open-parent') { clearTimers(); view = 'parent'; render(); }
  else if (action === 'go-home') { clearTimers(); session = null; view = 'home'; render(); }
  else if (action === 'open-install') {
    document.getElementById('install-dialog')?.showModal();
  }
  else if (action === 'trigger-install') {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.finally(() => {
        deferredInstallPrompt = null;
        render();
      });
    } else {
      document.getElementById('install-dialog')?.showModal();
    }
  }
  else if (action === 'resume-session') resumeSavedSession();
  else if (action === 'discard-session') {
    clearActiveSession();
    render();
  }
  else if (action === 'skip-memory') {
    if (!session) return;
    if (memoryTimerId) { clearInterval(memoryTimerId); memoryTimerId = null; }
    session.memoryRevealed[session.currentIdx] = true;
    persistActiveSession();
    render();
  }
  else if (action === 'pick-opt') {
    if (!session) return;
    const idx = Number(btn.dataset.idx);
    const q = session.questions[session.currentIdx];
    const isDeferred = session.mode === 'exam' || session.mode === 'diagnostic' || !appState.settings.instantFeedback;
    if (!isDeferred && session.answers[session.currentIdx] !== null) return;
    session.answers[session.currentIdx] = idx;
    persistActiveSession();
    if (!isDeferred) {
      if (idx === q.correctIndex) playCorrect(appState.settings.soundEnabled);
      else playWrong(appState.settings.soundEnabled);
    }
    render();
  }
  else if (action === 'next-q') {
    if (!session) return;
    if (session.currentIdx < session.questions.length - 1) {
      session.currentIdx += 1;
      persistActiveSession();
      render();
      initCurrentQuestionTimers();
    } else {
      finishSession();
    }
  }
  else if (action === 'prev-q') {
    if (!session || session.currentIdx === 0) return;
    session.currentIdx -= 1;
    persistActiveSession();
    render();
    initCurrentQuestionTimers();
  }
  else if (action === 'jump-q') {
    if (!session) return;
    session.currentIdx = Number(btn.dataset.idx);
    persistActiveSession();
    render();
    initCurrentQuestionTimers();
  }
  else if (action === 'finish-exam') {
    if (!session) return;
    const unanswered = session.answers.filter((a) => a === null).length;
    if (unanswered > 0) {
      const dlg = document.getElementById('confirm-dialog');
      const msg = document.getElementById('confirm-dialog-msg');
      const okBtn = document.getElementById('confirm-dialog-ok');
      msg.textContent = `${unanswered} soruyu henüz işaretlemedin. Yine de sınavı bitirmek istiyor musun?`;
      okBtn.onclick = () => { dlg.close(); finishSession(); };
      dlg.showModal();
    } else {
      finishSession();
    }
  }
  else if (action === 'exit-quiz') {
    const dlg = document.getElementById('confirm-dialog');
    const msg = document.getElementById('confirm-dialog-msg');
    const okBtn = document.getElementById('confirm-dialog-ok');
    msg.textContent = 'Ana sayfaya dönmek istiyor musun? İlerlemen otomatik kaydedildi, istediğin zaman kaldığın yerden devam edebilirsin.';
    okBtn.onclick = () => { dlg.close(); persistActiveSession(); clearTimers(); session = null; view = 'home'; render(); };
    dlg.showModal();
  }
  else if (action === 'retry-mode') {
    if (!lastResult) { view = 'home'; render(); return; }
    if (lastResult.mode === 'category') startSession('category', { categoryId: lastResult.categoryId });
    else if (lastResult.mode === 'exam') startSession('exam');
    else startSession('daily', { bonus: true });
  }
  else if (action === 'save-settings') {
    appState.settings.studentName = document.getElementById('set-name').value.trim();
    appState.settings.dailyCount = Number(document.getElementById('set-count').value);
    appState.settings.autoRamp = document.getElementById('set-autoramp').checked;
    appState.settings.instantFeedback = document.getElementById('set-instant').checked;
    appState.settings.difficulty = document.getElementById('set-diff').value;
    appState.settings.questionTimerSec = Number(document.getElementById('set-qtimer').value);
    appState.settings.soundEnabled = document.getElementById('set-sound').checked;
    appState.settings.autoSpeak = document.getElementById('set-autospeak').checked;
    appState.settings.hideVisualPrompts = document.getElementById('set-hideprompts').checked;
    saveState(appState);
    btn.textContent = '✅ Kaydedildi!';
    setTimeout(() => { btn.textContent = '💾 Ayarları Kaydet'; }, 1500);
  }
  else if (action === 'speak-q') {
    speakCurrentQuestion();
  }
  else if (action === 'toggle-transcript') {
    if (!session) return;
    session.audioTranscriptShown[session.currentIdx] = !session.audioTranscriptShown[session.currentIdx];
    render();
  }
  else if (action === 'toggle-prompt') {
    if (!session) return;
    if (!Array.isArray(session.promptRevealed)) {
      session.promptRevealed = Array(session.questions.length).fill(false);
    }
    session.promptRevealed[session.currentIdx] = !session.promptRevealed[session.currentIdx];
    render();
  }
  else if (action === 'save-stuck-quiz') {
    if (!session) return;
    const idx = session.currentIdx;
    const q = session.questions[idx];
    const picked = session.answers[idx];
    appState = saveStuckQuestion(appState, {
      id: `${q.id}-${Date.now()}`,
      category: q.category,
      prompt: q.prompt,
      audioStory: q.audioStory || '',
      promptSvg: q.promptSvg || '',
      memoryPreviewSvg: q.memoryPhase?.previewSvg || '',
      options: q.options.map((o) => o.svg),
      correctIndex: q.correctIndex,
      pickedIndex: picked,
      correctOptionSvg: q.options[q.correctIndex].svg,
      correctLetter: OPTION_LETTERS[q.correctIndex],
      pickedLetter: picked === null ? 'Boş' : OPTION_LETTERS[picked],
      explanation: q.explanation,
    });
    session.savedStuck[idx] = true;
    render();
  }
  else if (action === 'save-stuck-result') {
    if (!lastResult) return;
    const idx = Number(btn.dataset.qidx);
    const q = lastResult.questions[idx];
    const picked = lastResult.answers[idx];
    appState = saveStuckQuestion(appState, {
      id: q.id,
      category: q.category,
      prompt: q.prompt,
      audioStory: q.audioStory || '',
      promptSvg: q.promptSvg || '',
      memoryPreviewSvg: q.memoryPhase?.previewSvg || '',
      options: q.options.map((o) => o.svg),
      correctIndex: q.correctIndex,
      pickedIndex: picked,
      correctOptionSvg: q.options[q.correctIndex].svg,
      correctLetter: OPTION_LETTERS[q.correctIndex],
      pickedLetter: picked === null ? 'Boş' : OPTION_LETTERS[picked],
      explanation: q.explanation,
    });
    render();
  }
  else if (action === 'remove-stuck') {
    appState = removeStuckQuestion(appState, btn.dataset.sid);
    render();
  }
  else if (action === 'remove-recent-mistake') {
    appState = removeRecentMistake(appState, btn.dataset.mid);
    render();
  }
  else if (action === 'clear-recent-mistakes') {
    appState = clearRecentMistakes(appState);
    render();
  }
  else if (action === 'copy-report') {
    const text = buildParentReport();
    const prevLabel = btn.textContent;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = '✅ Rapor Kopyalandı!';
        setTimeout(() => { btn.textContent = prevLabel; }, 2000);
      }).catch(() => {
        window.prompt('Raporu kopyalayın:', text);
      });
    } else {
      window.prompt('Raporu kopyalayın:', text);
    }
  }
  else if (action === 'confirm-reset') {
    const dlg = document.getElementById('confirm-dialog');
    const msg = document.getElementById('confirm-dialog-msg');
    const okBtn = document.getElementById('confirm-dialog-ok');
    msg.textContent = 'Tüm çalışma geçmişi, yıldızlar ve istatistikler silinecek. Emin misiniz?';
    okBtn.onclick = () => {
      dlg.close();
      appState = resetState();
      render();
    };
    dlg.showModal();
  }
});

// Close dialogs on backdrop click or cancel button
document.querySelectorAll('dialog').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

// Register service worker for offline tablet usage
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

render();
