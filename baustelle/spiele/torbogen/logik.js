/* Regeln der Torbögen (ohne Grafik). Prüfen: node pruefen.js
   Ein Bogen hat n Steine (Platz 0 = links unten … n-1 = rechts unten), in der Mitte der Schlussstein. Er ist spiegelgleich: Platz i trägt dasselbe Zeichen wie n-1-i.
   Abwechselnd legt der Kran einen Stein (m) und das Kind den Spiegelstein gegenüber (k), immer von unten nach oben. Zuletzt der Schlussstein, 3 Hammerschläge, Holzgerüst herausziehen. */
(function (root) {
  const SIGNS = ['sonne', 'knochen', 'fuss', 'blatt', 'ei', 'zahn'], HITS = 3;
  // side: auf welcher Seite der Kran legt ('l'/'r'), von unten nach oben; extra = Steine, die nicht gebraucht werden
  const ROUNDS = [{ n: 5, side: 'll', extra: 1 }, { n: 7, side: 'lll', extra: 1 }, { n: 7, side: 'lrl', extra: 2 }];
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function deal(seed, r) {
    const R = ROUNDS[r], rnd = rng(seed * 31 + r * 977 + 5), s = mix(SIGNS, rnd), m = (R.n - 1) / 2, sign = Array(R.n).fill('kopf'), seq = [];
    for (let i = 0; i < m; i++) { sign[i] = sign[R.n - 1 - i] = s[i]; const a = R.side[i] === 'l' ? i : R.n - 1 - i; seq.push([a, 'm'], [R.n - 1 - a, 'k']); }
    seq.push([m, 'k']); return { n: R.n, mid: m, sign, seq, tray: mix(s.slice(0, m + R.extra).concat(['kopf']), rnd) };
  }
  const start = seed => ({ seed, r: 0, k: 0, t: 0, o: 0, f: 0 });
  const D = s => deal(s.seed, Math.min(s.r, 2));
  const placed = s => D(s).seq.slice(0, s.k).map(q => q[0]);
  const next = s => { const q = D(s).seq[s.k]; return q ? { slot: q[0], who: q[1], sign: D(s).sign[q[0]] } : null; };
  const phase = s => s.r >= 3 ? 'ende' : next(s) ? (next(s).who === 'm' ? 'kran' : 'stein') : s.t < HITS ? 'hammer' : s.o ? 'fertig' : 'geruest';
  const used = (s, sign) => D(s).seq.slice(0, s.k).some(q => q[1] === 'k' && D(s).sign[q[0]] === sign);
  function crane(s) { if (phase(s) !== 'kran') return false; s.k++; return true; }
  // Stein mit Zeichen auf Platz slot: 'ok' oder Grund ('voll', 'schluss' = Schlussstein zu früh, 'mitte' = falscher Stein in die Mitte, 'hoch' = darunter fehlt einer, 'zeichen')
  function put(s, sign, slot) {
    if (phase(s) !== 'stein') return 'warte'; const d = D(s), q = next(s); let r;
    if (placed(s).includes(slot)) r = 'voll'; else if (sign === 'kopf' && q.sign !== 'kopf') r = 'schluss'; else if (slot === d.mid && sign !== 'kopf') r = 'mitte'; else if (slot !== q.slot) r = sign === 'kopf' ? 'schluss' : 'hoch'; else if (sign !== q.sign) r = 'zeichen';
    if (r) { s.f++; return r; } s.k++; s.f = 0; return 'ok';
  }
  function hit(s) { if (phase(s) !== 'hammer') return false; s.t++; return true; }
  function pull(s) { if (phase(s) !== 'geruest') return false; s.o = 1; return true; }
  function advance(s) { if (phase(s) !== 'fertig') return false; s.r++; s.k = s.t = s.o = s.f = 0; return true; }
  const hint = s => s.f >= 2 && phase(s) === 'stein';
  const pack = s => ({ seed: s.seed, r: s.r, k: s.k, t: s.t, o: s.o, f: s.f });
  function restore(z) {
    const i = (v, a, b) => Math.max(a, Math.min(b, v | 0)), s = start(z && z.seed | 0 || 1); if (!z || typeof z !== 'object') return s;
    s.r = i(z.r, 0, 3); if (s.r > 2) return s; s.k = i(z.k, 0, D(s).seq.length); if (s.k === D(s).seq.length) { s.t = i(z.t, 0, HITS); if (s.t === HITS) s.o = i(z.o, 0, 1); } s.f = i(z.f, 0, 99); return s;
  }
  const api = { SIGNS, ROUNDS, HITS, deal, start, placed, next, phase, used, crane, put, hit, pull, advance, hint, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.BogenLogik = api;
})(this);
