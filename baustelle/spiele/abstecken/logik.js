/* =====================================================================
   REGELN: POLIZEIWACHE ABSTECKEN (ohne Grafik; geprüft mit node pruefen.js)
   Feld mit GW × GH Kästchen, das Gebäude (POLICE_PLAN) liegt mit 1 Kästchen Rand darin. Pflock 0 (hinten links) steckt schon.
   Teil 1: Pflöcke auf die Kreuzungspunkte der übrigen Ecken, Reihenfolge egal; jeder gesetzte Pflock steht erst locker (k) und wird mit HITS Schlägen eingeschlagen, vorher kommt kein neuer. Teil 2: Schnur der Reihe nach von Pflock zu Pflock, zurück zum ersten.
   Teil 3: Parkplatz-Schild auf die freie Fläche neben dem Gebäude.
   ===================================================================== */
const AbsteckLogik = (() => {
  const P = typeof POLICE_PLAN !== 'undefined' ? POLICE_PLAN : require('../../../gemeinsam/polizei.js').POLICE_PLAN;
  const PAD = 1, GW = P.W + 2 * PAD, GH = P.H + 2 * PAD, HINT_AT = 2, HITS = 3, ALL = (1 << P.corners.length) - 1;
  const C = P.corners.map(([x, y]) => [x + PAD, y + PAD]), N = C.length;
  const park = { x: P.park.x + PAD, y: P.park.y + PAD, w: P.park.w, h: P.park.h };
  const start = () => ({ m: 1, s: 0, p: 0, k: -1, h: 0, fails: 0 });
  const part = s => s.k >= 0 ? 'hammer' : s.m !== ALL ? 'pegs' : s.s < N ? 'string' : !s.p ? 'park' : 'done';
  const left = s => C.filter((_, i) => !(s.m >> i & 1)).length;
  // Kästchen vom Nachbar-Pflock a zur Ecke i: { n, dir, a }
  function dist(a, i) { const p = C[a], b = C[i], dx = b[0] - p[0], dy = b[1] - p[1]; return { n: Math.abs(dx + dy), dir: dx > 0 ? 'rechts' : dx < 0 ? 'links' : dy > 0 ? 'unten' : 'oben', a }; }
  // Hinweis: fehlende Ecke, die am kürzesten von einem steckenden Nachbar-Pflock aus zu zählen ist: { i, n, dir, a } oder null
  function hint(s) {
    let best = null;
    for (let i = 0; i < N; i++) if (!(s.m >> i & 1)) for (const a of [(i + N - 1) % N, (i + 1) % N]) if (s.m >> a & 1) { const w = dist(a, i); if (!best || w.n < best.n) best = Object.assign({ i }, w); }
    return best;
  }
  // Pflock auf Kreuzungspunkt (x, y): 'ok' | 'da' (steckt schon einer) | 'fast' (Nachbarpunkt einer fehlenden Ecke) | 'falsch'
  function drop(s, x, y) {
    if (part(s) !== 'pegs') return 'falsch';
    const i = C.findIndex(c => c[0] === x && c[1] === y);
    if (i >= 0 && s.m >> i & 1) return 'da';
    if (i >= 0) { s.m |= 1 << i; s.k = i; s.h = 0; s.fails = 0; return 'ok'; }
    s.fails++;
    return C.some((c, j) => !(s.m >> j & 1) && Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1) ? 'fast' : 'falsch';
  }
  // Hammerschlag auf den lockeren Pflock: 'fest' (steckt jetzt) | 'ok' | 'falsch' (keiner locker)
  function hit(s) { if (s.k < 0) return 'falsch'; if (++s.h < HITS) return 'ok'; s.k = -1; s.h = 0; return 'fest'; }
  const from = s => s.s % N, to = s => (s.s + 1) % N;      // Schnur: Pflock, an dem sie gerade hängt, und der nächste
  function tie(s, i) { if (part(s) !== 'string') return 'falsch'; if (i === to(s)) { s.s++; s.fails = 0; return 'ok'; } if (i === from(s)) return 'da'; s.fails++; return 'falsch'; }
  // Parkplatz: Kästchen (x, y), auf dem das Schild landet
  function sign(s, x, y) {
    if (part(s) !== 'park') return 'falsch';
    if (x >= park.x && x < park.x + park.w && y >= park.y && y < park.y + park.h) { s.p = 1; s.fails = 0; return 'ok'; }
    s.fails++; return inside(x, y) ? 'haus' : 'falsch';
  }
  const inside = (x, y) => P.rooms.some(r => x - PAD >= r.x && x - PAD < r.x + r.w && y - PAD >= r.y && y - PAD < r.y + r.h);
  const pack = s => ({ m: s.m, s: s.s, p: s.p, k: s.k, h: s.h, f: s.fails });
  function restore(z) {
    const s = start(); if (!z || typeof z !== 'object') return s;
    s.m = ((z.m | 0) & ALL) | 1; s.fails = Math.max(0, z.f | 0);
    if (Number.isInteger(z.k) && z.k > 0 && z.k < N && s.m >> z.k & 1) { s.k = z.k; s.h = Math.max(0, Math.min(HITS - 1, z.h | 0)); }
    if (s.m === ALL && s.k < 0) s.s = Math.max(0, Math.min(N, z.s | 0));
    if (s.s === N) s.p = z.p ? 1 : 0;
    return s;
  }
  return { P, PAD, GW, GH, N, C, park, HINT_AT, HITS, start, part, left, hint, drop, hit, from, to, tie, sign, inside, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = AbsteckLogik;
