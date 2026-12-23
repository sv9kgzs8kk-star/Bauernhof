// Prüft die Regeln von „Blitzer“: Zahlen 1–9, je Durchgang 2 zu schnell und 2 gut, genau ein kleineres Schild, das schnellste Auto ist eindeutig, falsch ändert nichts.
const L = require('./logik.js'), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const lims = new Set();
for (let g = 0; g < 20000; g++) {
  let lim = L.first(); ok(lim >= 4 && lim <= 6, 'erstes Schild');
  for (let r = 0; r < 3; r++) {
    if (r === 1) { const c = L.signs(lim); ok(new Set(c).size === 3 && c.every(n => n >= 2 && n <= 9) && c.filter(n => n < lim).length === 1 && !c.includes(lim), 'Schilder ' + c); lim = Math.min(...c); lims.add(lim); }
    const s = L.round(r, lim); ok(s.cars.every(n => n >= 1 && n <= 9), 'Zahl ' + s.cars);
    if (r === 2) { ok(new Set(s.cars).size === 3 && s.cars.every(n => n > lim), 'drei Raser'); const t = L.top(s); ok(s.cars.every((n, i) => i === t || n < s.cars[t]), 'schnellstes'); ok(!L.fastest(s, (t + 1) % 3) && !L.done(s) && s.f === 1, 'falsch'); ok(L.fastest(s, t) && L.done(s), 'richtig'); continue; }
    ok(s.cars.length === L.N && s.cars.filter(n => n > lim).length === 2 && new Set(s.cars).size === 4, 'Fotos ' + s.cars); ok(s.cars.filter(n => n === lim).length === r, 'gleich'); ok(s.cars[0] !== lim, 'gleich zuerst');
    while (!L.done(s)) { const i = s.i, n = s.cars[i], fast = n > lim; ok(L.sort(s, !fast) === (fast ? 'zuviel' : n === lim ? 'gleich' : 'wenig') && s.i === i && s.f === 1, 'falsch'); ok(L.sort(s, fast) === 'ok' && s.i === i + 1 && s.f === 0, 'richtig'); }
  }
}
console.log('Alles OK, kleinere Schilder:', [...lims].sort().join(' '));
