// Prüft die Regeln von Murmelbahn und Mahjong im Spielautomaten: node gemeinsam/arcade-pruefen.js
const fs = require('fs'), path = require('path');
const A = new Function(fs.readFileSync(path.join(__dirname, 'arcade.js'), 'utf8') + '; return Arcade;')();
const B = A._mb, M = A._mj, fail = t => { console.error('FEHLER: ' + t); process.exit(1); };
for (let lv = 0; lv < 3; lv++) {
  let bretter = 0, quote = 0, tipps = 0; const N = 3000, seen = new Set();
  for (let n = 0; n < N; n++) {
    const L = B.make(lv), all = B.sols(L); seen.add(JSON.stringify([L.s, L.g, L.b]));
    if (!all.length) fail('nicht lösbar'); if (B.run(L, L.d).end === L.g) fail('steht am Anfang schon richtig');
    if (L.b.some((b, i) => b.c < 1 || b.c > B.COLS - 2 || L.b.some((o, j) => j !== i && o.r === b.r && Math.abs(o.c - b.c) < 2))) fail('Bretter zu eng oder am Rand');
    for (let m = 0; m < 1 << L.b.length; m++) { const e = B.run(L, L.b.map((_, i) => m >> i & 1 ? 1 : -1)).end; if (e < 0 || e >= B.COLS) fail('Kugel rollt aus dem Bild'); }
    bretter += L.b.length; quote += all.length / (1 << L.b.length);
    let k = 0; for (; k < 9; k++) { const i = B.hint(L); if (i == null) break; L.d[i] *= -1; } tipps += k;
    if (B.run(L, L.d).end !== L.g) fail('Hinweise führen nicht zum Ziel');
  }
  console.log(`Murmelbahn ${lv + 1}: ${(bretter / N).toFixed(1)} Bretter, ${(100 * quote / N).toFixed(0)} % der Stellungen richtig, im Mittel ${(tipps / N).toFixed(1)}-mal kippen, ${seen.size} verschiedene Bahnen`);
}
M.LAYOUTS.forEach((P, v) => { for (let n = 0; n < 500; n++) { let t = M.start(v); if (!t || t.length !== P.length) fail('Mahjong austeilen');
  while (t.length) { const p = M.pair(t); if (!p) fail('Mahjong Sackgasse'); t = t.filter(x => !p.includes(x)); if (t.length && !M.pair(t)) t = M.shuffle(t); } } });
console.log('Mahjong OK');
