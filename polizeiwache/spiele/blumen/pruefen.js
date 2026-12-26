// Prüft: Muster vor der ersten Lücke einmal ganz zu sehen, Lücken eindeutig, Ziele weit weg und nicht hinter Verstecken, Zufallsspiel wird fertig.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 20000; g++) {
  const s = L.setup(); ok(s.gaps.length === 3 && s.gaps.every(i => i > s.p && i < L.N), 'Lücken ' + s.gaps); ok(s.row.every((k, i) => i < s.p || k === s.row[i - s.p]), 'Muster');
  let n = 0, r; do { ok(++n < 900, 'endet nicht'); r = L.put(s, ri(8), ri(4)); } while (r !== 'fertig'); ok(s.gaps.every(i => s.put[i] === s.row[i]), 'gefüllt');
  let at = L.START; for (let q = 0; q < 3; q++) { const z = L.next(s, at); ok(L.dist(z, at) >= 85, 'zu nah'); ok(z[0] > 20 && z[0] < 244 && z[1] > 90 && z[1] < 192, 'im Bild'); if (q === 2) { ok(L.HIDES.filter((_, i) => L.look(s, i)).length === 1, 'ein Versteck'); } at = z; ok(L.found(s) === (q === 2 ? 'dieb' : 'blume'), 'Reihenfolge'); }
}
console.log('Alles OK');
