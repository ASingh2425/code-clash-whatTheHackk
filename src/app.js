import { diffScreens, rankForPerson, carryHabits, habitKey, matchNodes, whatHappened } from './diff.js';
import { sayChange, sayAccident, answerLocally, findExit, trapLine, UI } from './words.js';
import { noteFor } from './notes.js';
import { icon, ICONS } from './icons.js';
import { speak, hush, listen, canListen, unlockVoice } from './voice.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- The practice app. "does" is known only to the app, never to the helper.
const V1 = () => ({
  header: [
    { label: 'Video call', icon: 'video', does: 'call' },
    { label: 'Voice call', icon: 'phone', does: 'call' },
    { label: 'More', icon: 'dots', does: 'menu' },
  ],
  footer: [
    { label: 'Photo', icon: 'photo', does: 'photo' },
    { label: 'Camera', icon: 'camera', does: 'photo' },
    { label: 'Voice message', icon: 'mic', does: 'voice' },
  ],
  menu: [],
});
// Sample history, as if he had used the old version for a month. Real taps add to it.
const SAMPLE_HABITS = { 'photo|photo': 14, 'voice message|mic': 22, 'voice call|phone': 9 };
const FIRST_MESSAGES = [
  { from: 'Meera', text: 'Namaste Dadaji! Kal ghar aa rahe hain' },
  { from: 'Rohan', text: 'Dadaji, garden ki photo bhejo na' },
];

const state = {
  lang: 'hi', step: 1, layout: V1(), draft: null, habits: { ...SAMPLE_HABITS },
  messages: [...FIRST_MESSAGES], effect: null, menuOpen: false, page: null,
  cards: [], card: null, lit: null, baseline: [], missing: [], strangers: new Set(), asking: false, found: [], undo: null, ai: '',
};
const t = () => UI[state.lang];

// ---------- Draw the phone
const button = (i, zone, n) => `<button class="node" data-node data-zone="${zone}" data-n="${n}" data-icon="${i.icon}" aria-label="${esc(i.label)}" title="${esc(i.label)}">${icon(i.icon)}${zone === 'menu' ? `<span>${esc(i.label)}</span>` : ''}</button>`;
const zone = (name) => state.layout[name].map((i, n) => button(i, name, n)).join('');

function draw() {
  const { effect, page } = state;
  const last = state.layout.footer.length - 1;
  const footer = state.layout.footer.map((i, n) => button(i, 'footer', n));
  $('#phone').innerHTML = `
    <div class="bar header"><div class="title"><b>Parivaar</b><small>Meera, Rohan, You</small></div>${zone('header')}</div>
    ${effect ? `<div class="effect"><span data-status>${esc(effect.text)}</span><button class="wide" data-node data-exit data-icon="x" aria-label="${esc(effect.exit)}">${esc(effect.exit)}</button></div>` : ''}
    <div class="body">${state.messages.map((m) => `<div class="msg ${m.from ? '' : 'own'}" ${m.from ? '' : 'data-own'}>${m.from ? `<small>${esc(m.from)}</small>` : ''}${m.pic ? '<div class="pic" role="img" aria-label="Garden photo"></div>' : esc(m.text)}</div>`).join('')}</div>
    <div class="bar footer">${footer.slice(0, last).join('')}<div class="field">Message</div>${footer.slice(last).join('')}</div>
    ${state.menuOpen ? `<div class="menu">${zone('menu') || '<p>Nothing here</p>'}</div>` : ''}
    ${page ? `<div class="page"><div class="bar header"><button class="node" data-node data-exit data-icon="back" aria-label="Back">${icon('back')}</button><div class="title"><b data-status>${esc(page)}</b></div></div><p>This is the ${esc(page)} page.</p></div>` : ''}
    ${helperHtml()}`;
  mark();
  const body = $('.body'); body.scrollTop = body.scrollHeight;
}

// ---------- Read the screen, the way Android's accessibility tree would give it.
// Takes labels and positions only. The text of messages is never read.
function snapshot() {
  const box = $('#phone').getBoundingClientRect();
  const covered = Boolean(state.page);
  const seen = [...document.querySelectorAll('#phone [data-node]')].filter((el) => !covered || el.closest('.page'));
  const nodes = seen.map((el, n) => {
    const r = el.getBoundingClientRect();
    el.dataset.id = `n${n}`;
    return {
      id: `n${n}`, role: 'button', label: el.getAttribute('aria-label'), icon: el.dataset.icon,
      region: el.dataset.zone || 'body',
      x: (r.left + r.width / 2 - box.left) / box.width, y: (r.top + r.height / 2 - box.top) / box.height,
    };
  });
  document.querySelectorAll('#phone [data-status]').forEach((el) => nodes.push({ id: '', role: 'status', label: el.textContent, region: 'body', x: 0, y: 0 }));
  document.querySelectorAll('#phone [data-own]').forEach(() => nodes.push({ id: '', role: 'own-message', label: '', region: 'body', x: 0, y: 0 }));
  return nodes;
}
const buttonsOf = (s) => s.filter((n) => n.role === 'button');

// Put the ring on the button the helper is talking about.
function mark() {
  document.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
  if (!state.lit) return;
  const now = buttonsOf(snapshot());
  const hit = now.find((n) => n.label === state.lit.label && n.icon === state.lit.icon);
  if (hit) $(`#phone [data-id="${hit.id}"]`)?.classList.add('lit');
}

// ---------- Helper card
function helperHtml() {
  const c = state.card;
  if (state.asking) return `<div class="helper" role="dialog" aria-label="${t().ask}">
    <p class="say" id="hear">${canListen ? t().ask : t().noMic}</p>
    ${canListen ? `<button class="big main" style="width:100%" data-do="mic">${t().mic}</button>` : ''}
    <form class="askrow"><input name="q" maxlength="200" autocomplete="off" aria-label="${t().ask}" placeholder="${t().askHint}"><button class="big">${t().send}</button></form>
    <div class="chips">${t().chips.map((x) => `<button data-chip>${x}</button>`).join('')}</div>
    <button class="big" style="width:100%" data-do="ok">${t().close}</button></div>`;
  if (!c) return `<button class="askbtn" data-do="ask">${t().ask}</button>`;
  const from = c.basis === 'note' && c.note
    ? `${t().basis.note}: <a href="${c.note.url}" target="_blank" rel="noopener">${esc(c.note.title)}</a>` : c.basis ? t().basis[c.basis] : '';
  return `<div class="helper"><p class="say">${esc(c.say)}</p>${from ? `<p class="basis">${from}</p>` : ''}
    ${c.busy ? '' : `<div class="row"><button class="big main" data-do="ok">${t().ok}</button><button class="big" data-do="again">${t().again}</button>
    ${c.basis === 'unsure' ? `<a class="big" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t().share + c.say)}">${t().family}</a>` : ''}</div>`}</div>`;
}

function showVoiceNote() {
  const b = $('#phone .basis');
  if (b) b.textContent = t().noSpeak;
}

function show(card) {
  state.card = card; state.asking = false; state.lit = card?.target || null;
  draw();
  if (card && !card.busy) { speak(card.say, state.lang, showVoiceNote); $('#live').textContent = card.say; }
}
function nextCard() {
  hush();
  show(state.cards.shift() || null);
}

// ---------- AI, with the offline sentence always ready behind it
async function askAI(payload) {
  if (!navigator.onLine) return null;
  try {
    const res = await fetch('api/helper', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lang: state.lang, ...payload }), signal: AbortSignal.timeout(6500),
    });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
const lite = (n) => ({ id: n.id, label: n.label, region: n.region });

// ---------- 1. The app was updated
let run = 0;
async function release() {
  const mine = ++run;
  const before = state.baseline;
  Object.assign(state, { layout: state.draft, draft: null, step: 3, menuOpen: false, effect: null, page: null, cards: [], undo: null });
  renderLab();
  show({ say: t().looking, busy: true });
  const after = buttonsOf(snapshot());
  const { changes, pairs } = diffScreens(before, after);
  const top = rankForPerson(changes, state.habits);
  state.strangers = new Set(changes.filter((c) => c.kind === 'new').map((c) => habitKey(c.to)));
  state.missing = changes.filter((c) => c.kind === 'gone').map((c) => c.from);

  state.found = changes.map((c) => ({ ...c, told: top.some((x) => (x.to || x.from) === (c.to || c.from)) }));
  state.habits = carryHabits(state.habits, pairs);
  renderLab();

  // Rules are certain about what moved. AI is asked only about what rules cannot
  // know: what a new button is for, and whether it is an old one renamed.
  const fresh = top.filter((c) => c.kind === 'new');
  const gone = state.missing.map((n, i) => ({ ...n, id: `g${i}` }));
  const [ai] = await Promise.all([fresh.length ? askAI({ mode: 'update', added: fresh.map((c) => lite(c.to)), gone: gone.map(lite) }) : null, wait(900)]);
  if (mine !== run) return;

  const replaced = new Set();
  state.cards = top.map((c) => {
    let words = sayChange(c, state.lang), note = c.kind === 'new' ? noteFor(c.to.label) : null;
    if (note) words = { say: trapLine(c, state.lang) + note.say[state.lang], basis: 'note' };
    const said = c.kind === 'new' && ai?.items?.find((i) => i.id === c.to.id);
    if (said) {
      words = { say: (said.sameAs ? '' : trapLine(c, state.lang)) + said.say, basis: said.basis };
      const oldBtn = said.sameAs && gone.find((g) => g.id === said.sameAs);
      if (oldBtn) {
        replaced.add(habitKey(oldBtn));
        state.strangers.delete(habitKey(c.to));
        state.habits = carryHabits(state.habits, [{ a: oldBtn, b: c.to }]);
      }
    }
    return { ...words, note, target: c.to || after.find((n) => /^more$/i.test(n.label)), change: c };
  }).filter((k) => !(k.change.kind === 'gone' && replaced.has(habitKey(k.change.from))));
  if (!state.cards.length) state.cards = [{ say: t().nothing, basis: 'screen' }];
  nextCard();
}

// ---------- 2. Something was tapped
const EFFECTS = {
  live: () => { state.effect = { text: 'You are live. 12 people can hear you', exit: 'Leave' }; },
  call: () => { state.effect = { text: 'Calling Parivaar…', exit: 'End call' }; },
  post: () => { state.effect = { text: 'Shared to your status. 214 contacts can see it', exit: 'Delete' }; },
  send: () => { state.messages.push({ text: '👋' }); state.effect = { text: 'Message sent to 3 people', exit: 'Unsend', drop: true }; },
  photo: () => { state.messages.push({ pic: true }); },
  voice: () => { state.messages.push({ text: '▶ 0:04' }); },
  menu: () => { state.menuOpen = !state.menuOpen; },
  page: (i) => { state.page = i.label; },
};

async function tap(el) {
  const before = snapshot();
  if ('exit' in el.dataset) return leave();
  const item = state.layout[el.dataset.zone][el.dataset.n];
  const key = habitKey(item);
  if (state.effect && item.does !== 'menu') state.effect = null;
  if (item.does !== 'menu') state.menuOpen = false;
  EFFECTS[item.does](item);
  if (!state.strangers.has(key)) state.habits[key] = (state.habits[key] || 0) + 1;
  if (state.card && !state.card.busy && item.does !== 'menu') { state.card = null; state.lit = null; hush(); }
  draw();
  if (state.step === 1) return renderLab();
  if (item.does === 'menu') return state.menuOpen && lookInMenu();
  if (state.strangers.has(key)) await accident(item, before);
}

// Something that went missing may be inside the menu he just opened.
function lookInMenu() {
  const inside = buttonsOf(snapshot()).filter((n) => n.region === 'menu');
  const { pairs } = matchNodes(state.missing, inside);
  const best = pairs[0];
  if (!best) return;
  state.missing = state.missing.filter((n) => n !== best.a);
  state.strangers.delete(habitKey(best.b));
  state.habits = carryHabits(state.habits, [best]);
  const line = sayChange({ kind: 'moved', from: best.a, to: best.b, renamed: best.a.label !== best.b.label }, state.lang);
  show({ ...line, say: `${t().found} ${line.say}`, target: best.b });
}

// He pressed something he has never used before. Say what it did and how to undo it.
async function accident(item, before) {
  const mine = ++run;
  const after = snapshot();
  const h = whatHappened(before, after);
  const local = findExit(h.buttons);
  const nothing = !h.texts.length && !h.buttons.length && !h.messagesSent;
  show({ say: t().thinking, busy: true, target: local });
  const ai = nothing ? null : await askAI({ mode: 'accident', pressed: item.label, texts: h.texts, messagesSent: h.messagesSent, nodes: buttonsOf(after).map(lite) });
  if (mine !== run) return;
  // The rule and the AI must agree on the way out. If they differ, the rule wins.
  const agreed = ai && (!local || ai.exitId === local.id);
  const target = local || (ai?.exitId && after.find((n) => n.id === ai.exitId)) || null;
  state.undo = target;
  show({ ...(agreed ? { say: ai.say, basis: ai.basis } : sayAccident(h, target, state.lang)), target });
}

function leave() {
  if (state.effect?.drop) state.messages.pop();
  const wasHelping = state.undo;
  state.effect = null; state.page = null; state.card = null; state.lit = null; state.undo = null; run++;
  hush(); draw();
  if (!wasHelping) return;
  const still = buttonsOf(snapshot()).some((n) => n.label === wasHelping.label && n.icon === wasHelping.icon);
  show({ say: still ? t().notFixed : t().fixed, basis: 'screen', target: still ? wasHelping : null });
}

// ---------- 3. He asked something
async function answer(question) {
  question = question.trim();
  if (!question) return;
  const mine = ++run;
  const nodes = buttonsOf(snapshot());
  show({ say: t().thinking, busy: true });
  const ai = await askAI({ mode: 'ask', question, nodes: nodes.map(lite) });
  if (mine !== run) return;
  const a = ai || answerLocally(question, nodes, state.lang);
  show({ say: a.say, basis: a.basis, target: nodes.find((n) => n.id === a.targetId) });
}

$('#phone').addEventListener('click', async (e) => {
  const node = e.target.closest('[data-node]');
  if (node) { unlockVoice(); return tap(node); }
  if (e.target.closest('[data-chip]')) { unlockVoice(); return answer(e.target.textContent); }
  const act = e.target.closest('[data-do]')?.dataset.do;
  if (act === 'ok') return nextCard();
  if (act === 'again') return speak(state.card.say, state.lang, showVoiceNote);
  if (act === 'ask') { state.asking = true; state.lit = null; return draw(); }
  if (act === 'mic') {
    $('#hear').textContent = t().listening;
    try { const said = await listen(state.lang); if (state.asking) answer(said); }
    catch (err) {
      if (!state.asking || !$('#hear')) return;
      const c = err?.code;
      $('#hear').textContent = c === 'not-allowed' || c === 'service-not-allowed' ? t().micBlocked : c === 'network' ? t().micNet : t().noHear;
    }
  }
});
$('#phone').addEventListener('submit', (e) => { e.preventDefault(); unlockVoice(); answer(e.target.q.value); });

// ---------- Demo controls (for the judge, in English)
const PLACES = { header: 'Top bar', footer: 'Bottom bar', menu: 'Inside ⋮ menu', gone: 'Removed' };
const DOES = { live: 'Starts live audio', post: 'Posts to everyone', send: 'Sends a message', page: 'Opens a page' };
const find = (d, label) => { for (const z of ['header', 'footer', 'menu']) { const n = d[z].findIndex((i) => i.label === label); if (n >= 0) return [z, n]; } return null; };

const PRESETS = {
  'A new button takes the call button’s place': (d) => { const [z, n] = find(d, 'Voice call'); const [call] = d[z].splice(n, 1, { label: 'Voice chat', icon: 'wave', does: 'live', fresh: true }); d.footer.splice(1, 0, call); },
  'Photo goes into the ⋮ menu': (d) => { const [z, n] = find(d, 'Photo'); d.menu.push(...d[z].splice(n, 1)); },
  'Photo becomes “Share media”': (d) => { const [z, n] = find(d, 'Photo'); Object.assign(d[z][n], { label: 'Share media', icon: 'plus' }); },
};

function renderLab(msg = '', good = false) {
  document.body.dataset.step = state.step;
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === state.lang));
  document.documentElement.lang = state.lang;
  const lab = $('#lab');
  if (state.step === 1) {
    const top = Object.entries(state.habits).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${esc(k.split('|')[0])} (${n})`).join(', ');
    lab.innerHTML = `<h2>He learned this app. Then it updated.</h2>
      <p>Dadaji knows where everything is in this chat app. Tap a few buttons on the phone, like he does. Then change the app and see if he can still use it.</p>
      <p class="muted">Buttons he uses most (sample data + your taps): ${top}</p>
      <button class="go" data-lab="edit">Now update the app</button>
      <p class="muted foot">This practice chat app is our own stand-in (not WhatsApp), and its first month of use is sample data. The helper is real: it compares the two screens live and is not told what you change. <span id="ai">${state.ai}</span></p>`;
  } else if (state.step === 2) {
    const d = state.draft;
    lab.innerHTML = `<h2>You are the app company. Change anything.</h2>
      <p>Pick a common update, or edit the buttons yourself.</p>
      <div class="presets">${Object.keys(PRESETS).map((p) => `<button class="plain" data-preset="${p}">${p}</button>`).join('')}</div>
      <div class="edit">${['header', 'footer', 'menu'].flatMap((z) => d[z].map((i, n) => `<div class="${i.fresh ? 'is-new' : ''}">${icon(i.icon)}
        <input data-name="${z}:${n}" maxlength="24" value="${esc(i.label)}" aria-label="Name of ${esc(i.label)}" ${i.does === 'menu' ? 'disabled' : ''}>
        <select data-place="${z}:${n}" aria-label="Place of ${esc(i.label)}" ${i.does === 'menu' ? 'disabled' : ''}>${Object.entries(PLACES).map(([k, v]) => `<option value="${k}" ${k === z ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`)).join('')}</div>
      <form class="add">
        <label>New button’s name<input name="label" maxlength="24" required placeholder="e.g. Go live"></label>
        <label>Icon<select name="icon">${ICONS.filter((i) => !['dots', 'back'].includes(i)).reverse().map((i) => `<option>${i}</option>`).join('')}</select></label>
        <label>What it secretly does<select name="does">${Object.entries(DOES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Place<select name="zone"><option value="footer">Bottom bar</option><option value="header">Top bar</option><option value="menu">Inside ⋮ menu</option></select></label>
        <button class="plain">Add button</button>
      </form>
      ${msg ? `<p class="${good ? 'ready' : 'warn'}" role="status">${msg}</p>` : ''}
      <button class="go" data-lab="release">Release the update</button>`;
  } else {
    const KIND = { moved: 'moved', renamed: 'looks different', gone: 'is gone from the main screen', new: 'is new' };
    lab.innerHTML = `<h2>The update is out. Dadaji opens the app.</h2>
      <p>Listen to the helper on the phone. Then press a new button by “mistake”, or tap <b lang="hi">${t().ask}</b>.</p>
      <ul class="found">${state.found.map((c) => `<li><b>${esc((c.to || c.from).label)}</b> ${KIND[c.kind]}. <span class="muted">${c.told ? 'Told him.' : 'Kept quiet, because he does not use it.'}</span></li>`).join('')}</ul>
      <button class="go" data-lab="edit">Update it again</button> <button class="plain" data-lab="reset">Start over</button>`;
  }
}

const ZONES = ['header', 'footer'];
$('#lab').addEventListener('click', (e) => {
  unlockVoice();
  const preset = e.target.closest('[data-preset]')?.dataset.preset;
  if (preset) {
    const d = structuredClone(state.layout);
    try { PRESETS[preset](d); } catch { return renderLab('That button has already changed. Start over to use this one.'); }
    state.draft = d;
    return renderLab('Ready. Release the update to see what happens.', true);
  }
  const act = e.target.closest('[data-lab]')?.dataset.lab;
  if (act === 'edit') {
    run++; hush();
    Object.assign(state, { menuOpen: false, page: null, effect: null, card: null, cards: [], lit: null, asking: false, undo: null });
    draw();
    state.baseline = buttonsOf(snapshot());
    state.draft = structuredClone(state.layout);
    for (const z of ['header', 'footer', 'menu']) state.draft[z].forEach((i) => delete i.fresh);
    state.step = 2; renderLab(); scrollTo(0, 0);
  } else if (act === 'release') {
    const all = [...state.draft.header, ...state.draft.footer, ...state.draft.menu].map((i) => i.label.trim().toLowerCase());
    if (all.some((l) => !l)) return renderLab('Every button needs a name.');
    if (new Set(all).size < all.length) return renderLab('Two buttons have the same name. Rename one.');
    scrollTo(0, 0); release();
  } else if (act === 'reset') {
    run++; hush();
    Object.assign(state, { step: 1, layout: V1(), habits: { ...SAMPLE_HABITS }, messages: [...FIRST_MESSAGES], effect: null, menuOpen: false, page: null, cards: [], card: null, lit: null, missing: [], strangers: new Set(), found: [], undo: null, asking: false });
    draw(); renderLab(); scrollTo(0, 0);
  }
});
$('#lab').addEventListener('input', (e) => {
  const { name } = e.target.dataset;
  if (name) { const [z, n] = name.split(':'); state.draft[z][n].label = e.target.value.trim(); }
});
$('#lab').addEventListener('change', (e) => {
  const { name, place } = e.target.dataset;
  if (name) { const [z, n] = name.split(':'); state.draft[z][n].label = e.target.value.trim(); }
  if (place) {
    const [z, n] = place.split(':'), to = e.target.value;
    if (ZONES.includes(to) && state.draft[to].length >= 5) return renderLab('That bar is full. Move something out first.');
    const [item] = state.draft[z].splice(n, 1);
    if (to !== 'gone') to === 'header' ? state.draft.header.unshift(item) : to === 'footer' ? state.draft.footer.splice(-1, 0, item) : state.draft.menu.push(item);
    renderLab();
  }
});
$('#lab').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  if (ZONES.includes(f.zone) && state.draft[f.zone].length >= 5) return renderLab('That bar is full. Move something out first.');
  const item = { label: f.label.trim(), icon: f.icon, does: f.does, fresh: true };
  if (!item.label) return renderLab('Give the new button a name.');
  const all = [...state.draft.header, ...state.draft.footer, ...state.draft.menu].map((i) => i.label.trim().toLowerCase());
  if (all.includes(item.label.toLowerCase())) return renderLab('Two buttons have the same name. Use another name.');
  if (f.zone === 'menu') state.draft.menu.push(item);
  else f.zone === 'header' ? state.draft.header.unshift(item) : state.draft.footer.splice(-1, 0, item);
  renderLab();
});
$('.lang').addEventListener('click', (e) => {
  if (!e.target.dataset.lang) return;
  state.lang = e.target.dataset.lang; run++; hush();
  Object.assign(state, { card: null, cards: [], lit: null, asking: false, undo: null });
  draw(); renderLab();
});

draw(); renderLab();
fetch('api/helper').then((r) => r.json()).then(({ ai }) => {
  state.ai = ai ? 'AI is connected.' : 'AI is not connected, so it is using its offline sentences.';
  if ($('#ai')) $('#ai').textContent = state.ai;
}).catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
