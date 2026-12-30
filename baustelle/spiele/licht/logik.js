/* Regeln fürs Licht (ohne Grafik). Prüfen: node pruefen.js
   Lampe d = Abstand zum Skelett (0 ganz nah … 1 ganz weit weg): nah = großer Schatten, weit = kleiner. x = Lampe links/rechts (-1 … 1): der Schatten wandert zur anderen Seite.
   Der Schatten muss genau in den gemalten Umriss passen. Runde 1 nur Abstand, Runde 2 dazu das richtige Skelett aussuchen, Runde 3 dazu drehen und links/rechts. */
(function (root) {
  const ALL = ['stego', 'ptero', 'diplo', 'trice'], SMIN = 1.3, SMAX = 2.7, SHIFT = 34, TS = .13, TX = 5;
  const ROUNDS = [{ pick: 1, side: false }, { pick: 3, side: false }, { pick: 3, side: true }];
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const scale = d => SMAX - (SMAX - SMIN) * d, shift = x => -x * SHIFT;
  // Ziel einer Runde: dino, d, x, flip; choice = Skelette zur Auswahl; d0/x0 = Lampe am Anfang (nie schon richtig)
  function deal(seed, r) {
    const R = ROUNDS[r], q = rng(seed * 17 + r * 541 + 3), order = mix(ALL, rng(seed * 17 + 1)), dino = r === 0 ? 'trex' : order[r - 1], near = q() < .5;
    const d = near ? .12 + q() * .2 : .68 + q() * .2, x = R.side ? (q() < .5 ? -1 : 1) * (.55 + q() * .3) : 0;
    return { dino, d, x, flip: R.side ? 1 : 0, d0: near ? .85 : .1, x0: 0, choice: r === 0 ? ['trex'] : mix([dino].concat(mix(ALL.filter(k => k !== dino), q).slice(0, 2)), q) };
  }
  const open = (s) => { const g = deal(s.seed, s.r); s.p = s.r === 0 ? 'trex' : ''; s.m = 0; s.d = g.d0; s.x = g.x0; s.ok = 0; s.f = 0; return s; };
  const start = seed => open({ seed, r: 0 });
  const goal = s => deal(s.seed, Math.min(s.r, 2));
  // Was stimmt noch nicht? 'leer' (kein Skelett), 'dino', 'dreh', 'gross', 'klein', 'links' (Schatten muss nach links), 'rechts', '' = passt
  function wrong(s) {
    const g = goal(s); if (!s.p) return 'leer'; if (s.p !== g.dino) return 'dino'; if (s.m !== g.flip) return 'dreh';
    const a = scale(s.d) - scale(g.d); if (Math.abs(a) > TS) return a > 0 ? 'gross' : 'klein'; const b = shift(s.x) - shift(g.x); return Math.abs(b) > TX ? (b > 0 ? 'links' : 'rechts') : '';
  }
  function place(s, k) { if (s.ok || !goal(s).choice.includes(k)) return ''; s.p = k; s.m = 0; if (k !== goal(s).dino) { s.f++; return 'dino'; } s.f = 0; return 'ok'; }
  function turn(s) { if (s.ok || !s.p) return false; s.m = 1 - s.m; return true; }
  function lamp(s, d, x) { if (s.ok) return; s.d = Math.max(0, Math.min(1, d)); s.x = ROUNDS[s.r].side ? Math.max(-1, Math.min(1, x)) : 0; }
  function check(s) { if (s.ok || s.r > 2 || wrong(s)) return false; const g = goal(s); s.d = g.d; s.x = g.x; s.ok = 1; return true; }
  function advance(s) { if (!s.ok) return false; s.r++; if (s.r < 3) open(s); return true; }
  const pack = s => ({ seed: s.seed, r: s.r, p: s.p, m: s.m, d: Math.round(s.d * 1000) / 1000, x: Math.round(s.x * 1000) / 1000, ok: s.ok, f: s.f });
  function restore(z) {
    if (!z || typeof z !== 'object') return start(1); const s = { seed: z.seed | 0 || 1, r: Math.max(0, Math.min(3, z.r | 0)) }; if (s.r > 2) { s.ok = 0; return s; } open(s);
    if (goal(s).choice.includes(z.p)) s.p = z.p; s.m = z.m ? 1 : 0; lamp(s, Number.isFinite(z.d) ? z.d : s.d, Number.isFinite(z.x) ? z.x : s.x); s.f = Math.max(0, z.f | 0); if (z.ok && !wrong(s)) check(s); return s;
  }
  const api = { ALL, ROUNDS, SMIN, SMAX, SHIFT, scale, shift, deal, start, goal, wrong, place, turn, lamp, check, advance, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.LichtLogik = api;
})(this);
