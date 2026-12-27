/* Regeln für die GLASFASSADE der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Drei Felder im 1. OG, jedes ein Bild aus Glasscheiben. Scheibe i gehört an Stelle i (zeilenweise). Durch Glas sieht man von beiden Seiten:
   manche Scheiben hängen andersherum (Spiegelbild) und müssen erst umgedreht werden. */
const GlasLogik = (() => {
  // w × h = Bildgröße, cols × rows = Scheiben; pic = Rechtecke [Farbe, x, y, b, h]
  const K = '#1a1a1a', BL = '#1e6fe0', W = '#ffffff', GL = '#4a90c0', wheel = x => [[K, x, 45, 12, 10], [K, x + 2, 43, 8, 14], ['#c3ccd6', x + 4, 48, 4, 4]], road = w => [['#6b7580', 0, 53, w, 7], [W, 6, 56, 10, 1], [W, w - 18, 56, 10, 1]];
  const star = (x, y) => [['#f5b700', x + 3, y, 3, 9], ['#f5b700', x, y + 3, 9, 3], ['#f5b700', x + 1, y + 1, 7, 7]], cloud = (x, y) => [[W, x, y + 3, 15, 4], [W, x + 3, y, 8, 4]];
  const BAYS = [
    { w: 54, h: 60, cols: 1, rows: 2, name: 'Polizeiauto', pic: [...star(5, 6), [K, 24, 9, 12, 6], [BL, 25, 10, 5, 5], ['#7fb8ff', 31, 10, 4, 5], [K, 15, 15, 30, 19], [W, 16, 16, 28, 18], [K, 11, 21, 6, 13], [W, 12, 22, 5, 12], [GL, 15, 19, 11, 12], [GL, 29, 19, 13, 12],
      [K, 1, 32, 52, 17], [W, 2, 33, 50, 15], [BL, 19, 36, 33, 9], [K, 18, 33, 1, 14], [K, 21, 34, 4, 1], ['#f5b700', 2, 35, 6, 6], ['#8a9198', 1, 45, 8, 3], ['#c0392b', 49, 34, 3, 5], ...road(54), ...wheel(9), ...wheel(33), ...star(22, 36)] },
    { w: 90, h: 60, cols: 3, rows: 2, name: 'Feuerwehrauto', pic: [...star(5, 3), ...cloud(40, 1), [K, 10, 15, 8, 5], [BL, 11, 16, 6, 4], ['#8a9198', 20, 10, 68, 2], ['#8a9198', 20, 15, 68, 2], ...[24, 32, 40, 48, 56, 64, 72, 80].map(x => ['#8a9198', x, 10, 2, 7]), [K, 14, 8, 8, 11], ['#f5b700', 15, 9, 6, 9],
      [K, 3, 20, 28, 29], ['#d32f2f', 4, 21, 26, 27], [GL, 6, 24, 9, 11], [GL, 18, 24, 9, 11], [K, 31, 18, 57, 31], ['#d32f2f', 32, 19, 55, 29], ['#c3ccd6', 35, 22, 13, 16], ['#7d838a', 35, 26, 13, 1], ['#7d838a', 35, 30, 13, 1], ['#7d838a', 35, 34, 13, 1], ['#c3ccd6', 51, 22, 6, 7],
      [K, 65, 21, 16, 16], ['#f5b700', 67, 23, 12, 12], [K, 71, 27, 4, 4], ['#f5b700', 60, 35, 6, 2], [W, 4, 40, 83, 3], ['#f5b700', 3, 37, 4, 3], ...road(90), ...wheel(10), ...wheel(50), ...wheel(68)] },
    { w: 72, h: 60, cols: 2, rows: 2, name: 'Rettungswagen', pic: [...cloud(3, 5), [K, 26, 4, 9, 5], [BL, 27, 5, 7, 4], [K, 22, 9, 48, 40], [W, 23, 10, 46, 38], ['#e0245e', 38, 15, 4, 4], ['#e0245e', 44, 15, 4, 4], ['#e0245e', 37, 17, 12, 4], ['#e0245e', 39, 21, 8, 2], ['#e0245e', 41, 23, 4, 2], [GL, 54, 14, 11, 9],
      [K, 2, 24, 22, 25], [W, 3, 25, 21, 23], [K, 6, 20, 18, 6], [W, 7, 21, 17, 6], [GL, 7, 24, 12, 10], ...[3, 13, 23].map(x => ['#d32f2f', x, 37, 5, 5]), ...[8, 18, 28].map(x => ['#f5b700', x, 37, 5, 5]), ['#d32f2f', 33, 37, 36, 4], ['#f5b700', 33, 41, 36, 4], [K, 38, 28, 12, 8], ['#8a9198', 39, 29, 10, 6], ['#f5b700', 3, 43, 3, 3], ...road(72), ...wheel(9), ...wheel(50)] }
  ];
  const ORDER = [0, 2, 1], HINT_AT = 2;                                             // erst 2, dann 4, dann 6 Scheiben
  const n = b => BAYS[b].cols * BAYS[b].rows, bay = s => ORDER[s.r];
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Lieferung: Reihenfolge auf dem Lkw (nie schon in der richtigen) und welche Hälfte andersherum steht
  function load(seed, r) { const g = rng(seed * 7 + r * 131 + 1), k = n(ORDER[r]), ids = [...Array(k).keys()], o = shuffle(ids.slice(), g); if (o.every((x, i) => x === i)) o.reverse(); let m = 0; shuffle(ids.slice(), g).slice(0, k / 2).forEach(i => m |= 1 << i); return { o, m }; }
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
