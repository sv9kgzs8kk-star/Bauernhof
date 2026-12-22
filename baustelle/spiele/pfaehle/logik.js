/* =====================================================================
   REGELN: POLIZEIWACHE PFÄHLE RAMMEN (ohne Grafik; geprüft mit node pruefen.js)
   4 Pfähle stecken verschieden tief. rest = Streifen, die noch über der gelben Schnur sind. Gewicht n Stufen hochziehen (1–MAXH) = der Pfahl geht n Streifen tiefer.
   Er muss GENAU bis zur Schnur: n > rest = zu tief, er wird wieder hochgezogen (Stand bleibt). Danach Bodenplatte.
   ===================================================================== */
const RammLogik = (() => {
  const MAXH = 3, HINT_AT = 2, LEN = 7;                       // LEN = Streifen je Pfahl
  const SETS = [[2, 4, 5, 6], [3, 4, 6, 5], [2, 5, 4, 6]];    // rest je Pfahl; der erste geht mit einem Schlag
  const N = SETS[0].length;
  const start = l => { l = ((l | 0) % SETS.length + SETS.length) % SETS.length; return { l, i: 0, r: SETS[l][0], p: 0, fails: 0 }; };
  const part = s => s.i < N ? 'ramm' : !s.p ? 'platte' : 'done';
  const rest = (s, k) => k < s.i ? 0 : k === s.i ? s.r : SETS[s.l][k];
  // 'tief' (zu fest, nichts ändert sich) | 'ok' | 'fertig' (Pfahl sitzt) | 'falsch'
  function strike(s, n) {
    if (part(s) !== 'ramm' || !(n >= 1 && n <= MAXH)) return 'falsch';
    if (n > s.r) { s.fails++; return 'tief'; }
    s.r -= n; s.fails = 0;
    if (s.r) return 'ok';
    s.i++; s.r = s.i < N ? SETS[s.l][s.i] : 0; return 'fertig';
  }
  const hint = s => part(s) === 'ramm' ? Math.min(MAXH, s.r) : 0;
  function lay(s) { if (part(s) !== 'platte') return false; s.p = 1; return true; }
  const pack = s => ({ l: s.l, i: s.i, r: s.r, p: s.p, f: s.fails });
  function restore(z) {
    const s = start(z && z.l); if (!z || typeof z !== 'object') return s;
    s.i = Math.max(0, Math.min(N, z.i | 0)); const full = s.i < N ? SETS[s.l][s.i] : 0;
    s.r = s.i < N ? ((z.r | 0) >= 1 && (z.r | 0) <= full ? z.r | 0 : full) : 0;
    s.p = s.i === N && z.p ? 1 : 0; s.fails = Math.max(0, z.f | 0);
    return s;
  }
  return { MAXH, HINT_AT, LEN, SETS, N, start, part, rest, strike, hint, lay, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = RammLogik;
