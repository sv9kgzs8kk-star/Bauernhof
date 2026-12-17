/* =====================================================================
   Getreide am Silo: Regeln ohne Grafik (#173). Prüfen mit: node pruefen.js
   UMLADEN: Das volle Silo wird auf 3 Lkw geladen, ihre Mulden fassen 1, 2 und 3 Portionen (zusammen genau das Silo, SILO = 6), Reihenfolge zufällig.
   Je Lkw: unter das Rohr fahren (place), Hebel hoch (open) – geht nur mit Lkw unter dem Rohr und leerer Mulde –, Mulde läuft voll, Hebel runter (close).
   Wird nicht rechtzeitig zugemacht, läuft die Mulde über (over): zählt als Fehler, das Silo schaltet selbst ab, der Lkw ist trotzdem voll.
   Zustand { o: Mulden-Größen der 3 Lkw, t: fertige Lkw, fails }; ein halb beladener Lkw wird nicht gespeichert (kommt nach dem Neuladen leer wieder).
   ===================================================================== */
const UmladeLogik = (() => {
  const SIZES = [1, 2, 3], SILO = 6;
  const WHY = { lkw: 'Erst den Lastwagen unter das Rohr!', voll: 'Der Lastwagen ist schon voll!' };
  function start(rand = Math.random) {
    const o = SIZES.slice();
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return { o, t: 0, fails: 0 };
  }
  const size = st => st.o[st.t];
  const left = st => st.o.slice(st.t).reduce((a, b) => a + b, 0);        // Portionen noch im Silo (der Lkw unter dem Rohr ist dabei noch leer)
  // Hebel hoch: placed = Lkw steht unter dem Rohr, fill = Portionen schon in der Mulde
  function open(st, placed, fill) { if (!placed) return { why: 'lkw' }; if (fill >= size(st)) return { why: 'voll' }; return { ok: true }; }
  // Lkw fertig beladen (pünktlich zugemacht oder übergelaufen)
  function full(st, over) { return { next: { o: st.o.slice(), t: st.t + 1, fails: st.fails + (over ? 1 : 0) } }; }
  const done = st => st.t >= st.o.length;
  const save = st => ({ o: st.o.join(''), t: st.t, f: st.fails });
  function restore(s) {
    if (!s || typeof s !== 'object' || typeof s.o !== 'string') return null;
    const o = s.o.split('').map(Number);
    if (o.length !== SIZES.length || o.slice().sort().join('') !== SIZES.join('')) return null;
    const t = s.t | 0; if (t < 0 || t > o.length) return null;
    return { o, t, fails: Math.max(0, s.f | 0) };
  }
  return { SIZES, SILO, WHY, start, size, left, open, full, done, save, restore };
})();
if (typeof module !== 'undefined') module.exports = UmladeLogik;
