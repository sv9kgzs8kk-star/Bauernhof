/* Prüft die Variante Rangieren: node gpruefen.js
   2000 Seeds × 3 Züge: Wagenzahl und Umstell-Zahl wie geplant (4/0, 5/1, 5/2), Zahlen fortlaufend und ≤ 20, beide Abstellgleise belegt.
   Zufallsverläufe: falsche Züge ändern nichts, nie Sackgasse (Lösung immer erreichbar), Hinweis führt immer zum Ziel, Speichern/Laden. */
const L = require('./glogik.js');
let ok = true, maxTries = 0; const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
const K = s => JSON.stringify([s.w, s.a, s.b, s.k]);
for (let seed = 1; seed <= 2000; seed++) {
  for (let w = 0; w < 3; w++) {
    const S = L.setup(seed, w), P = L.PLAN[w];
    check(S.nums.length === P.n && S.nums[S.nums.length - 1] <= 20 && S.nums.every((x, i) => i === 0 || x === S.nums[i - 1] + 1), 'Zahlen ' + seed + '/' + w);
    check(L.minMoves(S.a, S.b, S.nums, 0) === P.moves, 'Umstellen ' + seed + '/' + w + ' ' + JSON.stringify(S));
    check(S.a.length && S.b.length, 'leeres Gleis ' + seed);
    if (w === 0) check(S.nums[0] === 1, 'erster Zug ab 1');
  }
  let s = L.start(seed), r = seed * 13 % 997, steps = 0;
  const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (!L.done(s) && steps++ < 2000) {
    check(L.left(s) < 99, 'Sackgasse ' + K(s));
    const useHint = rnd() < .6, h = L.hint(s);
    const from = useHint ? h.from : (rnd() < .5 ? 1 : 3), to = useHint ? h.to : [1, 3, 'zug'][Math.floor(rnd() * 3)];
    const before = K(s), res = L.move(s, from, to);
    if (res.why) check(K(res.next) === before, 'falsch ändert etwas');
    else if (useHint) check(L.left(res.next) <= L.left(s), 'Hinweis führt weg vom Ziel');
    s = res.next; if (L.trainDone(s)) s = L.nextTrain(s);
    if (!L.done(s)) { const b = L.restore(JSON.parse(JSON.stringify(L.save(s)))); check(b && K(b) === K(s), 'Speichern/Laden ' + K(s)); }
  }
  check(L.done(s), 'nicht fertig ' + seed);
}
for (const bad of [null, {}, { v: 'z', seed: 3 }, { v: 'g', seed: 0, a: [], b: [] }, { v: 'g', seed: 5, w: 0, a: [1, 2], b: [9], k: 0 }, { v: 'g', seed: 5, w: 1, a: 'x', b: [] }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
console.log((ok ? 'OK: ' : 'FEHLER: ') + '2000 Seeds × 3 Züge (4 Wagen ohne, 5 mit 1, 5 mit 2 Umstellen), Zufallsverläufe ohne Sackgasse, Hinweis führt zum Ziel, falsch ändert nichts, Speichern/Laden');
process.exit(ok ? 0 : 1);
