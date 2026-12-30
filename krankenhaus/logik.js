/* Regeln für den BETRIEB im Krankenhaus (ohne Grafik; prüfen mit: node krankenhaus/pruefen.js)
   Plätze: 0–2 Betten im Krankenzimmer (oben), 3–5 Stühle im Wartezimmer (unten). Patient = { l: Aussehen, n: so oft braucht er noch Hilfe }, 0 = Platz frei.
   Aufgaben (höchstens MAX gleichzeitig, sie laufen nie ab): bring { at: Platz, i: Sache }, fuehr { at: Stuhl, i: Raum }, wisch { f: Etage, x: Lage im Flur in % }, anruf {}.
   Nach der letzten Hilfe ist der Patient gesund und geht nach Hause, dann kommt ein neuer. Es geht immer weiter. */
const KlinikLogik = (() => {
  const BEDS = 3, SLOTS = 6, MAX = 3, LOOKS = 8, ITEMS = ['water', 'apple', 'blanket', 'teddy', 'book', 'thermo'], ROOMS = ['xray', 'bath', 'play'], KINDS = ['bring', 'fuehr', 'wisch', 'anruf'];
  const ri = (rnd, n) => Math.min(n - 1, Math.floor(rnd() * n)), floorOf = at => at < BEDS ? 1 : 0, busy = (s, at) => s.t.some(t => t.at === at);
  function guest(s, rnd) { const used = s.p.filter(Boolean).map(p => p.l), free = [...Array(LOOKS).keys()].filter(l => !used.includes(l) && l !== s.g); return { l: free[ri(rnd, free.length)], n: 2 + ri(rnd, 2) }; }
  function start(rnd = Math.random) { const s = { p: [0, 0, 0, 0, 0, 0], t: [], d: 0, g: -1, k: '', i: '' }; for (const at of [0, 2, 3, 5]) s.p[at] = guest(s, rnd); return s; }   // d = geschaffte Aufgaben, g = wer zuletzt ging, k/i = letzte Aufgabe
  function arrive(s, rnd = Math.random) { const free = s.p.map((p, i) => p ? -1 : i).filter(i => i >= 0); if (free.length < 2) return -1; const at = free[ri(rnd, free.length)]; s.p[at] = guest(s, rnd); return at; }   // ein Platz bleibt immer frei
  function next(s, rnd = Math.random, want = '') {                                       // neue Aufgabe oder null
    if (s.t.length >= MAX) return null; const who = s.p.map((p, i) => p && !busy(s, i) ? i : -1).filter(i => i >= 0), sit = who.filter(i => i >= BEDS), has = k => s.t.some(t => t.k === k);
    const can = { bring: who.length > 0, fuehr: sit.length > 0 && !has('fuehr'), wisch: !has('wisch'), anruf: !has('anruf') }; let k = want && can[want] ? want : '';
    if (!k) { const pool = [...'bbbbbffwa'].map(c => ({ b: 'bring', f: 'fuehr', w: 'wisch', a: 'anruf' })[c]).filter(q => can[q] && (q === 'bring' || q !== s.k)); if (!pool.length) return null; k = pool[ri(rnd, pool.length)]; }
    const open = s.t.map(t => t.i), one = a => { const b = a.filter(q => q !== s.i && !open.includes(q)); return b[ri(rnd, b.length)]; };
    const t = k === 'bring' ? { k, at: who[ri(rnd, who.length)], i: one(ITEMS) } : k === 'fuehr' ? { k, at: sit[ri(rnd, sit.length)], i: one(ROOMS) } : k === 'wisch' ? { k, f: ri(rnd, 2), x: 15 + ri(rnd, 70) } : { k };
    s.t.push(t); s.k = k; if (t.i) s.i = t.i; return t;
  }
  const wish = (s, at) => s.t.find(t => t.at === at) || null;
  function finish(s, t) {                                                                  // Aufgabe geschafft; home = dieser Patient ist jetzt gesund (−1 = keiner)
    const j = s.t.indexOf(t); if (j < 0) return null; s.t.splice(j, 1); s.d++; let home = -1; if (t.at !== undefined) { const p = s.p[t.at]; if (--p.n <= 0) { home = t.at; s.g = p.l; s.p[t.at] = 0; if (!s.p.some(Boolean)) arrive(s); } } return { home };
  }
  function give(s, at, item) { const t = wish(s, at); if (!t || t.k !== 'bring') return { r: '' }; return t.i === item ? Object.assign({ r: 'ok' }, finish(s, t)) : { r: 'falsch', want: t.i }; }
  const pack = s => ({ p: s.p.map(p => p ? { l: p.l, n: p.n } : 0), t: s.t.map(t => Object.assign({}, t)), d: s.d, g: s.g, k: s.k, i: s.i });
  function restore(z, rnd = Math.random) {
    if (!z || !Array.isArray(z.p) || z.p.length !== SLOTS) return start(rnd); const s = start(rnd), seen = new Set(); s.d = Math.max(0, z.d | 0); s.g = Number.isInteger(z.g) ? z.g : -1; s.k = KINDS.includes(z.k) ? z.k : ''; s.i = String(z.i || '');
    s.p = z.p.map(p => { if (!p || !(p.l >= 0 && p.l < LOOKS) || seen.has(p.l | 0)) return 0; seen.add(p.l | 0); return { l: p.l | 0, n: Math.max(1, Math.min(3, p.n | 0)) }; }); if (!s.p.some(Boolean)) s.p[3] = guest(s, rnd);
    s.t = []; for (const t of Array.isArray(z.t) ? z.t : []) { if (!t || s.t.length >= MAX) continue; const at = t.at | 0, man = s.p[at] && !busy(s, at);
      if (t.k === 'bring' && man && ITEMS.includes(t.i)) s.t.push({ k: 'bring', at, i: t.i }); else if (t.k === 'fuehr' && man && at >= BEDS && ROOMS.includes(t.i)) s.t.push({ k: 'fuehr', at, i: t.i });
      else if (t.k === 'wisch' && !s.t.some(q => q.k === 'wisch')) s.t.push({ k: 'wisch', f: t.f ? 1 : 0, x: Math.max(10, Math.min(90, t.x | 0)) }); else if (t.k === 'anruf' && !s.t.some(q => q.k === 'anruf')) s.t.push({ k: 'anruf' }); }
    return s;
  }
  return { BEDS, SLOTS, MAX, LOOKS, ITEMS, ROOMS, KINDS, floorOf, start, arrive, next, wish, give, finish, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = KlinikLogik;
