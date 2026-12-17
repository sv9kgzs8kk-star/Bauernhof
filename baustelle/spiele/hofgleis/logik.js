/* =====================================================================
   Gleis zum Bauernhof: Regeln ohne Grafik (#177). Prüfen mit: node pruefen.js
   Raster von oben, das alte Gleis kommt links in Spalte 0 an. Gelbe Pflöcke stecken die Strecke ab, sie macht eine Kurve um einen Baum.
   Gleisstücke haben eine feste Form (werden nicht gedreht): H gerade waagrecht, und Bögen, benannt nach den zwei Seiten, die sie verbinden
   (WN = von links nach oben, SE = von unten nach rechts, WS = von links nach unten, NE = von oben nach rechts).
   Der Gleisbauzug steht immer am Gleisende; vor ihm leuchtet das nächste Feld. Passt das Stück zu den Pflöcken, legt der Kran es hin, dann fährt der Zug vor.
   Zustand { l: Strecke, o: Reihenfolge der Stücke auf dem Wagen, u: benutzt (Bitmaske über o), n: gelegte Stücke, p: Stücke, auf die der Zug schon vorgefahren ist, fails }.
   ===================================================================== */
const GleisLogik = (() => {
  // Strecken: Startzeile (dort endet das alte Gleis in Spalte 0) und die Felder der Reihe nach [Spalte, Zeile, Form]; Baum steht innen in der Kurve
  const LAYOUTS = [
    { row: 2, cells: [[1, 2, 'H'], [2, 2, 'WN'], [2, 1, 'SE'], [3, 1, 'H'], [4, 1, 'H']], tree: [3, 2], end: 1 },
    { row: 1, cells: [[1, 1, 'H'], [2, 1, 'WS'], [2, 2, 'NE'], [3, 2, 'H'], [4, 2, 'H']], tree: [3, 1], end: 2 },
    { row: 2, cells: [[1, 2, 'H'], [2, 2, 'H'], [3, 2, 'WN'], [3, 1, 'SE'], [4, 1, 'H']], tree: [4, 2], end: 1 },
  ];
  const WHY = { form: 'Das passt nicht zu den Pflöcken!', vor: 'Erst mit dem Zug vorfahren!', fertig: 'Das Gleis ist schon fertig!' };
  function start(rand = Math.random) {
    const l = Math.floor(rand() * LAYOUTS.length), o = LAYOUTS[l].cells.map(c => c[2]);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return { l, o, u: 0, n: 0, p: 0, fails: 0 };
  }
  const lay = st => LAYOUTS[st.l];
  const need = st => st.n < lay(st).cells.length ? lay(st).cells[st.n][2] : null;
  const left = st => st.o.map((k, i) => ({ k, i })).filter(e => !(st.u & (1 << e.i)));   // Stücke noch auf dem Wagen
  // Stück i vom Wagen ans Gleisende legen
  function place(st, i) {
    if (st.n >= lay(st).cells.length) return { why: 'fertig' };
    if (st.p < st.n) return { why: 'vor' };
    if (st.u & (1 << i)) return { why: 'fertig' };
    if (st.o[i] !== need(st)) return { why: 'form', next: { ...st, fails: st.fails + 1 } };
    return { next: { ...st, u: st.u | (1 << i), n: st.n + 1 } };
  }
  const canDrive = st => st.p < st.n;
  const drive = st => ({ ...st, p: st.n });
  const done = st => st.n === lay(st).cells.length && st.p === st.n;
  const hint = st => left(st).find(e => e.k === need(st));                    // passendes Stück auf dem Wagen
  const save = st => ({ l: st.l, o: st.o.join(','), u: st.u, n: st.n, p: st.p, f: st.fails });
  function restore(z) {
    if (!z || typeof z !== 'object' || !LAYOUTS[z.l | 0] || typeof z.o !== 'string') return null;
    const L = LAYOUTS[z.l | 0], o = z.o.split(','), n = z.n | 0, p = z.p | 0, u = z.u | 0;
    if (o.slice().sort().join() !== L.cells.map(c => c[2]).sort().join()) return null;
    if (n < 0 || n > L.cells.length || p < 0 || p > n) return null;
    let cnt = 0; for (let i = 0; i < o.length; i++) if (u & (1 << i)) cnt++;
    if (cnt !== n) return null;
    for (let k = 0; k < n; k++) { const ok = o.some((s, i) => (u & (1 << i)) && s === L.cells[k][2]); if (!ok) return null; }
    return { l: z.l | 0, o, u, n, p, fails: Math.max(0, z.f | 0) };
  }
  return { LAYOUTS, WHY, start, lay, need, left, place, canDrive, drive, done, hint, save, restore };
})();
if (typeof module !== 'undefined') module.exports = GleisLogik;
