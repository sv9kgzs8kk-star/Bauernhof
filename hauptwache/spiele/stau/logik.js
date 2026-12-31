/* Regeln des gemeinsamen Einsatzes STAU (ohne Grafik). Prüfen mit: node pruefen.js
   Stadtplan: 5 × 4 Kreuzungen, Straßen dazwischen (Kante = 'kleinere-größere' Kreuzung). Einige Straßen fehlen (Park), einige haben Stau. */
const StauLogik = (() => {
  const HINT_AT = 2, ORDER = ['heli', 'rtw', 'heli', 'rtw'], C = 5, Z = 4, N = C * Z, JAMS = [3, 4];
  const rint = n => Math.floor(Math.random() * n), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, key = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
  const ALL = []; for (let i = 0; i < N; i++) { if (i % C < C - 1) ALL.push(key(i, i + 1)); if (i + C < N) ALL.push(key(i, i + C)); }
  function path(roads, block, a, b) { const p = { [a]: -1 }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) { const w = []; for (let k = b; k !== -1; k = p[k]) w.unshift(k); return w; } for (const m of [n - 1, n + 1, n - C, n + C]) if (!(m in p) && roads.includes(key(n, m)) && !block.includes(key(n, m))) { p[m] = n; q.push(m); } } return null; }
  function plan(a, b, n) {                             // der kürzeste Weg ist verstopft, ein Umweg ist immer frei
    for (let g = 0; g < 5000; g++) {
      const roads = ALL.slice(); mix(ALL.slice()).slice(0, 4).forEach(e => roads.splice(roads.indexOf(e), 1)); const p0 = path(roads, [], a, b); if (!p0) continue; let ok = true; for (let i = 0; i < N; i++) if (!path(roads, [], a, i)) ok = false; if (!ok) continue;
      const jams = [], E = p0.slice(1).map((m, i) => key(p0[i], m)); jams.push(E[rint(E.length)]); for (const e of mix(roads.slice())) { if (jams.length >= n) break; const near = jams.some(j => j.split('-').some(q => e.split('-').includes(q))); if (!jams.includes(e) && !near && path(roads, jams.concat(e), a, b)) jams.push(e); }
      const p = path(roads, jams, a, b); if (jams.length === n && p && p.length > p0.length && p.length <= 11) return { roads, jams, found: [] };
    } return null; }
  function round(s) { const r = s.r, a = r ? s.b : C * (Z - 1), b = r ? 0 : (C - 1) + C * rint(2); let m = plan(a, b, JAMS[r]); while (!m) m = plan(a, b, JAMS[r]); Object.assign(s, m, { a, b, way: [a], extra: null, f: 0 }); return s; }
  const start = () => round({ ph: 0, f: 0, r: 0 });
  const turn = (s, k) => { if (ORDER[s.ph] === k) { s.f = 0; return true; } s.f++; return false; };
  function mark(s, e) { if (s.found.includes(e)) return 'schon'; if (!s.jams.includes(e)) { s.f++; return 'frei'; } s.found.push(e); s.f = 0; return s.found.length === s.jams.length ? 'alle' : 'ja'; }
  const missing = s => s.jams.filter(e => !s.found.includes(e));
  function go(s, n) {                                  // Weg bis zur Kreuzung n weitermalen: 'ok', 'ziel', 'zurueck', 'stau' oder ''
    const w = s.way, e = w[w.length - 1]; if (n === e) return ''; if (w.length > 1 && w[w.length - 2] === n) { w.pop(); return 'zurueck'; } const k = key(e, n); if (!s.roads.includes(k)) return ''; if (s.jams.includes(k)) { s.f++; return 'stau'; }
    const i = w.indexOf(n); if (i >= 0) { w.length = i + 1; return 'zurueck'; } w.push(n); return n === s.b ? 'ziel' : 'ok'; }
  const hint = s => path(s.roads, s.jams, s.way[s.way.length - 1], s.b);
  function surprise(s) {                               // zweite Fahrt: unterwegs entsteht ein neuer Stau; ab dort neu planen. Rückgabe: Stelle im Weg, an der der Wagen hält
    const w = s.way; for (const i of mix(Array.from({ length: Math.max(0, w.length - 2) }, (_, i) => i + 1))) { const e = key(w[i], w[i + 1]); if (path(s.roads, s.jams.concat(e), w[i], s.b)) { s.extra = e; return i; } } return -1; }
  function replan(s, i) { s.jams.push(s.extra); s.found.push(s.extra); s.way = [s.way[i]]; s.f = 0; }
  function next(s) { if (s.r) return false; s.r = 1; round(s); return true; }
  return { HINT_AT, ORDER, C, Z, N, ALL, key, path, start, round, turn, mark, missing, go, hint, surprise, replan, next };
})();
if (typeof module !== 'undefined') module.exports = StauLogik;
