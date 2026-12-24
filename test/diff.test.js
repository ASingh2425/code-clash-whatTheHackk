import test from 'node:test';
import assert from 'node:assert/strict';
import { diffScreens, rankForPerson, carryHabits, habitKey, whatHappened } from '../src/diff.js';
import { cleanInput, checkAnswer } from '../api/helper.js';
import { answerLocally, findExit, sayChange } from '../src/words.js';

let id = 0;
const b = (label, icon, region, x) => ({ id: `n${id++}`, role: 'button', label, icon, region, x, y: { header: 0.05, footer: 0.95, menu: 0.2 }[region] });
const base = () => [b('Video call', 'video', 'header', 0.7), b('Voice call', 'phone', 'header', 0.82), b('More', 'dots', 'header', 0.94), b('Photo', 'photo', 'footer', 0.07), b('Voice message', 'mic', 'footer', 0.94)];
const kinds = (d) => d.changes.map((c) => c.kind).sort();

test('same screen: nothing to say', () => assert.deepEqual(diffScreens(base(), base()).changes, []));

test('button moved to the other bar', () => {
  const after = base(); Object.assign(after[3], { region: 'header', x: 0.55, y: 0.05 });
  assert.deepEqual(kinds(diffScreens(base(), after)), ['moved']);
});

test('renamed in place is not reported as new', () => {
  const after = base(); after[3].label = 'Gallery';
  assert.deepEqual(kinds(diffScreens(base(), after)), ['renamed']);
});

test('new button on an old habit is a trap, and is said first', () => {
  const after = base(); after[1] = b('Voice chat', 'wave', 'header', 0.82); after.push(b('Voice call', 'phone', 'footer', 0.2));
  const { changes } = diffScreens(base(), after);
  const top = rankForPerson(changes, { 'voice call|phone': 9 })[0];
  assert.equal(top.kind, 'new'); assert.equal(top.trapFor.label, 'Voice call');
});

test('changes to buttons the person never uses stay quiet', () => {
  const after = base(); Object.assign(after[0], { region: 'footer', x: 0.4, y: 0.95 });
  assert.equal(rankForPerson(diffScreens(base(), after).changes, { 'photo|photo': 5 }).length, 0);
});

test('habits follow a renamed button', () => {
  const before = base(), after = base(); after[3].label = 'Gallery';
  const next = carryHabits({ [habitKey(before[3])]: 7 }, diffScreens(before, after).pairs);
  assert.deepEqual(next, { 'gallery|photo': 7 });
});

test('a tap that starts live audio is noticed, with the way out', () => {
  const after = [...base(), { id: 's', role: 'status', label: 'You are live' }, b('Leave', 'x', 'header', 0.9)];
  const h = whatHappened(base(), after);
  assert.deepEqual(h.texts, ['You are live']); assert.equal(findExit(h.buttons).label, 'Leave');
});

test('unknown button without AI: says it is not sure', () => {
  const r = sayChange({ kind: 'new', to: b('Zorb', 'star', 'footer', 0.5) }, 'hi');
  assert.equal(r.basis, 'unsure'); assert.match(r.say, /पक्का नहीं पता/);
});

test('mixed Hindi-English questions work offline', () => {
  const nodes = base();
  assert.equal(answerLocally('beta foto kaise bheju', nodes, 'hi').targetId, nodes[3].id);
  assert.equal(answerLocally('वीडियो कॉल कहाँ है', nodes, 'hi').targetId, nodes[0].id);
  assert.equal(answerLocally('aaj mausam kaisa hai', nodes, 'hi').basis, 'unsure');
});

test('AI answers: invented buttons, OTP requests and false certainty are blocked', () => {
  const ask = cleanInput({ mode: 'ask', question: 'photo', nodes: base() });
  assert.equal(checkAnswer(ask, { say: 'यह बटन दबाइए।', targetId: 'n999', basis: 'screen' }), null);
  assert.equal(checkAnswer(ask, { say: 'अपना OTP बताइए।', targetId: ask.nodes[0].id, basis: 'screen' }), null);
  assert.equal(checkAnswer(ask, { say: 'अपना पिन डालिए।', targetId: ask.nodes[0].id, basis: 'screen' }), null);
  const acc = cleanInput({ mode: 'accident', pressed: 'Zorb', texts: ['Live'], messagesSent: 0, nodes: base() });
  assert.equal(checkAnswer(acc, { say: 'बंद करने के लिए इसे दबाइए।', exitId: 'n999', basis: 'screen' }), null);
  assert.equal(checkAnswer(acc, { say: 'इसे वापस लेने के लिए n3 दबाइए।', exitId: acc.nodes[0].id, basis: 'screen' }), null);
  const upd = cleanInput({ mode: 'update', added: [b('Zorb', 'star', 'footer', 0.5)] });
  assert.equal(checkAnswer(upd, { items: [{ id: upd.added[0].id, say: 'यह पक्का फ़ोटो भेजता है।', basis: 'screen' }] }).items[0].basis, 'guess');
  assert.equal(cleanInput({ mode: 'constructor' }), null);
});

test('removed and newly added buttons are classified correctly', () => {
  const afterGone = base().filter((n) => n.label !== 'Photo');
  assert.deepEqual(kinds(diffScreens(base(), afterGone)), ['gone']);
  const afterNew = [...base(), b('Zorb', 'star', 'footer', 0.5)];
  assert.deepEqual(kinds(diffScreens(base(), afterNew)), ['new']);
});

test('whatHappened counts newly sent messages', () => {
  const before = base();
  const after = [...before, { id: '', role: 'own-message', label: '' }, { id: 's', role: 'status', label: 'Message sent to 3 people' }, b('Unsend', 'x', 'header', 0.85)];
  const h = whatHappened(before, after);
  assert.equal(h.messagesSent, 1);
  assert.deepEqual(h.texts, ['Message sent to 3 people']);
  assert.equal(findExit(h.buttons).label, 'Unsend');
});
