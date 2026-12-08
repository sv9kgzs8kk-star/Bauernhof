/* Regeln der Variante Autos (Michael 07.12.; ohne Grafik), geprüft mit node apruefen.js
   Zwei Züge nacheinander (Michael 07.12.), jeder bringt 6 Autos (je 2 × A, B, C, gemischt). Adrian fährt sie nacheinander über die Rampe in die Reihe mit ihrem Buchstaben (je Reihe höchstens 4).
   Danach halten Lkw auf der Straße: 4 Lkw mit A, B, C oder 2 Lkw mit A, B, C und 3 Lkw mit je 2 verschiedenen Buchstaben (Michael: mindestens 2, besser 3 verschiedene).
   Auto in der Reihe antippen = fährt auf den Lkw, wenn er den Buchstaben noch braucht. Die Lkw brauchen zusammen genau die 12 Autos → nie eine Sackgasse.
   Zustand { v: 'a', seed, u: Autos schon geparkt (in Zugreihenfolge), t: aktueller Lkw, f: Plätze des Lkw belegt (Bitmaske) } */
const AutoLogik = (() => {
  const LET = ['A', 'B', 'C'], TRAIN = 6, N = 12;
  function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function setup(seed) {
    const r = rng(seed * 7919 + 13);
    const cars = shuffle(['A', 'A', 'B', 'B', 'C', 'C'], r).concat(shuffle(['A', 'A', 'B', 'B', 'C', 'C'], r));
    const abc = () => shuffle(['A', 'B', 'C'], r);
    const trucks = r() < .5 ? [abc(), abc(), abc(), abc()] : shuffle([abc(), abc(), ['A', 'B'], ['B', 'C'], ['A', 'C']], r).map(p => shuffle(p.slice(), r));
    return { cars, trucks };
  }
  const start = seed => ({ v: 'a', seed, u: 0, t: 0, f: 0 });
  const unloading = s => s.u < N;
  const done = s => s.t >= setup(s.seed).trucks.length;
  const nextCar = s => unloading(s) ? setup(s.seed).cars[s.u] : null;
  function loaded(s, l) {                                                      // schon auf Lkw geladene Autos mit Buchstabe l
    const T = setup(s.seed).trucks; let n = 0;
    for (let i = 0; i < Math.min(s.t, T.length); i++) n += T[i].filter(x => x === l).length;
    if (s.t < T.length) T[s.t].forEach((x, j) => { if (x === l && (s.f >> j & 1)) n++; });
    return n;
  }
  const inRow = (s, l) => setup(s.seed).cars.slice(0, s.u).filter(x => x === l).length - loaded(s, l);
  // Auto (das nächste vom Zug) in Reihe row parken. why: 'falsch' (anderer Buchstabe, zählt als Fehler)
  function park(s, row) {
    if (!unloading(s) || LET.indexOf(row) < 0) return { next: s, why: 'weg' };
    if (row !== nextCar(s)) return { next: s, why: 'falsch' };
    return { next: Object.assign({}, s, { u: s.u + 1 }) };
  }
  // Auto aus Reihe l auf den Lkw. why: 'zug' (erst abladen), 'braucht' (Lkw braucht l nicht mehr), 'leer' (Reihe leer)
  function load(s, l) {
    if (unloading(s)) return { next: s, why: 'zug' };
    const T = setup(s.seed).trucks; if (s.t >= T.length) return { next: s, why: 'weg' };
    const j = T[s.t].findIndex((x, i) => x === l && !(s.f >> i & 1));
    if (j < 0) return { next: s, why: 'braucht' };
    if (inRow(s, l) <= 0) return { next: s, why: 'leer' };
    let f = s.f | 1 << j, t = s.t;
    const full = f === (1 << T[s.t].length) - 1;
    return { next: Object.assign({}, s, { f, t }), slot: j, full };
  }
  const truckGone = s => { const T = setup(s.seed).trucks; return Object.assign({}, s, { t: s.t + 1, f: 0 }); };   // voller Lkw fährt weg
  const truckFull = s => { const T = setup(s.seed).trucks; return s.t < T.length && s.f === (1 << T[s.t].length) - 1; };
  const needs = s => { const T = setup(s.seed).trucks; return s.t < T.length ? T[s.t].filter((x, i) => !(s.f >> i & 1)) : []; };
  const save = s => ({ v: 'a', seed: s.seed, u: s.u, t: s.t, f: s.f });
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'a') return null;
    const seed = o.seed | 0, u = o.u | 0, t = o.t | 0, f = o.f | 0;
    if (seed < 1 || u < 0 || u > N || t < 0) return null;
    const T = setup(seed).trucks; if (t > T.length || (u < N && (t || f))) return null;
    if (t < T.length ? (f < 0 || f >= 1 << T[t].length) : f) return null;
    let s = { v: 'a', seed, u, t, f }; if (truckFull(s)) s = truckGone(s);   // voll gespeichert = schon weggefahren
    return s;
  }
  return { LET, TRAIN, N, setup, start, unloading, done, nextCar, inRow, park, load, truckGone, truckFull, needs, save, restore };
})();
if (typeof module !== 'undefined') module.exports = AutoLogik;
