/* =====================================================================
   GLEISE – Spielregel ohne Grafik (auch mit node testbar: require)
   Gleis 1 „Was kommt zuerst?“: erst 5 Schwellen, dann 2 Schienen, dann 4 lockere Schrauben.
   Das Kind wählt jedes Mal selbst, was dran ist.
   Zustand s = { i: Gleis (bisher nur 0), m: [Bitmaske Schwellen, Schienen, Schrauben], fails }
   NACH JEDER ÄNDERUNG an PARTS oder COUNT: node pruefen.js
   ===================================================================== */
const GleisLogik = (() => {
  const PARTS = ['schwelle', 'schiene', 'schraube'], COUNT = [5, 2, 4];
  const full = p => (1 << COUNT[p]) - 1;
  const start = () => ({ i: 0, m: [0, 0, 0], fails: 0 });
  const count = (s, p) => { let n = 0; for (let k = 0; k < COUNT[p]; k++) n += s.m[p] >> k & 1; return n; };
  // Welcher Teil ist dran? 0–2, -1 = Gleis fertig
  const next = s => s.m.findIndex((v, p) => v !== full(p));
  const done = s => next(s) < 0;
  // Angefangen, aber noch nicht fertig → beim Wiederkommen direkt weiterlegen
  const started = s => !done(s) && s.m[next(s)] !== 0;
  // Teil p wählen: { why: null } richtig, { why: 'zufrueh' | 'schon', next } falsch (zählt für den Tipp)
  function choose(s, p) {
    const n = next(s);
    if (n < 0 || p < 0 || p >= PARTS.length) return { why: 'nein' };
    if (p === n) return { why: null };
    return { why: p < n ? 'schon' : 'zufrueh', next: { i: s.i, m: s.m.slice(), fails: s.fails + 1 } };
  }
  // Stück k von Teil p einbauen
  function place(s, p, k) {
    if (p !== next(s) || k < 0 || k >= COUNT[p] || (s.m[p] >> k & 1)) return { why: 'nein' };
    const m = s.m.slice(); m[p] |= 1 << k;
    return { why: null, next: { i: s.i, m, fails: m[p] === full(p) ? 0 : s.fails } };
  }
  // Gespeicherten Stand prüfen (kaputt, alt oder schon fertig → null)
  function restore(b) {
    if (!b || !Array.isArray(b.m) || b.m.length !== PARTS.length || (b.i | 0) !== 0) return null;
    const s = { i: 0, m: b.m.map(v => v | 0), fails: Math.max(0, b.fails | 0) };
    if (s.m.some((v, p) => v < 0 || v > full(p))) return null;
    if (done(s) || s.m.some((v, p) => p > next(s) && v !== 0)) return null;
    return s;
  }
  return { PARTS, COUNT, start, count, next, done, started, choose, place, restore };
})();
if (typeof module !== 'undefined') module.exports = GleisLogik;
