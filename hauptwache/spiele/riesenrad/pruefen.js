// Prüft die Regeln des Riesenrad-Einsatzes: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), rnd = n => Math.floor(Math.random() * n);
const seg = (x, y, [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
L.CROWDS.forEach((C, i) => { assert.strictEqual(L.tape(L.GUIDE, C).k, 'ok', 'Hilfslinie falsch bei ' + i); const m = Math.min(...C.map(([x, y]) => Math.min(...L.GUIDE.map((p, k) => seg(x, y, p, L.GUIDE[(k + 1) % L.GUIDE.length]))))); assert(m >= 5, 'Zuschauer zu nah an der Hilfslinie: ' + i + ' ' + m);
  assert(C.every(([x, y]) => y > 108 && y < 176 && x > 2 && x < 262)); assert.strictEqual(L.tape([[4, 100], [262, 100], [262, 176], [4, 176]], C).k, 'drin', 'einfaches Viereck darf nicht reichen'); });
assert.strictEqual(L.tape([[115, 105], [225, 105], [225, 135], [115, 135]], L.CROWDS[0]).k, 'leiter'); assert.strictEqual(L.tape([[16, 125], [122, 125], [122, 163], [16, 163]], L.CROWDS[0]).k, 'rad');
let trips = 0; for (let g = 0; g < 500; g++) {
  const s = L.start(g); assert.strictEqual(L.up(s), 6); assert(!s.gond[1].length && !s.gond[2].length); assert(s.gond.every(q => q.length <= L.CAP)); assert.strictEqual(new Set(s.pat.map(p => p.need)).size, 3);
  for (const k of [0, 1, 2]) { s.ph = k; for (const v of [0, 2, 4]) assert.strictEqual(L.turn(s, v) === 'ok', L.ORDER[k] === v); }
  let n = 0; while (!L.saved(s)) { assert(n++ < 500); if (rnd(4) === 0) L.land(s); else { const h = L.nextG(s); if (rnd(2) && h >= 0) assert.strictEqual(L.board(s, h), 'ok'); else L.board(s, rnd(8)); if (L.nextG(s) < 0 && !L.saved(s)) assert(s.korb.length, 'Sackgasse'); } assert(s.korb.length <= L.CAP); assert.strictEqual(L.up(s) + s.korb.length + s.unten.length, 6); }
  assert.strictEqual(new Set(s.unten).size, 6); n = 0; while (!L.healed(s)) { assert(n++ < 500); L.give(s, rnd(3), L.NEEDS[rnd(4)]); }
  const b = L.start(g); while (!L.saved(b)) { const h = L.nextG(b); if (h >= 0) L.board(b, h); else L.land(b); } trips = Math.max(trips, b.trips);
}
assert(trips <= 3); console.log('Riesenrad: alles in Ordnung, höchstens', trips, 'Fahrten nach oben mit Hinweis');
