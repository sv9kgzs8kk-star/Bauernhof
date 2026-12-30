/* Regeln für MALERN UND ERÖFFNUNG des Krankenhauses (ohne Grafik; prüfen mit: node pruefen.js)
   Reihenfolge: kleben (4 Türen/Fenster zukleben) → weiss (2 Wände streichen) → farbe (Streifenfarbe aussuchen) → band (Klebeband für 2 Etagen) → streifen (6 Flächen) → abziehen (4 Papiere, 2 Bänder) → schild (3 Züge am Seil) → auto (Rettungswagen vorfahren).
   Zu früh gestrichen (Rolle vor dem Zukleben) = 'zukleben', zählt als Fehler. Es gibt nichts, was man nicht nachholen kann. */
const MalLogik = (() => {
  const PARTS = ['kleben', 'weiss', 'farbe', 'band', 'streifen', 'abziehen', 'schild', 'auto'], HINT_AT = 2, COLORS = 5, FULL = { k: 15, w: 3, t: 3, z: 63, x: 63 }, PULLS = 3, TOTAL = PARTS.length;
  const start = () => ({ k: 0, w: 0, c: -1, t: 0, z: 0, x: 0, h: 0, a: 0, f: 0 });   // k Papiere, w weiße Wände, c Farbe, t Bänder, z Streifen, x abgezogen (0–3 Papier, 4–5 Band), h Seilzüge, a Rettungswagen da, f Fehler
  const is = (m, i) => !!(m >> i & 1), done = s => [s.k === 15, s.w === 3, s.c >= 0, s.t === 3, s.z === 63, s.x === 63, s.h >= PULLS, !!s.a], count = s => { const i = done(s).indexOf(false); return i < 0 ? TOTAL : i; }, part = s => PARTS[count(s)] || 'done';
  const KEY = { kleben: 'k', weiss: 'w', band: 't', streifen: 'z', abziehen: 'x' };
  function mark(s, p, i) { const k = KEY[p]; if (part(s) !== p || !k || i < 0 || !(FULL[k] >> i & 1) || is(s[k], i)) return false; s[k] |= 1 << i; s.f = 0; return true; }
  function roll(s) { const p = part(s); if (p === 'weiss' || p === 'streifen') return 'ok'; if (p === 'kleben') { s.f++; return 'zukleben'; } if (p === 'band') { s.f++; return 'band'; } return ''; }   // Farbrolle anfassen
  function color(s, i) { const p = part(s); if (!(i >= 0 && i < COLORS) || (p !== 'farbe' && p !== 'band')) return false; s.c = i; return true; }
  function pull(s) { if (part(s) !== 'schild') return false; s.h++; return true; }
  function arrive(s) { if (part(s) !== 'auto') return false; s.a = 1; return true; }
  const hint = s => s.f >= HINT_AT, pack = s => Object.assign({}, s);
  function restore(z) {                                                             // nur so weit übernehmen, wie die Reihenfolge stimmt
    const s = start(); if (!z || typeof z !== 'object') return s; s.f = Math.max(0, z.f | 0); s.k = (z.k | 0) & 15; if (s.k !== 15) return s; s.w = (z.w | 0) & 3; if (s.w !== 3) return s;
    s.c = Number.isInteger(z.c) && z.c >= 0 && z.c < COLORS ? z.c : -1; if (s.c < 0) return s; s.t = (z.t | 0) & 3; if (s.t !== 3) return s; s.z = (z.z | 0) & 63; if (s.z !== 63) return s; s.x = (z.x | 0) & 63; if (s.x !== 63) return s;
    s.h = Math.max(0, Math.min(PULLS, z.h | 0)); if (s.h === PULLS) s.a = z.a ? 1 : 0; return s;
  }
  return { PARTS, TOTAL, COLORS, PULLS, start, is, part, count, mark, roll, color, pull, arrive, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = MalLogik;
