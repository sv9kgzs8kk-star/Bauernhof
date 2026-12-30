// Prüft die Regeln vom Krankenhaus-Betrieb: node krankenhaus/pruefen.js
const L = require('./logik.js'), assert = require('assert'), J = JSON.stringify, r = n => Math.floor(Math.random() * n), K = require('../gemeinsam/krankenhaus.js'), P = require('../gemeinsam/polizei.js').POLICE_PLAN;
for (const [f, rooms] of K.CLINIC_ROOMS.entries()) {                                    // Räume decken jede Etage genau einmal ab (L-Form wie außen), oben passen die Wände zu den Zimmern
  const n = {}; for (const q of rooms) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const k = x + ',' + y; assert(!n[k], 'doppelt ' + f + ' ' + k); n[k] = 1; }
  for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) assert.strictEqual(!!n[x + ',' + y], !(x < P.park.w && y >= P.park.y), 'Etage ' + f + ' Feld ' + x + ',' + y);
}
assert.deepStrictEqual(K.CLINIC_ROOMS[1].filter(q => q.y === 3).map(q => [q.x, q.w]), K.CLINIC_OG.filter(q => q.x >= 3).map(q => [q.x, q.n]), 'Zimmer vorne oben passen nicht zur Fassade');
const seen = {}; let homes = 0, kinds = {};
for (let l = 0; l < 60; l++) {
  let s = L.start(), lastK = '';
  for (let n = 0; n < 400; n++) {
    const p = J(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(J(L.pack(s)), p, 'Speichern/Laden');
    if (!r(3)) L.arrive(s); const t = L.next(s); if (t) { kinds[t.k] = 1; if (t.i) seen[t.i] = 1; if (t.at !== undefined) assert(s.p[t.at]); if (t.k === 'fuehr') assert(t.at >= L.BEDS); if (t.k !== 'bring') assert(t.k !== lastK, 'zweimal dieselbe Aufgabe'); lastK = t.k; assert(t.k === 'wisch' || t.k === 'anruf' || t.i); }
    assert(s.t.length <= L.MAX && s.t.length > 0, 'keine Aufgabe'); assert.strictEqual(new Set(s.t.filter(q => q.at !== undefined).map(q => q.at)).size, s.t.filter(q => q.at !== undefined).length); assert(s.p.some(q => !q));
    const q = s.t[r(s.t.length)], d = s.d; if (q.k === 'bring') { const w = L.give(s, q.at, L.ITEMS.find(i => i !== q.i)); assert(w.r === 'falsch' && s.d === d); const o = L.give(s, q.at, q.i); assert.strictEqual(o.r, 'ok'); if (o.home >= 0) { homes++; assert(!s.p[o.home] || s.p[o.home].l !== s.g); } } else assert(L.finish(s, q)); assert.strictEqual(s.d, d + 1);
  }
}
assert(homes > 100 && Object.keys(kinds).length === 4 && Object.keys(seen).length === L.ITEMS.length + L.ROOMS.length);
for (const z of [null, {}, { p: [1] }, { p: [0, 0, 0, 0, 0, 0], t: [{ k: 'bring', at: 1, i: 'x' }] }, { p: [{ l: 1, n: 9 }, { l: 1, n: 1 }, 0, 0, 0, 0], t: [7, { k: 'fuehr', at: 0, i: 'xray' }] }]) { const s = L.restore(z); assert(s.p.some(Boolean) && L.next(s)); }
console.log('Krankenhaus-Betrieb: alles in Ordnung');
