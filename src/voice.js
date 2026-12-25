// Speaking and listening use what the browser already has, so nothing to download.
const TAG = { hi: 'hi-IN', en: 'en-IN' };

let voices = [];
let speakTimer = 0;
let currentUtterance = null;
let unlocked = false;

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = speechSynthesis.getVoices() || [];
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

// Chrome/Android blocks speechSynthesis after async fetches unless unlocked inside a user tap.
export function unlockVoice() {
  if (unlocked || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch {}
}

export function speak(text, lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
  clearTimeout(speakTimer);
  const want = TAG[lang] || 'hi-IN';
  const list = voices.length ? voices : speechSynthesis.getVoices();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = want;
  u.rate = 0.88;
  u.voice = list.find((v) => v.lang.replace('_', '-').toLowerCase() === want.toLowerCase())
    || list.find((v) => v.lang.toLowerCase().startsWith(lang))
    || null;
  currentUtterance = u; // prevent Chromium GC from cutting speech short
  const run = () => {
    try {
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(u);
    } catch {}
  };
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechSynthesis.cancel();
    speakTimer = setTimeout(run, 60);
  } else {
    run();
  }
}

export function hush() {
  clearTimeout(speakTimer);
  currentUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
}

const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canListen = Boolean(Rec);

export function listen(lang) {
  hush();
  return new Promise((resolve, reject) => {
    if (!Rec) {
      const err = new Error('unsupported'); err.code = 'unsupported';
      return reject(err);
    }
    let settled = false;
    const fail = (code) => {
      if (settled) return;
      settled = true;
      const err = new Error(code || 'no-speech');
      err.code = code || 'no-speech';
      reject(err);
    };
    const r = new Rec();
    r.lang = TAG[lang] || 'hi-IN';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      if (settled) return;
      settled = true;
      resolve(e.results[0][0].transcript);
    };
    r.onerror = (e) => fail(e.error);
    r.onend = () => fail('no-speech');
    try { r.start(); } catch (e) { fail(e?.name || 'start-failed'); }
  });
}
