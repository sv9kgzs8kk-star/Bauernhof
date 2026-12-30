/* Regeln des Mosaiks (ohne Grafik). Prüfen: node pruefen.js
   Drei Bilder im Raster. Ein Teil der Steine klebt schon, die fehlenden setzt das Kind genau so, wie sie auf dem Plan stehen (Kästchen zählen).
   Zwei Sorten Steine: '#' dunkel, 'o' hell mit Punkt. Danach das Tuch herunterziehen (u). */
(function (root) {
  const MISS = [9, 11, 14];                                          // so viele Steine fehlen je Bild
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let PICS = [];
  const setup = p => { PICS = p; };
  const at = (r, i) => { const P = PICS[r], w = P[0].length; return P[(i / w) | 0][i % w]; };
  // Welche Kästchen fehlen: alle hellen und dazu dunkle, zufällig verteilt
  function miss(seed, r) {
    const w = PICS[r][0].length, all = [...Array(w * PICS[r].length).keys()], q = rng(seed * 13 + r * 71 + 9), a = all.filter(i => at(r, i) === '#').map(i => [q(), i]).sort((x, y) => x[0] - y[0]).map(e => e[1]), o = all.filter(i => at(r, i) === 'o');
    return o.concat(a.slice(0, MISS[r] - o.length)).sort((x, y) => x - y);
  }
  const start = seed => ({ seed, r: 0, b: [], u: 0, f: 0 });
  const left = s => s.r > 2 ? [] : miss(s.seed, s.r).filter(i => !s.b.includes(i));
  const full = s => s.r < 3 && !left(s).length;
  // Stein der Sorte k auf Kästchen i: 'ok', 'voll', 'leer' (bleibt frei), 'sorte'
  function put(s, k, i) { const c = at(s.r, i), l = left(s); if (c !== '.' && !l.includes(i)) return 'voll'; const e = c === '.' ? 'leer' : c !== k ? 'sorte' : ''; if (e) { s.f++; return e; } s.b.push(i); s.f = 0; return 'ok'; }
  function advance(s) { if (!full(s)) return false; s.r++; s.b = []; s.f = 0; return true; }
  const hint = (s, k) => { const l = left(s); return l.find(i => at(s.r, i) === k) ?? l[0]; };
  const pack = s => ({ seed: s.seed, r: s.r, b: s.b.slice(), f: s.f });
  function restore(z) { const s = start(z && z.seed | 0 || 1); if (!z || typeof z !== 'object') return s; s.r = Math.max(0, Math.min(3, z.r | 0)); if (s.r < 3 && Array.isArray(z.b)) { const m = miss(s.seed, s.r); s.b = [...new Set(z.b)].filter(i => m.includes(i)); } s.f = Math.max(0, z.f | 0); return s; }
  const api = { MISS, setup, at, miss, start, left, full, put, advance, hint, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.MosaikLogik = api;
})(this);
