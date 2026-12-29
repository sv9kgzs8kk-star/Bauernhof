// Prüft die Regeln des Feuerwehr-Umzugs: node pruefen.js; neue Hof-Aufgaben: node pruefen.js --suche
const L = require('./logik.js'), assert = require('assert'), fs = require('fs'), path = require('path'), rnd = n => Math.floor(Math.random() * n);
if (process.argv.includes('--suche')) {
  const want = [{ d: 2, n: 3 }, { d: 4, n: 5 }, { d: 6, n: 7 }], res = want.map(() => []);
  for (let t = 0; t < 400000 && res.some(r => r.length < 3); t++) { const k = rnd(3), w = want[k]; if (res[k].length > 2) continue; const Y = [[0, L.ROW, 3, 0]];
    for (let q = 0; q < 60 && Y.length < w.n; q++) { const v = rnd(5) < 3 ? 1 : 0, l = rnd(3) ? 2 : 3, c = [v, rnd(6), l, rnd(7 - l)]; if (!v && c[1] === L.ROW) continue; const g = L.grid(Y, L.first(Y)); if (L.cells(c, c[3]).every(([x, y]) => g[y * 6 + x] < 0)) Y.push(c); }
    if (Y.length < w.n) continue; const s = L.solve(Y, L.first(Y)); if (!s || s.length !== w.d || new Set(s.map(m => m[0])).size < Math.min(w.d, 4)) continue; res[k].push(Y); }
  console.log(JSON.stringify(res)); process.exit();
}
const E = new Function(fs.readFileSync(path.join(__dirname, '../../../gemeinsam/feuerwehr.js'), 'utf8').match(/const EINSAETZE = \{[\s\S]*?\n\};/)[0] + ';return EINSAETZE')();
for (const t of L.TOOLS) assert(Object.values(E).some(e => e.tools.includes(t.k) && e.veh.includes(t.v)), t.k + ' passt nicht zu den Einsätzen');
const len = L.YARDS.map(R => R.map(Y => { const p = L.first(Y), seen = new Set(); Y.forEach((c, i) => L.cells(c, p[i]).forEach(q => { assert(!seen.has(q.join())); seen.add(q.join()); assert(q.every(v => v >= 0 && v < 6)); })); assert(Y[0][0] === 0 && Y[0][1] === L.ROW && Y[0][2] === 3); return L.solve(Y, p).length; }));
assert(len[0].every(n => n === 2) && len[1].every(n => n === 4) && len[2].every(n => n === 6), JSON.stringify(len));
for (let g = 0; g < 150; g++) {
  let s = L.start(rnd(9)), n = 0;
  while (!(s.ph === 'halle' && s.g === 3)) { assert(n++ < 9000); const j = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(j)); assert.strictEqual(JSON.stringify(L.pack(s)), j); if (L.next(s)) continue;
    if (s.ph === 'tools') L.tool(s, rnd(2) ? L.toolHint(s) : rnd(7), L.VEH[rnd(3)]); else if (s.ph === 'halle') L.gate(s, rnd(5));
    else { const Y = L.yard(s), h = L.hint(s); assert(h); if (rnd(3)) L.move(s, h[0], h[1]); else L.move(s, rnd(Y.length), rnd(6)); const c = L.grid(Y, s.p).filter(q => q >= 0).length; assert.strictEqual(c, Y.reduce((a, q) => a + q[2], 0)); } }
}
for (const z of [null, {}, { ph: 'hof', r: 1, p: [9] }, { ph: 'hof', r: 2, p: [0, 0, 0, 0, 0, 0, 0] }, { ph: 'halle', g: 99 }]) assert(L.restore(z));
console.log('Feuerwehr-Umzug: alles in Ordnung, Züge je Runde', JSON.stringify(len));
