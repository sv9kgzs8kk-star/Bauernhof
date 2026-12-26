// Prüft: Plan mit allen 4 Sorten, Zwiebeln passen genau zum Plan, Zufallsspiel wird fertig, auch mit viel zu viel Wasser.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 5000; g++) {
  const s = L.setup(); ok(new Set(s.plan).size === 4 && s.plan.length === 5, 'Plan'); ok(s.plan.slice().sort().join() === s.bulbs.slice().sort().join(), 'Zwiebeln'); const left = s.bulbs.slice(); let n = 0;
  while (s.ph < 4) { ok(++n < 9000, 'endet nicht ' + L.PH[s.ph]); const i = ri(5), p = L.PH[s.ph]; if (p === 'graben') L.dig(s, i, Math.random() * 1.2); else if (p === 'zwiebel') { const k = ri(left.length), r = L.plant(s, i, left[k]); if (r === 'gut' || r === 'fertig') left.splice(k, 1); } else if (p === 'zu') L.cover(s, i, .3); else { L.water(s, i, Math.random()); for (let q = 0; q < ri(40); q++) L.soak(s, .1); L.watered(s); } }
  ok(!left.length && s.h.every(h => h.d === 1 && h.b && h.c === 1 && L.good(h)), 'am Ende');
}
console.log('Alles OK');
