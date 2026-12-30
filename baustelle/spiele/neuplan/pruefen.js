// Prüft Grundriss und Regeln: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), fs = require('fs'), path = require('path'), { WORKSHOP_PLAN: P } = require('../../../gemeinsam/autowerkstatt.js'), alt = require('../rmauer/logik.js');
// Vorderwand vorher = Wand, die Adrian gemauert hat; nachher kommen genau 5 Steine und 2 hohe Fenster heraus
let raus = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { assert.strictEqual(P.hole(r, c), alt.hole(r, c), 'Vorderwand passt nicht: ' + r + ',' + c); if (!alt.hole(r, c) && P.hole(r, c, true)) raus++; } assert.strictEqual(raus, 5);
P.gates.forEach(([a, b], i) => { for (let c = a; c <= b; c++) assert.strictEqual(P.hole(0, c, true), 'gate'); assert(P.bays[i].x > a && P.bays[i].x < b + 1); });
for (const R of [P.alt, P.rooms]) { let f = 0; R.forEach((q, i) => { f += q.w * q.h; R.slice(i + 1).forEach(o => assert(q.x + q.w <= o.x || o.x + o.w <= q.x || q.y + q.h <= o.y || o.y + o.h <= q.y, 'Räume überlappen')); }); assert.strictEqual(f, 120, 'Räume füllen das Haus nicht'); }
assert.strictEqual(L.count(L.ALL), 6); assert.strictEqual(L.N, 10);
let ways = 0; (function go(s) { if (L.phase(s) !== 'falten') { ways++; return; } const free = L.WL.map((_, i) => i).filter(i => L.WL[i].weg && !L.bit(s.z, i) && L.blocker(s, i) === undefined); assert(free.length, 'Sackgasse'); free.forEach(i => { const t = { ...s }; assert.strictEqual(L.fold(t, i), 'ok'); go(t); }); })({ ...L.start(), o: 1, m: L.ALL });
let bad = 0; for (let n = 0; n < 400; n++) { let s = L.start(), k = 0; while (L.phase(s) !== 'fertig') { assert(k++ < 3000); const b = L.pack(s); s = L.restore(JSON.parse(JSON.stringify(b))); assert.deepStrictEqual(L.pack(s), b); const p = L.phase(s), i = Math.floor(Math.random() * L.N);
  if (p === 'folie') L.lay(s); else if (p === 'karren') L.clear(s); else if (p === 'stuetze') L.post(s); else { const h = L.next(s); assert(h >= 0); const e = p === 'kreuz' ? L.mark(s, i) : L.fold(s, i); if (e === 'bleibt' || e === 'haengt') bad++; } } }
assert.strictEqual(L.phase(L.restore(null)), 'folie'); assert.strictEqual(L.phase(L.restore({ o: 1, m: 1023, z: 2 })), 'falten'); assert.strictEqual(L.restore({ o: 1, m: 1023, z: 2 }).z, 0);
console.log('Neuer Plan: alles gut (' + ways + ' mögliche Reihenfolgen, ' + bad + ' falsche Versuche, nie eine Sackgasse)');
