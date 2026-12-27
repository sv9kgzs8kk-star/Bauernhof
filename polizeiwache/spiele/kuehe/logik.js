/* Regeln vom Einsatz KÜHE AUF DER STRASSE ohne Grafik, geprüft mit node pruefen.js.
   Straßen: 3 Spalten × 3 Zeilen Kreuzungen; jede Zeile führt links und rechts hinaus zu einem Platz ('L0'..'R2'), senkrechte Stücke v[c][r] (Zeile r bis r+1) können fehlen (Baustelle).
   Kühe laufen immer geradeaus. Ein schräges Gatter (1 = '/', -1 = '\') auf einer Kreuzung lenkt sie um die Ecke, wie eine Kugel an der Bande. Kein Weg geradeaus und kein Gatter = sie bleiben stehen ('halt'). */
const KuhLogik = (() => {
  const C = 3, R = 3, HINT_AT = 2, GROUPS = [1, 2, 2], LEN = [22, 32, 42], rnd = n => Math.floor(Math.random() * n), DIR = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
  const TURN = { 1: { r: 'u', u: 'r', l: 'd', d: 'l' }, '-1': { r: 'd', d: 'r', l: 'u', u: 'l' } };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // start: { s: 'T', c } von oben oder { s: 'L'|'R', r } von der Seite. gates: { 'c,r': 1|-1 }. Ergebnis: nodes = Kreuzungen, end = Platz oder 'halt'
  function walk(m, gates) {
    let c, r, d; if (m.start.s === 'T') { c = m.start.c; r = 0; d = 'd'; } else { r = m.start.r; c = m.start.s === 'L' ? 0 : C - 1; d = m.start.s === 'L' ? 'r' : 'l'; } const nodes = [];
    for (let n = 0; n < 40; n++) {
      nodes.push([c, r]); const g = gates[c + ',' + r]; if (g) d = TURN[g][d]; const [x, y] = DIR[d];
      if (y && (y < 0 ? r === 0 || !m.v[c][r - 1] : r === R - 1 || !m.v[c][r])) return { nodes, end: 'halt', d };
      c += x; r += y; if (c < 0) return { nodes, end: 'L' + r, d }; if (c >= C) return { nodes, end: 'R' + r, d };
    }
    return { nodes, end: 'halt', d };
  }
  // Alle Lösungen mit genau n Gattern (nur Gatter, die auf dem Weg liegen: Tiefensuche entlang des Wegs)
  function solve(m, n) {
    const out = [], go = (g, k) => { const w = walk(m, g); if (!k) { if (w.end === m.goal) out.push(g); return; } const last = Object.keys(g).pop(), from = last ? w.nodes.map(q => q.join()).lastIndexOf(last) + 1 : 0; for (let i = from; i < w.nodes.length; i++) { const q = w.nodes[i].join(); if (q in g) continue; for (const o of [1, -1]) go(Object.assign({}, g, { [q]: o }), k - 1); } };
    go({}, n); return out;
  }
  // Karte mit genau n nötigen Gattern
  function make(n) {
    for (;;) {
      const v = Array.from({ length: C }, () => Array.from({ length: R - 1 }, () => n === 1 || Math.random() < .72)), start = n === 2 ? { s: 'L', r: rnd(R) } : { s: 'T', c: rnd(2) * 2 }, sides = ['L0', 'L1', 'L2', 'R0', 'R1', 'R2'].filter(q => q !== start.s + start.r), goal = sides[rnd(sides.length)], m = { v, start, goal, n };
      if (start.s === 'T' && !v[start.c][0] && n > 1) continue; let less = false; for (let k = 0; k < n; k++) if (solve(m, k).length) less = true; if (less) continue; const s = solve(m, n); if (!s.length || s.length > (n === 1 ? 2 : 4)) continue;
      m.wrong = {}; const W = mix(['blumen', 'bad', 'markt', 'tor', 'waesche']); sides.filter(q => q !== goal).forEach((q, i) => m.wrong[q] = W[i % W.length]); return m;
    }
  }
  // Hinweis: Lösung, die am besten zu den stehenden Gattern passt; ergibt die Stelle und Richtung eines Gatters, das noch fehlt oder falsch steht
  function hint(m, gates) { const S = solve(m, m.n), fit = g => Object.keys(g).filter(k => gates[k] === g[k]).length, b = S.sort((a, c) => fit(c) - fit(a))[0]; const k = Object.keys(b).find(q => gates[q] !== b[q]); return k ? { k, o: b[k] } : null; }
  return { C, R, HINT_AT, GROUPS, LEN, mix, walk, solve, make, hint };
})();
if (typeof module !== 'undefined') module.exports = KuhLogik;
