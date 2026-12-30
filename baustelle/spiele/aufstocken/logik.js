/* Regeln fürs AUFSTOCKEN des Krankenhauses (ohne Grafik; prüfen mit: node pruefen.js)
   Teil 1 'heben': Dach mit zwei Pumpen auf Höhe 6 heben. Eine Pumpe schafft 1 Stufe je Zug, die andere 2 (q = Seite der starken). Das Dach darf höchstens 2 Stufen schief stehen, sonst klemmt es.
   Teil 2 'zimmer': 5 fertige Zimmer nach dem Bauplan in die Lücke schieben (Länge und Fenster müssen stimmen, Reihenfolge egal). Teil 3 'senken': Dach ablassen. */
const StockLogik = (() => {
  const TOP = 6, HINT_AT = 2, N = 5, ROOMS = [{ n: 2, win: 'zwei' }, { n: 1, win: 'rund' }, { n: 2, win: 'breit' }, { n: 1, win: 'hoch' }, { n: 3, win: 'drei' }];   // wie CLINIC_OG (gemeinsam/krankenhaus.js)
  const ORDERS = [[4, 1, 2, 0, 3], [2, 3, 4, 1, 0], [3, 2, 0, 4, 1]];               // so stehen die Zimmer vorne auf dem Platz
  const all = (1 << N) - 1, is = (m, i) => !!(m >> i & 1), mod = o => ((o | 0) % ORDERS.length + ORDERS.length) % ORDERS.length;
  const start = o => ({ o: mod(o), q: (o | 0) & 1, l: 0, r: 0, m: 0, d: 0, f: 0 });   // l/r = Stufen links/rechts, m = eingebaute Zimmer, d = Dach liegt auf, f = Fehler
  const part = s => s.l < TOP || s.r < TOP ? 'heben' : s.m !== all ? 'zimmer' : s.d ? 'done' : 'senken';
  const power = (s, side) => side === s.q ? 2 : 1;
  function pump(s, side) {                                                          // side 0 = links, 1 = rechts
    if (part(s) !== 'heben') return ''; const k = side ? 'r' : 'l', o = side ? 'l' : 'r'; if (s[k] >= TOP) return 'oben';
    const v = Math.min(TOP, s[k] + power(s, side)); if (v - s[o] > 2) { s.f++; return 'schief'; } s[k] = v; s.f = 0; return 'ok';
  }
  const next = s => s.l <= s.r && s.l < TOP ? 0 : 1;                                 // diese Seite ist dran (tiefere Seite)
  function put(s, room, slot) {
    if (part(s) !== 'zimmer' || is(s.m, room)) return ''; if (is(s.m, slot)) return 'voll'; const a = ROOMS[room], b = ROOMS[slot];
    if (room === slot) { s.m |= 1 << room; s.f = 0; return 'ok'; } s.f++; return a.n > b.n ? 'lang' : a.n < b.n ? 'kurz' : 'fenster';
  }
  function lower(s) { if (part(s) !== 'senken') return false; s.d = 1; return true; }
  const count = s => (Math.min(s.l, s.r) >> 1) + ROOMS.filter((q, i) => is(s.m, i)).length + s.d, TOTAL = TOP / 2 + N + 1, hint = s => s.f >= HINT_AT;
  const pack = s => ({ o: s.o, q: s.q, l: s.l, r: s.r, m: s.m, d: s.d, f: s.f });
  function restore(z) {
    const s = start(z && z.o); if (!z) return s; s.q = z.q ? 1 : 0; const c = v => Math.max(0, Math.min(TOP, v | 0)); s.l = c(z.l); s.r = c(z.r); if (Math.abs(s.l - s.r) > 2 || (s.q ? s.r : s.l) % 2) s.l = s.r = 0;
    s.f = Math.max(0, z.f | 0); if (part(s) === 'heben') return s; s.m = (z.m | 0) & all; s.d = s.m === all && z.d ? 1 : 0; return s;
  }
  return { TOP, N, ROOMS, ORDERS, TOTAL, start, is, part, power, pump, next, put, lower, count, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = StockLogik;
