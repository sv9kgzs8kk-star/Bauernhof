// Prüft die Regeln des Stahlgerüsts: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
L.LAYOUTS.forEach((y, l) => {
  assert.deepStrictEqual([...y.foot].sort(), [1, 2, 3, 4]); assert(y.ends.length === L.N && y.turned.length === L.N);
  for (let i = 0; i < L.N; i++) for (let j = 0; j < L.N; j++) for (const t of [false, true]) {   // jeder Träger passt nur an genau eine Stelle
    const s = L.start(l); s.c = 15; s.b = 63 & ~(1 << j); const r = L.beam(s, i, j, t);
    if (i !== j) assert(['lang', 'kurz', 'loch'].includes(r), `Dach ${l}: Träger ${i} passt auch auf ${j}`);
  }
  for (let i = 0; i < L.N; i++) { const s = L.start(l); s.c = 15; s.b = 63 & ~(1 << i); const [a, b] = y.ends[i]; if (y.turned[i]) assert(a !== b, 'verdreht, aber gleiche Enden'); assert(L.beam(s, i, i, true) === (a === b ? 'ok' : 'dreh')); }
});
for (let n = 0; n < 3000; n++) {                                   // Zufallsspiel endet immer fertig, Speichern/Laden ändert nichts
  let s = L.start(n), guard = 0;
  while (L.part(s) !== 'done') {
    assert(guard++ < 20000); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); const r = k => Math.floor(Math.random() * k), p = L.part(s);
    if (p === 'stuetze') { if (L.hint(s)) assert(L.column(s, L.next(s), L.next(s)) === 'ok'); else { const i = r(4); if (!(s.c >> i & 1)) L.column(s, i, r(4)); } }
    else if (p === 'traeger') { if (L.hint(s)) assert(L.beam(s, L.next(s), L.next(s), false) === 'ok'); else { const i = r(6); if (!(s.b >> i & 1)) L.beam(s, i, r(6), !!r(2)); } }
    else L.bolt(s, r(L.bolts(s, s.k)));
  }
}
for (const z of [null, {}, { l: 9, c: 99, b: 999, k: 77, e: 999 }, { l: -1, c: 15, b: 56, k: 4 }]) assert(L.part(L.restore(z)));
console.log('Stahlgerüst: alles in Ordnung');
