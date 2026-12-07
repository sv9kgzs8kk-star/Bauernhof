/* Regeln fürs Markieren der Parkfläche (ohne Grafik), geprüft mit node pruefen.js
   Je Reihe (A, B, C): Farbe wählen (ph 0) → Linie malen (ph 1) → Buchstaben nachspuren (ph 2). Buchstaben als Striche im Raster 10 × 14 (x nach rechts, y nach unten).
   Ein Strich gilt als fertig, wenn COVER der Punkte berührt wurden (Finger höchstens TOL Einheiten daneben); Richtung egal. Linie fertig ab LINE_DONE. */
const MarkLogik = (() => {
  const ROWS = ['A', 'B', 'C'], TOL = 1.6, COVER = .85, LINE_DONE = .9, STEP = .35;
  const LETTERS = {
    A: [[[1, 14], [5, 0]], [[5, 0], [9, 14]], [[2.6, 8.5], [7.4, 8.5]]],
    B: [[[2, 0], [2, 14]], [[2, 0], [6, 0], [8, 1.5], [8, 5.5], [6, 7], [2, 7]], [[2, 7], [7, 7], [9, 8.8], [9, 12.2], [7, 14], [2, 14]]],
    C: [[[9, 2], [7.5, 0], [2.5, 0], [1, 2], [1, 12], [2.5, 14], [7.5, 14], [9, 12]]]
  };
  function sample(poly) {                                                     // Strich in gleichmäßige Punkte zerlegen
    const pts = [];
    for (let i = 0; i < poly.length - 1; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / STEP));
      for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
    }
    pts.push(poly[poly.length - 1]); return pts;
  }
  const strokes = l => LETTERS[l].map(sample);
  const start = () => ({ r: 0, ph: 0 });
  // Fingerpunkt (in Rastereinheiten) auf Strich: markiert getroffene Punkte in hit (Array aus true/false), gibt Anteil zurück
  function trace(pts, hit, x, y) { for (let i = 0; i < pts.length; i++) if (!hit[i] && Math.hypot(pts[i][0] - x, pts[i][1] - y) <= TOL) hit[i] = true; return hit.filter(Boolean).length / pts.length; }
  const strokeDone = (hit) => hit.filter(Boolean).length / hit.length >= COVER;
  const next = st => st.ph < 2 ? { r: st.r, ph: st.ph + 1 } : st.r < 2 ? { r: st.r + 1, ph: 0 } : { r: 3, ph: 0 };   // r 3 = fertig
  const done = st => st.r >= 3;
  function restore(o) {
    if (!o || typeof o !== 'object') return null;
    const r = o.r | 0, ph = o.ph | 0;
    if (r < 0 || r > 2 || ph < 0 || ph > 2) return null;
    return { r, ph };
  }
  return { ROWS, LETTERS, TOL, COVER, LINE_DONE, sample, strokes, start, trace, strokeDone, next, done, restore };
})();
if (typeof module !== 'undefined') module.exports = MarkLogik;
