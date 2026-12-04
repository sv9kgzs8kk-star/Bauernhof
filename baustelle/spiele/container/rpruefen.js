/* Prüft die Rechen-Regel (nur zum Entwickeln): node rpruefen.js
   Für viele Seeds: Aufgaben richtig (Ergebnis 1–9, Zahlen einstellig, nie 0), jeder Container passt auf genau einen Platz (Größe + Ergebnis),
   jede verwendete Größe mindestens zweimal, Platz-Grenzen für Züge und Lkw, zufällige Spielverläufe mit falschen Plätzen, Speichern/Laden: nie eine Sackgasse. */
const L = require('./rlogik.js');
let ok = true, fails = 0, runs = 0, moves = 0;
const check = (c, t) => { if (!c) { ok = false; if (fails++ < 30) console.log('FEHLER: ' + t); } };
const stat = { plus: 0, minus: 0, n: {}, sizes: [0, 0, 0, 0] };
const sum = a => a.reduce((x, y) => x + y, 0);
for (let seed = 0; seed < 3000; seed++) {
  const S = L.setup(seed), N = S.slots.length;
  check(N >= 9 && N <= 11 && S.cont.length === N, 'Anzahl ' + seed);
  check(sum(S.trains[0]) <= 5 && sum(S.trains[2]) <= 6 && S.trains[0].length >= 2 && S.trains[2].length >= 2, 'Zuglänge ' + seed);
  check(S.trucks.length === 3 && S.trucks.every(t => t.length >= 1 && t.length <= 2 && sum(t) <= 3) && sum(S.trucks.flat()) <= 7, 'Lkw ' + seed);
  for (let w = 0; w < L.WAVES; w++) { const wc = S.cont.filter(c => c.w === w); check(wc.length >= 3 && wc.length <= 4 && sum(wc.map(c => c.size)) <= 8, 'Container-Zug ' + w + ' ' + seed); }
  S.cont.forEach((c, i) => {
    const res = c.op === '+' ? c.a + c.b : c.a - c.b;
    check(res === c.num && res >= 1 && res <= 9 && c.a >= 1 && c.a <= 9 && c.b >= 1 && c.b <= 9, 'Aufgabe ' + seed + ' ' + JSON.stringify(c));
    const match = S.slots.map((sl, si) => si).filter(si => S.slots[si].size === c.size && S.slots[si].num === c.num);
    check(match.length === 1 && match[0] === c.slot, 'nicht eindeutig ' + seed + ' Container ' + i);
    check(S.slots.filter(sl => sl.size === c.size).length >= 2, 'Größe nur einmal ' + seed);
    stat[c.op === '+' ? 'plus' : 'minus']++; stat.n[c.num] = (stat.n[c.num] || 0) + 1; stat.sizes[c.size]++;
  });
  check(new Set(S.cont.map(c => c.slot)).size === N, 'Platz doppelt ' + seed);
  check(JSON.stringify(L.setup(seed)) === JSON.stringify(S), 'nicht reproduzierbar ' + seed);
  for (let run = 0; run < 3; run++) {
    runs++;
    let s = L.start(seed), r = (seed * 131 + run * 17 + 7) % 2147483647, steps = 0;
    const rnd = n => { r = (r * 48271) % 2147483647; return r % n; };
    while (!L.done(s) && steps++ < 600) {
      moves++;
      if (L.waveDone(s)) { const n = L.nextWave(s); check(n !== null, 'kein Zug mehr, aber nicht fertig ' + seed); if (!n) break; s = n; continue; }
      if (s.h < 0) {
        const wc = L.waveCont(s), i = rnd(4) ? L.hintLift(s) : wc[rnd(wc.length)], res = L.lift(s, i);
        if (res.why) { check(L.placed(s, i), 'Heben abgelehnt ' + seed); continue; }
        s = res.next; continue;
      }
      const c = S.cont[s.h];
      check(!L.filled(s, c.slot), 'Sackgasse: Platz schon belegt ' + seed);
      const a = rnd(10);
      if (a === 0) { const b = L.drop(s, 'back'); check(b.next.h === -1 && b.next.fails === s.fails, 'zurück'); s = b.next; continue; }
      if (a === 1) { const re = L.restore(JSON.parse(JSON.stringify(L.save(s)))); check(re && re.h === -1 && re.f === s.f && re.w === s.w, 'Laden ' + seed); s = re; continue; }
      if (a <= 4) {
        const si = rnd(N), res = L.drop(s, si), right = si === c.slot;
        if (right) check(res.why === null, 'richtiger Platz lädt nicht ' + seed);
        else {
          check(res.why && res.next.f === s.f && res.next.fails === s.fails + 1, 'falscher Platz lädt ' + seed);
          const sl = S.slots[si];
          if (!L.filled(s, si)) check(res.why === (c.size > sl.size ? 'gross' : c.size < sl.size ? 'klein' : 'falsch'), 'falscher Grund ' + seed);
          if (res.next.fails >= L.HINT_AT) check(L.hintSlot(Object.assign({}, res.next, { h: s.h })) === c.slot, 'Tipp falsch ' + seed);
          else check(L.hintSlot(Object.assign({}, res.next, { h: s.h })) === -1, 'Tipp zu früh ' + seed);
        }
        s = res.next; continue;
      }
      const res = L.drop(s, c.slot); check(res.why === null, 'richtiger Platz lädt nicht ' + seed); s = res.next;
    }
    check(L.done(s), 'Runde nicht fertig ' + seed + ' nach ' + steps);
    check(L.nextWave(s) === null && s.w === L.WAVES - 1, 'Ende ' + seed);
    for (const k of [0, 2]) check(L.groupFull(s, 'train', k), 'Zug nicht voll ' + seed);
    for (const k of [0, 1, 2]) check(L.groupFull(s, 'truck', k), 'Lkw nicht voll ' + seed);
  }
}
const bad = [null, {}, { v: 'r' }, { v: 'w', seed: 1, w: 0, f: '0000000000' }, { v: 'r', seed: 1, w: 3, f: '0' }, { v: 'r', seed: 1, w: 0, f: 'x' }];
bad.forEach((b, i) => check(L.restore(b) === null, 'kaputter Stand ' + i));
const S1 = L.setup(1), late = S1.cont.find(c => c.w === 2), f = '0'.repeat(S1.slots.length).split(''); f[late.slot] = '1';
check(L.restore({ v: 'r', seed: 1, w: 0, f: f.join('') }) === null, 'späterer Container schon geladen wird akzeptiert');
check(L.restore(L.save(L.start(5))) !== null, 'Anfang lässt sich nicht laden');
console.log('Seeds 3000, Verläufe', runs, 'Handgriffe', moves, 'Plus/Minus', stat.plus, stat.minus, 'Größen', stat.sizes.slice(1).join('/'), 'Ergebnisse', JSON.stringify(stat.n));
console.log(ok ? 'ALLES IN ORDNUNG' : 'FEHLER GEFUNDEN'); process.exit(ok ? 0 : 1);
