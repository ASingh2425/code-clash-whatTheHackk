// Makes random updates where the right answer is known, and scores the matcher.
// Synthetic data: it tests the matching logic, not real WhatsApp updates.
import { matchNodes } from '../src/diff.js';

let seed = 2026;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const POOL = [['Photo', 'photo', 'Gallery'], ['Camera', 'camera', 'Take photo'], ['Voice call', 'phone', 'Call'], ['Video call', 'video', 'Video'], ['Voice message', 'mic', 'Record'], ['Search', 'search', 'Find'], ['Status', 'ring', 'Updates'], ['Poll', 'poll', 'Ask group']];
const NEW = [['Voice chat', 'wave'], ['Reels', 'play'], ['Assistant', 'star'], ['Event', 'calendar'], ['Channels', 'horn']];

function screen(items) {
  const count = {}, at = {};
  for (const i of items) count[i.region] = (count[i.region] || 0) + 1;
  return items.map((i, n) => {
    at[i.region] = (at[i.region] || 0) + 1;
    return { id: `${i.key}#${n}`, key: i.key, role: 'button', label: i.label, icon: i.icon, region: i.region, x: at[i.region] / (count[i.region] + 1), y: i.region === 'header' ? 0.05 : 0.95 };
  });
}

const stats = {};
const RUNS = 5000;
for (let r = 0; r < RUNS; r++) {
  const v1 = [...POOL].sort(() => rnd() - 0.5).slice(0, 6).map(([label, icon, alt], i) => ({ key: label, label, icon, alt, region: i < 3 ? 'header' : 'footer' }));
  let v2 = v1.map((i) => ({ ...i }));
  const target = pick(v2);
  const op = pick(['move', 'rename', 'redraw', 'remove', 'move+rename', 'rename+redraw']);
  if (op.includes('move') && op !== 'remove') { target.region = target.region === 'header' ? 'footer' : 'header'; v2 = [...v2.filter((i) => i !== target), target]; }
  if (op.includes('rename')) target.label = target.alt;
  if (op.includes('redraw')) target.icon = 'other';
  if (op === 'remove') v2 = v2.filter((i) => i !== target);
  const [label, icon] = pick(NEW);
  v2.splice(Math.floor(rnd() * (v2.length + 1)), 0, { key: 'NEW', label, icon, region: pick(['header', 'footer']) });
  const { pairs } = matchNodes(screen(v1), screen(v2));
  const s = (stats[op] ??= { runs: 0, right: 0, wrongPair: 0, missed: 0 });
  s.runs++;
  const wrong = pairs.some((p) => p.a.key !== p.b.key);
  const found = pairs.filter((p) => p.a.key === p.b.key).length;
  const want = v1.length - (op === 'remove' ? 1 : 0);
  if (wrong) s.wrongPair++; else if (found < want) s.missed++; else s.right++;
}
const pct = (n, d) => `${((100 * n) / d).toFixed(1)}%`;
console.table(Object.fromEntries(Object.entries(stats).map(([op, s]) => [op, { runs: s.runs, 'all correct': pct(s.right, s.runs), 'not matched (safe)': pct(s.missed, s.runs), 'wrongly matched': pct(s.wrongPair, s.runs) }])));
