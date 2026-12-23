// Prüft die Regeln von „Ampel kaputt“: jede Runde geht mit beliebigen Versuchen zu Ende, falsche Zeichen ändern nichts, das Ereignis kommt genau einmal, der Hinweis stimmt immer.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
let most = 0;
for (let g = 0; g < 6000; g++) for (let r = 0; r < L.ROUNDS; r++) {
  const s = L.round(r), all = s.q.reduce((a, b) => a + b); let n = 0, cars = 0, ev = 0, wrong = 0;
  while (!L.done(s)) {
    ok(++n < 2000, 'Runde endet nicht ' + JSON.stringify(s)); const w = L.want(s), before = JSON.stringify([s.q, s.go, s.ev]);
    if (!ri(2)) { const d = ri(4), z = L.point(s, d), good = w === 'halt' ? d === 3 : w.includes(d); if (good) ok(['ok', 'halt', 'warten'].includes(z), 'richtig abgelehnt ' + z); else { ok(z !== 'ok' && z !== 'halt', 'falsch angenommen'); if (d !== 3) ok(JSON.stringify([s.q, s.go, s.ev]) === before, 'falsch ändert etwas'); if (['weniger', 'blau', 'zebra'].includes(z)) wrong++; } }
    else if (s.ev === 'blau' && s.go === s.at) L.evDone(s);
    else if (s.ev === 'zebra' && s.hold) L.evDone(s);
    else if (s.go >= 0) { const e = s.ev; if (L.pass(s)) { cars++; if (!e && s.ev) { ev++; ok(s.ev !== 'blau' || (s.at >= 0 && s.at !== s.go && !s.q[s.at]), 'Blaulicht-Straße'); } } L.empty(s); }
  }
  ok(cars === all, 'Autos'); ok(ev === (r ? 1 : 0), 'Ereignis'); most = Math.max(most, n);
}
console.log('Alles OK (6000 × 3 Runden)');
