/* =====================================================================
   REGELN: RETTUNGSWACHE MAUERN (ohne Grafik; geprüft mit node pruefen.js)
   Wand von vorne, 12 Spalten × 4 Reihen (Reihe 0 unten). Reihen 0–2 weiß, mit 1 Tor (Spalten 1–3, Reihen 0–2; Michael 10.12.: ein
   Rettungswagen reicht, lieber mehr Räume), 2 hohen Fenstern (Spalten 5 und 7, Reihen 1–2), Tür (Spalte 10, Reihen 0–1) und
   2 kleinen Fenstern (Spalten 9 und 11, Reihe 1). Reihe 3 = Musterreihe (Michael 09.12.: „eine Reihe
   roter Streifen = kleine Musterregel“): die ersten GIVEN Steine liegen schon, das Kind setzt das Muster von links nach rechts fort.
   Farben: R rot, Y gelb, W weiß. Unten darf jeder freie Stein der aktuellen Reihe gesetzt werden, oben nur der nächste.
   ===================================================================== */
const WandLogik = (() => {
  const COLS = 12, ROWS = 4, BAND = 3, GIVEN = 4, HINT_AT = 2;
  const PATTERNS = ['RY', 'RRY', 'YYR', 'RYW', 'YR', 'RWW'];
  const GATES = [[1, 3]];
  // Öffnung in der Wand: 'gate' Tor, 'door' Tür, 'win' Fenster, sonst null
  function hole(r, c) {
    if (r <= 2 && GATES.some(([a, b]) => c >= a && c <= b)) return 'gate';
    if (c === 10 && r <= 1) return 'door';
    if ((c === 9 || c === 11) && r === 1) return 'win';
    if ((c === 5 || c === 7) && (r === 1 || r === 2)) return 'win';
    return null;
  }
  const at = (r, c) => r * COLS + c;
  const pat = s => PATTERNS[s.p % PATTERNS.length];
  const want = (s, r, c) => r === BAND ? pat(s)[c % pat(s).length] : 'W';
  function start(p) {
    const s = { p: ((p | 0) % PATTERNS.length + PATTERNS.length) % PATTERNS.length, m: new Array(COLS * ROWS).fill(false), fails: 0 };
    for (let c = 0; c < GIVEN; c++) s.m[at(BAND, c)] = true;
    return s;
  }
  // unterste Reihe mit einem freien Platz (ROWS = alles fertig)
  function row(s) { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!hole(r, c) && !s.m[at(r, c)]) return r; return ROWS; }
  // Plätze, die gerade dran sind (leuchten)
  function targets(s) {
    const r = row(s), out = [];
    if (r >= ROWS) return out;
    for (let c = 0; c < COLS; c++) if (!hole(r, c) && !s.m[at(r, c)]) { out.push(c); if (r === BAND) break; }
    return out.map(c => ({ r, c }));
  }
  // Stein der Farbe col setzen; c = gewünschte Spalte (fehlt oder nicht dran = erster freier Platz)
  // 'ok' gesetzt, 'wrong' falsche Farbe (zählt als Fehler), 'no' nichts zu tun
  function drop(s, col, c) {
    const t = targets(s); if (!t.length) return 'no';
    const k = t.find(q => q.c === c) || t[0];
    if (col !== want(s, k.r, k.c)) { s.fails++; return 'wrong'; }
    s.m[at(k.r, k.c)] = true; s.fails = 0; s.last = k;
    return 'ok';
  }
  const hint = s => s.fails >= HINT_AT;
  const done = s => row(s) >= ROWS;
  const count = s => { let n = 0, d = 0; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!hole(r, c) && !(r === BAND && c < GIVEN)) { n++; if (s.m[at(r, c)]) d++; } return [d, n]; };
  const pack = s => ({ p: s.p, m: s.m.map(b => b ? 1 : 0).join(''), f: s.fails });
  function restore(x) {
    const s = start(x && x.p);
    if (x && typeof x.m === 'string' && x.m.length === COLS * ROWS) for (let i = 0; i < x.m.length; i++) if (x.m[i] === '1') s.m[i] = true;
    s.fails = x ? x.f | 0 : 0;
    return s;
  }
  return { COLS, ROWS, BAND, GIVEN, HINT_AT, PATTERNS, hole, want, pat, start, row, targets, drop, hint, done, count, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = WandLogik;
