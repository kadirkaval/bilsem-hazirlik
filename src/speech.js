/**
 * Turkish Speech Synthesis helper (Web Speech API) for BİLSEM audio prompts
 * and auditory memory / listening questions.
 */

let cachedTrVoice = null;

function pickTurkishVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  cachedTrVoice =
    voices.find((v) => v.lang?.toLowerCase().startsWith('tr') && /google|yelda|emel|turk/i.test(v.name)) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('tr')) ||
    null;
  return cachedTrVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickTurkishVoice();
  };
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech errors
  }
}

export function speakTurkish(text, { rate = 0.92, onStart, onEnd } = {}) {
  if (!isSpeechSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = rate;
    utter.pitch = 1.02;
    const voice = cachedTrVoice || pickTurkishVoice();
    if (voice) utter.voice = voice;
    if (onStart) utter.onstart = onStart;
    if (onEnd) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
