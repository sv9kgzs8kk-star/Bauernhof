/* Regeln vom Einsatz BLUMENDIEB ohne Grafik, geprüft mit node pruefen.js. Blumen = Stellen in FLOWER (dieb.js).
   1. Beet: row = 8 Blumen im Muster, an 3 Stellen (gaps) fehlt sie. 2. Polizeihund, heiß oder kalt: erst 2 verlorene Blumen (Stellen unsichtbar), dann das Versteck des Diebs. */
const BlumenLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), N = 8, HINT_AT = 2, PAT = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]], LOST = 2;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const HIDES = [{ k: 'huette', x: 38, y: 104 }, { k: 'baum', x: 104, y: 98 }, { k: 'brunnen', x: 168, y: 108 }, { k: 'busch', x: 232, y: 104 }, { k: 'karre', x: 34, y: 180 }, { k: 'bank', x: 222, y: 178 }];
  const AREA = { x0: 28, x1: 236, y0: 118, y1: 188 }, START = [132, 186], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function setup() {
    const f = mix([0, 1, 2, 3]), p = PAT[rnd(PAT.length)], row = Array.from({ length: N }, (_, i) => f[p[i % p.length]]);
    let gaps; do gaps = mix([...Array(N - p.length - 1).keys()].map(i => i + p.length + 1)).slice(0, 3).sort((a, b) => a - b); while (gaps.length < 3 || new Set(gaps.map(i => row[i])).size < 2 || gaps[2] - gaps[0] < 3);   // die erste Wiederholung bleibt zu erkennen
    return { p: p.length, row, gaps, put: {}, f: 0, r: 0, goal: null, hide: -1, seen: [] };
  }
  function put(s, i, k) { if (!s.gaps.includes(i) || i in s.put) return 'schon'; if (s.row[i] !== k) { s.f++; return 'falsch'; } s.put[i] = k; s.f = 0; return s.gaps.every(q => q in s.put) ? 'fertig' : 'gut'; }
  // Nächstes Ziel, immer weit weg vom Hund
  function next(s, from) {
    if (s.r >= LOST) { const o = HIDES.map((h, i) => [dist([h.x, h.y], from), i]).filter(q => q[0] > 95); s.hide = mix(o)[0][1]; s.goal = [HIDES[s.hide].x, HIDES[s.hide].y + 6]; return s.goal; }
    let g; do g = [AREA.x0 + rnd(AREA.x1 - AREA.x0), AREA.y0 + rnd(AREA.y1 - AREA.y0)]; while (dist(g, from) < 90 || HIDES.some(h => Math.abs(h.x - g[0]) < 30 && g[1] > h.y - 48 && g[1] < h.y + 10)); return s.goal = g;
  }
  const heat = d => d < 26 ? 3 : d < 58 ? 2 : d < 100 ? 1 : 0;                  // 0 kalt … 3 ganz nah
  function found(s) { s.r++; s.goal = null; s.f = 0; return s.r > LOST ? 'dieb' : 'blume'; }
  function look(s, i) { if (i === s.hide) return true; if (!s.seen.includes(i)) { s.seen.push(i); s.f++; } return false; }
  return { N, HINT_AT, LOST, HIDES, AREA, START, mix, dist, setup, put, next, heat, found, look };
})();
if (typeof module !== 'undefined') module.exports = BlumenLogik;
