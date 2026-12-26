/* Regeln vom PFLANZEN (Wiedergutmachen Blumendieb) ohne Grafik, geprüft mit node pruefen.js.
   plan = 5 Blumen auf dem Pflanzplan, je Loch: d Tiefe 0..1, b Zwiebel, c zugedeckt 0..1, w Wasser (GUT = 0.6 bis 1, darüber Pfütze, die von selbst versickert). Schritte: graben → zwiebel → zu → wasser → sonne */
const PflanzLogik = (() => {
  const N = 5, HINT_AT = 2, LOW = .6, MAX = 1.5, PH = ['graben', 'zwiebel', 'zu', 'wasser', 'sonne'], rnd = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function setup() { const plan = mix([0, 1, 2, 3, rnd(4)]); let b; do b = mix([0, 1, 2, 3, 4]); while (b.every((q, i) => plan[q] === plan[i])); return { plan, bulbs: b.map(i => plan[i]), ph: 0, f: 0, h: plan.map(() => ({ d: 0, b: false, c: 0, w: 0 })) }; }
  const all = (s, f) => { if (s.h.every(f)) { s.ph++; return true; } return false; };
  function dig(s, i, d) { if (PH[s.ph] !== 'graben') return ''; const h = s.h[i], was = h.d; h.d = Math.min(1, Math.max(h.d, d)); if (h.d > .92) h.d = 1; if (h.d < 1 || was === 1) return ''; return all(s, q => q.d === 1) ? 'fertig' : 'gut'; }
  function plant(s, i, k) { if (PH[s.ph] !== 'zwiebel' || s.h[i].b) return 'schon'; if (s.plan[i] !== k) { s.f++; return 'falsch'; } s.h[i].b = true; s.f = 0; return all(s, q => q.b) ? 'fertig' : 'gut'; }
  function cover(s, i, a) { if (PH[s.ph] !== 'zu') return ''; const h = s.h[i], was = h.c; h.c = Math.min(1, h.c + a); if (h.c < 1 || was === 1) return ''; return all(s, q => q.c === 1) ? 'fertig' : 'gut'; }
  const water = (s, i, a) => { if (PH[s.ph] === 'wasser') s.h[i].w = Math.min(MAX, s.h[i].w + a); };
  // Pfütze versickert langsam bis 0.9; fertig, wenn alle gut sind und nicht gegossen wird
  function soak(s, dt, skip = -1) { s.h.forEach((h, i) => { if (i !== skip && h.w > 1) h.w = Math.max(.9, h.w - dt * .16); }); }
  const good = h => h.w >= LOW && h.w <= 1, watered = s => PH[s.ph] === 'wasser' && all(s, good);
  return { N, HINT_AT, LOW, MAX, PH, mix, setup, dig, plant, cover, water, soak, good, watered };
})();
if (typeof module !== 'undefined') module.exports = PflanzLogik;
