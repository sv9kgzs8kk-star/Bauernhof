// Prüft die Regeln beim Gleis zum Hof (node pruefen.js): Strecken lückenlos, jede Zufallsfolge endet fertig, Hinweis gültig, Speichern/Laden
const L = require('./logik.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; if (bad < 20) console.log('FEHLER:', m); } };
const SIDES = { H: ['W', 'E'], WN: ['W', 'N'], SE: ['S', 'E'], WS: ['W', 'S'], NE: ['N', 'E'] };
const STEP = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }, OPP = { E: 'W', W: 'E', N: 'S', S: 'N' };
L.LAYOUTS.forEach((lay, li) => {
  let c = 0, r = lay.row, dir = 'E';
  for (const [x, y, k] of lay.cells) {
    const nx = c + STEP[dir][0], ny = r + STEP[dir][1];
    ok(nx === x && ny === y, `Strecke ${li}: Feld ${x},${y} schließt an`);
    const s = SIDES[k]; ok(s && s.includes(OPP[dir]), `Strecke ${li}: ${k} hat Eingang von ${OPP[dir]}`);
    dir = s[0] === OPP[dir] ? s[1] : s[0]; c = x; r = y;
    ok(!(x === lay.tree[0] && y === lay.tree[1]), `Strecke ${li}: Baum nicht auf dem Gleis`);
  }
  ok(dir === 'E' && r === lay.end, `Strecke ${li}: endet nach rechts in Zeile ${lay.end}`);
  ok(lay.cells.some(c => c[2] !== 'H'), `Strecke ${li}: hat eine Kurve`);
});
let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let n = 0; n < 3000; n++) {
  let st = L.start(rand), steps = 0;
  while (!L.done(st) && steps++ < 200) {
    if (L.canDrive(st) && rand() < .6) { st = L.drive(st); continue; }
    const h = L.hint(st);
    if (st.p === st.n && st.n < 5) ok(h, 'Hinweis findet ein passendes Stück');
    const pick = rand() < .5 && h ? h.i : L.left(st)[Math.floor(rand() * L.left(st).length)]?.i;
    if (pick == null) { st = L.drive(st); continue; }
    const r = L.place(st, pick);
    if (r.why === 'form') ok(st.o[pick] !== L.need(st), 'falsch nur bei falscher Form');
    if (r.next) st = r.next;
    const z = L.restore(JSON.parse(JSON.stringify(L.save(st))));
    ok(z && z.n === st.n && z.p === st.p && z.u === st.u && z.fails === st.fails, 'Speichern/Laden');
  }
  ok(L.done(st), 'fertig');
}
ok(L.restore({ l: 0, o: 'H,H,H,H,H', u: 0, n: 0, p: 0 }) === null && L.restore({ l: 9 }) === null, 'kaputte Stände abgelehnt');
console.log(bad ? bad + ' Fehler' : 'OK 3000 Durchläufe');
