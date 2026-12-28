/* Regeln für die GLASFASSADE der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Eine durchgehende Glaswand (240 × 72) sitzt VOR den Stahlträgern (Michael 28.12.), darauf steht HAUPTWACHE. Sie wird in drei Abschnitten gebaut, jeder Abschnitt ist ein Puzzle aus Glasscheiben. Scheibe i gehört an Stelle i (zeilenweise). Durch Glas sieht man von beiden Seiten:
   eine Scheibe je Feld steht andersherum (Spiegelbild) und muss erst umgedreht werden. */
const GlasLogik = (() => {
  // Großbuchstaben als Rechtecke: linker Rand x, Breite w; alle Y0–Y1 hoch, T = Strichstärke
  const INK = '#17335c', Y0 = 13, Y1 = 59, T = 5, r = (x, y, w, h) => [INK, Math.round(x), Math.round(y), Math.round(w), Math.round(h)];
  const line = (xa, ya, xb, yb) => { const a = []; for (let y = ya; y < yb; y += 2) a.push(r(xa + (xb - xa) * (y - ya) / (yb - ya - 2), y, T, Math.min(2, yb - y))); return a; };
  const H = Y1 - Y0, M = 32, LETTER = {
    H: (x, w) => [r(x, Y0, T, H), r(x + w - T, Y0, T, H), r(x, M, w, T)],
    A: (x, w) => { const c = x + (w - T) / 2; return [...line(c, Y0, x, Y1), ...line(c, Y0, x + w - T, Y1), r(x + w * .24, 43, w * .54, T)]; },
    U: (x, w) => [r(x, Y0, T, H - 2), r(x + w - T, Y0, T, H - 2), r(x + 2, Y1 - T, w - 4, T)],
    P: (x, w) => [r(x, Y0, T, H), r(x, Y0, w - 2, T), r(x, 33, w - 2, T), r(x + w - T, Y0 + 2, T, 23)],
    T: (x, w) => [r(x, Y0, w, T), r(x + (w - T) / 2, Y0, T, H)],
    W: (x, w) => { const e = w - T; return [...line(x, Y0, x + e * .27, Y1), ...line(x + e / 2, 29, x + e * .27, Y1), ...line(x + e / 2, 29, x + e * .73, Y1), ...line(x + e, Y0, x + e * .73, Y1)]; },
    C: (x, w) => [r(x, Y0 + 2, T, H - 4), r(x + 2, Y0, w - 3, T), r(x + 2, Y1 - T, w - 3, T), r(x + w - T, Y0 + 2, T, 8), r(x + w - T, Y1 - 10, T, 8)],
    E: (x, w) => [r(x, Y0, T, H), r(x, Y0, w, T), r(x, M, w - 3, T), r(x, Y1 - T, w, T)]
  };
  const word = list => list.flatMap(([c, x, w]) => LETTER[c](x, w));
  // Schriftzug HAUPTWACHE gleichmäßig über die ganze Wand (Michael 27.12./28.12.); x = linker Rand des Abschnitts; w × h = Größe, cols × rows = Scheiben (schneiden mitten durch die Buchstaben); turn = nur diese werden andersherum geliefert (bei C + H sähe man es kaum)
  const BAYS = [
    { x: 0, w: 70, h: 72, cols: 2, rows: 1, say: 'H, A, U!', pic: word([['H', 4, 18], ['A', 27, 18], ['U', 50, 18]]) },
    { x: 70, w: 102, h: 72, cols: 3, rows: 2, say: 'P, T, W, A!', pic: word([['P', 3, 18], ['T', 26, 17], ['W', 48, 28], ['A', 81, 18]]) },
    { x: 172, w: 68, h: 72, cols: 2, rows: 2, turn: [1, 3], say: 'C, H, E!', pic: word([['C', 2, 18], ['H', 25, 18], ['E', 48, 16]]) }
  ];
  const ORDER = [0, 2, 1], HINT_AT = 2;                                             // erst 2, dann 4, dann 6 Scheiben
  const n = b => BAYS[b].cols * BAYS[b].rows, bay = s => ORDER[s.r];
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Lieferung: Reihenfolge auf dem Lkw (nie schon in der richtigen) und welche Scheibe andersherum steht
  function load(seed, r) { const g = rng(seed * 7 + r * 131 + 1), k = n(ORDER[r]), ids = [...Array(k).keys()], o = shuffle(ids.slice(), g); if (o.every((x, i) => x === i)) o.reverse(); let m = 0; shuffle((BAYS[ORDER[r]].turn || ids).slice(), g).slice(0, 1).forEach(i => m |= 1 << i); return { o, m }; }
  function begin(s, r) { s.r = r; s.d = 0; s.f = 0; if (r < 3) { const l = load(s.seed, r); s.o = l.o; s.m = l.m; } else { s.o = []; s.m = 0; } return s; }
  const start = seed => begin({ seed: seed | 0 }, 0);
  const has = (s, i) => !!(s.d >> i & 1), mirror = (s, i) => !!(s.m >> i & 1);
  function flip(s, i) { if (has(s, i)) return false; s.m ^= 1 << i; return true; }
  function put(s, i, slot) { if (s.r > 2 || has(s, i)) return ''; if (has(s, slot)) return 'voll'; if (i !== slot) { s.f++; return 'falsch'; } if (mirror(s, i)) { s.f++; return 'herum'; } s.d |= 1 << i; s.f = 0; return 'ok'; }
  const full = s => s.r < 3 && s.d === (1 << n(bay(s))) - 1;
  function next(s) { if (!full(s)) return false; begin(s, s.r + 1); return true; }
  const hint = s => s.f >= HINT_AT, pack = s => ({ seed: s.seed, r: s.r, d: s.d, m: s.m, f: s.f });
  function restore(z) { if (!z) return start(1); const s = begin({ seed: z.seed | 0 }, Math.max(0, Math.min(3, z.r | 0))); if (s.r < 3) { const a = (1 << n(bay(s))) - 1; s.d = (z.d | 0) & a; if (Number.isInteger(z.m)) s.m = z.m & a & ~s.d; s.f = Math.max(0, z.f | 0); } return s; }
  return { BAYS, ORDER, HINT_AT, n, bay, load, start, has, mirror, flip, put, full, next, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = GlasLogik;
