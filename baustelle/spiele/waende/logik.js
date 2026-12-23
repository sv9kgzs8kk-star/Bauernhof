/* =====================================================================
   REGELN: POLIZEIWACHE WÄNDE AUFRICHTEN (ohne Grafik; geprüft mit node pruefen.js)
   6 Wände aus POLICE_PLAN.walls. Wand i an Kante j legen: passt nur, wenn i = j. Dann mit der Winde hochziehen (Züge nach Länge), dann die nächste.
   Danach 2 Dachteile. Reihenfolge der Wände und der Dachteile ist egal.
   ===================================================================== */
const WandLogik = (() => {
  const P = typeof POLICE_PLAN !== 'undefined' ? POLICE_PLAN : require('../../../gemeinsam/polizei.js').POLICE_PLAN;
  const W = P.walls, N = W.length, ALL = (1 << N) - 1, D = P.roof.length, HINT_AT = 2;
  const PULLS = W.map(w => w.n >= 8 ? 3 : w.n >= 4 ? 2 : 1);
  const main = w => w.open.some(o => o.k === 'door') ? 'door' : w.open.some(o => o.k === 'bars') ? 'bars' : 'win';
  const start = () => ({ m: 0, k: -1, t: 0, d: 0, fails: 0 });
  const part = s => s.k >= 0 ? 'seil' : s.m !== ALL ? 'wand' : s.d !== (1 << D) - 1 ? 'dach' : 'done';
  const up = (s, i) => !!(s.m >> i & 1);
  // 'ok' | 'lang' | 'kurz' | 'art' (Länge passt, aber falsche Öffnung) | 'falsch'
  function place(s, i, j) {
    if (part(s) !== 'wand' || !W[i] || !W[j] || up(s, i) || up(s, j)) return 'falsch';
    if (i === j) { s.k = i; s.t = 0; s.fails = 0; return 'ok'; }
    s.fails++; return W[i].n > W[j].n ? 'lang' : W[i].n < W[j].n ? 'kurz' : 'art';
  }
  // Ein Zug an der Winde: 'ok' | 'steht'
  function pull(s) { if (s.k < 0) return 'falsch'; if (++s.t < PULLS[s.k]) return 'ok'; s.m |= 1 << s.k; s.k = -1; s.t = 0; return 'steht'; }
  const nextRoof = s => { for (let i = 0; i < D; i++) if (!(s.d >> i & 1)) return i; return -1; };
  function roof(s, i) { if (part(s) !== 'dach' || !(i >= 0 && i < D) || s.d >> i & 1) return false; s.d |= 1 << i; return true; }
  const pack = s => ({ m: s.m, k: s.k, t: s.t, d: s.d, f: s.fails });
  function restore(z) {
    const s = start(); if (!z || typeof z !== 'object') return s;
    s.m = (z.m | 0) & ALL; s.fails = Math.max(0, z.f | 0);
    if (Number.isInteger(z.k) && z.k >= 0 && z.k < N && !up(s, z.k)) { s.k = z.k; s.t = Math.max(0, Math.min(PULLS[z.k] - 1, z.t | 0)); }
    if (s.m === ALL) s.d = (z.d | 0) & ((1 << D) - 1);
    return s;
  }
  return { P, W, N, D, HINT_AT, PULLS, main, start, part, up, place, pull, nextRoof, roof, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = WandLogik;
