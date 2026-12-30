/* Regeln: NEUER PLAN (Autowerkstatt Schritt 1, ohne Grafik). Prüfen: node pruefen.js
   Folie auflegen (o) → alle Wände ankreuzen, die auf dem neuen Plan fehlen (m) → zusammenfalten (z), aber nur, wenn keine andere Wand mehr daran hängt → wegräumen (c) → Stütze (p). Wände aus WORKSHOP_PLAN. */
(function (root) {
  const P = typeof WORKSHOP_PLAN !== 'undefined' ? WORKSHOP_PLAN : require('../../../gemeinsam/autowerkstatt.js').WORKSHOP_PLAN, WL = P.walls, N = WL.length;
  const ALL = WL.reduce((m, w, i) => w.weg ? m | 1 << i : m, 0), idx = k => WL.findIndex(w => w.k === k), bit = (m, i) => m >> i & 1;
  const start = () => ({ o: 0, m: 0, z: 0, c: 0, p: 0, f: 0 });
  const phase = s => !s.o ? 'folie' : s.m !== ALL ? 'kreuz' : s.z !== ALL ? 'falten' : !s.c ? 'karren' : !s.p ? 'stuetze' : 'fertig';
  function lay(s) { if (phase(s) !== 'folie') return false; s.o = 1; s.f = 0; return true; }
  // Wand i ankreuzen: 'ok', 'schon' oder 'bleibt' (ist auch auf dem neuen Plan, zählt als Fehler)
  function mark(s, i) { if (phase(s) !== 'kreuz') return 'warte'; if (!WL[i].weg) { s.f++; return 'bleibt'; } if (bit(s.m, i)) return 'schon'; s.m |= 1 << i; s.f = 0; return 'ok'; }
  const blocker = (s, i) => (WL[i].hang || []).map(idx).find(j => !bit(s.z, j));                  // Wand, die noch daran hängt (undefined = keine)
  function fold(s, i) { if (phase(s) !== 'falten' || !WL[i].weg || bit(s.z, i)) return 'warte'; if (blocker(s, i) !== undefined) { s.f++; return 'haengt'; } s.z |= 1 << i; s.f = 0; return 'ok'; }
  const clear = s => phase(s) === 'karren' ? (s.c = 1, true) : false, post = s => phase(s) === 'stuetze' ? (s.p = 1, true) : false;
  // Wand für die Hilfe: die nächste zum Ankreuzen bzw. Falten
  const next = s => { const p = phase(s); for (let i = 0; i < N; i++) if (WL[i].weg && (p === 'kreuz' ? !bit(s.m, i) : p === 'falten' && !bit(s.z, i) && blocker(s, i) === undefined)) return i; return -1; };
  const hint = s => s.f >= 2, count = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };
  const pack = s => ({ o: s.o, m: s.m, z: s.z, c: s.c, p: s.p, f: s.f });
  function restore(x) {
    const s = start(); if (!x || typeof x !== 'object') return s; s.o = x.o ? 1 : 0; s.f = Math.max(0, x.f | 0); if (!s.o) return s;
    s.m = x.m & ALL; if (s.m !== ALL) return s;
    for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) if (bit(x.z & ALL, i) && blocker(s, i) === undefined) s.z |= 1 << i;    // nur, was der Reihe nach möglich ist
    if (s.z === ALL && x.c) { s.c = 1; s.p = x.p ? 1 : 0; } return s;
  }
  const api = { WL, N, ALL, bit, start, phase, lay, mark, blocker, fold, clear, post, next, hint, count, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.PlanLogik = api;
})(this);
