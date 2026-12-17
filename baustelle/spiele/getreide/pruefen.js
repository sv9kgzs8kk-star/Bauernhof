// Prüft die Regeln beim Umladen (node pruefen.js)
const L = require('./logik.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER:', m); } };
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
ok(L.SIZES.reduce((a, b) => a + b, 0) === L.SILO, 'Mulden zusammen = Silo');
for (let n = 0; n < 2000; n++) {
  let st = L.start(rand); ok(L.left(st) === L.SILO, 'Start: Silo voll');
  let steps = 0;
  while (!L.done(st) && steps++ < 50) {
    ok(L.open(st, false, 0).why === 'lkw', 'ohne Lkw kein Getreide');
    ok(L.open(st, true, L.size(st)).why === 'voll', 'voller Lkw nimmt nichts');
    ok(L.open(st, true, 0).ok, 'Lkw unter dem Rohr: auf');
    const before = L.left(st), over = rand() < .3;
    st = L.full(st, over).next;
    ok(L.left(st) < before, 'Silo wird leerer');
    const r = L.restore(JSON.parse(JSON.stringify(L.save(st))));
    ok(r && r.t === st.t && r.o.join('') === st.o.join('') && r.fails === st.fails, 'Speichern/Laden');
    st = r;
  }
  ok(L.done(st) && L.left(st) === 0, 'am Ende Silo leer, keine Sackgasse');
}
ok(L.restore(null) === null && L.restore({ o: '112', t: 0 }) === null && L.restore({ o: '123', t: 4 }) === null, 'kaputte Stände abgelehnt');
console.log(bad ? bad + ' Fehler' : 'OK');
