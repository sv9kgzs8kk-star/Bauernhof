/* =====================================================================
   GLEISE – Spielregel ohne Grafik (auch mit node testbar: require)
   Gleis 1 „Was kommt zuerst?“: erst 5 Schwellen, dann 2 Schienen, dann 4 lockere Schrauben.
   Das Kind wählt jedes Mal selbst, was dran ist.
   Zustand s = { i: Gleis 0–2, m: [Bitmaske Schwellen, Schienen, Schrauben], fails }  (Gleis 2 und 3 haben eigene Felder, siehe unten)
   Gleis 2 „Welche Schiene passt?“ (i = 1): 4 Lücken in der Länge GAP (in Schwellen), 4 Schienenstücke PIECE (2, 3, 3, 4).
     Ein Stück passt nur in eine Lücke gleicher Länge (zu kurz / zu lang = zurück). Danach 3 Schrauben an den Stößen (c).
     Zustand { i: 1, a: [Stück je Lücke oder -1], c: Bitmaske Schrauben, fails }
   Gleis 3 „Fehlersuche“ (i = 2): 3 Fehler (schiefe Schwelle, fehlende Schwelle, lockere Schraube), jeder braucht sein Werkzeug TOOL
     (0 Hammer, 1 Schwelle, 2 Schlüssel). Reihenfolge frei, falsches Werkzeug = nichts passiert. Zustand { i: 2, f: Bitmaske behoben, fails }
   NACH JEDER ÄNDERUNG an PARTS oder COUNT: node pruefen.js
   ===================================================================== */
const GleisLogik = (() => {
  const PARTS = ['schwelle', 'schiene', 'schraube'], COUNT = [5, 2, 4];
  const GAP = [3, 4, 2, 3], PIECE = [2, 3, 3, 4], JOINTS = 3;     // Gleis 2: Lücken und Stücke (in Schwellen)
  const TOOL = [0, 1, 2], FAULTS = 3;                              // Gleis 3: Fehler k braucht Werkzeug TOOL[k]
  const bitsOf = (v, n) => { let c = 0; for (let k = 0; k < n; k++) c += v >> k & 1; return c; };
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
  /* ---------- Gleis 2 ---------- */
  const startFit = () => ({ i: 1, a: [-1, -1, -1, -1], c: 0, fails: 0 });
  const fitted = s => s.a.filter(v => v >= 0).length;
  const fitDone = s => fitted(s) === GAP.length;
  const screwed = s => bitsOf(s.c, JOINTS);
  const fitAllDone = s => fitDone(s) && screwed(s) === JOINTS;
  // Stück t in Lücke k legen: { why: null } passt, sonst 'zukurz' | 'zulang' | 'nein' (mit next = Fehlversuch gezählt)
  function fit(s, t, k) {
    if (s.i !== 1 || t < 0 || t >= PIECE.length || k < 0 || k >= GAP.length || s.a.includes(t) || s.a[k] >= 0) return { why: 'nein' };
    if (PIECE[t] === GAP[k]) { const a = s.a.slice(); a[k] = t; return { why: null, next: { i: 1, a, c: s.c, fails: fitDone({ a }) ? 0 : s.fails } }; }
    return { why: PIECE[t] < GAP[k] ? 'zukurz' : 'zulang', next: { i: 1, a: s.a.slice(), c: s.c, fails: s.fails + 1 } };
  }
  // Schraube n am Stoß festdrehen (erst wenn alle Stücke liegen)
  function screw(s, n) {
    if (s.i !== 1 || !fitDone(s) || n < 0 || n >= JOINTS || (s.c >> n & 1)) return { why: 'nein' };
    return { why: null, next: { i: 1, a: s.a.slice(), c: s.c | 1 << n, fails: 0 } };
  }
  /* ---------- Gleis 3 ---------- */
  const startFault = () => ({ i: 2, f: 0, fails: 0 });
  const fixed = s => bitsOf(s.f, FAULTS);
  const faultDone = s => fixed(s) === FAULTS;
  // Fehler k mit Werkzeug w beheben: { why: null, next } oder { why: 'falsch', next (Fehlversuch) }
  function fix(s, k, w) {
    if (s.i !== 2 || k < 0 || k >= FAULTS || (s.f >> k & 1) || w < 0 || w > 2) return { why: 'nein' };
    if (TOOL[k] === w) return { why: null, next: { i: 2, f: s.f | 1 << k, fails: 0 } };
    return { why: 'falsch', next: { i: 2, f: s.f, fails: s.fails + 1 } };
  }
  // Ist das Gleis (i) fertig?
  const trackDone = s => s.i === 0 ? done(s) : s.i === 1 ? fitAllDone(s) : faultDone(s);
  const startTrack = i => i === 0 ? start() : i === 1 ? startFit() : startFault();
  // Gespeicherten Stand prüfen (kaputt, alt oder schon fertig → null)
  function restore(b) {
    if (b && (b.i | 0) === 1) {
      if (!Array.isArray(b.a) || b.a.length !== GAP.length) return null;
      const a = b.a.map(v => v | 0), c = b.c | 0;
      if (a.some((v, k) => v < -1 || v >= PIECE.length || (v >= 0 && PIECE[v] !== GAP[k])) || new Set(a.filter(v => v >= 0)).size !== a.filter(v => v >= 0).length) return null;
      const s = { i: 1, a, c, fails: Math.max(0, b.fails | 0) };
      if (c < 0 || c >= 1 << JOINTS || (c && !fitDone(s)) || fitAllDone(s)) return null;
      return s;
    }
    if (b && (b.i | 0) === 2) {
      const f = b.f | 0;
      if (f < 0 || f >= 1 << FAULTS || f === (1 << FAULTS) - 1) return null;
      return { i: 2, f, fails: Math.max(0, b.fails | 0) };
    }
    if (!b || !Array.isArray(b.m) || b.m.length !== PARTS.length || (b.i | 0) !== 0) return null;
    const s = { i: 0, m: b.m.map(v => v | 0), fails: Math.max(0, b.fails | 0) };
    if (s.m.some((v, p) => v < 0 || v > full(p))) return null;
    if (done(s) || s.m.some((v, p) => p > next(s) && v !== 0)) return null;
    return s;
  }
  return { PARTS, COUNT, GAP, PIECE, JOINTS, TOOL, FAULTS, start, count, next, done, started, choose, place, restore, startFit, fitted, fitDone, screwed, fit, screw, startFault, fixed, fix, trackDone, startTrack };
})();
if (typeof module !== 'undefined') module.exports = GleisLogik;
