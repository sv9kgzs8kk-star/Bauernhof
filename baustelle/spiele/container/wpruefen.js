/* Prüft die Würfel-Regel (nur zum Entwickeln): node wpruefen.js
   Für viele Seeds: Züge 3/4/5 Wagen (5 auf Gleis 2), Zahlen je Zug verschieden, Lkw-Ladungen 1–3 und zusammen genau die Wagen-Zahlen,
   zufällige Spielverläufe (auch falsche Wagen, Drehen, Speichern/Laden) laufen nie in eine Sackgasse, falsche Wagen laden nie. */
const L = require('./wlogik.js');
let ok = true, fails = 0, runs = 0, moves = 0;
const check = (c, t) => { if (!c) { ok = false; if (fails++ < 30) console.log('FEHLER: ' + t); } };
const sizes = {};
for (let seed = 0; seed < 2000; seed++) {
  const S = L.setup(seed);
  check(S.trains[1].n === 5 && [S.trains[0].n, S.trains[2].n].sort().join() === '3,4', 'Wagenzahl ' + seed);
  S.trains.forEach((t, k) => check(new Set(t.nums).size === t.n && t.nums.every(v => v >= 1 && v <= 6), 'Zahlen Zug ' + k + ' ' + seed));
  check(S.trucks.every(tr => tr.length >= 1 && tr.length <= 3), 'Ladung ' + seed);
  check(S.trucks.flat().sort().join() === S.trains.flatMap(t => t.nums).sort().join(), 'Ladungen ≠ Wagen ' + seed);
  sizes[S.trucks.length] = (sizes[S.trucks.length] || 0) + 1;
  check(JSON.stringify(L.setup(seed)) === JSON.stringify(S), 'nicht reproduzierbar ' + seed);
  // 5 zufällige Spielverläufe je Seed
  for (let run = 0; run < 5; run++) {
    runs++;
    let s = L.start(seed), r = (seed * 31 + run * 7 + 1) % 2147483647, steps = 0;
    const rnd = n => { r = (r * 48271) % 2147483647; return r % n; };
    while (!L.done(s) && steps++ < 500) {
      moves++;
      if (L.truckEmpty(s)) { const n = L.nextTruck(s); check(n !== null, 'kein Lkw mehr, aber nicht fertig ' + seed); if (!n) break; s = n; continue; }
      if (s.h < 0) {
        const i = rnd(3) ? L.hintLift(s) : rnd(3); const res = L.lift(s, i);
        if (res.why) { check(i < 0 || i >= s.u.length || s.u[i] === '1', 'Heben abgelehnt ' + seed); continue; }
        s = res.next;
      } else {
        const hw = L.hintWagons(s);
        check(hw.length > 0, 'Sackgasse: kein passender Wagen ' + seed + ' ' + JSON.stringify(s));
        const a = rnd(10);
        if (a === 0) { const b = L.drop(s, 'back'); check(b.next.fails === s.fails && b.next.h === -1, 'zurück zählt'); s = b.next; continue; }
        if (a === 1) { const sv = L.save(s), re = L.restore(JSON.parse(JSON.stringify(sv))); check(re && re.h === -1 && re.f === s.f && re.t === s.t && re.u === s.u, 'Laden ' + seed); s = re; continue; }
        if (a <= 3) {                                             // irgendein Wagen, evtl. falsch
          const k = rnd(3), j = rnd(S.trains[k].n), res = L.drop(s, k, j), right = !L.filled(s, k, j) && L.num(s, k, j) === L.truck(s)[s.h];
          if (right) check(res.why === null, 'richtiger Wagen lädt nicht ' + seed); else check(res.why && res.next.f === s.f && res.next.u === s.u, 'falscher Wagen lädt ' + seed);
          s = res.next; continue;
        }
        const [k, j] = hw[rnd(hw.length)], res = L.drop(s, k, j);
        check(res.why === null, 'Tipp-Wagen passt nicht ' + seed); s = res.next;
      }
      // nach jedem Zug: restliche Zahlen (Lkw jetzt + später) = Zahlen leerer Wagen
      const rest = []; L.truck(s).forEach((v, i) => { if (s.u[i] === '0') rest.push(v); }); for (let t = s.t + 1; t < S.trucks.length; t++) rest.push(...S.trucks[t]);
      const empty = []; S.trains.forEach((t, k) => t.nums.forEach((v, j) => { if (!L.filled(s, k, j)) empty.push(v); }));
      check(rest.sort().join() === empty.sort().join(), 'Rest ≠ leere Wagen ' + seed);
    }
    check(L.done(s), 'Runde nicht fertig ' + seed + ' nach ' + steps);
    check(L.nextTruck(s) === null, 'nach dem Ende noch ein Lkw ' + seed);
    check([0, 1, 2].every(k => L.trainFull(s, k)), 'Zug nicht voll ' + seed);
  }
}
// kaputte Stände
const bad = [null, {}, { v: 'w' }, { v: 'w', seed: 3, f: '0', t: 0, u: '0' }, { seed: 3, f: '000000000000', t: 0, u: '0' }, { v: 'w', seed: 3, f: '100000000000', t: 0, u: '0'.repeat(L.setup(3).trucks[0].length) }, { v: 'w', seed: 3, f: '000000000000', t: 99, u: '0' }];
bad.forEach((b, i) => check(L.restore(b) === null, 'kaputter Stand wird geladen ' + i));
check(L.restore(L.save(L.start(9))) !== null, 'Anfangsstand lässt sich nicht laden');
console.log('Seeds 2000, Verläufe', runs, 'Handgriffe', moves, 'Lkw je Runde', JSON.stringify(sizes));
console.log(ok ? 'ALLES IN ORDNUNG' : 'FEHLER GEFUNDEN'); process.exit(ok ? 0 : 1);
