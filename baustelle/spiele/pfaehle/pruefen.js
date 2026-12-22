// Prüft: Zufallsspiel endet immer fertig, Hinweis ist immer erlaubt, zu fest ändert nichts, Speichern/Laden, höchstens 9 Schläge mit Hinweis.
const L = require('./logik.js');
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const info = [];
L.SETS.forEach((set, l) => {
  ok(set.length === L.N && set[0] <= L.MAXH && set.every(r => r >= 1 && r < L.LEN), 'Satz ' + l);
  for (let g = 0; g < 1000; g++) {
    let s = L.start(l), n = 0;
    while (L.part(s) === 'ramm') {
      ok(++n < 1000, 'kommt nicht ans Ende');
      const h = L.hint(s), good = g === 0 || Math.random() < .4, k = good ? h : 1 + Math.floor(Math.random() * L.MAXH), before = JSON.stringify([s.i, s.r]), r = L.strike(s, k);
      ok(!good || r === 'ok' || r === 'fertig', 'Hinweis'); if (r === 'tief') ok(JSON.stringify([s.i, s.r]) === before, 'zu fest ändert den Stand');
      ok(JSON.stringify(L.restore(JSON.parse(JSON.stringify(L.pack(s))))) === JSON.stringify(s), 'Speichern/Laden');
    }
    if (g === 0) { info.push(n); ok(n <= 9, 'zu viele Schläge: ' + n); }
    ok(L.part(s) === 'platte' && L.lay(s) && L.part(s) === 'done', 'Platte');
  }
});
for (const z of [null, 3, {}, { l: -4, i: 99, r: 9, p: 1 }, { l: 1, i: 2, r: 50 }]) ok(L.part(L.restore(z)), 'kaputter Stand');
console.log('Alles OK (Schläge mit Hinweis je Satz: ' + info.join(', ') + ')');
