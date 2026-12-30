/* Regeln: ZAHNRÄDER am Tormotor (Autowerkstatt Schritt 3, ohne Grafik). Prüfen: node pruefen.js
   Links das Rad am Motor, rechts das Rad am Tor (beide mittel), dazwischen Zapfen. Räder in 3 Größen (S, M, L, je eins). Zwei Räder greifen ineinander, wenn ihr Abstand genau die Summe der Radien ist.
   Jedes Rad dreht andersherum als sein Nachbar. want = 1: das Tor-Rad muss sich wie der Motor drehen, -1: andersherum. Runde 3: beide Räder stecken noch von eben, das Tor soll jetzt aber herunter → ein Rad weniger. */
(function (root) {
  const RAD = { S: 12, M: 18, L: 24 }, KEYS = ['S', 'M', 'L'], TOL = 1.2, N = 3, HUB = RAD.M, rad = g => g * Math.PI / 180, add = (p, d, a) => [p[0] + d * Math.cos(rad(a)), p[1] + d * Math.sin(rad(a))];
  const PAIRS = ['SL', 'LS', 'SM', 'MS', 'ML', 'LM'], ONE = ['L', 'S', 'M'];
  function deal(seed, r) {
    const O = [0, 0];
    if (r === 0) { const k = ONE[seed % 3], d = HUB + RAD[k], p = add(O, d, -25); return { pegs: [p], T: add(p, d, 25), sol: [k], want: 1, init: '-' }; }
    if (r === 1) { const [a, b] = PAIRS[(seed >> 2) % 6], p = add(O, HUB + RAD[a], -40), q = add(p, RAD[a] + RAD[b], 35); return { pegs: [p, q], T: add(q, HUB + RAD[b], -30), sol: [a, b], want: -1, init: '--' }; }
    const T = [84, 0], p = add(O, HUB + RAD.S, 50), d1 = RAD.S + RAD.L, d2 = HUB + RAD.L, dx = T[0] - p[0], dy = T[1] - p[1], D = Math.hypot(dx, dy), a = (d1 * d1 - d2 * d2 + D * D) / (2 * D), h = Math.sqrt(d1 * d1 - a * a);   // zweiter Zapfen: Schnittpunkt zweier Kreise
    return { pegs: [p, [p[0] + (dx * a - dy * h) / D, p[1] + (dy * a + dx * h) / D], [42, 0]], T, sol: ['-', '-', 'L'], want: 1, init: 'SL-' };
  }
  const start = seed => ({ seed, r: 0, g: '-', f: 0 }), D = s => deal(s.seed, Math.min(N - 1, s.r)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // alle Räder: 0 = Motor, 1 = Tor, ab 2 die Zapfen mit Rad
  const wheels = s => { const d = D(s); return [{ p: [0, 0], r: HUB }, { p: d.T, r: HUB }].concat([...s.g].map((k, i) => k === '-' ? null : { p: d.pegs[i], r: RAD[k], i, k }).filter(Boolean)); };
  const meshed = (a, b) => Math.abs(dist(a.p, b.p) - a.r - b.r) < TOL;
  // Rad k auf Zapfen i: 'ok', 'voll', 'weg' (schon benutzt) oder 'gross' (stößt an)
  function put(s, k, i) { if (s.r >= N) return 'warte'; if (s.g[i] !== '-') return 'voll'; if (s.g.includes(k)) return 'weg'; const p = D(s).pegs[i]; if (wheels(s).some(w => dist(w.p, p) < w.r + RAD[k] - TOL)) { s.f++; return 'gross'; } s.g = s.g.slice(0, i) + k + s.g.slice(i + 1); return 'ok'; }
  function take(s, i) { const k = s.g[i]; if (!k || k === '-') return null; s.g = s.g.slice(0, i) + '-' + s.g.slice(i + 1); return k; }
  // Drehrichtung je Rad (0 = steht still), vom Motor aus
  function spin(s) { const w = wheels(s), dir = w.map((_, i) => i ? 0 : 1), q = [0]; while (q.length) { const a = q.pop(); w.forEach((b, j) => { if (!dir[j] && meshed(w[a], b)) { dir[j] = -dir[a]; q.push(j); } }); } return { w, dir }; }
  function test(s) { const { dir } = spin(s); return !dir[1] ? 'luecke' : dir[1] !== D(s).want ? 'falsch' : 'ok'; }
  function pull(s) { const e = test(s); if (e !== 'ok') s.f++; else s.f = 0; return e; }
  function advance(s) { if (test(s) !== 'ok') return false; s.r++; s.f = 0; s.g = s.r < N ? D(s).init : '-'; return true; }
  // nächster Zug: ['weg', Zapfen], ['rad', Zapfen, Größe] oder ['hebel']
  function next(s) { const d = D(s); for (let i = 0; i < d.sol.length; i++) if (s.g[i] !== '-' && s.g[i] !== d.sol[i]) return ['weg', i]; for (let i = 0; i < d.sol.length; i++) if (d.sol[i] !== s.g[i]) return ['rad', i, d.sol[i]]; return ['hebel']; }
  const hint = s => s.f >= 2, pack = s => ({ seed: s.seed, r: s.r, g: s.g, f: s.f });
  function restore(z) { const s = start(z && z.seed | 0 || 1); if (!z || typeof z !== 'object') return s; s.r = Math.max(0, Math.min(N, z.r | 0)); s.f = Math.max(0, z.f | 0); if (s.r >= N) return s; const d = D(s); s.g = d.init;
    if (typeof z.g === 'string' && z.g.length === d.pegs.length && /^[SML-]+$/.test(z.g) && KEYS.every(k => z.g.split(k).length < 3)) { s.g = z.g; const w = wheels(s); if (w.some((a, i) => w.some((b, j) => j > i && dist(a.p, b.p) < a.r + b.r - TOL))) s.g = d.init; } return s; }
  const api = { RAD, KEYS, N, HUB, deal, start, wheels, meshed, dist, put, take, spin, test, pull, advance, next, hint, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.ZahnLogik = api;
})(this);
