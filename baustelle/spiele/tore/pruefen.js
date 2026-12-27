// Prüft die Regeln der Rolltore: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), fs = require('fs'), path = require('path');
assert.deepStrictEqual(L.CARS.map(c => c.h).sort(), [2, 3, 4, 5, 6]);
const plan = fs.readFileSync(path.join(__dirname, '../../../gemeinsam/zentrale.js'), 'utf8'); L.CARS.forEach(c => assert(plan.includes(`{ k: '${c.k}', h: ${c.h} }`), 'HQ_PLAN.gates passt nicht: ' + c.k));
for (const o of L.ORDERS) { assert.deepStrictEqual(o.slice().sort(), [0, 1, 2, 3, 4]); assert(o.some((c, i) => i && L.CARS[c].h < L.CARS[o[i - 1]].h)); }
for (let l = 0; l < 400; l++) {                                      // Zufallsspiel endet fertig, das richtige Tor ist immer noch da, Speichern/Laden ändert nichts
  let s = L.start(l), g = 0;
  while (L.part(s) !== 'done') {
    assert(g++ < 3000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p);
    if (L.part(s) === 'rolle') assert(L.free(s).includes(L.need(s))); const r = Math.random(); if (r < .3) L.measure(s); else if (r < .7) L.hang(s, 2 + Math.floor(Math.random() * 5)); else L.pull(s);
  }
}
for (const z of [null, {}, { l: 'x', i: 9, m: 5 }, { i: 2, m: 1, d: 1, p: 99 }]) assert(L.part(L.restore(z)));
console.log('Rolltore: alles in Ordnung');
