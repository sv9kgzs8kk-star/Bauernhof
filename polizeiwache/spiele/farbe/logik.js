/* Regeln vom Einsatz FARBSCHMIERER ohne Grafik, geprüft mit node pruefen.js. Farben = Stellen in PAINT (dieb.js).
   1. used: 3 Farben an der Wand, cards: 6 Farben zur Wahl. 2. Dunkle Halle: 5 Eimer (pots: Farbe + Stelle), nur 3 gehören dazu; hide = Versteck, möglichst weit weg vom letzten Eimer. */
const FarbLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), ALL = [0, 1, 2, 3, 5, 6], HINT_AT = 2;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SPOTS = [[74, 120], [58, 160], [104, 142], [150, 126], [180, 156], [192, 124], [132, 166], [24, 134]];   // Mitte unten der Eimer, Szene 264 × 204
  const HIDES = [{ k: 'schrank', x: 36, y: 100 }, { k: 'plane', x: 130, y: 98 }, { k: 'kisten', x: 226, y: 104 }, { k: 'fass', x: 232, y: 170 }];
  function setup() {
    const all = mix(ALL.slice()), used = all.slice(0, 3); let sp; do sp = mix(SPOTS.map((_, i) => i)).slice(0, 5); while (sp.some((a, i) => sp.some((b, j) => j < i && Math.hypot(SPOTS[a][0] - SPOTS[b][0], SPOTS[a][1] - SPOTS[b][1]) < 34)));
    return { used, cards: mix(ALL.slice()), book: [], pots: all.slice(0, 5).map((c, i) => ({ c, s: sp[i], st: 0 })), hide: -1, seen: [], f: 0 };
  }
  function note(s, c) { if (s.book.includes(c)) return 'schon'; if (!s.used.includes(c)) { s.f++; return 'falsch'; } s.book.push(c); s.f = 0; return s.book.length === 3 ? 'fertig' : 'gut'; }
  function light(s, i) {                                    // Eimer lange genug angeleuchtet
    const p = s.pots[i]; if (p.st) return 'schon'; if (!s.used.includes(p.c)) { p.st = 2; return 'falsch'; } p.st = 1; if (left(s)) return 'gut';
    const [x, y] = SPOTS[p.s], far = HIDES.map((h, k) => [Math.hypot(h.x - x, h.y - y), k]).filter(q => q[0] > 70); s.hide = mix(far)[0][1]; return 'fertig';
  }
  const left = s => s.pots.filter(p => p.st !== 1 && s.used.includes(p.c)).length;
  function look(s, k) { if (k === s.hide) return true; if (!s.seen.includes(k)) { s.seen.push(k); s.f++; } return false; }
  // Tropfen vom letzten Eimer zum Versteck, leicht geschwungen
  function trail(a, h) { const dx = h.x - a[0], dy = h.y + 4 - a[1], d = Math.hypot(dx, dy), n = Math.max(4, Math.round(d / 13)), o = []; for (let i = 1; i <= n; i++) { const q = i / n, w = Math.sin(q * Math.PI * 2) * 7; o.push([a[0] + dx * q - dy / d * w, a[1] + dy * q + dx / d * w]); } return o; }
  return { ALL, HINT_AT, SPOTS, HIDES, mix, setup, note, light, left, look, trail };
})();
if (typeof module !== 'undefined') module.exports = FarbLogik;
