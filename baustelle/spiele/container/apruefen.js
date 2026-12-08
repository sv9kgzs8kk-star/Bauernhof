/* Prüft die Variante Autos (nur zum Entwickeln): node apruefen.js
   3000 Seeds: 2 Züge mit je 6 Autos (je 2 × A, B, C); jeder Lkw hat 2–3 verschiedene Buchstaben; Lkw brauchen zusammen genau die 12 Autos.
   9000 Zufallsverläufe mit falschen Reihen und falschen Autos: falsch ändert nie etwas, Reihen nie negativ, immer fertig (keine Sackgasse), Speichern/Laden unterwegs. */
const L = require('./alogik.js');
let ok = true; const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
const key = s => [s.u, s.t, s.f].join('/');
let two = 0, three = 0;
for (let seed = 1; seed <= 3000; seed++) {
  const { cars, trucks } = L.setup(seed);
  check(cars.length === 12 && [0, 6].every(k => L.LET.every(l => cars.slice(k, k + 6).filter(c => c === l).length === 2)), 'Autos falsch verteilt ' + seed);
  for (const tr of trucks) check(tr.length >= 2 && new Set(tr).size === tr.length, 'Lkw mit doppeltem Buchstaben ' + seed);
  check(L.LET.every(l => trucks.flat().filter(x => x === l).length === 4), 'Lkw brauchen nicht genau die Autos ' + seed);
  trucks.length === 4 ? three++ : two++; check(trucks.length === 4 || trucks.length === 5, 'Lkw-Zahl ' + seed);
  for (let run = 0; run < 3; run++) {
    let s = L.start(seed), r = (seed * 31 + run * 7) % 997, steps = 0;
    const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    while (!L.done(s) && steps++ < 400) {
      const l = L.LET[Math.floor(rnd() * 3)];
      if (L.unloading(s)) { const res = L.park(s, l); if (res.why) check(key(res.next) === key(s), 'falsche Reihe ändert etwas'); else check(l === L.setup(seed).cars[s.u], 'falsche Reihe geparkt'); s = res.next; }
      else { const res = L.load(s, l); if (res.why) check(key(res.next) === key(s), 'falsches Auto ändert etwas'); s = res.next; if (L.truckFull(s)) s = L.truckGone(s); }
      for (const x of L.LET) check(L.inRow(s, x) >= 0 && L.inRow(s, x) <= 4, 'Reihe außerhalb 0..4');
      if (!L.done(s) && !L.unloading(s)) check(L.needs(s).some(x => L.inRow(s, x) > 0), 'Sackgasse: Lkw braucht nichts, was in den Reihen steht');
      const b = L.restore(JSON.parse(JSON.stringify(L.save(s)))); if (!L.done(s)) check(b && key(b) === key(s), 'Speichern/Laden ' + key(s));
    }
    check(L.done(s), 'nicht fertig geworden ' + seed);
  }
}
for (const bad of [null, {}, { v: 'w', seed: 3 }, { v: 'a', seed: 0 }, { v: 'a', seed: 5, u: 13 }, { v: 'a', seed: 5, u: 9, t: 1 }, { v: 'a', seed: 5, u: 3, t: 1 }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
console.log((ok ? 'OK: ' : 'FEHLER: ') + `3000 Seeds (${three} × 4 Lkw mit A/B/C, ${two} × 2 Lkw mit A/B/C + 3 mit 2 Buchstaben), 9000 Zufallsverläufe, nie Sackgasse, falsch ändert nichts, Speichern/Laden`);
process.exit(ok ? 0 : 1);
