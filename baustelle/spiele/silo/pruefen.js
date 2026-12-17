// node pruefen.js – spielt den Silo-Bau mit Zufall und mit Hinweisen durch, prüft Speichern/Laden und dass es keine Sackgasse gibt
const L = require('./logik.js');
let ok = 0;
function check(c, m) { if (!c) { console.error('FEHLER:', m); process.exit(1); } }
for (let run = 0; run < 3000; run++) {
  let st = L.start(), steps = 0;
  const rnd = n => Math.floor(Math.random() * n);
  while (!L.done(st)) {
    check(++steps < 5000, 'Sackgasse ' + JSON.stringify(st));
    const r2 = L.restore(JSON.parse(JSON.stringify(L.save(st)))); check(r2 && JSON.stringify(r2) === JSON.stringify(st), 'Speichern/Laden ' + JSON.stringify(st));
    const t = rnd(8);
    if (st.p === 0) st = L.roof(st, run % 2 ? st.r : rnd(3)).next;
    else if (st.p === 1) {
      if (!st.up) st = L.lift(st).next;
      else if (st.a < 0) { st = L.bring(st, rnd(6)).next; check(st.a !== L.TARGET, 'Ring kam schon richtig'); }
      else if (t < 3) st = L.lower(st).next;
      else st = run % 3 === 2 ? L.turnTo(st, rnd(L.POS)).next : L.turn(st, run % 2 ? (L.hintTurn(st) || 1) : (t % 2 ? 1 : -1)).next;
    } else if (st.e < L.ELEV) st = L.elev(st, t < 2 ? rnd(3) : st.e).next;
    else if (!st.pipe) st = t < 2 ? L.empty(st).next : L.pipe(st).next;
    else if (!st.on) st = t < 2 ? L.empty(st).next : L.switchOn(st).next;
    else st = L.empty(st).next;
  }
  ok++;
}
// Falsches wird abgelehnt
let s = L.start(); check(L.roof(s, 1).why === 'gross', 'kleines Teil zuerst');
s = Object.assign(L.start(), { p: 1, r: 3, up: 1, a: 1 }); check(L.lower(s).why === 'leiter', 'falsche Leiter senkt ab');
check(L.hintTurn(s) === 1 && L.hintTurn(Object.assign({}, s, { a: 4 })) === -1, 'Hinweis Richtung');
check(L.turnTo(s, 9).next.a === 4 && L.turnTo(s, -2).next.a === 0, 'Drehen bleibt vorne');
check(L.restore({ p: 2, r: 1 }) === null, 'kaputter Stand');
check(L.restore({ p: 2, r: 3, n: 4, up: 0, a: -1, pipe: 1, w: 1 }).e === 3, 'alter Stand mit Rohr: Becherwerk steht');
check(L.pipe(Object.assign(L.start(), { p: 2, r: 3, n: 4 })).why === 'turm', 'Rohr ohne Becherwerk');
check(L.empty(Object.assign(L.start(), { p: 2, r: 3, n: 4, e: 3, pipe: 1 })).why === 'aus', 'Klappe ohne Schalter');
check(L.restore({ p: 2, r: 3, n: 4, e: 3, pipe: 1, w: 2 }).on === 1, 'alter Stand mit leeren Wagen: läuft schon');
console.log('OK', ok, 'Durchläufe');
