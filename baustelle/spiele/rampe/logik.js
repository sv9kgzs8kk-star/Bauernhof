/* Regeln der Autorampe (ohne Grafik), geprüft mit node pruefen.js
   4 Stützen mit Höhe 1–4 (Punkte) unter die Rampe stellen: an Stelle i (von der Straße aus) passt nur die Stütze mit Höhe i + 1,
   weil die Rampe von der Straße (niedrig) zum Wagen (hoch) gleichmäßig ansteigt. Dann 5 Fahrbahnplatten auflegen (Reihenfolge egal, erst wenn alle Stützen stehen).
   Zustand { s: Stützen gestellt (Bitmaske je Stütze), p: Platten gelegt (Bitmaske je Feld), fails: Fehlversuche seit dem letzten Treffer } */
const RampenLogik = (() => {
  const N = 4, PLATES = 5, ALL_S = (1 << N) - 1, ALL_P = (1 << PLATES) - 1;
  const start = () => ({ s: 0, p: 0, fails: 0 });
  const height = k => k + 1;                       // Stütze k hat k + 1 Punkte
  const need = i => i + 1;                         // Stelle i braucht Höhe i + 1
  const stood = (st, k) => (st.s >> k & 1) === 1;  // Stütze k steht (immer an Stelle k)
  const slotFree = (st, i) => !stood(st, i);
  const supportsDone = st => st.s === ALL_S;
  const laid = (st, j) => (st.p >> j & 1) === 1;
  const done = st => supportsDone(st) && st.p === ALL_P;
  const WHY = { kurz: 'Zu kurz!', lang: 'Zu lang!', besetzt: 'Da steht schon eine!', stuetzen: 'Erst die Stützen!' };
  // Stütze k an Stelle i stellen. why: 'kurz' / 'lang' (zählt als Fehler), 'besetzt' / 'weg' (zählt nicht)
  function place(st, k, i) {
    if (k < 0 || k >= N || i < 0 || i >= N || stood(st, k)) return { next: st, why: 'weg' };
    if (!slotFree(st, i)) return { next: st, why: 'besetzt' };
    if (height(k) !== need(i)) return { next: Object.assign({}, st, { fails: st.fails + 1 }), why: height(k) < need(i) ? 'kurz' : 'lang' };
    return { next: Object.assign({}, st, { s: st.s | 1 << k, fails: 0 }) };
  }
  // Platte auf Feld j legen
  function plate(st, j) {
    if (!supportsDone(st)) return { next: st, why: 'stuetzen' };
    if (j < 0 || j >= PLATES || laid(st, j)) return { next: st, why: 'besetzt' };
    return { next: Object.assign({}, st, { p: st.p | 1 << j }) };
  }
  const hintSlot = (st, k) => (k >= 0 && k < N && !stood(st, k)) ? k : -1;          // wo passt Stütze k?
  const hintPiece = st => { for (let k = 0; k < N; k++) if (!stood(st, k)) return k; return -1; };   // nächste Stütze (die kleinste)
  const hintSeg = st => { if (!supportsDone(st)) return -1; for (let j = 0; j < PLATES; j++) if (!laid(st, j)) return j; return -1; };   // unterstes freies Feld
  const save = st => ({ s: st.s, p: st.p, fails: st.fails });
  function restore(o) {
    if (!o || typeof o !== 'object') return null;
    const s = o.s | 0, p = o.p | 0, f = o.fails | 0;
    if (s < 0 || s > ALL_S || p < 0 || p > ALL_P || f < 0 || f > 99) return null;
    if (p && s !== ALL_S) return null;               // Platten nur auf fertigen Stützen
    return { s, p, fails: f };
  }
  return { N, PLATES, start, height, need, stood, slotFree, supportsDone, laid, done, place, plate, hintSlot, hintPiece, hintSeg, WHY, save, restore };
})();
if (typeof module !== 'undefined') module.exports = RampenLogik;
