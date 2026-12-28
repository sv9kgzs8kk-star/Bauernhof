/* Regeln für die LANDEPLÄTZE der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Teil 1: zwei runde Landeplätze aus Tortenstücken (erst 4, dann 6). Ein Stück i, das t Schritte im Uhrzeigersinn gedreht ist, zeigt auf Stelle (i + t) % n; es passt dort, wenn das Bild dasselbe ist
   (das H sieht auf dem Kopf genauso aus, deshalb gibt es je Stück zwei richtige Stellen und nie eine Sackgasse).
   Teil 2: zwei Hubschrauber einwinken, jeder gehört auf seinen Platz; beim zweiten weht Wind und dreht einmal. */
const PadLogik = (() => {
  const PADS = [{ k: 'rtw', n: 4, off: 45 }, { k: 'pol', n: 6, off: 0 }], HINT_AT = 2, WIND = 22, RAD = Math.PI / 180;   // off = Winkel der Mitte von Stelle 0 (0 = rechts, im Uhrzeigersinn)
  const mid = (p, k) => (PADS[p].off + k * 360 / PADS[p].n) * RAD, norm = a => (a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const sector = (p, x, y) => { const n = PADS[p].n; return Math.floor(norm(Math.atan2(y, x) - mid(p, 0) + Math.PI / n) / (2 * Math.PI / n)) % n; };
  // Farbe des fertigen Platzes an (x, y), Radius 1; Rettung: rot-weiße Streifen, Polizei: blau-weiße Kästchen (nicht nur an der Farbe zu erkennen)
  function pix(p, x, y) {
    const r = Math.hypot(x, y); if (r > 1) return ''; const n = PADS[p].n, parts = p ? 24 : 16, seg = Math.floor(norm(Math.atan2(y, x) - mid(p, 0) + Math.PI / n) / (2 * Math.PI / parts) + 1e-6);
    if (r > .76) return p ? ((seg + (r > .88 ? 1 : 0)) % 2 ? '#1e5fd0' : '#ffffff') : seg % 2 ? '#d32f2f' : '#ffffff'; if (r > .7) return '#23282d';
    const ax = Math.abs(x), ay = Math.abs(y); return (ax > .2 && ax < .4 && ay < .5) || (ax < .3 && ay < .1) ? '#ffffff' : p ? '#2f4a78' : '#5a6068';
  }
  const turned = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];             // Punkt um -a zurückgedreht
  // Bild von Stück i gleich dem Bild von Stelle k?
  const SAME = PADS.map((P, p) => [...Array(P.n).keys()].map(i => [...Array(P.n).keys()].map(k => { let d = 0, c = 0; const h = Math.PI / P.n; for (let r = .05; r < 1; r += .05) for (let a = -h + .03; a < h; a += .05) { c++; if (pix(p, r * Math.cos(mid(p, i) + a), r * Math.sin(mid(p, i) + a)) !== pix(p, r * Math.cos(mid(p, k) + a), r * Math.sin(mid(p, k) + a))) d++; } return d / c; })));
  const same = (p, i, k) => SAME[p][i][k] < .02;
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  function deal(seed, p) {                                           // o = Reihenfolge auf der Palette, t = Drehung; mindestens die Hälfte muss man drehen, höchstens 2 × antippen
    const g = rng(seed * 13 + p * 97 + 5), n = PADS[p].n, o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    const t = Array(n).fill(0); o.forEach((i, q) => { t[i] = q % 2 === 0 ? 1 + Math.floor(g() * (n / 2 - 1)) : g() < .5 ? 0 : n / 2; }); for (let i = n - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { o, t };
  }
  const begin = (s, r) => { s.r = r; s.f = 0; s.b = r < 2 ? Array(PADS[r].n).fill(-1) : []; if (r < 2) Object.assign(s, deal(s.seed, r)); else { s.o = []; s.t = []; } return s; };   // b[i] = Stelle, an der Stück i liegt (-1 = Palette)
  const start = seed => begin({ seed: seed | 0, h: 0 }, 0), part = s => s.r < 2 ? 'legen' : s.h < 2 ? 'winken' : 'done';
  const n = s => PADS[s.r].n, at = (s, i) => (i + s.t[i]) % n(s), used = (s, k) => s.b.includes(k), fits = (s, i, k) => !used(s, k) && at(s, i) === k && same(s.r, i, k);
  function turn(s, i) { if (s.r > 1 || s.b[i] >= 0) return false; s.t[i] = (s.t[i] + 1) % n(s); return true; }
  function put(s, i, k) { if (s.r > 1 || s.b[i] >= 0) return ''; if (used(s, k)) return 'voll'; if (fits(s, i, k)) { s.b[i] = k; s.f = 0; return 'ok'; } s.f++; return same(s.r, i, k) ? 'dreh' : 'falsch'; }
  const full = s => s.r < 2 && s.b.every(k => k >= 0), next = s => full(s) && !!begin(s, s.r + 1);
  // Hilfe für Stück i: Stelle, für die man am wenigsten drehen muss, und wie oft
  function help(s, i) { let best = null; for (let k = 0; k < n(s); k++) if (!used(s, k) && same(s.r, i, k)) { const t = ((k - at(s, i)) % n(s) + n(s)) % n(s); if (!best || t < best.t) best = { k, t }; } return best; }
  const heli = s => (s.seed + s.h) % 2;                              // welcher Hubschrauber kommt (0 Rettung, 1 Polizei)
  const wind = (s, late) => { if (!s.h) return [0, 0]; return [(s.seed >> 1) % 2 === (late ? 1 : 0) ? 1 : -1, 0]; };   // Wind nur beim zweiten, von links oder rechts, dreht einmal um
  const aim = (pad, w) => ({ x: pad.x - w[0] * WIND, y: pad.y - w[1] * WIND });                                     // dorthin muss man das Licht halten
  function land(s, p) { if (part(s) !== 'winken' || p !== heli(s)) return false; s.h++; s.f = 0; return true; }
  const hint = s => s.f >= HINT_AT, pack = s => ({ seed: s.seed, r: s.r, b: s.b.slice(), t: s.t.slice(), h: s.h, f: s.f });
  function restore(z) {
    if (!z) return start(1); const s = begin({ seed: z.seed | 0, h: 0 }, Math.max(0, Math.min(2, z.r | 0))); s.f = Math.max(0, z.f | 0); if (s.r === 2) { s.h = Math.max(0, Math.min(2, z.h | 0)); return s; }
    if (Array.isArray(z.t) && z.t.length === n(s)) s.t = z.t.map(t => ((t | 0) % n(s) + n(s)) % n(s)); if (Array.isArray(z.b)) z.b.slice(0, n(s)).forEach((k, i) => { if (k >= 0 && fits(s, i, k)) s.b[i] = k; }); return s;
  }
  return { PADS, HINT_AT, WIND, mid, sector, pix, turned, same, SAME, deal, start, part, at, used, turn, put, full, next, help, heli, wind, aim, land, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = PadLogik;
