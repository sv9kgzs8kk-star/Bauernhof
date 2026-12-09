/* Regeln der Variante Rangieren (Michael 09.12., ohne Grafik), geprüft mit node gpruefen.js
   Gleis 2: Lok links, der Zug wächst nach rechts. Gleis 1 und 3 sind Abstellgleise (links Prellbock, rechts Weiche zu Gleis 2):
   von einem Abstellgleis kann nur der vorderste (rechte) Wagen weg. Wagen tragen Zahlen, an den Zug kommen sie der Reihe nach (kleinste zuerst).
   Steht der gesuchte Wagen hinten, muss Adrian die Wagen davor auf das andere Abstellgleis umstellen.
   Eine Runde = 3 Züge (Durchgänge w 0–2): 4 Wagen ohne Umstellen (Zahlen ab 1), 5 Wagen mit genau 1 Umstellen, 5 Wagen mit genau 2 (Zahlen bis 20).
   „Umstellen“ zählt die kleinste nötige Zahl von Fahrten zwischen den Abstellgleisen (Breitensuche). Mit 2 Abstellgleisen à CAP ≥ Wagenzahl gibt es nie eine Sackgasse.
   Zustand { v: 'g', seed, w, a: Gleis 1 (links → rechts), b: Gleis 3, k: schon am Zug } */
const RangierLogik = (() => {
  const ROUNDS = 3, CAP = 6, PLAN = [{ n: 4, moves: 0 }, { n: 5, moves: 1 }, { n: 5, moves: 2 }];
  function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  const key = (a, b, k) => a.join(',') + '|' + b.join(',') + '|' + k;
  // kleinste Zahl von Umstell-Fahrten bis alle Wagen am Zug sind (Wagen an den Zug zählen nicht)
  function minMoves(a, b, nums, k) {
    let frontier = [[a, b, k]], seen = new Set([key(a, b, k)]);
    for (let d = 0; d <= 12; d++) {
      // erst alles, was ohne Umstellen geht (0-Kanten), auffüllen
      const q = frontier.slice(); const all = [];
      while (q.length) {
        const [x, y, kk] = q.pop(); all.push([x, y, kk]);
        if (kk === nums.length) return d;
        for (const [p, o] of [[x, y], [y, x]]) if (p.length && p[p.length - 1] === nums[kk]) {
          const np = p.slice(0, -1), st = p === x ? [np, y, kk + 1] : [x, np, kk + 1], kx = key(...st);
          if (!seen.has(kx)) { seen.add(kx); q.push(st); }
        }
      }
      const next = [];
      for (const [x, y, kk] of all) for (const dir of [0, 1]) {
        const p = dir ? y : x, o = dir ? x : y; if (!p.length || o.length >= CAP) continue;
        const np = p.slice(0, -1), no = o.concat(p[p.length - 1]), st = dir ? [no, np, kk] : [np, no, kk], kx = key(...st);
        if (!seen.has(kx)) { seen.add(kx); next.push(st); }
      }
      frontier = next;
    }
    return 99;
  }
  const memo = {};
  function setup(seed, w) {
    const id = seed + ':' + w; if (memo[id]) return memo[id];
    const r = rng(seed * 92821 + w * 131 + 7), P = PLAN[w];
    const start = w === 0 ? 1 : 1 + Math.floor(r() * (21 - P.n));            // Zahlen bis 20
    const nums = Array.from({ length: P.n }, (_, i) => start + i);
    let a, b, tries = 0;
    do {
      const sh = nums.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
      const cut = 1 + Math.floor(r() * (P.n - 1)); a = sh.slice(0, cut); b = sh.slice(cut);
    } while (minMoves(a, b, nums, 0) !== P.moves && ++tries < 5000);
    return (memo[id] = { nums, a, b, moves: P.moves });
  }
  function start(seed, w = 0) { const S = setup(seed, w); return { v: 'g', seed, w, a: S.a.slice(), b: S.b.slice(), k: 0 }; }
  const nums = s => s.w >= ROUNDS ? [] : setup(s.seed, s.w).nums;
  const next = s => s.k < nums(s).length ? nums(s)[s.k] : null;
  const trainDone = s => s.k >= nums(s).length;
  const done = s => s.w >= ROUNDS;
  const track = (s, t) => t === 1 ? s.a : s.b;
  const top = (s, t) => { const p = track(s, t); return p.length ? p[p.length - 1] : null; };
  // Wagen vom Abstellgleis from (1 oder 3) nach to (1, 3 oder 'zug')
  function move(s, from, to) {
    if (trainDone(s) || (from !== 1 && from !== 3)) return { next: s, why: 'weg' };
    const p = track(s, from); if (!p.length) return { next: s, why: 'leer' };
    const car = p[p.length - 1], n = Object.assign({}, s, { a: s.a.slice(), b: s.b.slice() });
    if (to === 'zug') {
      if (car !== next(s)) return { next: s, why: 'falsch', car };
      track(n, from).pop(); n.k = s.k + 1; return { next: n, car, coupled: true, full: trainDone(n) };
    }
    if (to === from) return { next: s, why: 'gleich' };
    if (to !== 1 && to !== 3) return { next: s, why: 'weg' };
    if (track(s, to).length >= CAP) return { next: s, why: 'voll' };
    track(n, from).pop(); track(n, to).push(car); return { next: n, car };
  }
  const nextTrain = s => s.w + 1 >= ROUNDS ? { v: 'g', seed: s.seed, w: ROUNDS, a: [], b: [], k: 0 } : start(s.seed, s.w + 1);
  // Hinweis: wo steht der gesuchte Wagen, und muss erst umgestellt werden?
  function hint(s) {
    const x = next(s); if (x === null) return null;
    const t = s.a.includes(x) ? 1 : 3, p = track(s, t);
    return p[p.length - 1] === x ? { from: t, to: 'zug' } : { from: t, to: t === 1 ? 3 : 1 };
  }
  const left = s => minMoves(s.a, s.b, nums(s), s.k);
  const save = s => ({ v: 'g', seed: s.seed, w: s.w, a: s.a.slice(), b: s.b.slice(), k: s.k });
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'g') return null;
    const seed = o.seed | 0, w = o.w | 0, k = o.k | 0;
    if (seed < 1 || w < 0 || w > ROUNDS || !Array.isArray(o.a) || !Array.isArray(o.b)) return null;
    if (w === ROUNDS) return { v: 'g', seed, w, a: [], b: [], k: 0 };
    const N = setup(seed, w).nums, a = o.a.map(x => x | 0), b = o.b.map(x => x | 0);
    if (k < 0 || k > N.length || a.length > CAP || b.length > CAP) return null;
    const rest = a.concat(b).sort((x, y) => x - y).join(','), want = N.slice(k).join(',');
    if (rest !== want) return null;
    let s = { v: 'g', seed, w, a, b, k };
    if (trainDone(s)) s = nextTrain(s);                                          // voll gespeichert = schon weggefahren
    return s;
  }
  return { ROUNDS, CAP, PLAN, setup, start, nums, next, trainDone, done, top, move, nextTrain, hint, left, minMoves, save, restore };
})();
if (typeof module !== 'undefined') module.exports = RangierLogik;
