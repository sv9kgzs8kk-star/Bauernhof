/* Regeln: MAGNET und Eröffnung (Autowerkstatt Schritt 4, ohne Grafik). Prüfen: node pruefen.js
   1. test: 6 Dinge raten: Magnet oder Besen (t). 2. magnet: der Magnetwagen sammelt alles aus Eisen vom Hallenboden (a). 3. besen: der Rest (k). 4. gully: Schlüssel mit dem Magneten herausholen (s).
   5. einrichten: Hebebühne, Reifenmaschine, Reifenregal (e). 6. tore: beide Tore auf, die Autos kommen (g). */
(function (root) {
  const THINGS = [{ k: 'nagel', m: 1 }, { k: 'holz', m: 0 }, { k: 'schraube', m: 1 }, { k: 'gummi', m: 0 }, { k: 'mutter', m: 1 }, { k: 'stein', m: 0 }];
  const NM = 10, NR = 5, EQ = ['lift', 'tyre', 'shelf'], full = n => (1 << n) - 1;
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Lage auf dem Hallenboden: 15 Felder (5 × 3) gemischt, je Feld ein Ding, x und y als Anteil 0–1
  function floor(seed) { const r = rng(seed * 97 + 11), c = [...Array(NM + NR).keys()]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    return c.map((q, i) => ({ k: i < NM ? ['nagel', 'schraube', 'mutter'][i % 3] : ['holz', 'gummi', 'stein'][i % 3], m: i < NM ? 1 : 0, i: i < NM ? i : i - NM, x: (q % 5 + .25 + r() * .5) / 5, y: (Math.floor(q / 5) + .25 + r() * .5) / 3 })); }
  const start = seed => ({ seed, t: 0, a: 0, k: 0, s: 0, e: 0, g: 0, f: 0 });
  const phase = s => s.t !== full(6) ? 'test' : s.a !== full(NM) ? 'magnet' : s.k !== full(NR) ? 'besen' : !s.s ? 'gully' : s.e !== full(3) ? 'einrichten' : s.g !== 3 ? 'tore' : 'fertig';
  function guess(s, i, mag) { if (phase(s) !== 'test' || s.t >> i & 1) return 'warte'; if (!!mag !== !!THINGS[i].m) { s.f++; return mag ? 'faellt' : 'eisen'; } s.t |= 1 << i; s.f = 0; return 'ok'; }
  function grab(s, o) { const p = phase(s); if (o.m ? p !== 'magnet' : p !== 'besen') return false; const key = o.m ? 'a' : 'k'; if (s[key] >> o.i & 1) return false; s[key] |= 1 << o.i; return true; }
  const key = s => phase(s) === 'gully' ? (s.s = 1, true) : false;
  function place(s, i, slot) { if (phase(s) !== 'einrichten' || s.e >> i & 1) return 'warte'; if (slot !== i) { s.f++; return 'falsch'; } s.e |= 1 << i; s.f = 0; return 'ok'; }
  function open(s, i) { if (phase(s) !== 'tore' || s.g >> i & 1) return false; s.g |= 1 << i; return true; }
  // Schacht des Gullys: erlaubte Bereiche für die Mitte des Magneten [x, y, w, h] (Pixel, 0 = oben), der Schlüssel liegt unten
  const SHAFT = [[14, -30, 72, 32], [38, 0, 24, 26], [12, 24, 50, 12], [12, 24, 14, 38], [12, 50, 64, 14]], KEY_AT = [68, 57], inShaft = (x, y) => SHAFT.some(([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h);
  function move(p, x, y) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])))), dx = (x - p[0]) / n, dy = (y - p[1]) / n; let [a, b] = p; for (let i = 0; i < n; i++) { if (inShaft(a + dx, b)) a += dx; if (inShaft(a, b + dy)) b += dy; } return [a, b]; }   // gleitet an der Wand entlang
  const hint = s => s.f >= 2, pack = s => ({ seed: s.seed, t: s.t, a: s.a, k: s.k, s: s.s, e: s.e, g: s.g, f: s.f });
  function restore(z) { const s = start(z && z.seed | 0 || 1); if (!z || typeof z !== 'object') return s; s.f = Math.max(0, z.f | 0); for (const [k, m, p] of [['t', full(6), 'test'], ['a', full(NM), 'magnet'], ['k', full(NR), 'besen'], ['s', 1, 'gully'], ['e', 7, 'einrichten'], ['g', 3, 'tore']]) { if (phase(s) !== p) break; s[k] = z[k] & m; } return s; }
  const api = { THINGS, NM, NR, EQ, SHAFT, KEY_AT, full, floor, start, phase, guess, grab, key, place, open, inShaft, move, hint, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.MagnetLogik = api;
})(this);
