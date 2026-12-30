// Prüft die Regeln vom Aufstocken: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), { CLINIC_OG } = require('../../../gemeinsam/krankenhaus.js'), P = require('../../../gemeinsam/polizei.js').POLICE_PLAN;
assert.deepStrictEqual(CLINIC_OG.map(q => ({ n: q.n, win: q.win })), L.ROOMS, 'CLINIC_OG passt nicht');
CLINIC_OG.reduce((x, q) => { assert.strictEqual(q.x, x); return x + q.n; }, 0); assert.strictEqual(CLINIC_OG.reduce((n, q) => n + q.n, 0), P.W); assert(CLINIC_OG.some(q => q.x === P.park.w), 'Fuge an der Hausecke');
assert.strictEqual(new Set(L.ROOMS.map(q => q.n + q.win)).size, L.N); L.ORDERS.forEach(o => assert.strictEqual(o.slice().sort().join(''), '01234'));
const r = n => Math.floor(Math.random() * n);
for (const q of [0, 1]) { const s = L.start(0); s.q = q; let g = 0; while (L.part(s) === 'heben') { assert.strictEqual(L.pump(s, L.next(s)), 'ok', 'Hinweis ungültig'); assert(Math.abs(s.l - s.r) <= 2 && g++ < 20); } }   // die tiefere Seite geht immer
for (let l = 0; l < 900; l++) {
  let s = L.start(l), g = 0; s.q = r(2);
  while (L.part(s) !== 'done') { assert(g++ < 20000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p); if (L.part(s) === 'heben') assert(L.pump(Object.assign({}, s), L.next(s)) === 'ok'); L.pump(s, r(2)); L.put(s, r(5), r(5)); L.lower(s); assert(Math.abs(s.l - s.r) <= 2); }
  assert.strictEqual(L.count(s), L.TOTAL);
}
for (const z of [null, {}, { o: 'x', l: 9 }, { l: 6, r: 1, m: 31, d: 1 }, { l: 6, r: 6, m: 7, d: 1 }]) assert(L.part(L.restore(z)) !== 'done');
console.log('Aufstocken: alles in Ordnung');
