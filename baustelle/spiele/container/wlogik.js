/* =====================================================================
   GÜTERBAHNHOF BETRIEB, VARIANTE WÜRFEL – Spielregel ohne Grafik (auch mit node testbar: require)  (Michael 02.12.)
   Auf jedem der 3 Gleise steht ein Zug: Gleis 2 (Mitte) 5 Wagen, Gleis 1 und 3 zufällig 3 und 4 Wagen = 12 Wagen.
   Jeder Wagen trägt Würfelaugen 1–6, innerhalb eines Zuges jede Zahl höchstens einmal.
   Immer nur ein Lkw: er bringt 1–3 Container mit Würfelaugen. Die Lkw-Ladungen sind von Anfang an festgelegt (alle 12 Wagen-Zahlen gemischt
   und in Ladungen zu 1–3 geteilt). Weil ein Container mit Zahl n auf JEDEN leeren Wagen mit n passt und die verbleibenden Zahlen dadurch immer
   genau den leeren Wagen entsprechen, gibt es nie eine Sackgasse, egal welchen Wagen Adrian wählt.
   Ein voller Zug fährt ab. Runde fertig = alle 12 Wagen beladen.
   Stand s = { seed, f, t, u, h, fails }: f = 12 Zeichen '0'/'1' (Wagen beladen; Reihenfolge Zug auf Gleis 1, 2, 3, je Wagen von links),
   t = Nummer des aktuellen Lkw, u = Zeichen je Container des Lkw ('1' = schon abgeladen), h = Container am Haken (-1 keiner), fails = Fehlversuche in Folge.
   NACH JEDER ÄNDERUNG: node wpruefen.js
   ===================================================================== */
const WuerfelLogik = (() => {
  const LENS = [3, 4, 5];
  const rng = seed => { let a = (seed | 0) + 0x2545F491 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cache = new Map();
  // Aufbau einer Runde aus dem Seed: trains[k] = { n, nums } für Gleis k (0 = oben, 1 = Mitte, 2 = unten), trucks = Ladungen (Zahlen), col = Farbe je Container (zufällig, ohne Bezug zur Zahl)
  function setup(seed) {
    if (cache.has(seed)) return cache.get(seed);
    const r = rng(seed), outer = r() < .5 ? [3, 4] : [4, 3], lens = [outer[0], 5, outer[1]];
    const trains = lens.map(n => ({ n, nums: shuffle([1, 2, 3, 4, 5, 6], r).slice(0, n) }));
    const all = shuffle(trains.flatMap(t => t.nums), r), trucks = [];
    let i = 0;
    while (i < all.length) { const k = Math.min(1 + Math.floor(r() * 3), all.length - i); trucks.push(all.slice(i, i + k)); i += k; }
    const cols = trucks.map(tr => tr.map(() => Math.floor(r() * 4)));
    const off = []; let o = 0; for (const t of trains) { off.push(o); o += t.n; }
    const res = { trains, trucks, cols, off, total: o };
    cache.set(seed, res); return res;
  }
  const mk = (s, o) => Object.assign({}, s, o);
  const put = (str, i, c) => str.slice(0, i) + c + str.slice(i + 1);
  const start = seed => { const S = setup(seed | 0); return { seed: seed | 0, f: '0'.repeat(S.total), t: 0, u: '0'.repeat(S.trucks[0].length), h: -1, fails: 0 }; };
  const wagon = (s, k, j) => setup(s.seed).off[k] + j;                       // Wagen j von Zug k → Stelle in f
  const num = (s, k, j) => setup(s.seed).trains[k].nums[j];
  const filled = (s, k, j) => s.f[wagon(s, k, j)] === '1';
  const trainFull = (s, k) => { const S = setup(s.seed); for (let j = 0; j < S.trains[k].n; j++) if (!filled(s, k, j)) return false; return true; };
  const truck = s => setup(s.seed).trucks[s.t] || [];
  const truckCols = s => setup(s.seed).cols[s.t] || [];
  const truckEmpty = s => s.h < 0 && [...s.u].every(c => c === '1');
  const done = s => s.h < 0 && [...s.f].every(c => c === '1');
  // Container i vom Lkw heben
  function lift(s, i) {
    if (s.h >= 0 || i < 0 || i >= s.u.length || s.u[i] !== '0') return { why: 'nein' };
    return { why: null, next: mk(s, { h: i }) };
  }
  // Container am Haken auf Wagen j von Zug k setzen, oder 'back' (zurück auf den Lkw, ohne Fehler, z. B. beim Drehen)
  function drop(s, k, j) {
    if (s.h < 0) return { why: 'nein' };
    if (k === 'back') return { why: null, next: mk(s, { h: -1 }) };
    const S = setup(s.seed);
    if (!S.trains[k] || j < 0 || j >= S.trains[k].n) return { why: 'nein', next: mk(s, { h: -1 }) };
    if (filled(s, k, j)) return { why: 'voll', next: mk(s, { h: -1, fails: s.fails + 1 }) };
    if (num(s, k, j) !== truck(s)[s.h]) return { why: 'falsch', next: mk(s, { h: -1, fails: s.fails + 1 }) };
    return { why: null, next: mk(s, { f: put(s.f, wagon(s, k, j), '1'), u: put(s.u, s.h, '1'), h: -1, fails: 0 }) };
  }
  // passende leere Wagen für den Container am Haken (Tipp nach 2 Fehlern): Liste [k, j]
  function hintWagons(s) {
    if (s.h < 0) return [];
    const S = setup(s.seed), n = truck(s)[s.h], out = [];
    S.trains.forEach((t, k) => t.nums.forEach((v, j) => { if (v === n && !filled(s, k, j)) out.push([k, j]); }));
    return out;
  }
  const hintLift = s => s.h >= 0 ? -1 : s.u.indexOf('0');
  // nächster Lkw (null = keiner mehr, Runde fertig)
  function nextTruck(s) {
    const S = setup(s.seed); if (s.t + 1 >= S.trucks.length) return null;
    return mk(s, { t: s.t + 1, u: '0'.repeat(S.trucks[s.t + 1].length), h: -1, fails: 0 });
  }
  const save = s => ({ v: 'w', seed: s.seed, f: s.f, t: s.t, u: s.u });
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'w' || !Number.isInteger(o.seed) || !Number.isInteger(o.t) || typeof o.f !== 'string' || typeof o.u !== 'string') return null;
    const S = setup(o.seed);
    if (o.t < 0 || o.t >= S.trucks.length || o.f.length !== S.total || !/^[01]+$/.test(o.f) || o.u.length !== S.trucks[o.t].length || !/^[01]+$/.test(o.u)) return null;
    // Stimmigkeit: beladene Wagen = abgeladene Container aller bisherigen Lkw (als Zahlenmenge)
    const loaded = [], placed = [];
    S.trains.forEach((t, k) => t.nums.forEach((v, j) => { if (o.f[S.off[k] + j] === '1') loaded.push(v); }));
    for (let i = 0; i < o.t; i++) placed.push(...S.trucks[i]);
    S.trucks[o.t].forEach((v, i) => { if (o.u[i] === '1') placed.push(v); });
    if (loaded.sort().join() !== placed.sort().join()) return null;
    return { seed: o.seed, f: o.f, t: o.t, u: o.u, h: -1, fails: 0 };
  }
  const WHY = { falsch: 'Zähl nochmal!', voll: 'Da ist schon einer drauf!' };
  return { LENS, setup, start, num, filled, trainFull, truck, truckCols, truckEmpty, done, lift, drop, hintWagons, hintLift, nextTruck, save, restore, WHY };
})();
if (typeof module !== 'undefined') module.exports = WuerfelLogik;
