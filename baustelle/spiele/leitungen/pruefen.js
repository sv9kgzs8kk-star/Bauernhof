// Prüft die Regeln von Wasser und Strom: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), r = n => Math.floor(Math.random() * n), J = JSON.stringify;
for (let o = 0; o < 3; o++) for (let i = 0; i < 3; i++) {
  const q = L.lay(o, i), { rows, cols } = L.dims(o, i); assert(q.map.every(x => [...x].length === cols));
  const a = L.sol(o, i), w = L.flow({ o, i, g: a }); assert(!w.leak && w.wet.length === q.goals.length, 'Lösung undicht ' + o + i); a.forEach((m, k) => assert(!m || w.dist[k] >= 0, 'Rohr ohne Wasser ' + o + i + ' ' + k));
  for (const [y, x] of q.more || []) assert(!a[y * cols + x], 'Feld doppelt'); assert(q.src < rows);
  const n = a.filter((m, k) => m && !L.fixed(o, i, k)).length; assert(n >= [5, 7, 9][i] && n <= [7, 10, 14][i], 'zu viele Rohre ' + o + i + ': ' + n);
  for (let t = 0; t < 40; t++) { const s = L.start(o); s.i = i; Object.assign(s, L.restore({ o, i, g: '' })); assert(a.every((m, k) => !m || L.fixed(o, i, k) || s.g[k] !== m)); assert.strictEqual(L.test(s), 'tropft'); }
}
for (let l = 0; l < 300; l++) {                                                       // planlos drehen, testen, am Ende nur den Hinweisen folgen
  let s = L.start(l), g = 0;
  while (L.part(s) !== 'done') {
    assert(g++ < 5000); const p = J(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(J(L.pack(s)), p); if (L.part(s) === 'licht') { L.light(s); continue; }
    if (g % 200 < 60) { L.turn(s, r(s.g.length)); if (!r(6)) L.test(s); } else { const h = L.hint(s); if (h >= 0) assert.strictEqual(L.turn(s, h), 'ok'); else if (L.test(s) === 'ok') assert(L.next(s)); }
    if (L.part(s) === 'rohre' && L.wrong(s) < 0) assert.strictEqual(L.test(Object.assign({}, s)), 'ok');
  }
  assert.strictEqual(L.count(s), L.TOTAL);
}
for (const z of [null, {}, { o: 'x', i: 1, g: 'zz' }, { i: 2, g: '0000' }, { i: 9 }]) assert(L.part(L.restore(z)) !== 'done');
console.log('Wasser und Strom: alles in Ordnung');
