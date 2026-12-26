/* Regeln vom Wiedergutmachen WANDBILD ohne Grafik, geprüft mit node pruefen.js. Farben: 0 Rot, 1 Gelb, 2 Blau (Eimer), gemischt 3 Grün, 4 Orange, 5 Lila.
   Bild = 44 × 22 Kästchen, area(k, i, j) = Fläche 1–5 oder 0 (Wand). Mischeimer b = [Farben] (höchstens 2 verschiedene), color(b) = Ergebnis. */
const BildLogik = (() => {
  const CW = 44, CH = 22, HINT_AT = 2, MIX = { '0,1': 4, '1,2': 3, '0,2': 5 }, OF = { 3: [1, 2], 4: [0, 1], 5: [0, 2] };
  const circ = (i, j, x, y, r) => (i - x) * (i - x) + (j - y) * (j - y) <= r * r, box = (i, j, a, b, c, d) => i >= a && i <= c && j >= b && j <= d;
  // need = Farbe je Fläche 1–5, say = was fertig ist
  const PICS = [
    { k: 'dino', need: [1, 5, 4, 3, 2], say: ['Die Sonne scheint gelb!', 'Der Berg ist lila!', 'Der Vulkan spuckt orange!', 'Der Dino ist grün!', 'Das Wasser ist blau!'], done: 'Ein Tyrannosaurus Rex!', area(i, j) {
      if (j >= 19) return 5; if (i === 31 && j === 5) return 0; if (box(i, j, 25, 3, 34, 7) || box(i, j, 25, 8, 31, 9) || box(i, j, 23, 9, 28, 11) || box(i, j, 18, 10, 28, 14) || box(i, j, 15, 11, 18, 13) || box(i, j, 12, 12, 15, 13) || box(i, j, 19, 15, 21, 18) || box(i, j, 25, 15, 27, 18) || box(i, j, 21, 18, 23, 18) || box(i, j, 27, 18, 29, 18) || box(i, j, 29, 11, 31, 12)) return 4;
      if (circ(i, j, 39.5, 4, 3.6)) return 1; if (circ(i, j, 6, 2.5, 2.6) || (j >= 5 && j <= 10 && Math.abs(i - 6) <= (j < 7 ? 2 : j < 9 ? 1 : 0))) return 3; if (j >= 5 && Math.abs(i - 6) <= 2 + (j - 5) * .5) return 2; return 0; } },
    { k: 'rakete', need: [0, 1, 5, 4, 3], say: ['Die Rakete ist rot!', 'Der Mond ist gelb!', 'Der Planet ist lila!', 'Das Feuer ist orange!', 'Die Wiese ist grün!'], done: 'Eine Rakete! Drei, zwei, eins, los!', area(i, j) {
      if (j >= 19) return 5; if (circ(i, j, 22, 7, 1.5)) return 0; if ((j >= 1 && j < 5 && Math.abs(i - 22) <= j) || box(i, j, 18, 5, 26, 13) || (j >= 10 && j <= 14 && Math.abs(i - 22) <= 4 + (j - 9))) return 1; if (j >= 15 && Math.abs(i - 22) <= 4 - (j - 15)) return 4;
      if (circ(i, j, 6, 6, 4.2) && !circ(i, j, 9.5, 4.5, 3.4)) return 2; if (circ(i, j, 37, 7, 3.8) || (Math.abs(j - 7) < 1 && Math.abs(i - 37) <= 6)) return 3; return 0; } },
    { k: 'meer', need: [2, 1, 4, 3, 5], say: ['Die Wellen sind blau!', 'Der Sand ist gelb!', 'Der Fisch ist orange!', 'Die Pflanzen sind grün!', 'Der Krake ist lila!'], done: 'Ein Fisch im Meer!', area(i, j) {
      if (j <= 1 || (j === 2 && i % 6 < 3)) return 1; if (j >= 19) return 2; if (i === 24 && j === 8) return 0; if (((i - 20) * (i - 20)) / 56 + ((j - 9) * (j - 9)) / 18 <= 1 || (i >= 9 && i <= 13 && Math.abs(j - 9) <= 14 - i)) return 3;
      if (j >= 6 && [3, 40].some(x => Math.abs(i - x - (Math.floor(j / 3) % 2 ? 1 : 0)) <= 1)) return 4; if (circ(i, j, 33, 11, 3.7) || (j >= 14 && j <= 17 && Math.abs(i - 33) <= 4 && (i - 33) % 2 === 0) || (j === 14 && Math.abs(i - 33) <= 4)) return i === 32 && j === 10 || i === 35 && j === 10 ? 0 : 5; return 0; } },
  ];
  const color = b => !b.length ? -1 : b.length === 1 ? b[0] : MIX[b.slice().sort().join()];
  function pour(b, c) { if (b.includes(c)) return 'gleich'; if (b.length === 2) { b.length = 0; b.push(c); return 'neu'; } b.push(c); return b.length === 2 ? 'gemischt' : 'eins'; }
  // offene Flächen (Stellen 0–4), die diese Farbe brauchen
  const open = (s, c) => s.done.map((d, i) => i).filter(i => !s.done[i] && PICS[s.p].need[i] === c);
  const useful = (s, b) => { const c = color(b); if (c < 0) return true; if (open(s, c).length) return true; return b.length === 1 && [0, 1, 2].some(q => q !== c && open(s, color([c, q])).length); };
  return { CW, CH, HINT_AT, PICS, OF, color, pour, open, useful };
})();
if (typeof module !== 'undefined') module.exports = BildLogik;
