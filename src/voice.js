// Speaking and listening use what the browser already has, so nothing to download.
const TAG = { hi: 'hi-IN', en: 'en-IN' };

export function speak(text, lang) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = TAG[lang];
  u.rate = 0.85;
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang.replace('_', '-') === TAG[lang]) || voices.find((v) => v.lang.startsWith(lang)) || null;
  speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = Boolean(Rec);

export function listen(lang) {
  hush();
  return new Promise((resolve, reject) => {
    const r = new Rec();
    r.lang = TAG[lang]; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e) => resolve(e.results[0][0].transcript);
    r.onerror = (e) => reject(new Error(e.error));
    r.onend = () => reject(new Error('no-speech')); // ignored if a result already came
    r.start();
  });
}
