// Prüft die Regeln beim Durchbruch: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), { WORKSHOP_PLAN: P } = require('../../../gemeinsam/autowerkstatt.js');
L.LOW.forEach(([r, c]) => assert(!P.hole(r, c) && P.hole(r, c, true) === 'gate')); assert(!P.hole(2, 6) && P.hole(2, 5) === 'win' && P.hole(2, 7) === 'win');
const act = (s, [a, i]) => a === 'cover' ? L.cover(s) : a === 'beam' ? L.beam(s) : L[a](s, i), copy = s => ({ ...s, t: s.t.slice(), f: 0 }), key = s => JSON.stringify({ ...L.pack(s), f: 0 });
const seen = new Map(), q = [L.start()]; while (q.length) { const s = q.pop(), k = key(s); if (seen.has(k)) continue; seen.set(k, s); assert(s.b || L.num(s, 1) <= 1, 'zwei Lücken ohne Stütze'); assert(L.num(s, 2) <= 2); assert.strictEqual(key(L.restore(JSON.parse(k))), k);
  for (const a of [0, 1, 2].flatMap(i => [['take', i], ['prop', i], ['unprop', i]]).concat([['beam', 0], ['cover', 0]], [0, 1, 2, 3].map(j => ['low', j]))) { const t = copy(s); if ([true, 'ok'].includes(act(t, a))) q.push(t); } }
for (const s0 of seen.values()) { const s = copy(s0); let n = 0; while (L.phase(s) !== 'fertig') { assert(n++ < 20, 'Hinweis führt nicht zum Ziel'); assert([true, 'ok'].includes(act(s, L.next(s))), 'Hinweis ungültig'); } }
const s = L.start(); L.take(s, 0); assert.strictEqual(L.take(s, 1), 'halt'); assert.strictEqual(L.beam(s), 'erst'); assert.strictEqual(L.low(s, 0), 'traeger'); assert.strictEqual(L.phase(L.restore(null)), 'oben'); assert.strictEqual(L.pack(L.restore({ t: '110' })).t, '000');
console.log('Durchbruch: alles gut (' + seen.size + ' Stände, von jedem führt der Hinweis zum Ziel)');
