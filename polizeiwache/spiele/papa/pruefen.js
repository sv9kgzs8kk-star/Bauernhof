// Prüft „Kind verloren“: Runden lassen sich immer erzeugen, jeder Hinweis stimmt für die Übrigen und schließt die Gezeigten aus, es passt am Ende genau eine Person, Runde 0 braucht immer 3 Hinweise.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
let slow = 0;
for (let g = 0; g < 1500; g++) for (const sex of ['m', 'w']) for (const r of [0, 1]) {
  const t0 = Date.now(), s = L.round(r, sex); slow = Math.max(slow, Date.now() - t0); ok(s && s.people.length === L.N, 'Runde'); let n = 0; const out = [];
  while (s.found < 0) {
    ok(++n < 3000, 'endet nicht'); const fit = s.people.map((p, i) => i).filter(i => s.people[i].sex === sex && L.has(s.people[i], s.clues)); ok(fit.join() === s.cand.slice().sort((a, b) => a - b).join(), 'Übrige stimmen nicht'); for (const i of out) ok(!fit.includes(i), 'schon Gezeigter passt wieder');
    const i = ri(L.N), before = s.clues.length, z = L.show(s, i);
    if (z.z === 'mehr') { ok(fit.includes(i) && s.clues.length === before + 1 && !s.people[i].f.includes(z.k), 'Hinweis'); out.push(i); } else if (z.z === 'ja') ok(fit.length === 1 && fit[0] === i, 'falsche Person'); else ok(!fit.includes(i) && s.clues.length === before, 'zu Unrecht abgelehnt');
  }
  ok(s.clues.length === 3, 'Hinweise ' + s.clues.length);
}
console.log('Alles OK, langsamste Runde ' + slow + ' ms');
