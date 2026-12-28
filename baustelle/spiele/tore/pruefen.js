// Prüft die Regeln der Rolltore: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), fs = require('fs'), path = require('path');
const plan = fs.readFileSync(path.join(__dirname, '../../../gemeinsam/zentrale.js'), 'utf8').match(/gates: \[(.*?)\]/)[1]; assert.deepStrictEqual([...plan.matchAll(/k: '(\w+)'/g)].map(m => m[1]), L.CARS, 'HQ_PLAN.gates passt nicht');
const five = JSON.stringify([0, 1, 2, 3, 4]), srt = a => JSON.stringify(a.slice().sort());
L.SETS.forEach(t => { assert(srt(t.order) === five && srt(t.wire) === five && srt(t.rounds.flat()) === five && JSON.stringify(t.order) !== five); t.rounds.forEach((r, k) => { assert(r.length === k + 2); r.forEach(b => assert(t.wire[b] !== b && r.includes(t.wire[b]))); }); });   // am Anfang stimmt kein Kabel, getauscht wird nur innerhalb der Runde
for (let l = 0; l < 900; l++) {                                      // Zufallsspiel endet fertig, Speichern/Laden ändert nichts
  let s = L.start(l), g = 0; const r = n => Math.floor(Math.random() * n);
  while (L.part(s) !== 'done') { assert(g++ < 20000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p); L.hang(s, r(5)); r(2) ? L.press(s, r(5)) : L.plug(s, r(5), r(5)); L.alarm(s); assert(srt(s.w) === five); }
}
for (const z of [null, {}, { l: 'x', i: 9, m: 5 }, { h: 31, w: [1, 1, 1], ok: 31, a: 1 }]) assert(L.part(L.restore(z)) !== 'done');
console.log('Rolltore: alles in Ordnung');
