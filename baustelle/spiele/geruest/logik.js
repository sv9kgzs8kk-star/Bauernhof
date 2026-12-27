/* Regeln fürs STAHLGERÜST der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   4 Stützen: Fußplatte mit 1–4 Löchern passt auf die Schrauben im Fundament mit derselben Zahl.
   6 Träger (unten 3, oben 3): Länge muss ins Feld passen UND an beiden Enden müssen die Lochzahlen stimmen (wie Domino), sonst umdrehen oder ein anderer. */
const StahlLogik = (() => {
  const LEN = [3, 5, 4], N = 6, C = 4, HINT_AT = 2;              // Felder zwischen den Stützen (Kästchen); Träger i liegt in Feld i % 3, Etage i / 3
  const LAYOUTS = [
    { foot: [2, 4, 1, 3], ends: [[1, 2], [2, 3], [1, 3], [2, 2], [1, 3], [3, 2]], turned: [1, 0, 1, 0, 1, 0] },
    { foot: [3, 1, 4, 2], ends: [[2, 1], [3, 1], [2, 3], [1, 3], [2, 2], [1, 2]], turned: [0, 1, 0, 1, 0, 1] },
    { foot: [4, 2, 3, 1], ends: [[3, 1], [1, 2], [2, 2], [2, 3], [3, 2], [3, 1]], turned: [1, 1, 0, 0, 1, 0] }
  ];
  const full = n => (1 << n) - 1, lay = s => LAYOUTS[s.l], len = i => LEN[i % 3];
  const start = l => ({ l: ((l | 0) % LAYOUTS.length + LAYOUTS.length) % LAYOUTS.length, c: 0, b: 0, k: -1, e: 0, f: 0 });
  const part = s => s.c !== full(C) ? 'stuetze' : s.k >= 0 ? 'schraube' : s.b !== full(N) ? 'traeger' : 'done';
  const ends = (s, i, turned) => { const [a, b] = lay(s).ends[i]; return turned ? [b, a] : [a, b]; };
  const bolts = (s, i) => { const [a, b] = lay(s).ends[i]; return a + b; };
  // Stütze i auf Platz j: 'ok' | 'fuss' | 'voll'
  function column(s, i, j) { if (s.c >> j & 1) return 'voll'; if (lay(s).foot[i] !== lay(s).foot[j]) { s.f++; return 'fuss'; } s.c |= 1 << j; s.f = 0; return 'ok'; }
  // Träger i (turned = andersherum) in Platz j: 'ok' | 'lang' | 'kurz' | 'dreh' | 'loch' | 'unten' (der Träger darunter fehlt) | 'voll'
  function beam(s, i, j, turned) {
    if (s.b >> j & 1) return 'voll';
    if (j >= 3 && !(s.b >> (j - 3) & 1)) return 'unten';
    if (len(i) !== len(j)) { s.f++; return len(i) > len(j) ? 'lang' : 'kurz'; }
    const a = ends(s, i, turned), b = lay(s).ends[j];
    if (a[0] === b[0] && a[1] === b[1]) { s.b |= 1 << j; s.k = j; s.e = 0; s.f = 0; return 'ok'; }
    if (a[1] === b[0] && a[0] === b[1]) return 'dreh';
    s.f++; return 'loch';
  }
  function bolt(s, n) { if (s.k < 0 || n < 0 || n >= bolts(s, s.k)) return ''; s.e |= 1 << n; if (s.e === full(bolts(s, s.k))) { s.k = -1; s.e = 0; return 'fest'; } return 'ok'; }
  const hint = s => s.f >= HINT_AT;
  const next = s => { const p = part(s); if (p === 'stuetze') { for (let i = 0; i < C; i++) if (!(s.c >> i & 1)) return i; } if (p === 'traeger') for (let i = 0; i < N; i++) if (!(s.b >> i & 1)) return i; return -1; };
  const pack = s => ({ l: s.l, c: s.c, b: s.b, k: s.k, e: s.e, f: s.f });
  function restore(z) {
    const s = start(z && z.l); if (!z) return s;
    s.c = (z.c | 0) & full(C); if (s.c !== full(C)) { s.f = Math.max(0, z.f | 0); return s; }
    let b = (z.b | 0) & full(N); for (let j = 3; j < N; j++) if (!(b >> (j - 3) & 1)) b &= ~(1 << j);
    s.b = b; s.f = Math.max(0, z.f | 0); const k = z.k === undefined ? -1 : z.k | 0;
    if (k >= 0 && k < N && b >> k & 1) { s.k = k; s.e = (z.e | 0) & full(bolts(s, k)); if (s.e === full(bolts(s, k))) { s.k = -1; s.e = 0; } }
    return s;
  }
  return { LEN, N, C, HINT_AT, LAYOUTS, start, part, lay, len, ends, bolts, column, beam, bolt, hint, next, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = StahlLogik;
