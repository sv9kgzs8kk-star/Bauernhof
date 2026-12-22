// Prüft: Grundriss stimmt (Räume füllen das L genau, Parkplatz liegt daneben, Türen sitzen an der Außenwand), Zufallsspiel endet immer fertig, Speichern/Laden ändert nichts.
const L = require('./logik.js'), P = L.P;
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const inPoly = (x, y) => { let c = false; P.corners.forEach((a, i) => { const b = P.corners[(i + 1) % P.corners.length]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
P.corners.forEach((a, i) => { const b = P.corners[(i + 1) % P.corners.length]; ok((a[0] === b[0]) !== (a[1] === b[1]), 'Kante ' + i + ' ist schräg'); });
for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
  const n = P.rooms.filter(r => inRect(r, x, y)).length, house = inPoly(x + .5, y + .5);
  ok(n === (house ? 1 : 0), 'Räume bei ' + x + ',' + y + ': ' + n); ok(inRect(P.park, x, y) === !house, 'Parkplatz bei ' + x + ',' + y);
}
ok(P.rooms.some(r => r.key === 'cell'), 'keine Zelle');
for (const d of P.doors) ok(inPoly(d.x + .5, d.y - .5) && !inPoly(d.x + .5, d.y + .5), 'Tür ' + d.key + ' nicht an der Außenwand');
const flur = P.rooms.find(r => r.key === 'hallway');
for (const r of P.rooms) if (r !== flur) ok(r.y + r.h === flur.y || r.y === flur.y + flur.h, r.key + ' grenzt nicht an den Flur');
const ri = n => Math.floor(Math.random() * n);
for (let g = 0; g < 2000; g++) {
  let s = L.start(), n = 0;
  while (L.part(s) !== 'done') {
    ok(++n < 5000, 'kommt nicht ans Ende');
    const p = L.part(s), good = Math.random() < .4;
    if (p === 'pegs') { const hi = L.hint(s); ok(hi && s.m >> hi.a & 1 && hi.n > 0, 'Hinweis fehlt'); const i = hi.i, c = good ? L.C[i] : [ri(L.GW + 1), ri(L.GH + 1)], r = L.drop(s, c[0], c[1]); ok(!good || r === 'ok', 'Hinweis Pflock'); }
    else if (p === 'hammer') { const k = s.k; ok(L.drop(s, ...L.C[0]) === 'falsch' && s.k === k, 'neuer Pflock vor dem Einschlagen'); ok(L.hit(s) === (s.k < 0 ? 'fest' : 'ok'), 'Hammer'); }
    else if (p === 'string') { const r = L.tie(s, good ? L.to(s) : ri(L.N)); ok(!good || r === 'ok', 'Hinweis Schnur'); }
    else L.sign(s, ri(L.GW), ri(L.GH));
    const t = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); ok(JSON.stringify(t) === JSON.stringify(s), 'Speichern/Laden');
  }
}
for (const z of [null, 5, {}, { m: -1, s: 99, p: 1 }, { m: 3, s: 4, p: 1 }, { m: 3, k: 9, h: 9 }, { m: 63, k: 2, h: 1, s: 4 }]) ok(L.part(L.restore(z)), 'kaputter Stand');
console.log('Alles OK (Grundriss ' + P.W + ' × ' + P.H + ', ' + L.N + ' Ecken, ' + P.rooms.length + ' Räume)');
