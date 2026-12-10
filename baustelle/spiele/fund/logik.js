/* =====================================================================
   DINO-FUND – Regeln ohne Grafik (Rettungswache, nach dem „Stopp!“ beim Baggern; Michael 10.12.)
   Teil 1 Pinseln: 4 Knochen liegen unter Erde. Mit dem Finger wischen = Pinsel; ein Knochen ist frei, wenn FREE seiner Pixel frei sind.
   Teil 2 Kiste: Die Forscherin stellt eine Kiste mit 4 Umrissen hin (Lage je Runde gemischt). Knochen in den Umriss gleicher Form legen;
   falscher Umriss = zurück, nach 2 Fehlern mit demselben Knochen blinkt der richtige Umriss.
   Zustand: { c: freigelegte Knochen (Bitmaske), b: Knochen in der Kiste (Bitmaske), fails: { Knochen: Zahl }, slots: Reihenfolge der Umrisse }
   ===================================================================== */
const FundLogik = (() => {
  const KEYS = ['skull', 'ribs', 'leg', 'tail'];
  const FREE = 0.8, HINT_AT = 2;
  const ALL = (1 << KEYS.length) - 1;
  function start(seed) {                              // Umrisse in der Kiste: gemischt, aber nie genau die Reihenfolge im Boden
    let s = (seed >>> 0) || 1; const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
    let slots;
    do { slots = KEYS.slice(); for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; } }
    while (slots.every((k, i) => k === KEYS[i]));
    return { c: 0, b: 0, fails: {}, slots };
  }
  const idx = key => KEYS.indexOf(key);
  const cleaned = (s, key) => !!(s.c & (1 << idx(key)));
  const placed = (s, key) => !!(s.b & (1 << idx(key)));
  const allClean = s => (s.c & ALL) === ALL;
  const done = s => (s.b & ALL) === ALL;
  // Anteil frei → Knochen gilt als freigelegt
  function clean(s, key, share) { if (share >= FREE && !cleaned(s, key)) { s.c |= 1 << idx(key); return true; } return false; }
  // Knochen in Umriss Nummer slot legen: 'ok' | 'wrong' | 'no' (geht noch nicht / schon drin / Umriss besetzt)
  function drop(s, key, slot) {
    if (!allClean(s) || placed(s, key) || slot < 0 || slot >= s.slots.length) return 'no';
    const target = s.slots[slot];
    if (placed(s, target)) return 'no';
    if (target !== key) { s.fails[key] = (s.fails[key] | 0) + 1; return 'wrong'; }
    s.b |= 1 << idx(key); return 'ok';
  }
  const hintSlot = (s, key) => (s.fails[key] | 0) >= HINT_AT ? s.slots.indexOf(key) : -1;
  function restore(x, seed) {
    const s = start(seed);
    if (x && typeof x === 'object') {
      s.c = (x.c | 0) & ALL; s.b = allClean({ c: s.c }) ? (x.b | 0) & ALL : 0;
      if (Array.isArray(x.slots) && x.slots.length === KEYS.length && KEYS.every(k => x.slots.includes(k))) s.slots = x.slots.slice();
    }
    return s;
  }
  return { KEYS, FREE, HINT_AT, start, cleaned, placed, allClean, done, clean, drop, hintSlot, restore };
})();
if (typeof module !== 'undefined') module.exports = FundLogik;
