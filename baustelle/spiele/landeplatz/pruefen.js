// Prüft die Regeln der Landeplätze: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
L.PADS.forEach((P, p) => { for (let i = 0; i < P.n; i++) for (let k = 0; k < P.n; k++) { const e = i === k || Math.abs(i - k) === P.n / 2; assert.strictEqual(L.same(p, i, k), e, [p, i, k, L.SAME[p][i][k]].join()); if (!e) assert(L.SAME[p][i][k] > .06, 'zu ähnlich: ' + [p, i, k, L.SAME[p][i][k].toFixed(3)]); } });
for (let seed = 0; seed < 800; seed++) {
  for (const p of [0, 1]) { const d = L.deal(seed, p), n = L.PADS[p].n; assert.deepStrictEqual(d.o.slice().sort(), [...Array(n).keys()]); assert(d.t.filter(t => t % (n / 2)).length === n / 2); }
  let s = L.start(seed), g = 0;
  while (L.part(s) !== 'done') {
    assert(g++ < 50000); const j = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(j)); assert.strictEqual(JSON.stringify(L.pack(s)), j);
    if (s.r < 2) { if (L.next(s)) continue; const n = L.PADS[s.r].n, i = Math.floor(Math.random() * n); if (s.b[i] < 0) { const h = L.help(s, i); assert(h && h.t < n / 2 + (s.b.some(k => k >= 0) ? n : 0), 'Hilfe'); const c = L.restore(L.pack(s)); for (let q = 0; q < h.t; q++) L.turn(c, i); assert.strictEqual(L.put(c, i, h.k), 'ok'); } Math.random() < .4 ? L.turn(s, i) : L.put(s, i, Math.floor(Math.random() * n)); }
    else { const w = L.wind(s, false), v = L.wind(s, true); assert(s.h ? w[0] !== v[0] || w[1] !== v[1] : !w[0] && !w[1]); assert(!L.land(s, 1 - L.heli(s))); assert(L.land(s, L.heli(s))); }
  }
}
for (const z of [null, {}, { seed: 'x', r: 9, h: 9 }, { seed: 3, r: 1, b: [9, 9, 9], t: 'x' }]) assert(L.part(L.restore(z)));
console.log('Landeplätze: alles in Ordnung');
