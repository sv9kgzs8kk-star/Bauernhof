/* Prüft die Gleisbett-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Probiert jede Kipper-Reihenfolge je Loch durch und prüft: jedes Loch lösbar, Tipp führt immer ans Ziel,
   Zwischenstände lassen sich speichern und laden. */
const L = require('./logik.js');
let ok = true;
const check = (c, text) => { if (!c) { ok = false; console.log('FEHLER: ' + text); } };
L.GAPS.forEach((g, i) => {
  const wins = [], fails = [];
  (function walk(s) {
    check(JSON.stringify(L.restore(s)) === JSON.stringify(s), 'Laden ' + JSON.stringify(s));
    if (L.phase(s) === 'walz') { wins.push(s.d.join('+')); return; }
    if (L.phase(s) === 'raeumen') { fails.push(s.d.join('+')); return; }
    for (const l of L.LOADS) { const r = L.dump(s, l); if (!r.why) walk(r.next); else check(r.why === 'zuviel' && l > L.rem(s), 'Ablehnung ' + l); }
  })({ i, d: [], r: 0, fails: 0 });
  check(wins.length > 0, 'Loch ' + (i + 1) + ' unlösbar');
  let s = { i, d: [], r: 0, fails: 2 };
  while (L.phase(s) === 'kipp') s = L.dump(s, L.hint(s)).next;
  check(L.phase(s) === 'walz', 'Tipp führt nicht ans Ziel (Loch ' + (i + 1) + ')');
  for (let k = 0; k < g.need; k++) s = L.roll(s, k);
  check(s.i === i + 1, 'Walzen schließt Loch ' + (i + 1) + ' nicht ab');
  console.log(`Loch ${i + 1}: ${g.need} Felder, ${g.trips} Fahrt(en) – klappt: ${wins.join(', ')} | wird ausgeräumt: ${fails.join(', ') || '–'}`);
});
console.log(ok ? 'OK' : 'NICHT OK');
process.exit(ok ? 0 : 1);
