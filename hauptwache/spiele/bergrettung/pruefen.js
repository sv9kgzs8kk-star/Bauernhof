// Prüft die Regeln der Bergrettung: node pruefen.js
const L = require('./logik.js'), assert = require('assert'); let longest = 0;
for (let g = 0; g < 2000; g++) {
  const s = L.start(), P = s.places; assert.strictEqual(P.length, L.N); P.forEach((p, i) => P.forEach((q, j) => assert(i === j || !L.same(p, q), 'zwei gleiche Stellen')));
  const t = P[s.t], d = p => (p.hut !== t.hut) + (p.trees !== t.trees) + (p.water !== t.water); assert.deepStrictEqual(P.map(d).sort(), [0, 1, 1, 1, 2, 2]);
  P.forEach((p, i) => { const a = L.find(s, i); assert.strictEqual(a === 'ok', i === s.t); if (a !== 'ok') assert(p[a] !== t[a]); });
  s.items.forEach((o, i) => assert.strictEqual(L.pack(s, i), o.light ? 'ok' : 'schwer')); assert(L.packed(s));
}
for (const len of [16, 40, 80, 120]) for (const a0 of [.7, -.7, .3]) { const o = { a: a0, w: 0 }; let t = 0; while (!L.calm(o, len)) { L.swing(o, 1 / 60, 0, len); t += 1 / 60; assert(t < 10, 'Seil beruhigt sich nicht'); } for (let k = 0; k < 600; k++) { L.swing(o, 1 / 60, 0, len); assert(L.amp(o, len) < L.CALM * 1.3); } longest = Math.max(longest, t); }
console.log('Bergrettung: alles in Ordnung, das Seil hängt spätestens nach', longest.toFixed(1), 's ruhig');
