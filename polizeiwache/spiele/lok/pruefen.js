// Prüft: je Runde genau eine passende Brücke, 2–3 Sachen zu tief, Rampe hat genau eine Lösung, Zufallsspiel wird fertig (auch mit Vollgas an der Winde).
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 20000; g++) {
  const s = L.setup(); let n = 0; for (const a of s.arches) ok(a.filter(q => L.why(q) === 'passt').length === 1, 'Brücken'); ok(s.arches[1].some(q => L.why(q) === 'schmal'), 'schmal');
  while (s.r < 2) { ok(++n < 500, 'Brücken enden nicht'); L.test(s, ri(3)); } const low = s.wires.filter(w => w.low).length; ok(low === 2 || low === 3, 'zu tief');
  while (L.stop(s) >= 0) { ok(++n < 2000, 'Kabel enden nicht'); L.lift(s, ri(4), Math.random() * 1.2); } ok(s.wires.every(w => !w.low || w.up === 1), 'oben');
  const left = s.ramp.slice(); while (left.length) { ok(++n < 3000, 'Rampe endet nicht'); const k = ri(left.length), r = L.wedge(s, ri(3), left[k]); if (r === 'gut' || r === 'fertig') left.splice(k, 1); } ok(s.put.join() === '3,2,1', 'Rampe');
  while (s.roll < 1) { ok(++n < 9000, 'Winde endet nicht'); L.winch(s, Math.random(), .1); }
}
console.log('Alles OK');
