/* Regeln für das ENTRÜMPELN der alten Polizeiwache (ohne Grafik; prüfen mit: node pruefen.js)
   Teil 1 'raus': 7 Bretter vor 4 Öffnungen abhebeln (liegen übereinander: immer erst das oberste), 4 × Unkraut zupfen. Teil 2 'zelle': 4 Schrauben, 3 Gitterteile, dann Pritsche, Eimer, vertrocknete Pflanze.
   Alles kommt in den passenden Container: Holz, Grünes, Metall. Ein Ding ist { k, i }: b = Brett, w = Unkraut, c = Sachen aus der Zelle (0 Gitter links, 1 Gittertür, 2 Gitter rechts, 3 Pritsche, 4 Eimer, 5 Pflanze). */
const EntruempelLogik = (() => {
  const BINS = ['holz', 'gruen', 'metall'], INNEN = ['metall', 'metall', 'metall', 'holz', 'metall', 'gruen'], NB = 7, NW = 4, NS = 4, NC = 6, HINT_AT = 2;
  const LAYOUTS = [                                                                // je Öffnung (Seitentür, Fenster, Haustür, Fenster) die Bretter von unten nach oben, Zahl = Schräge in Grad
    [[-14, 16], [8], [24, -22, 4], [-10]],
    [[12], [-20, 20], [-24, 0, 26], [9]],
    [[-9], [10], [22, -4, -26], [18, -20]]
  ];
  const all = n => (1 << n) - 1, is = (m, i) => !!(m >> i & 1), mod = l => ((l | 0) % LAYOUTS.length + LAYOUTS.length) % LAYOUTS.length;
  const boards = s => LAYOUTS[s.l].flatMap((o, at) => o.map((ang, z) => ({ at, z, ang })));
  const start = l => ({ l: mod(l), o: 0, b: 0, w: 0, t: 0, c: 0, f: 0 });          // o = Brett ist ab, b/w/c = Brett/Unkraut/Zellensachen im Container, t = Schrauben raus, f = Fehler hintereinander
  const part = s => s.b !== all(NB) || s.w !== all(NW) ? 'raus' : s.c !== all(NC) ? 'zelle' : 'done';
  const above = (s, i) => { const l = boards(s); return l.map((q, j) => j).filter(j => l[j].at === l[i].at && l[j].z > l[i].z && !is(s.o, j)); };
  function pry(s, i) { if (part(s) !== 'raus' || is(s.o, i)) return ''; if (above(s, i).length) { s.f++; return 'drueber'; } s.o |= 1 << i; s.f = 0; return 'ok'; }
  function unscrew(s, i) { if (part(s) !== 'zelle' || is(s.t, i)) return false; s.t |= 1 << i; return true; }
  const kind = q => q.k === 'b' ? 'holz' : q.k === 'w' ? 'gruen' : INNEN[q.i], done = (s, q) => is(s[q.k], q.i);
  // darf man das Ding wegtragen? sonst der Grund: 'schrauben', 'gitter', '' = ist gerade nicht dran
  function ready(s, q) {
    if (done(s, q)) return ''; if (q.k !== 'c') return part(s) === 'raus' && (q.k === 'w' || is(s.o, q.i)) ? 'ok' : '';
    if (part(s) !== 'zelle') return ''; if (q.i === 0 || q.i === 2) return is(s.t, q.i) && is(s.t, q.i + 1) ? 'ok' : 'schrauben';
    return q.i === 1 || (s.c & 7) === 7 ? 'ok' : 'gitter';
  }
  function put(s, q, bin) { if (ready(s, q) !== 'ok') return ''; if (BINS[bin] !== kind(q)) { s.f++; return 'falsch'; } s[q.k] |= 1 << q.i; s.f = 0; return 'ok'; }
  const count = s => [s.b, s.w, s.c].reduce((n, m) => n + [...m.toString(2)].filter(x => x === '1').length, 0), TOTAL = NB + NW + NC, hint = s => s.f >= HINT_AT;
  const pack = s => ({ l: s.l, o: s.o, b: s.b, w: s.w, t: s.t, c: s.c, f: s.f });
  function restore(z) {
    const s = start(z && z.l); if (!z) return s; const m = (v, n) => (v | 0) & all(n), o = m(z.o, NB); boards(s).map((q, i) => i).sort((a, b) => boards(s)[b].z - boards(s)[a].z).forEach(i => { if (is(o, i) && !above(s, i).length) s.o |= 1 << i; });
    s.b = m(z.b, NB) & s.o; s.w = m(z.w, NW); s.f = Math.max(0, z.f | 0); if (part(s) === 'raus') return s;
    s.t = m(z.t, NS); const c = m(z.c, NC); for (const i of [0, 1, 2, 3, 4, 5]) if (is(c, i) && ready(s, { k: 'c', i }) === 'ok') s.c |= 1 << i; return s;
  }
  return { BINS, LAYOUTS, NB, NW, NS, NC, TOTAL, start, is, boards, part, above, pry, unscrew, kind, done, ready, put, count, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = EntruempelLogik;
