// Prüft die Regeln vom Entrümpeln: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), P = require('../../../gemeinsam/polizei.js').POLICE_PLAN;
assert.strictEqual(P.walls.filter(w => w.side === 'S').reduce((n, w) => n + w.open.length, 0), 4, 'vorne müssen 4 Öffnungen sein');
L.LAYOUTS.forEach((o, l) => { assert(o.length === 4 && o.every(a => a.length) && o.flat().length === L.NB && o.flat().every(a => Math.abs(a) <= 30)); });
const items = [...Array(L.NB)].map((_, i) => ({ k: 'b', i })).concat([...Array(L.NW)].map((_, i) => ({ k: 'w', i })), [...Array(L.NC)].map((_, i) => ({ k: 'c', i }))), r = n => Math.floor(Math.random() * n);
assert.strictEqual(items.length, L.TOTAL);
for (let l = 0; l < 900; l++) {                                      // Zufallsspiel endet immer fertig, Speichern/Laden ändert nichts
  let s = L.start(l), g = 0;
  while (L.part(s) !== 'done') {
    assert(g++ < 20000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p);
    const i = r(L.NB), a = L.above(s, i).length, x = L.pry(s, i); if (x) assert.strictEqual(x, a ? 'drueber' : 'ok'); L.unscrew(s, r(L.NS)); const q = items[r(items.length)], b = r(3), y = L.put(s, q, b); if (y) assert.strictEqual(y, L.BINS[b] === L.kind(q) ? 'ok' : 'falsch');
  }
  assert.strictEqual(L.count(s), L.TOTAL);
}
let s = L.start(0); assert.strictEqual(L.pry(s, 0), 'drueber'); assert.strictEqual(L.pry(s, 1), 'ok'); assert.strictEqual(L.pry(s, 0), 'ok');
for (const z of [null, {}, { l: 'x', o: -1 }, { o: 127, b: 127, c: 63 }, { b: 127, w: 15, t: 15, c: 63 }]) assert(L.part(L.restore(z)) !== 'done');
console.log('Entrümpeln: alles in Ordnung');
