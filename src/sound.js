/**
 * Gentle synthesized Web Audio API sound effects (zero external assets).
 */

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, duration, type = 'sine', gainVal = 0.12, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrect(enabled) {
  if (!enabled) return;
  tone(523.25, 0.14, 'sine', 0.12, 0);
  tone(659.25, 0.18, 'sine', 0.12, 0.09);
}

export function playWrong(enabled) {
  if (!enabled) return;
  tone(260, 0.16, 'triangle', 0.1, 0);
  tone(220, 0.2, 'triangle', 0.09, 0.1);
}

export function playComplete(enabled) {
  if (!enabled) return;
  tone(523.25, 0.14, 'sine', 0.12, 0);
  tone(659.25, 0.14, 'sine', 0.12, 0.11);
  tone(783.99, 0.16, 'sine', 0.13, 0.22);
  tone(1046.5, 0.3, 'sine', 0.14, 0.34);
}
