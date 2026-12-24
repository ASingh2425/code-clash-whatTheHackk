// Compares two screens and works out what an update changed.
//
// A "screen" is a flat list of nodes, the same information Android's
// accessibility tree gives: { id, role, label, icon, region, x, y }.
// x and y are the centre of the node, from 0 to 1. There is no stable id
// across versions, so nodes are matched by how alike they are.

export const MATCH_THRESHOLD = 0.5;
const NEAR = 0.1; // "same spot under the thumb"

const norm = (s) => (s || '').toLowerCase().trim().replace(/\s+/g, ' ');
export const habitKey = (n) => `${norm(n.label)}|${n.icon || ''}`;

// 0..1 similarity from shared letter pairs (Dice coefficient).
export function labelSimilarity(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const pairs = (s) => {
    const out = [];
    for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
    return out;
  };
  const pa = pairs(a), pb = pairs(b);
  const total = pa.length + pb.length;
  if (!total) return 0;
  let hits = 0;
  for (const p of pa) {
    const at = pb.indexOf(p);
    if (at >= 0) { hits++; pb.splice(at, 1); }
  }
  return (2 * hits) / total;
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function similarity(a, b) {
  const place = a.region === b.region ? Math.max(0, 1 - distance(a, b) * 2) : 0;
  return (
    0.5 * labelSimilarity(a.label, b.label) +
    0.25 * (a.icon && a.icon === b.icon ? 1 : 0) +
    0.2 * place +
    0.05 * (a.role === b.role ? 1 : 0)
  );
}

// Pair old nodes with new ones, best match first.
export function matchNodes(before, after) {
  const scored = [];
  for (const a of before) for (const b of after) {
    const score = similarity(a, b);
    if (score >= MATCH_THRESHOLD) scored.push({ a, b, score });
  }
  scored.sort((p, q) => q.score - p.score);
  const usedA = new Set(), usedB = new Set(), pairs = [];
  for (const p of scored) {
    if (usedA.has(p.a.id) || usedB.has(p.b.id)) continue;
    usedA.add(p.a.id); usedB.add(p.b.id); pairs.push(p);
  }
  return {
    pairs,
    gone: before.filter((n) => !usedA.has(n.id)),
    added: after.filter((n) => !usedB.has(n.id)),
  };
}

// A new neighbour nudges everything along a little. That is not a move.
// It counts as moved if it changed bar, jumped far, or swapped order.
function movedIds(pairs) {
  const moved = new Set();
  for (const p of pairs) {
    if (p.a.region !== p.b.region || distance(p.a, p.b) > 0.3) moved.add(p.b.id);
  }
  for (const p of pairs) for (const q of pairs) {
    if (p === q || moved.has(p.b.id) || moved.has(q.b.id)) continue;
    if (p.a.region !== q.a.region) continue;
    if ((p.a.x - q.a.x) * (p.b.x - q.b.x) < 0) moved.add(p.b.id);
  }
  return moved;
}

export function diffScreens(before, after) {
  const buttons = (s) => s.filter((n) => n.role === 'button');
  const { pairs, gone, added } = matchNodes(buttons(before), buttons(after));
  const moved = movedIds(pairs);
  const changes = [];
  for (const { a, b, score } of pairs) {
    const renamed = norm(a.label) !== norm(b.label);
    const redrawn = a.icon !== b.icon;
    if (moved.has(b.id)) changes.push({ kind: 'moved', from: a, to: b, renamed, score });
    else if (renamed || redrawn) changes.push({ kind: 'renamed', from: a, to: b, renamed, score });
  }
  for (const a of gone) changes.push({ kind: 'gone', from: a, to: null });
  for (const b of added) changes.push({ kind: 'new', from: null, to: b });

  // Trap: a new button now sits where an old one used to be. The thumb goes
  // there out of habit, so this is the change most likely to cause a mistake.
  for (const c of changes) {
    if (c.kind !== 'new') continue;
    const old = buttons(before)
      .filter((n) => distance(n, c.to) < NEAR)
      .filter((n) => {
        const now = pairs.find((p) => p.a.id === n.id);
        return !now || distance(now.b, c.to) > 0.03;
      })
      .sort((p, q) => distance(p, c.to) - distance(q, c.to))[0];
    if (old) c.trapFor = old;
  }
  return { changes, pairs };
}

// Say only what matters to this person. habits: { habitKey: number of uses }
export function rankForPerson(changes, habits, max = 3) {
  const uses = (n) => (n ? habits[habitKey(n)] || 0 : 0);
  return changes
    .map((c) => {
      let score = 0;
      if (c.kind === 'new') score = c.trapFor && uses(c.trapFor) ? 100 + uses(c.trapFor) : 5;
      else if (uses(c.from)) score = { gone: 60, moved: 50, renamed: 20 }[c.kind] + uses(c.from);
      return { ...c, uses: uses(c.from), score };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

// Carry habits over to the new version, so "Photo" and its new name are one habit.
export function carryHabits(habits, pairs) {
  const next = { ...habits };
  for (const { a, b } of pairs) {
    const ka = habitKey(a), kb = habitKey(b);
    if (ka !== kb && next[ka]) { next[kb] = (next[kb] || 0) + next[ka]; delete next[ka]; }
  }
  return next;
}

// What did a tap do? Compares the screen just before and just after it.
export function whatHappened(before, after) {
  const key = (n) => `${n.role}|${norm(n.label)}`;
  const old = new Set(before.map(key));
  const fresh = after.filter((n) => !old.has(key(n)));
  const mine = (s) => s.filter((n) => n.role === 'own-message').length;
  return {
    texts: fresh.filter((n) => n.role === 'status').map((n) => n.label),
    buttons: fresh.filter((n) => n.role === 'button'),
    messagesSent: Math.max(0, mine(after) - mine(before)),
  };
}
