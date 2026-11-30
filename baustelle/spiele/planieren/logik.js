/* =====================================================================
   PLANIEREN – Spielregel ohne Grafik (auch mit node testbar: require)
   Feld 7 × 7. Äußerer Ring: nur für die Raupe. Innen 5 × 5: Hügel und Löcher.
   Die Raupe fährt nicht über Hügel und offene Löcher; sie schiebt einen Hügel um ein Feld.
   Ein Hügel fällt nur in ein Loch seiner Größe (1 klein, 2 groß), danach ist die Stelle eben.
   Keine Sackgasse (Michael: „Hügel klemmt“): Ein Schub, nach dem man nicht mehr fertig werden könnte, wird abgelehnt.
   Diese Stände stehen in LEVEL.dead. NACH JEDER ÄNDERUNG am Level neu berechnen: node pruefen.js
   Zustand s = { p: Feld der Raupe, h: [Feld je Hügel, -1 = im Loch], f: Bitmaske der vollen Löcher }
   ===================================================================== */
const PlanierLogik = (() => {
  const N = 7, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const LEVEL = {
    holes: [[1, 1, 2], [5, 1, 1], [1, 5, 1], [5, 5, 2]],     // x, y, Größe
    hills: [[2, 2, 1], [4, 2, 2], [2, 4, 2], [4, 4, 1]],
    start: [0, 3],
    dead: [
      2980055318, 2980503517, 2980503817, 2980505318, 2980505319, 2980505320,
      2980505323, 2980505324, 2980505325, 2980505326, 2980505327, 2980505330,
      2980505331, 2980505332, 2980505333, 2980505334, 2980505338, 2980505339,
      2980505340, 2980593518, 2980683517, 2980773820, 2981859238, 3007145619,
      3007593218, 3007683217, 3007683819, 3007773818, 3007773820, 3008859238,
      3034683519, 3034773518, 3035859238, 3142597124, 3142773820, 3143135324,
      3143225323, 3143859238, 3169683211, 3169687425, 3169773820, 3170135024,
      3170225023, 3170225625, 3170315624, 3170859238, 3196773512, 3196773820,
      3196777726, 3197225325, 3197315324, 3197315926, 3197405925, 3197859238,
      3223868027, 3224133820, 3224223820, 3224313820, 3224315626, 3224403820,
      3224405625, 3224406227, 3224493820, 3224496226, 3224763820, 3224853820,
      3224859238, 3224943820, 3225033820, 3225123820, 3225483820, 3225573820,
      3225663820, 3251405927, 3251495926, 3251859238, 3332225017, 3332229231,
      3332767431, 3332857430, 3332859238, 3359315318, 3359319532, 3359767131,
      3359857130, 3359857732, 3359859238, 3359947731, 3386405619, 3386409833,
      3386857432, 3386859238, 3386947431, 3386948033, 3387038032, 3413495920,
      3413500134, 3413859238, 3413947733, 3414037732, 3414038334, 3414128333,
      3440859238, 3441038034, 3441128033, 3521857124, 3548947425, 3548949238,
      3548951639, 3549039238, 3549129238, 3549489839, 3549579238, 3549579838,
      3549669238, 3576037726, 3576041940, 3576489539, 3576579538, 3576580140,
      3576670139, 3603128027, 3603579840, 3603669839, 3630663233, 3630663533,
      3630663833, 3630665033, 3630665333, 3630665633, 3630665933, 3630666233,
      3630667133, 3630667433, 3630667733, 3630668033, 3630668333, 3630669233,
      3630669533, 3630669833, 3630670138, 3630670139, 3738579532, 3765669833,
      11730660233, 18911859238, 35110773820, 67780500217]
  };
  function create(level = LEVEL) {
    const id = (x, y) => y * N + x, X = c => c % N, Y = c => (c / N) | 0;
    const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    const inner = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1;
    const holes = level.holes.map(h => ({ c: id(h[0], h[1]), s: h[2] }));
    const sizes = level.hills.map(h => h[2]), FULL = (1 << holes.length) - 1;
    const start = () => ({ p: id(...level.start), h: level.hills.map(h => id(h[0], h[1])), f: 0 });
    const hillAt = (s, c) => s.h.indexOf(c);
    const openHole = (s, c) => holes.findIndex((o, j) => o.c === c && !(s.f >> j & 1));
    const free = (s, c) => hillAt(s, c) < 0 && openHole(s, c) < 0;
    // Weglänge der Raupe zu jedem erreichbaren Feld (-1 = nicht erreichbar)
    function reach(s) {
      const d = new Int8Array(N * N).fill(-1), q = [s.p]; d[s.p] = 0;
      for (let i = 0; i < q.length; i++) {
        const c = q[i], x = X(c), y = Y(c);
        for (const [dx, dy] of DIR) { const a = x + dx, b = y + dy, n = id(a, b); if (inside(a, b) && d[n] < 0 && free(s, n)) { d[n] = d[c] + 1; q.push(n); } }
      }
      return d;
    }
    // Hügel i um ein Feld in Richtung (dx, dy) schieben, ohne Sackgassen-Prüfung
    function raw(s, i, dx, dy) {
      const c = s.h[i], tx = X(c) + dx, ty = Y(c) + dy;
      if (!inner(tx, ty)) return { why: 'rand' };
      const t = id(tx, ty), hole = openHole(s, t);
      if (hole >= 0 && holes[hole].s !== sizes[i]) return { why: 'wrong', hole };
      if (hole < 0 && hillAt(s, t) >= 0) return { why: 'block' };
      const next = { p: c, h: s.h.slice(), f: s.f };
      if (hole >= 0) { next.h[i] = -1; next.f |= 1 << hole; } else next.h[i] = t;
      return { why: null, next, hole };
    }
    // Gleichwertige Zustände zusammenfassen: gleich große Hügel sind vertauschbar, die Raupe zählt nur nach ihrem Bereich
    function key(s) {
      const d = reach(s); let m = 0; while (d[m] < 0) m++;
      const hs = s.h.map((c, i) => sizes[i] * 100 + c + 1).sort((a, b) => a - b);
      return hs.reduce((k, v) => k * 300 + v, m * 16 + s.f);
    }
    const dead = new Set(level.dead);
    const isDead = s => dead.has(key(s));
    // Schub wie im Spiel: why = null (geht) | 'rand' | 'block' | 'wrong' | 'klemmt'
    function push(s, i, dx, dy) {
      const r = raw(s, i, dx, dy);
      return !r.why && isDead(r.next) ? { why: 'klemmt' } : r;
    }
    // Gespeicherten Stand prüfen (kaputt oder alt → null)
    function restore(b) {
      if (!b || !Array.isArray(b.h) || b.h.length !== sizes.length) return null;
      const s = { p: b.p | 0, h: b.h.map(c => c | 0), f: b.f | 0 };
      if (s.p < 0 || s.p >= N * N || s.f < 0 || s.f > FULL || s.h.some(c => c < -1 || c >= N * N)) return null;
      const used = s.h.filter(c => c >= 0);
      if (new Set(used).size !== used.length || !free(s, s.p)) return null;
      return isDead(s) ? null : s;
    }
    return { N, DIR, holes, sizes, FULL, start, id, X, Y, inside, inner, hillAt, openHole, free, reach, raw, push, restore, key, isDead };
  }
  return { create, LEVEL };
})();
if (typeof module !== 'undefined') module.exports = PlanierLogik;
