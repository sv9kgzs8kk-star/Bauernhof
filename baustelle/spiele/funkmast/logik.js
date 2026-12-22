/* =====================================================================
   REGELN: POLIZEIWACHE FUNKMAST (ohne Grafik; geprüft mit node pruefen.js)
   mast:  4 Teile, o = Reihenfolge auf dem Lkw, n = so viele stehen (Teil 0 = breitestes, unten). Es passt nur Teil n.
   haken: 3 Seile an 3 Ringe (h = Bitmaske).
   spann: a[i] = so oft muss Seil i noch gezogen werden (kleinster Wert immer 0). Die 3 Seile ziehen im Winkel von 120°, zusammen heben sie sich auf:
          ein falscher Zug lässt sich mit den beiden anderen Seilen ausgleichen, darum nie eine Sackgasse. Alle 0 = Mast steht gerade.
   funk:  2 Streifenwagen nacheinander, k = ihre Kanäle (1–5), r = so viele erreicht.
   ===================================================================== */
const MastLogik = (() => {
  const N = 4, CH = 5, HINT_AT = 2, MAX = 6, V = [[-.866, -.5], [.866, -.5], [0, 1]];
  const LEANS = [[3, 1, 0], [3, 0, 1], [1, 3, 0], [0, 3, 1], [1, 0, 3], [0, 1, 3], [2, 2, 0], [2, 0, 2], [0, 2, 2]];
  const ORDERS = [[2, 0, 3, 1], [1, 3, 0, 2], [3, 1, 2, 0], [1, 2, 0, 3]];
  const rnd = n => Math.floor(Math.random() * n), sum = a => a[0] + a[1] + a[2];
  function start() { const k = 1 + rnd(CH), k2 = 1 + (k + rnd(CH - 1)) % CH; return { o: rnd(ORDERS.length), n: 0, h: 0, a: LEANS[rnd(LEANS.length)].slice(), k: [k, k2], r: 0, fails: 0 }; }
  const part = s => s.n < N ? 'mast' : s.h !== 7 ? 'haken' : sum(s.a) ? 'spann' : s.r < 2 ? 'funk' : 'done';
  function stack(s, i) { if (part(s) !== 'mast' || i < s.n) return false; if (i !== s.n) { s.fails++; return false; } s.n++; s.fails = 0; return true; }
  function hook(s, i) { if (part(s) !== 'haken' || i < 0 || i > 2 || s.h >> i & 1) return false; s.h |= 1 << i; return true; }
  // 'gut' | 'schief' (Mast steht danach schiefer) | 'fest' (geht nicht weiter) | 'gerade' (fertig)
  function pull(s, i) {
    if (part(s) !== 'spann') return 'fest';
    const b = s.a.slice(), bad = b[i] === 0; if (bad) { b[0]++; b[1]++; b[2]++; } b[i]--;
    if (bad && (sum(b) > MAX || Math.hypot(...pos(b)) > 3.6)) { s.fails++; return 'fest'; }
    s.a = b; if (bad) { s.fails++; return 'schief'; } s.fails = 0; return sum(b) ? 'gut' : 'gerade';
  }
  const hint = s => s.a.indexOf(Math.max(...s.a));
  const pos = a => [-(a[0] * V[0][0] + a[1] * V[1][0] + a[2] * V[2][0]), -(a[0] * V[0][1] + a[1] * V[1][1] + a[2] * V[2][1])];   // Lage der Spitze in Zügen
  function talk(s, c) { if (part(s) !== 'funk') return false; if (c !== s.k[s.r]) { s.fails++; return false; } s.r++; s.fails = 0; return true; }
  const pack = s => ({ o: s.o, n: s.n, h: s.h, a: s.a.slice(), k: s.k.slice(), r: s.r, f: s.fails });
  function restore(z) {
    const s = start(); if (!z || typeof z !== 'object') return s;
    const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
    s.o = int(z.o, 0, ORDERS.length - 1, s.o); s.n = int(z.n, 0, N, 0); s.fails = int(z.f, 0, 99, 0);
    if (Array.isArray(z.k) && z.k.length === 2 && z.k.every(c => int(c, 1, CH, 0)) && z.k[0] !== z.k[1]) s.k = z.k.slice();
    if (Array.isArray(z.a) && z.a.length === 3 && z.a.every(c => int(c, 0, MAX, -1) >= 0) && Math.min(...z.a) === 0 && sum(z.a) <= MAX) s.a = z.a.slice();
    if (s.n === N) s.h = int(z.h, 0, 7, 0);
    if (s.h !== 7 && !sum(s.a)) s.a = LEANS[0].slice();
    if (part(s) === 'funk') s.r = int(z.r, 0, 2, 0);
    return s;
  }
  return { N, CH, HINT_AT, MAX, V, LEANS, ORDERS, start, part, stack, hook, pull, hint, pos, talk, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = MastLogik;
