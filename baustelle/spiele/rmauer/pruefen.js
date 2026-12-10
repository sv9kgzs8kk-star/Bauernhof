// Prüft die Regeln: jedes Muster lässt sich mit zufälligen Fehlern immer zu Ende bauen, Hinweis nach 2 Fehlern, Speichern/Laden ändert nichts
const L = require('./logik.js');
let runs = 0;
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let p = 0; p < L.PATTERNS.length; p++) for (let n = 0; n < 500; n++) {
  let s = L.start(p), steps = 0;
  ok(L.count(s)[0] === 0, 'Start nicht leer');
  for (let c = 0; c < L.GIVEN; c++) ok(L.want(s, L.BAND, c) === L.pat(s)[c % L.pat(s).length], 'Vorgabe passt nicht zum Muster');
  while (!L.done(s)) {
    ok(++steps < 500, 'Sackgasse');
    const t = L.targets(s); ok(t.length > 0, 'nichts dran');
    if (t[0].r === L.BAND) ok(t.length === 1, 'Musterreihe: mehr als ein Platz dran');
    const k = t[Math.floor(Math.random() * t.length)], right = L.want(s, k.r, k.c);
    if (Math.random() < .3) {
      const bad = ['R', 'Y', 'W'].filter(x => x !== right)[Math.floor(Math.random() * 2)];
      const f = s.fails; ok(L.drop(s, bad, k.c) === 'wrong' && s.fails === f + 1, 'falsche Farbe angenommen');
      if (s.fails >= 2) ok(L.hint(s), 'kein Hinweis nach 2 Fehlern');
    } else ok(L.drop(s, right, k.c) === 'ok' && s.fails === 0, 'richtige Farbe abgelehnt');
    const s2 = L.restore(JSON.parse(JSON.stringify(L.pack(s))));
    ok(JSON.stringify(L.pack(s2)) === JSON.stringify(L.pack(s)), 'Speichern/Laden');
    ok(L.row(s2) === L.row(s), 'Reihe nach Laden');
  }
  const [d, all] = L.count(s); ok(d === all, 'Zähler');
  ok(L.drop(s, 'W') === 'no', 'nach dem Ende');
  runs++;
}
const [, all] = L.count(L.start(0));
console.log('Alles OK (' + runs + ' Runden, ' + L.PATTERNS.length + ' Muster, ' + all + ' Steine zu setzen)');
