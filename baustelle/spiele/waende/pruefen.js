// Prüft: Wände passen genau auf die Ecken des Grundrisses, jede Wand ist eindeutig (Länge + Öffnung), Türen/Gitter/Fenster sitzen an den richtigen Räumen, Dach = Räume; Zufallsspiel endet fertig.
const L = require('./logik.js'), P = L.P;
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const room = (x, y) => P.rooms.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
L.W.forEach((w, i) => {
  const a = P.corners[i], b = P.corners[(i + 1) % P.corners.length], hor = a[1] === b[1];
  ok(w.x === Math.min(a[0], b[0]) && w.y === Math.min(a[1], b[1]) && w.n === Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 'Wand ' + w.key + ' passt nicht zu den Ecken');
  ok(hor === (w.side === 'N' || w.side === 'S'), 'Seite ' + w.key);
  for (const o of w.open) {
    ok(o.at >= 0 && o.at + 1 <= w.n, 'Öffnung ragt raus: ' + w.key);
    const m = o.at + .5, x = hor ? w.x + m : w.x + (w.side === 'E' ? -.5 : .5), y = hor ? w.y + (w.side === 'S' ? -.5 : .5) : w.y + m, r = room(x, y);
    ok(r, 'kein Raum hinter ' + w.key); ok((o.k === 'bars') === (r.key === 'cell'), 'Gitter nur an der Zelle: ' + w.key + ' ' + r.key);
    if (o.k === 'door') ok(P.doors.some(d => d.y === w.y && d.x === w.x + o.at), 'Tür nicht im Grundriss: ' + w.key);
  }
  for (const v of L.W) ok(v === w || v.n !== w.n || L.main(v) !== L.main(w), 'nicht eindeutig: ' + w.key + '/' + v.key);
});
ok(P.doors.length === L.W.reduce((n, w) => n + w.open.filter(o => o.k === 'door').length, 0), 'Anzahl Türen');
for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) ok(P.roof.filter(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h).length === (room(x, y) ? 1 : 0), 'Dach bei ' + x + ',' + y);
const ri = n => Math.floor(Math.random() * n);
for (let g = 0; g < 2000; g++) {
  let s = L.start(), n = 0;
  while (L.part(s) !== 'done') {
    ok(++n < 5000, 'kommt nicht ans Ende'); const p = L.part(s);
    if (p === 'wand') { const i = ri(L.N), j = Math.random() < .4 ? i : ri(L.N), was = L.up(s, i) || L.up(s, j), r = L.place(s, i, j); ok((r === 'ok') === (i === j && !was), 'Antwort'); }
    else if (p === 'seil') L.pull(s); else L.roof(s, ri(L.D));
    ok(JSON.stringify(L.restore(JSON.parse(JSON.stringify(L.pack(s))))) === JSON.stringify(s), 'Speichern/Laden');
  }
}
for (const z of [null, 1, {}, { m: 99, k: 9 }, { m: 63, d: 2 }, { m: 1, k: 0, t: 7 }]) ok(L.part(L.restore(z)), 'kaputter Stand');
console.log('Alles OK (' + L.N + ' Wände, ' + L.PULLS.reduce((a, b) => a + b) + ' Züge)');
