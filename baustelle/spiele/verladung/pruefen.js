// Prüft die Regeln der Verladestation (node pruefen.js): jeder Zufallsverlauf endet fertig, keine Sackgasse, Speichern/Laden
const L = require('./logik.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; if (bad < 20) console.log('FEHLER:', m); } };
let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rand() * a.length)];
const AT = ['s0', 's1', 'bin', 'belt', 'x'];
for (let n = 0; n < 3000; n++) {
  let st = L.start(), steps = 0;
  while (!L.built(st) && steps++ < 200) {
    const parts = L.onTruck(st); ok(parts.length > 0, 'immer etwas auf dem Lkw');
    const k = pick(parts); ok(L.canLift(st, k), 'Teil auf dem Lkw lässt sich heben');
    const at = rand() < .5 ? pick(AT) : pick(L.slotsFor(st, k));
    const r = L.place(st, k, at);
    if (r.next) { ok(at !== 'x', 'nie an falscher Stelle'); if (k === 'bin') ok(L.has(st, 'l0') && L.has(st, 'l1'), 'Behälter nur auf Stützen'); st = r.next; }
    else if (r.fail) st = L.fail(st);
    const z = L.restore(JSON.parse(JSON.stringify(L.save(st))));
    ok(z && z.m === st.m && z.s === st.s && z.fails === st.fails, 'Speichern/Laden');
    if (L.built(st)) break;
  }
  ok(L.built(st), 'fertig gebaut');
  ok(L.truck(st) === 1, 'am Ende Lkw 2');
  ok(L.switchOn(st).next.on === 1, 'einschalten');
}
ok(L.switchOn(L.start()).why === 'band', 'ohne Teile nicht einschalten');
ok(L.place(L.start(), 'bin', 'bin').why === 'stuetzen', 'Behälter zuerst = Erst die Stützen');
ok(L.restore({ m: 4, s: 0 }) === null && L.restore({ m: 1, s: 3 }) === null && L.restore({ m: 8 }) === null, 'kaputte Stände abgelehnt');
console.log(bad ? bad + ' Fehler' : 'OK 3000 Durchläufe');
