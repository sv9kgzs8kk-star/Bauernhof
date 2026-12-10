// Prüft: jeder Grundriss ist lösbar, die einfachen kürzesten Wege reichen nicht immer (sonst zu leicht), zufälliges Spielen
// (auch mit falschen Kabeln) kommt nie in eine Sackgasse, der Hinweis ist immer ein gültiger Weg, Speichern/Laden ändert nichts.
const L = require('./logik.js');
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const perms = [['R','Y','B'],['R','B','Y'],['Y','R','B'],['Y','B','R'],['B','R','Y'],['B','Y','R']];
const info = [];
function randomPath(s, c) {                // zufälliger Weg von der Steckdose aus (kann irgendwo enden)
  const g = L.board(s, c), [a, b] = L.ends(s, c), p = [a], seen = new Set([a]);
  for (let i = 0; i < 20; i++) {
    const k = p[p.length - 1]; if (k === b) break;
    const x = k % L.W, y = (k / L.W) | 0, nb = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => [x+dx, y+dy]).filter(([nx,ny]) => nx >= 0 && ny >= 0 && nx < L.W && ny < L.H).map(([nx,ny]) => L.key(nx,ny)).filter(n => !seen.has(n) && (g[n] === '.' || n === b));
    if (!nb.length) break; const n = nb[Math.floor(Math.random() * nb.length)]; seen.add(n); p.push(n);
  }
  return p;
}
for (let l = 0; l < L.LAYOUTS.length; l++) {
  const s0 = L.start(l), g = L.board(s0);
  ok(L.solve(g.slice(), L.COLS), 'Grundriss ' + l + ' nicht lösbar');
  let naive = 0;
  for (const p of perms) { const gg = g.slice(); let fine = true; for (const c of p) { const r = L.route(gg, c); if (!r) { fine = false; break; } for (const k of r) if (gg[k] === '.') gg[k] = c; } if (fine) naive++; }
  ok(naive < 6, 'Grundriss ' + l + ' zu leicht');
  info.push(naive + '/6');
  for (let n = 0; n < 300; n++) {
    const s = L.start(l); let steps = 0;
    while (!L.done(s)) {
      ok(++steps < 200, 'Sackgasse auf Grundriss ' + l);
      const open = L.open(s), c = open[Math.floor(Math.random() * open.length)];
      const h = L.hint(s, c); ok(h && h.path && h.path.length > 1, 'kein Hinweis');
      if (h.blocked) { ok(s.done[h.blocked], 'Hinweis nennt kein liegendes Kabel'); L.unlay(s, h.blocked); continue; }
      if (Math.random() < .5) { const r = L.lay(s, c, randomPath(s, c)); ok(['ok', 'short', 'bad', 'block'].includes(r), 'Antwort ' + r); }
      else ok(L.lay(s, c, h.path) === 'ok', 'Hinweis-Weg nicht angenommen');
      if (Math.random() < .05) { const d = L.COLS.find(x => s.done[x]); if (d) L.unlay(s, d); }
      const s2 = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); ok(JSON.stringify(L.pack(s2)) === JSON.stringify(L.pack(s)), 'Speichern/Laden');
      const rest = L.open(s); ok(!rest.length || L.solve(L.board(s), rest), 'Stand nicht mehr lösbar');
    }
  }
}
console.log('Alles OK (' + L.LAYOUTS.length + ' Grundrisse, einfache Wege klappen in ' + info.join(', ') + ' Reihenfolgen)');
