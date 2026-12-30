// Prüft die Regeln vom Malern: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), K = require('../../../gemeinsam/krankenhaus.js'), P = require('../../../gemeinsam/polizei.js').POLICE_PLAN, r = n => Math.floor(Math.random() * n), J = JSON.stringify;
assert.strictEqual(K.CLINIC_COLS.length, L.COLORS, 'Farben passen nicht'); assert.strictEqual(P.walls.filter(w => w.side === 'S').flatMap(w => w.open).length, 4, 'Türen und Fenster vorne passen nicht zu den 4 Papieren');
{ const s = L.start(); assert.strictEqual(L.roll(s), 'zukleben'); assert(!L.hint(s)); L.roll(s); assert(L.hint(s)); assert(!L.mark(s, 'weiss', 0) && !L.pull(s) && !L.arrive(s) && !L.color(s, 1)); }
for (let l = 0; l < 500; l++) {                                                       // planlos alles antippen: endet immer fertig, Reihenfolge bleibt
  let s = L.start(), g = 0, last = 0;
  while (L.part(s) !== 'done') { assert(g++ < 20000); const p = J(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(J(L.pack(s)), p); L.roll(s); L.mark(s, L.PARTS[r(8)], r(7)); L.color(s, r(6)); L.pull(s); L.arrive(s); assert(L.count(s) >= last); last = L.count(s); }
  assert.strictEqual(L.count(s), L.TOTAL); assert(s.c >= 0);
}
for (const z of [null, {}, 7, { k: 3, w: 3, c: 1 }, { k: 15, w: 3, c: 9, t: 3, z: 63, x: 63, h: 3, a: 1 }, { k: 15, w: 3, c: 1, t: 3, z: 63, x: 63, h: 2, a: 1 }]) assert(L.part(L.restore(z)) !== 'done');
console.log('Malern: alles in Ordnung');
