// Prüft: 3 Farben an der Wand, 5 Eimer mit genau diesen 3, nichts überdeckt sich, die Spur endet am Versteck, Zufallsspiel wird fertig.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (const [x, y] of L.SPOTS) for (const h of L.HIDES) ok(!(Math.abs(x - h.x) < 33 && y > h.y - 44 && y - 26 < h.y + 2) || y - h.y > 14, 'Eimer im Versteck ' + x + ',' + y + ' ' + h.k);
for (let g = 0; g < 20000; g++) {
  const s = L.setup(); ok(new Set(s.used).size === 3 && new Set(s.pots.map(p => p.c)).size === 5 && s.used.every(c => s.pots.some(p => p.c === c)), 'Farben'); ok(new Set(s.pots.map(p => p.s)).size === 5, 'Stellen');
  let n = 0; for (;;) { ok(++n < 500, 'endet nicht'); const c = L.ALL[ri(6)], had = s.book.length, r = L.note(s, c); ok((s.book.length > had) === (r === 'gut' || r === 'fertig'), 'Buch'); if (r === 'fertig') break; } ok(s.book.slice().sort().join() === s.used.slice().sort().join(), 'Buch stimmt');
  let last; for (n = 0; ;) { ok(++n < 500, 'endet nicht'); const i = ri(5), r = L.light(s, i); if (r === 'fertig') { last = L.SPOTS[s.pots[i].s]; break; } } ok(!L.left(s) && s.hide >= 0, 'alle Eimer');
  const h = L.HIDES[s.hide], t = L.trail(last, h), e = t[t.length - 1]; ok(Math.hypot(e[0] - h.x, e[1] - h.y) < 6 && t.length >= 4, 'Spur'); ok(t.every(q => q[0] > 4 && q[0] < 260 && q[1] > 70 && q[1] < 190), 'Spur im Bild'); ok(L.HIDES.filter((_, k) => L.look(s, k)).length === 1, 'ein Versteck');
}
console.log('Alles OK');
