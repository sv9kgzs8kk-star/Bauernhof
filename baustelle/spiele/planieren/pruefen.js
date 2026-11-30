/* Prüft das Planier-Level vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Rechnet alle erreichbaren Spielstände durch, sucht Sackgassen und vergleicht sie mit LEVEL.dead.
   node pruefen.js --liste  gibt die neue Liste aus. */
const L = require('./logik.js');
const g = L.create(Object.assign({}, L.LEVEL, { dead: [] }));
const index = new Map([[g.key(g.start()), 0]]), states = [g.start()], back = [[]];
for (let n = 0; n < states.length; n++) {
  const s = states[n]; if (s.f === g.FULL) continue;
  const d = g.reach(s);
  s.h.forEach((c, i) => {
    if (c < 0) return;
    for (const [dx, dy] of g.DIR) {
      const bx = g.X(c) - dx, by = g.Y(c) - dy;
      if (!g.inside(bx, by) || d[g.id(bx, by)] < 0) continue;
      const r = g.raw(s, i, dx, dy); if (r.why) continue;
      const k = g.key(r.next); let j = index.get(k);
      if (j === undefined) { j = states.length; index.set(k, j); states.push(r.next); back.push([]); }
      back[j].push(n);
    }
  });
}
const left = new Array(states.length).fill(-1), q = [];
states.forEach((s, n) => { if (s.f === g.FULL) { left[n] = 0; q.push(n); } });
for (let i = 0; i < q.length; i++) for (const p of back[q[i]]) if (left[p] < 0) { left[p] = left[q[i]] + 1; q.push(p); }
const dead = [...index].filter(([, n]) => left[n] < 0).map(([k]) => k).sort((a, b) => a - b);
if (process.argv.includes('--liste')) console.log(dead.join(','));
else {
  const ok = JSON.stringify(dead) === JSON.stringify(L.LEVEL.dead);
  console.log(`Stände: ${states.length}, Sackgassen: ${dead.length}, Schübe ab Start: ${left[0]}`);
  console.log(ok && left[0] > 0 ? 'OK: Level lösbar, Liste stimmt.' : 'FEHLER: LEVEL.dead passt nicht zum Level (node pruefen.js --liste).');
  process.exit(ok && left[0] > 0 ? 0 : 1);
}
