/* Prüft die Variante Autozug (nur zum Entwickeln): node zpruefen.js
   3000 Seeds: 4 Lkw × 3 Autos (je 4 × A, B, C, jeder Lkw ≥ 2 Buchstaben), 2 Züge × 6 Plätze (je 2 × A, B, C); Plätze und Autos passen eindeutig zusammen.
   9000 Zufallsverläufe mit falschen Reihen: falsch ändert nie etwas, Reihen nie negativ, der gewünschte Buchstabe steht immer in einer Reihe (keine Sackgasse), Speichern/Laden unterwegs. */
const L = require('./zlogik.js');
let ok = true; const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
const key = s => [s.t, s.u, s.w, s.k].join('/');
for (let seed = 1; seed <= 3000; seed++) {
  const { trucks, trains, cars } = L.setup(seed);
  check(trucks.length === 4 && trucks.every(t => t.length === 3 && new Set(t).size >= 2), 'Lkw ' + seed);
  check(L.LET.every(l => cars.filter(c => c === l).length === 4), 'Autos verteilt ' + seed);
  check(trains.length === 2 && trains.every(t => L.LET.every(l => t.filter(x => x === l).length === 2)), 'Züge ' + seed);
  const used = new Set(); for (let w = 0; w < 2; w++) for (let k = 0; k < 6; k++) { const i = L.carOnSlot(seed, w, k); check(cars[i] === trains[w][k] && !used.has(i), 'Platz/Auto ' + seed); used.add(i); }
  for (let run = 0; run < 3; run++) {
    let s = L.start(seed), r = (seed * 37 + run * 11) % 991, steps = 0;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    while (!L.done(s) && steps++ < 500) {
      const l = L.LET[Math.floor(rnd() * 3)];
      if (L.unloading(s)) { const res = L.park(s, l); if (res.why) check(key(res.next) === key(s), 'falsche Reihe ändert etwas'); else check(l === cars[L.parked(s)], 'falsch geparkt'); s = res.next; if (L.truckEmpty(s)) s = L.truckGone(s); }
      else { check(L.inRow(s, L.want(s)) > 0, 'Sackgasse ' + seed); const res = L.load(s, l); if (res.why) check(key(res.next) === key(s), 'falsches Auto ändert etwas'); s = res.next; if (L.trainFull(s)) s = L.trainGone(s); }
      for (const x of L.LET) check(L.inRow(s, x) >= 0 && L.inRow(s, x) <= 4, 'Reihe außerhalb 0..4');
      const b = L.restore(JSON.parse(JSON.stringify(L.save(s)))); if (!L.done(s)) check(b && key(b) === key(s), 'Speichern/Laden ' + key(s));
    }
    check(L.done(s), 'nicht fertig ' + seed);
  }
}
for (const bad of [null, {}, { v: 'a', seed: 3 }, { v: 'z', seed: 0 }, { v: 'z', seed: 5, t: 5 }, { v: 'z', seed: 5, t: 2, w: 1 }, { v: 'z', seed: 5, t: 4, k: 7 }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
console.log((ok ? 'OK: ' : 'FEHLER: ') + '3000 Seeds, 9000 Zufallsverläufe, nie Sackgasse, falsch ändert nichts, Platz ↔ Auto eindeutig, Speichern/Laden');
process.exit(ok ? 0 : 1);
