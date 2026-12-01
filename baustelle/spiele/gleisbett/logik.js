/* =====================================================================
   GLEISBETT – Spielregel ohne Grafik (auch mit node testbar: require)
   Drei Gleise, je ein Loch im Schotter (3, 4, 5 Felder). Kipper bringen 1, 2 oder 3 Haufen.
   Je Loch gibt es höchstens `trips` Fahrten. Zu große Ladung wird abgelehnt (zählt nicht).
   Fahrten verbraucht und Loch nicht voll: Radlader räumt aus (clear), neuer Versuch.
   Volles Loch: mit der Walze glatt walzen, dann kommt das nächste.
   Zustand s = { i: Loch 0–2 (3 = fertig), d: [Ladungen im Loch], r: Bitmaske gewalzter Felder, fails }
   NACH JEDER ÄNDERUNG an GAPS oder LOADS: node pruefen.js
   ===================================================================== */
const BettLogik = (() => {
  const GAPS = [{ need: 3, trips: 1, col: 3 }, { need: 4, trips: 2, col: 3 }, { need: 5, trips: 2, col: 2 }];   // col = erste Loch-Spalte (0–7)
  const LOADS = [1, 2, 3], MAX = Math.max(...LOADS);
  const start = () => ({ i: 0, d: [], r: 0, fails: 0 });
  const filled = s => s.d.reduce((a, b) => a + b, 0);
  const gap = s => GAPS[s.i];
  const rem = s => gap(s).need - filled(s);
  const tripsLeft = s => gap(s).trips - s.d.length;
  // 'kipp' (Kipper wählen) | 'raeumen' (Radlader) | 'walz' | 'fertig'
  function phase(s) {
    if (s.i >= GAPS.length) return 'fertig';
    if (rem(s) === 0) return 'walz';
    return tripsLeft(s) > 0 ? 'kipp' : 'raeumen';
  }
  // Kipper mit `load` Haufen schicken: { why: null, next } oder { why: 'zuviel' }
  function dump(s, load) {
    if (phase(s) !== 'kipp' || !LOADS.includes(load)) return { why: 'nein' };
    if (load > rem(s)) return { why: 'zuviel' };
    return { why: null, next: { i: s.i, d: s.d.concat(load), r: 0, fails: s.fails } };
  }
  const clear = s => ({ i: s.i, d: [], r: 0, fails: s.fails + 1 });
  // Feld k (0 = links im Loch) glatt walzen; alle glatt → nächstes Loch
  function roll(s, k) {
    if (phase(s) !== 'walz' || k < 0 || k >= gap(s).need) return s;
    const r = s.r | (1 << k);
    return r === (1 << gap(s).need) - 1 ? { i: s.i + 1, d: [], r: 0, fails: 0 } : { i: s.i, d: s.d, r, fails: s.fails };
  }
  // Größte Ladung, mit der das Loch noch voll werden kann (für den Tipp nach zwei Fehlversuchen), 0 = keine
  function hint(s) {
    if (phase(s) !== 'kipp') return 0;
    for (const l of [...LOADS].reverse()) if (l <= rem(s) && rem(s) - l <= MAX * (tripsLeft(s) - 1)) return l;
    return 0;
  }
  // Gespeicherten Stand prüfen (kaputt oder alt → null)
  function restore(b) {
    if (!b || !Array.isArray(b.d)) return null;
    const s = { i: b.i | 0, d: b.d.map(l => l | 0), r: b.r | 0, fails: Math.max(0, b.fails | 0) };
    if (s.i < 0 || s.i >= GAPS.length || s.d.length > gap(s).trips || s.d.some(l => !LOADS.includes(l)) || rem(s) < 0) return null;
    if (s.r < 0 || s.r >= (1 << gap(s).need) - 1 || (s.r && rem(s) !== 0)) return null;
    return s;
  }
  return { GAPS, LOADS, start, filled, gap, rem, tripsLeft, phase, dump, clear, roll, hint, restore };
})();
if (typeof module !== 'undefined') module.exports = BettLogik;
