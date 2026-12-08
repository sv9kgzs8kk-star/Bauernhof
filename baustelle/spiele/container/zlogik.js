/* Regeln der Variante Autozug (Michael 08.12.; umgekehrt zu Autos, ohne Grafik), geprüft mit node zpruefen.js
   4 Lkw bringen nacheinander je 3 Autos (zusammen je 4 × A, B, C; jeder Lkw mindestens 2 verschiedene Buchstaben). Adrian fährt jedes Auto selbst in die Reihe
   mit seinem Buchstaben (das hinterste vom Lkw zuerst). Danach kommen 2 Autozüge mit je 6 leeren Plätzen, auf jedem Platz ein Buchstabe (je 2 × A, B, C).
   **Reihenfolge zählt** (Michael): beladen wird von vorne nach hinten; dran ist immer der vorderste freie Platz. Reihe antippen = vorderstes Auto der Reihe fährt hin,
   nur wenn der Buchstabe passt. Alle 12 Autos stehen vor dem ersten Zug in den Reihen → es fehlt nie ein Auto (keine Sackgasse).
   Zustand { v: 'z', seed, t: Lkw, u: Autos vom aktuellen Lkw abgeladen, w: Zug, k: Plätze des Zugs beladen } */
const ZugLogik = (() => {
  const LET = ['A', 'B', 'C'], TRUCKS = 4, PER = 3, TRAINS = 2, SLOTS = 6, N = 12;
  function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const memo = {};
  function setup(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed * 7907 + 29), pool = ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'C', 'C', 'C', 'C'];
    let trucks;
    do { const c = shuffle(pool.slice(), r); trucks = [0, 1, 2, 3].map(t => c.slice(t * PER, t * PER + PER)); } while (trucks.some(t => new Set(t).size < 2));
    const trains = [0, 1].map(() => shuffle(['A', 'A', 'B', 'B', 'C', 'C'], r));
    return (memo[seed] = { trucks, trains, cars: trucks.flat() });   // cars: Auto i = Lkw floor(i/3), Platz i%3 (0 = hinten)
  }
  const start = seed => ({ v: 'z', seed, t: 0, u: 0, w: 0, k: 0 });
  const unloading = s => s.t < TRUCKS;
  const done = s => s.w >= TRAINS;
  const parked = s => s.t * PER + s.u;                                           // so viele Autos sind schon von den Lkw
  const nextCar = s => unloading(s) ? setup(s.seed).cars[parked(s)] : null;
  const want = s => !unloading(s) && !done(s) ? setup(s.seed).trains[s.w][s.k] : null;
  function loadedOf(s, l) { const T = setup(s.seed).trains; let n = 0; for (let w = 0; w < Math.min(s.w, TRAINS); w++) n += T[w].filter(x => x === l).length; if (s.w < TRAINS) n += T[s.w].slice(0, s.k).filter(x => x === l).length; return n; }
  const inRow = (s, l) => setup(s.seed).cars.slice(0, parked(s)).filter(x => x === l).length - loadedOf(s, l);
  // Auto i, das auf Zug w Platz k steht: das m-te abgeladene Auto mit diesem Buchstaben (m = so viele gleiche Buchstaben davor)
  function carOnSlot(seed, w, k) { const { trains, cars } = setup(seed), l = trains[w][k]; let m = 0; for (let a = 0; a < w; a++) m += trains[a].filter(x => x === l).length; m += trains[w].slice(0, k).filter(x => x === l).length; return cars.map((c, i) => c === l ? i : -1).filter(i => i >= 0)[m]; }
  function park(s, row) {
    if (!unloading(s) || LET.indexOf(row) < 0 || s.u >= PER) return { next: s, why: 'weg' };
    if (row !== nextCar(s)) return { next: s, why: 'falsch' };
    return { next: Object.assign({}, s, { u: s.u + 1 }), empty: s.u + 1 === PER };
  }
  const truckEmpty = s => unloading(s) && s.u >= PER;
  const truckGone = s => Object.assign({}, s, { t: s.t + 1, u: 0 });
  function load(s, row) {
    if (unloading(s) || done(s) || s.k >= SLOTS) return { next: s, why: 'weg' };
    if (row !== want(s)) return { next: s, why: 'falsch' };
    if (inRow(s, row) <= 0) return { next: s, why: 'leer' };
    return { next: Object.assign({}, s, { k: s.k + 1 }), full: s.k + 1 === SLOTS };
  }
  const trainFull = s => !unloading(s) && !done(s) && s.k >= SLOTS;
  const trainGone = s => Object.assign({}, s, { w: s.w + 1, k: 0 });
  const save = s => ({ v: 'z', seed: s.seed, t: s.t, u: s.u, w: s.w, k: s.k });
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'z') return null;
    const seed = o.seed | 0, t = o.t | 0, u = o.u | 0, w = o.w | 0, k = o.k | 0;
    if (seed < 1 || t < 0 || t > TRUCKS || u < 0 || u > PER || w < 0 || w > TRAINS || k < 0 || k > SLOTS) return null;
    if ((t < TRUCKS && (w || k)) || (t === TRUCKS && u) || (w === TRAINS && k)) return null;
    let s = { v: 'z', seed, t, u, w, k };
    if (truckEmpty(s)) s = truckGone(s); if (trainFull(s)) s = trainGone(s);   // leer/voll gespeichert = schon weggefahren
    return s;
  }
  return { LET, TRUCKS, PER, TRAINS, SLOTS, N, setup, start, unloading, done, parked, nextCar, want, inRow, carOnSlot, park, truckEmpty, truckGone, load, trainFull, trainGone, save, restore };
})();
if (typeof module !== 'undefined') module.exports = ZugLogik;
