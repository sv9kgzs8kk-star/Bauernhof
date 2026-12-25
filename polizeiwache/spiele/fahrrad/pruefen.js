// Prüft die Regeln vom Fahrraddieb: Fahrräder eindeutig, Karten gültig (Straßen berühren sich nicht, Sackgassen im Bild, Sperren = offene Straßen), Zufallsspiel wird fertig.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 5000; g++) { const b = L.bikes(); ok(new Set(b.all.map(q => q.c * 9 + q.f)).size === 4, 'gleiche Räder'); ok(b.rack.slice().sort().join() === '-1,1,2,3' && b.photo.slice().sort().join() === '0,1,2,3', 'Plätze'); }
const seg = (a, b) => { const o = [], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let i = 0; i <= n; i++) o.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return o; };
L.MAPS.forEach((_, m) => { for (const fl of [false, true]) {
  const s = L.map(m, fl), [a, b, c, d] = s.ring; ok(s.spurs.filter(q => q.k === 'auf').length === s.n && s.spurs.filter(q => q.k === 'polizei').length === 1, 'Zahl der Sperren');
  const P = s.spurs.map(q => { const o = []; for (let i = 0; i < q.p.length - 1; i++) o.push(...seg(q.p[i], q.p[i + 1])); return o.filter(z => Math.abs(z[0]) < 500 && Math.abs(z[1]) < 500); });
  s.spurs.forEach((q, i) => { const [x, y] = q.p[0]; ok(((x === a || x === c) && y > b + 10 && y < d - 10) || ((y === b || y === d) && x > a + 10 && x < c - 10), 'Anfang am Rundweg ' + m + ' ' + i); const e = q.p[q.p.length - 1]; ok((q.k !== 'zu') === (Math.abs(e[0]) > 500 || Math.abs(e[1]) > 500), 'Ende ' + i); if (q.k === 'zu') ok(e[0] > 14 && e[0] < 250 && e[1] > 28 && e[1] < 190, 'Sackgasse im Bild');
    for (let j = 0; j < i; j++) for (const z of P[i]) for (const w of P[j]) ok(Math.hypot(z[0] - w[0], z[1] - w[1]) >= 24, 'Straßen zu nah ' + m + ' ' + i + '/' + j); });
} });
for (let g = 0; g < 4000; g++) { const s = L.map(ri(2), !ri(2)); let n = 0; for (;;) { ok(++n < 4000, 'endet nicht'); const i = ri(s.n); L.put(s, i, ri(s.spurs.length + 1) - 1); ok(new Set(s.b.filter(k => k >= 0)).size === s.b.filter(k => k >= 0).length, 'doppelt'); const r = L.check(s); if (r === true) break; if (r === false) { ok(L.holes(s).length > 0, 'Loch'); L.back(s); ok(!L.full(s), 'nichts frei'); } } ok(s.b.every(k => s.spurs[k].k === 'auf'), 'eingekreist'); }
console.log('Alles OK');
