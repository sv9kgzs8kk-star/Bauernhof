/* Regeln von „Blitzer“ (#207) ohne Grafik, geprüft mit node pruefen.js.
   Zahlen 1–9 = Tempo. Durchgang 0: Schild 4–6, 4 Fotos (2 zu schnell, 2 gut). Durchgang 1: neues Schild mit kleinerer Zahl aussuchen, 4 Fotos, darunter einmal genau die Zahl auf dem Schild (ist erlaubt).
   Durchgang 2: 3 Fotos auf einmal, das schnellste Auto finden. s = { r, lim, cars: [Tempo], i: dran, f: Fehler beim aktuellen Foto } */
const BlitzLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), ROUNDS = 3, N = 4, HINT_AT = 2;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
  const first = () => 4 + rnd(3);
  // 3 Schilder zur Wahl: genau eins hat eine kleinere Zahl als das alte
  const signs = old => mix([2 + rnd(old - 2), ...mix(range(old + 1, 9)).slice(0, 2)]);
  function round(r, lim) {
    let cars;
    if (r === 2) cars = mix(range(lim + 1, 9)).slice(0, 3);
    else { const fast = mix(range(lim + 1, 9)).slice(0, 2), slow = mix(range(1, lim - 1)); do cars = mix([...fast, slow[0], r ? lim : slow[1]]); while ((r === 0 && cars[0] <= lim) || (r && cars[0] === lim)); }   // Erstes Foto überhaupt: deutlich zu schnell; „genau gleich“ nie als erstes
    return { r, lim, cars, i: 0, f: 0 };
  }
  const tooFast = s => s.cars[s.i] > s.lim;
  function sort(s, fast) {                                  // 'ok' | 'zuviel' (war doch schneller als erlaubt) | 'gleich' | 'wenig' (war gar nicht zu schnell)
    if (done(s)) return null; const n = s.cars[s.i];
    if (fast === tooFast(s)) { s.i++; s.f = 0; return 'ok'; }
    s.f++; return n > s.lim ? 'zuviel' : n === s.lim ? 'gleich' : 'wenig';
  }
  const top = s => s.cars.indexOf(Math.max(...s.cars));
  function fastest(s, k) { if (k === top(s)) { s.i = s.cars.length; s.f = 0; return true; } s.f++; return false; }
  const done = s => s.i >= s.cars.length;
  return { ROUNDS, N, HINT_AT, first, signs, round, tooFast, sort, top, fastest, done };
})();
if (typeof module !== 'undefined') module.exports = BlitzLogik;
