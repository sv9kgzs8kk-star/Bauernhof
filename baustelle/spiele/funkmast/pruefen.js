// Prüft: von jeder Schieflage aus lösbar (auch nach falschen Zügen), Hinweis führt auf kürzestem Weg zum Ziel, die Spitze rückt bei jedem Zug zum gezogenen Seil, Zufallsspiel endet fertig, Speichern/Laden.
const L = require('./logik.js');
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
const sum = a => a[0] + a[1] + a[2], ri = n => Math.floor(Math.random() * n);
const base = a => Object.assign(L.start(), { n: L.N, h: 7, a: a.slice() });
const seen = new Map(), todo = [];
for (const a of L.LEANS) { ok(Math.min(...a) === 0 && sum(a) === 4, 'Schieflage ' + a); todo.push(a); }
while (todo.length) {
  const a = todo.pop(), key = a.join(); if (seen.has(key)) continue; seen.set(key, 1);
  if (!sum(a)) continue;
  let s = base(a), n = 0; while (L.part(s) === 'spann') { ok(L.pull(s, L.hint(s)) !== 'schief', 'Hinweis falsch bei ' + key); n++; } ok(n === sum(a), 'Hinweis nicht kürzester Weg ' + key);
  for (let i = 0; i < 3; i++) {
    s = base(a); const p = L.pos(s.a), r = L.pull(s, i), q = L.pos(s.a);
    if (r === 'fest') { ok(s.a.join() === key && a[i] === 0, 'fest'); continue; }
    ok(Math.abs(q[0] - p[0] - L.V[i][0]) < .01 && Math.abs(q[1] - p[1] - L.V[i][1]) < .01, 'Spitze rückt nicht zum Seil');
    ok((r === 'gerade') === (Math.hypot(...q) < .01), 'gerade = Mitte'); todo.push(s.a.slice());
  }
}
for (const o of L.ORDERS) ok(o.slice().sort().join() === '0,1,2,3' && o[0] !== 0, 'Reihenfolge ' + o);
for (let g = 0; g < 2000; g++) {
  const s = L.start(); let n = 0; ok(s.k[0] !== s.k[1], 'Kanäle gleich');
  while (L.part(s) !== 'done') {
    ok(++n < 9000, 'kommt nicht ans Ende'); const p = L.part(s);
    if (p === 'mast') L.stack(s, ri(4)); else if (p === 'haken') L.hook(s, ri(3)); else if (p === 'spann') L.pull(s, ri(3)); else L.talk(s, 1 + ri(L.CH));
    ok(JSON.stringify(L.restore(JSON.parse(JSON.stringify(L.pack(s))))) === JSON.stringify(Object.assign({}, s, { fails: Math.min(s.fails, 99) })) || s.fails > 99, 'Speichern/Laden');
  }
}
for (const z of [null, 1, {}, { n: 9 }, { n: 4, h: 7, a: [1, 1, 1] }, { n: 4, h: 3, a: [0, 0, 0] }, { k: [3, 3] }, { n: 4, h: 7, a: [0, 0, 0], r: 7 }]) ok(L.part(L.restore(z)), 'kaputter Stand');
console.log('Alles OK (' + seen.size + ' Schieflagen, immer lösbar)');
