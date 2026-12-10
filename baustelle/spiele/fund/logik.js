/* =====================================================================
   DINO-FUND – Regeln ohne Grafik (Rettungswache, nach dem „Stopp!“ beim Baggern; Michael 10.12.)
   Teil 1 Ausgraben: 7 Knochen eines Tyrannosaurus Rex liegen durcheinander unter Erde (3 Schichten, siehe index.html).
   Ein Knochen ist frei, wenn FREE seiner Pixel frei sind.
   Teil 2 Kiste: In der Kiste ist der Umriss eines T-Rex aufgemalt, jedes Teil an seiner Stelle. Knochen an die richtige Stelle legen;
   falsche Stelle = zurück, nach HINT_AT Fehlern mit demselben Knochen blinkt seine Stelle. Alle 7 drin = T-Rex fertig.
   Zustand: { c: freigelegte Knochen (Bitmaske), b: Knochen in der Kiste (Bitmaske), fails: { Knochen: Zahl } }
   ===================================================================== */
const FundLogik = (() => {
  const KEYS = ['skull', 'neck', 'ribs', 'tail', 'arm', 'leg', 'foot'];
  const FREE = 0.85, HINT_AT = 2, LAYERS = 4;
  const ALL = (1 << KEYS.length) - 1;
  const start = () => ({ c: 0, b: 0, fails: {} });
  const idx = key => KEYS.indexOf(key);
  const cleaned = (s, key) => !!(s.c & (1 << idx(key)));
  const placed = (s, key) => !!(s.b & (1 << idx(key)));
  const allClean = s => (s.c & ALL) === ALL;
  const done = s => (s.b & ALL) === ALL;
  function clean(s, key, share) { if (share >= FREE && !cleaned(s, key)) { s.c |= 1 << idx(key); return true; } return false; }
  // Knochen key an die Stelle target (Teil des T-Rex-Umrisses) legen: 'ok' | 'wrong' | 'no' (geht noch nicht / schon drin / Stelle besetzt)
  function drop(s, key, target) {
    if (!allClean(s) || placed(s, key) || idx(target) < 0 || placed(s, target)) return 'no';
    if (target !== key) { s.fails[key] = (s.fails[key] | 0) + 1; return 'wrong'; }
    s.b |= 1 << idx(key); return 'ok';
  }
  const hint = (s, key) => (s.fails[key] | 0) >= HINT_AT && !placed(s, key);
  function restore(x) {
    const s = start();
    if (x && typeof x === 'object') { s.c = (x.c | 0) & ALL; s.b = allClean(s) ? (x.b | 0) & ALL : 0; }
    return s;
  }
  return { KEYS, FREE, HINT_AT, LAYERS, start, cleaned, placed, allClean, done, clean, drop, hint, restore };
})();
if (typeof module !== 'undefined') module.exports = FundLogik;
