/* =====================================================================
   REGELN: POLIZEIWACHE SCHRIFTZUG (ohne Grafik; geprüft mit node pruefen.js)
   schild: 7 Buchstaben (Teil i = Buchstabe WORD[i]) in 7 Umrisse; o = Reihenfolge am Boden, r[i] = so oft noch drehen (genau 3 sind verdreht),
           p = angebrachte Teile, m = belegte Umrisse (Bitmasken). Beide I passen auf beide I-Plätze.
   licht:  Blaulicht anbringen (g), dann einschalten (a). linien: 2 Striche (l). auto: Polizeiauto parkt (c). band: Band durchschneiden (b).
   ===================================================================== */
const SchildLogik = (() => {
  const WORD = 'POLIZEI', N = WORD.length, ALL = (1 << N) - 1, HINT_AT = 2, TURN = [0, 2, 4, 5];   // TURN = Teile, die verdreht liegen dürfen (P, L, Z, E; O und I sähe man es nicht an)
  const rnd = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function start() {
    let o; do o = mix([...WORD].map((_, i) => i)); while (o.map(i => WORD[i]).join('') === WORD);
    const r = [0, 0, 0, 0, 0, 0, 0]; for (const i of mix(TURN.slice()).slice(0, 3)) r[i] = i === 4 ? 1 : 1 + rnd(3);   // Z sieht nach einer halben Drehung wieder richtig aus
    return { o, r, p: 0, m: 0, g: 0, a: 0, l: 0, c: 0, b: 0, fails: 0 };
  }
  const part = s => s.m !== ALL ? 'schild' : !s.g ? 'licht' : !s.a ? 'an' : s.l < 2 ? 'linien' : !s.c ? 'auto' : !s.b ? 'band' : 'done';
  const turn = (s, i) => { if (!s.r[i]) return false; s.r[i]--; return true; };
  // Teil i in Umriss j: 'ok' | 'voll' | 'dreh' | 'falsch' (zählt als Fehler)
  function put(s, i, j) {
    if (part(s) !== 'schild' || s.p >> i & 1 || !(j >= 0 && j < N) || s.m >> j & 1) return 'voll';
    if (s.r[i]) return 'dreh';
    if (WORD[i] !== WORD[j]) { s.fails++; return 'falsch'; }
    s.p |= 1 << i; s.m |= 1 << j; s.fails = 0; return 'ok';
  }
  const hint = (s, i) => { for (let j = 0; j < N; j++) if (!(s.m >> j & 1) && WORD[j] === WORD[i]) return j; return -1; };
  const step = (s, k) => { const p = part(s); if (p !== k) return false; if (k === 'licht') s.g = 1; else if (k === 'an') s.a = 1; else if (k === 'linien') s.l++; else if (k === 'auto') s.c = 1; else if (k === 'band') s.b = 1; else return false; return true; };
  const pack = s => ({ o: s.o.slice(), r: s.r.slice(), p: s.p, m: s.m, g: s.g, a: s.a, l: s.l, c: s.c, b: s.b, f: s.fails });
  function restore(z) {
    const s = start(); if (!z || typeof z !== 'object') return s;
    if (Array.isArray(z.o) && z.o.slice().sort().join() === '0,1,2,3,4,5,6') s.o = z.o.slice();
    if (Array.isArray(z.r) && z.r.length === N && z.r.every((v, i) => Number.isInteger(v) && v >= 0 && v <= 3 && (!v || TURN.includes(i)))) s.r = z.r.slice();
    const p = (z.p | 0) & ALL, m = (z.m | 0) & ALL, let_ = q => [...WORD].filter((_, i) => q >> i & 1).sort().join('');
    if (let_(p) === let_(m)) { s.p = p; s.m = m; }
    s.fails = Math.max(0, z.f | 0);
    if (s.m === ALL && z.g) { s.g = 1; if (z.a) { s.a = 1; s.l = Math.max(0, Math.min(2, z.l | 0)); if (s.l === 2 && z.c) { s.c = 1; if (z.b) s.b = 1; } } }
    return s;
  }
  return { WORD, N, HINT_AT, TURN, start, part, turn, put, hint, step, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = SchildLogik;
