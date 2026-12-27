// Prüft die Regeln der Glasfassade: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
// Jede Scheibe, die andersherum kommen kann, sieht andersherum deutlich anders aus und ist keiner anderen (auch gespiegelt) gleich
L.BAYS.forEach((b, bi) => {
  const px = Array.from({ length: b.h }, () => Array(b.w).fill('')); for (const [c, x, y, w, h] of b.pic) { assert(x >= 0 && y >= 0 && x + w <= b.w && y + h <= b.h, b.say + ' ragt hinaus: ' + [c, x, y, w, h]); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px[j][i] = c; }
  const pw = b.w / b.cols, ph = b.h / b.rows; assert(Number.isInteger(pw) && Number.isInteger(ph)); const P = [];
  for (let k = 0; k < L.n(bi); k++) { const a = []; for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) a.push(px[Math.floor(k / b.cols) * ph + j][(k % b.cols) * pw + i]); P.push(a); }
  const mir = a => a.map((_, q) => a[Math.floor(q / pw) * pw + pw - 1 - q % pw]), diff = (a, c) => a.filter((v, q) => v !== c[q]).length / a.length;
  P.forEach((a, i) => { const d = diff(a, mir(a)); if (process.argv.includes('--zeig')) console.log(b.say, i, d.toFixed(2)); assert(d > .12 || (b.turn && !b.turn.includes(i)), b.say + ' ' + i + ' ist fast symmetrisch: ' + d.toFixed(2)); P.forEach((c, j) => { if (i === j) return; if (process.argv.includes('--zeig')) console.log('  ', i, j, diff(a, c).toFixed(2), diff(a, mir(c)).toFixed(2)); assert(diff(a, c) > .06 && diff(a, mir(c)) > .03, b.say + ' ' + i + '/' + j); }); });
});
for (let seed = 0; seed < 600; seed++) {                             // Zufallsspiel endet fertig, Speichern/Laden ändert nichts
  let s = L.start(seed), g = 0; for (let r = 0; r < 3; r++) { const l = L.load(seed, r); assert(l.m && !(l.m & l.m - 1) && !l.o.every((x, i) => x === i)); }
  while (s.r < 3) { assert(g++ < 20000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p); if (L.next(s)) continue; const k = L.n(L.bay(s)), i = Math.floor(Math.random() * k); Math.random() < .4 ? L.flip(s, i) : L.put(s, i, Math.floor(Math.random() * k)); }
}
for (const z of [null, {}, { seed: 'x', r: 9 }, { seed: 3, r: 1, d: 999, m: 999 }]) assert(L.restore(z).o);
console.log('Glasfassade: alles in Ordnung');
