const L = require('./logik.js'); let bad = 0; const no = (...a) => { bad++; console.log('FEHLER', ...a); }; let T = 0;
for (let r = 0; r < 3; r++) for (let q = 0; q < 400; q++) {
  const t = Date.now(), m = L.make(r); T = Math.max(T, Date.now() - t); const w = L.ride(m, m.way); if (w.err || !w.home || w.n !== L.NUM[r]) no('Hinweis falsch', r, w);
  if (m.gates.length !== L.NUM[r]) no('Tore'); for (const g of m.gates) for (const c of L.cones(g)) { if (c[0] < 34 || c[0] > 230 || c[1] < 34 || c[1] > 158) no('Hütchen am Rand', c); if (Math.hypot(c[0] - L.START[0], c[1] - L.START[1]) < 17 || Math.hypot(c[0] - L.GOAL[0], c[1] - L.GOAL[1]) < 17) no('Hütchen am Start/Ziel', c); }
  if (m.way.some(p => p[0] < 12 || p[0] > 252 || p[1] < 30 || p[1] > 162)) no('Weg zu weit außen');
  const s = L.ride(m, L.fine([L.START, L.GOAL])); if (!s.err) no('gerade Linie reicht', r);                       // man muss wirklich einen Weg malen
  if (s.keep > s.at) no('keep'); const v = L.ride(m, m.way.slice(0, w.keep + 1)); if (v.err || v.n !== L.NUM[r]) no('abgeschnittener Weg');
}
for (let q = 0; q < 500; q++) { const s = L.street(); if (new Set(s.map(x => x.k)).size !== 3 || !s.some(x => x.turn < 0) || !s.some(x => x.turn > 0)) no('Straße', s); if (L.heads().slice().sort().join() !== '0,1,2') no('Köpfe'); }
console.log(bad ? bad + ' Fehler' : 'Alles OK', 'längste Berechnung', T, 'ms'); process.exit(bad ? 1 : 0);
