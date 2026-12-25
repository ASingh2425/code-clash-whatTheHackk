// Everything the helper can say without the internet, in Hindi and English.
// These sentences only state what the comparison proved. They never guess.

const NAMES = [
  [/^(photo|gallery|image)/i, 'फ़ोटो', 'photo'],
  [/^camera/i, 'कैमरा', 'camera'],
  [/^voice call|^phone|^call$/i, 'फ़ोन कॉल', 'voice call'],
  [/^video call/i, 'वीडियो कॉल', 'video call'],
  [/^voice message|^mic/i, 'आवाज़ वाला मैसेज', 'voice message'],
  [/^more|^menu/i, 'तीन बिंदु', 'three dots'],
  [/^leave/i, 'Leave', 'Leave'],
];

export function nameOf(label, lang) {
  const hit = NAMES.find(([re]) => re.test(label || ''));
  return hit ? (lang === 'hi' ? hit[1] : hit[2]) : `“${label}”`;
}

export function whereIs(n, lang) {
  const side = n.x < 0.34 ? 0 : n.x > 0.66 ? 2 : 1;
  if (lang === 'hi') {
    const v = { header: 'ऊपर', footer: 'नीचे', menu: 'तीन बिंदु के अंदर' }[n.region] || 'बीच में';
    return n.region === 'menu' ? v : `${v} ${['बाईं तरफ़', 'बीच में', 'दाईं तरफ़'][side]}`;
  }
  const v = { header: 'at the top', footer: 'at the bottom', menu: 'inside the three dots' }[n.region] || 'on the screen';
  return n.region === 'menu' ? v : `${v}, ${['on the left', 'in the middle', 'on the right'][side]}`;
}

// One change from diff.js -> one sentence or two. basis tells the user where it came from.
export function sayChange(c, lang) {
  const hi = lang === 'hi';
  const n = (x) => nameOf(x.label, lang);
  if (c.kind === 'moved') {
    const renamed = c.renamed && n(c.from) !== n(c.to);
    return { basis: 'screen', say: hi
      ? `${n(c.from)} का बटन अब ${whereIs(c.to, lang)} है।${renamed ? ` इसका नाम अब ${n(c.to)} है।` : ''} काम वही है।`
      : `The ${n(c.from)} button is now ${whereIs(c.to, lang)}.${renamed ? ` It is now called ${n(c.to)}.` : ''} It does the same job.` };
  }
  if (c.kind === 'renamed') {
    return { basis: 'screen', say: hi
      ? `${n(c.from)} का बटन थोड़ा बदला हुआ दिखता है। अब इस पर ${n({ label: c.to.label })} लिखा है। जगह वही है।`
      : `The ${n(c.from)} button looks a little different. It now says ${n(c.to)}. It is in the same place.` };
  }
  if (c.kind === 'gone') {
    return { basis: 'unsure', say: hi
      ? `${n(c.from)} का बटन अपनी जगह पर नहीं है। शायद तीन बिंदु के अंदर हो। वहाँ दबाकर देखिए।`
      : `The ${n(c.from)} button is not in its place. It may be inside the three dots. Tap there to check.` };
  }
  const trap = c.trapFor
    ? hi ? `ध्यान दीजिए। जहाँ आप ${n(c.trapFor)} दबाते थे, वहाँ अब नया बटन है। ` : `Careful. Where you used to press ${n(c.trapFor)}, there is now a new button. `
    : hi ? 'यह नया बटन है। ' : 'This is a new button. ';
  return { basis: 'unsure', say: trap + (hi
    ? `इस पर ${n(c.to)} लिखा है। यह क्या करता है, मुझे पक्का नहीं पता। ज़रूरत न हो तो छोड़ दीजिए।`
    : `It says ${n(c.to)}. I am not sure what it does. If you do not need it, leave it alone.`) };
}

// Keeps the proven warning in front of whatever the AI adds about a new button.
export function trapLine(c, lang) {
  if (!c.trapFor) return '';
  const old = nameOf(c.trapFor.label, lang);
  return lang === 'hi'
    ? `ध्यान दीजिए। जहाँ आप ${old} दबाते थे, वहाँ अब नया बटन है। `
    : `Careful. Where you used to press ${old}, there is now a new button. `;
}

const EXIT = [/^(leave|end|hang up|stop)\b/i, /^(unsend|undo|delete|remove)\b/i, /^(back|close|cancel)\b/i];

export function findExit(buttons) {
  for (const re of EXIT) {
    const hit = buttons.find((b) => re.test(b.label));
    if (hit) return hit;
  }
  return null;
}

export function sayAccident(h, exit, lang) {
  const hi = lang === 'hi';
  const text = h.texts.join(' ');
  let what;
  if (/\blive\b|can hear|calling|on call/i.test(text)) what = hi ? 'आवाज़ वाली बातचीत चालू हो गई है। दूसरे लोग आपको सुन सकते हैं।' : 'A live voice conversation has started. Other people may hear you.';
  else if (/shared|posted|status/i.test(text)) what = hi ? 'आपकी तरफ़ से कुछ पोस्ट हो गया है। दूसरे लोग इसे देख सकते हैं।' : 'Something was posted from your account. Other people can see it.';
  else if (h.messagesSent) what = hi ? 'आपकी तरफ़ से एक मैसेज चला गया है।' : 'A message was sent from you.';
  else if (h.buttons.length || h.texts.length) what = hi ? 'एक नया पन्ना खुल गया है।' : 'A new page has opened.';
  else return { basis: 'screen', say: hi ? 'घबराइए मत। स्क्रीन पर कुछ नहीं बदला।' : 'Do not worry. Nothing on the screen changed.' };
  const out = exit
    ? hi ? ` घबराइए मत। ठीक करने के लिए “${exit.label}” दबाइए। मैंने उस पर घेरा लगा दिया है।` : ` Do not worry. To fix it, press “${exit.label}”. I have circled it.`
    : hi ? ' वापस जाने का बटन मुझे नहीं मिला। घर में किसी से पूछ लीजिए।' : ' I cannot find the way back. Please ask someone at home.';
  return { basis: 'screen', say: what + out };
}

const TOPICS = [
  [/photo|foto|picture|tasveer|gallery|फ़ोटो|फोटो|तस्वीर|चित्र/i, /^(photo|gallery|image)/i],
  [/video|वीडियो|विडियो/i, /^video call/i],
  [/camera|कैमरा/i, /^camera/i],
  [/voice message|awaaz|aawaz|record|आवाज़|आवाज|रिकॉर्ड/i, /^(voice message|mic)/i],
  [/call|phone|कॉल|फ़ोन|फोन/i, /^(voice call|phone|call$)/i],
  [/back|wapas|vapas|वापस|पीछे|band|बंद/i, /^(leave|end|unsend|delete|back)/i],
];

// Offline answer to "where is...": simple word matching, and honest when it fails.
export function answerLocally(question, nodes, lang) {
  const hi = lang === 'hi';
  const buttons = nodes.filter((n) => n.role === 'button');
  for (const [asked, label] of TOPICS) {
    if (!asked.test(question)) continue;
    const hit = buttons.find((b) => label.test(b.label));
    if (hit) return { basis: 'screen', targetId: hit.id, say: hi
      ? `${nameOf(hit.label, lang)} का बटन ${whereIs(hit, lang)} है। मैंने घेरा लगा दिया है।`
      : `The ${nameOf(hit.label, lang)} button is ${whereIs(hit, lang)}. I have circled it.` };
    const more = buttons.find((b) => /^more/i.test(b.label));
    return { basis: 'unsure', targetId: more?.id ?? null, say: hi
      ? 'यह बटन इस स्क्रीन पर नहीं दिख रहा। तीन बिंदु दबाकर देखिए।'
      : 'I cannot see that button on this screen. Try the three dots.' };
  }
  return { basis: 'unsure', targetId: null, say: hi
    ? 'माफ़ कीजिए, मुझे पक्का नहीं पता। घर में किसी से पूछ लीजिए।'
    : 'Sorry, I am not sure. Please ask someone at home.' };
}

export const UI = {
  hi: { looking: 'ऐप में कुछ बदला है। देख रहा हूँ…', thinking: 'सोच रहा हूँ…', listening: 'बोलिए, सुन रहा हूँ…', ok: 'समझ गया', again: 'फिर से सुनिए', family: 'घर में किसी को बताएँ', ask: 'मुझसे पूछिए', askHint: 'जैसे: फ़ोटो कैसे भेजूँ?', send: 'पूछिए', mic: 'बोलकर पूछिए', noMic: 'इस ब्राउज़र में आवाज़ नहीं सुन सकता। नीचे लिखिए।', micBlocked: 'माइक की अनुमति बंद है। ब्राउज़र में माइक चालू करें, या नीचे लिखिए।', micNet: 'इस ब्राउज़र में बोलकर पूछना बंद है (Chrome में चलता है)। नीचे लिखिए।', noSpeak: 'इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है। सुनने के लिए Chrome या Android फ़ोन इस्तेमाल करें, या ऊपर English चुनें।', nothing: 'आपके काम के सब बटन वहीं हैं। कुछ नया सीखने की ज़रूरत नहीं।', fixed: 'हो गया। वह अब स्क्रीन से हट गया है।', close: 'बंद कीजिए', noHear: 'सुनाई नहीं दिया। फिर से बोलिए, या नीचे लिखिए।', notFixed: 'अभी ठीक नहीं हुआ। घेरे वाला बटन दबाइए।', found: 'मिल गया!',
    basis: { screen: 'स्क्रीन देखकर बताया', note: 'जानकारी यहाँ से', guess: 'नाम देखकर अंदाज़ा', unsure: 'मुझे पक्का नहीं पता' },
    chips: ['फ़ोटो कैसे भेजूँ?', 'कॉल कैसे करूँ?', 'वापस कैसे जाऊँ?'],
    share: 'मुझे फ़ोन में मदद चाहिए। ऐप ने बताया: ' },
  en: { looking: 'Something changed in the app. Looking…', thinking: 'Thinking…', listening: 'Go ahead, I am listening…', ok: 'Got it', again: 'Hear it again', family: 'Tell someone at home', ask: 'Ask me', askHint: 'For example: how do I send a photo?', send: 'Ask', mic: 'Ask by voice', noMic: 'This browser cannot listen. Please type below.', micBlocked: 'Microphone permission is blocked. Allow mic access, or type below.', micNet: 'Voice recognition is blocked in this browser (try Chrome), or type below.', noSpeak: 'No speech voice is available in this browser. Try Chrome or an Android phone.', nothing: 'All the buttons you use are where they were. Nothing new to learn.', fixed: 'Done. It is gone from the screen now.', close: 'Close', noHear: 'I did not hear that. Try again, or type below.', notFixed: 'Not fixed yet. Press the circled button.', found: 'Found it!',
    basis: { screen: 'From what is on the screen', note: 'Source', guess: 'A guess from its name', unsure: 'I am not sure' },
    chips: ['How do I send a photo?', 'How do I call?', 'How do I go back?'],
    share: 'I need help with my phone. The app told me: ' },
};
