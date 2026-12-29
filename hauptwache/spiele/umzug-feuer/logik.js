/* Regeln für den UMZUG DER FEUERWEHR (ohne Grafik; prüfen mit: node pruefen.js, neue Hof-Aufgaben suchen mit: node pruefen.js --suche)
   GERÄTE: 7 Geräte ins richtige Fahrzeug räumen (wie in EINSAETZE). HOF: 6 × 6 Felder, Fahrzeuge fahren nur vor und zurück; das Feuerwehrauto (Nr. 0, Reihe 2) muss rechts hinaus.
     Jeder Zug lässt sich zurücknehmen, deshalb keine Sackgasse. EINZUG: 3 Fahrzeuge, jedes durch sein Tor. */
const FeuerUmzug = (() => {
  const VEH = ['lf', 'dlk', 'rw'], GATE = { lf: 1, dlk: 2, rw: 3 }, HINT_AT = 2, N = 6, ROW = 2;
  const TOOLS = [{ k: 'hose', v: 'lf' }, { k: 'winch', v: 'rw' }, { k: 'ladder', v: 'dlk' }, { k: 'chainsaw', v: 'lf' }, { k: 'binder', v: 'rw' }, { k: 'cutter', v: 'lf' }, { k: 'jumpsheet', v: 'rw' }];
  // Hof-Aufgaben je Runde: [senkrecht?, Reihe bzw. Spalte, Länge, Anfang]; Nr. 0 = Feuerwehrauto
  const YARDS = [[[[0,2,3,0],[1,5,2,0],[1,5,3,2]],[[0,2,3,0],[0,4,3,3],[1,4,2,1]],[[0,2,3,0],[1,5,2,0],[1,3,2,1]]],[[[0,2,3,0],[0,3,3,2],[0,5,3,2],[0,0,2,0],[1,3,3,0]],[[0,2,3,0],[1,3,3,0],[0,4,3,2],[0,1,2,4],[0,5,2,2]],[[0,2,3,0],[1,3,3,0],[1,5,3,1],[1,4,2,3],[0,5,3,3]]],[[[0,2,3,0],[0,0,3,3],[0,5,3,3],[1,2,2,4],[1,1,2,4],[1,4,3,1],[1,3,2,1]],[[0,2,3,0],[1,1,2,4],[1,2,2,4],[1,0,2,4],[1,4,3,2],[1,3,3,0],[0,5,2,4]],[[0,2,3,0],[0,3,2,4],[1,0,3,3],[0,0,3,3],[0,3,2,2],[1,4,2,1],[1,2,2,0]]]];
  const cells = (c, p) => Array.from({ length: c[2] }, (_, i) => c[0] ? [c[1], p + i] : [p + i, c[1]]);     // [x, y]
  function grid(Y, pos, skip = -1) { const g = Array(N * N).fill(-1); Y.forEach((c, i) => { if (i !== skip) for (const [x, y] of cells(c, pos[i])) g[y * N + x] = i; }); return g; }
  function range(Y, pos, i) { const g = grid(Y, pos, i), c = Y[i], ok = p => cells(c, p).every(([x, y]) => g[y * N + x] < 0); let a = pos[i], b = pos[i]; while (a > 0 && ok(a - 1)) a--; while (b + c[2] < N && ok(b + 1)) b++; return [a, b]; }   // so weit kann Nr. i fahren
  function blocker(Y, pos) { const g = grid(Y, pos, 0); for (let x = pos[0] + Y[0][2]; x < N; x++) if (g[ROW * N + x] >= 0) return g[ROW * N + x]; return -1; }   // wer steht dem Feuerwehrauto im Weg?
  const out = (Y, pos) => pos[0] + Y[0][2] === N;
  function solve(Y, pos) {                                             // kürzeste Lösung als Liste [Nr, Ziel]
    const k0 = pos.join(), prev = new Map([[k0, null]]); let q = [pos.slice()];
    while (q.length) { const nq = []; for (const p of q) { if (out(Y, p)) { const r = []; let k = p.join(); while (prev.get(k)) { const [pk, m] = prev.get(k); r.unshift(m); k = pk; } return r; } for (let i = 0; i < Y.length; i++) { const [a, b] = range(Y, p, i); for (let t = a; t <= b; t++) if (t !== p[i]) { const n = p.slice(); n[i] = t; const k = n.join(); if (!prev.has(k)) { prev.set(k, [p.join(), [i, t]]); nq.push(n); } } } } q = nq; }
    return null;
  }
  const yard = s => YARDS[Math.min(s.r, 2)][s.l % YARDS[Math.min(s.r, 2)].length], first = Y => Y.map(c => c[3]);
  const start = (l = 0) => ({ ph: 'tools', a: 0, r: 0, l, p: [], g: 0, f: 0, n: 0 });   // a = Bitmaske Geräte, r = Hof-Runde, l = Aufgabe, p = Stellungen, g = eingezogen, n = Züge
  function tool(s, i, v) { if (s.ph !== 'tools' || s.a >> i & 1) return ''; if (TOOLS[i].v !== v) { s.f++; return 'falsch'; } s.a |= 1 << i; s.f = 0; return 'ok'; }
  const full = (s, v) => TOOLS.every((t, i) => t.v !== v || s.a >> i & 1), toolHint = s => TOOLS.findIndex((_, i) => !(s.a >> i & 1));
  function move(s, i, t) { const Y = yard(s), [a, b] = range(Y, s.p, i); t = Math.max(a, Math.min(b, t)); if (t === s.p[i]) return false; s.p[i] = t; s.n++; return true; }
  const best = s => solve(yard(s), first(yard(s))).length, stuck = s => s.n > best(s) + 2, hint = s => { const m = solve(yard(s), s.p); return m && m[0]; };
  const LINE = [2, 0, 1];                                              // Reihenfolge auf der Straße
  const now = s => VEH[LINE[s.g]];
  function gate(s, i) { if (s.ph !== 'halle' || s.g > 2) return ''; if (GATE[now(s)] !== i) { s.f++; return 'falsch'; } s.g++; s.f = 0; return 'ok'; }
  function next(s) {
    if (s.ph === 'tools' && s.a === (1 << TOOLS.length) - 1) { s.ph = 'hof'; s.r = 0; s.p = first(yard(s)); s.f = s.n = 0; return true; }
    if (s.ph === 'hof' && out(yard(s), s.p)) { s.r++; s.f = s.n = 0; if (s.r > 2) { s.ph = 'halle'; s.p = []; s.g = 0; } else s.p = first(yard(s)); return true; } return false;
  }
  const pack = s => ({ ph: s.ph, a: s.a, r: s.r, l: s.l, p: s.p.slice(), g: s.g, f: s.f, n: s.n });
  function restore(z, l = 0) {
    if (!z || !['tools', 'hof', 'halle'].includes(z.ph)) return start(l); const s = start(Math.max(0, z.l | 0)), all = (1 << TOOLS.length) - 1; s.ph = z.ph; s.a = z.ph === 'tools' ? (z.a | 0) & all : all; s.f = Math.max(0, z.f | 0);
    if (z.ph === 'halle') { s.r = 3; s.g = Math.max(0, Math.min(3, z.g | 0)); } if (z.ph === 'hof') { s.r = Math.max(0, Math.min(2, z.r | 0)); s.n = Math.max(0, z.n | 0); const Y = yard(s), p = Array.isArray(z.p) && z.p.length === Y.length ? z.p.map(q => q | 0) : first(Y), g = Array(N * N).fill(0); let ok = true; Y.forEach((c, i) => { if (p[i] < 0 || p[i] + c[2] > N) ok = false; else for (const [x, y] of cells(c, p[i])) if (g[y * N + x]++) ok = false; }); s.p = ok ? p : first(Y); } return s;
  }
  return { VEH, GATE, HINT_AT, N, ROW, TOOLS, YARDS, LINE, cells, grid, range, blocker, out, solve, yard, first, start, tool, full, toolHint, move, best, stuck, hint, now, gate, next, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = FeuerUmzug;
