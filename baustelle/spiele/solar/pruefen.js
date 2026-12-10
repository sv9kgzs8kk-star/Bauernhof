// Prüft: jedes Dach ist mit den 7 Paneelen genau lösbar, zufälliges Legen (mit Fehlern) kommt nie in eine Sackgasse,
// Hinweis zeigt immer eine gültige Stelle, Speichern/Laden ändert nichts.
const L = require('./logik.js');
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const cells = L.PIECES.reduce((a, [w, h]) => a + w * h, 0);
ok(cells === L.W * L.H - 4, 'Paneele füllen nicht genau 20 Felder');
// Anzahl Lösungen je Dach zählen (nur zur Info: wie schwer)
function count(g, rest) {
  const k = g.indexOf(0); if (k < 0) return rest.length ? 0 : 1;
  const x = k % L.W, y = (k / L.W) | 0; let n = 0; const seen = new Set();
  for (const i of rest) { const key = L.PIECES[i].join(); if (seen.has(key)) continue; seen.add(key);
    for (const r of L.square(i) ? [0] : [0, 1]) { if (!L.fits(g, i, x, y, r)) continue; const [w, h] = L.size(i, r);
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) g[(y + a) * L.W + x + b] = 1;
      n += count(g, rest.filter(j => j !== i));
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) g[(y + a) * L.W + x + b] = 0; } }
  return n;
}
const info = [];
for (let l = 0; l < L.LAYOUTS.length; l++) {
  const s = L.start(l); ok(L.LAYOUTS[l].length === 4, 'Dach ' + l + ': nicht 4 Hindernisse');
  ok(L.solve(L.grid(s), L.PIECES.map((_, i) => i)), 'Dach ' + l + ' nicht lösbar');
  info.push(count(L.grid(s), L.PIECES.map((_, i) => i)));
  for (let n = 0; n < 400; n++) {
    let t = L.start(l), steps = 0;
    while (!L.done(t)) {
      ok(++steps < 400, 'Sackgasse auf Dach ' + l);
      const free = L.PIECES.map((_, i) => i).filter(i => !t.p[i]), i = free[Math.floor(Math.random() * free.length)];
      if (Math.random() < .3) L.rotate(t, i);
      const h = L.hint(t, i); ok(h, 'kein Hinweis');
      if (Math.random() < .5) { const r = L.drop(t, i, Math.floor(Math.random() * 6), Math.floor(Math.random() * 4)); ok(['ok', 'turn', 'out', 'block'].includes(r), 'Antwort'); }
      else { if (t.rot[i] !== h.r) L.rotate(t, i); ok(L.drop(t, i, h.x, h.y) === 'ok', 'Hinweis passt nicht'); }
      const t2 = L.restore(JSON.parse(JSON.stringify(L.pack(t)))); ok(JSON.stringify(L.pack(t2)) === JSON.stringify(L.pack(t)), 'Speichern/Laden');
      ok(L.solve(L.grid(t), L.PIECES.map((_, i) => i).filter(i => !t.p[i])), 'Stand nicht mehr lösbar');
    }
  }
}
console.log('Alles OK (' + L.LAYOUTS.length + ' Dächer, Lösungen je Dach: ' + info.join(', ') + ')');
// Stadt zeichnet die Dächer nach: Liste in baustelle/index.html muss zu LAYOUTS passen
const city = require('fs').readFileSync(__dirname + '/../../index.html', 'utf8').match(/const SOLAR_CITY = (\[.*?\]\]);/);
ok(city && city[1].replace(/'/g, '"') === JSON.stringify(L.LAYOUTS.map(l => l.map(c => c[0] + ',' + c[1]))).replace(/,(?=[\["])/g, ', '), 'SOLAR_CITY in baustelle/index.html passt nicht zu LAYOUTS');
console.log('Stadt-Liste passt');
