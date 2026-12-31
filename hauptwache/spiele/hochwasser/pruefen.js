// Prüft die Regeln des Hochwassers: node pruefen.js
const L = require('./logik.js'), assert = require('assert'); let drei = 0, zuege = 0; const G = 2000, r = n => Math.floor(Math.random() * n);
for (const a of L.ALLE) { const l = L.ALLE.filter(q => q !== a); assert(L.pairs(l), 'ohne ' + a + ' gehen die Paare nicht auf'); assert(l.some((x, i) => l.some((y, j) => j > i && L.zank(x, y)))); }
for (const b of L.BASE) { assert.strictEqual(b.reduce((x, y) => x + y), L.W); assert(L.solve([L.lay(b), [], [], []]), 'Damm nicht lösbar: ' + b); }
for (let g = 0; g < G; g++) {
  const s = L.start(); let n = 0; if (g % 2) { while (!L.saved(s)) { const w = L.hintPick(s); if (w) assert.strictEqual(L.pick(s, w).k, 'ok'); else L.land(s); } assert.strictEqual(L.land(s).length, 0); assert.strictEqual(s.fluege, 3); }   // mit Hinweis immer genau 3 Flüge
  else while (!L.saved(s)) { assert(n++ < 500); if (s.korb.length && Math.random() < .3) L.land(s); else if (s.oben.length) L.pick(s, s.oben[r(s.oben.length)]); else L.land(s); assert(!(s.korb.length === 2 && L.zank(...s.korb))); }
  if (s.fluege === 3) drei++; assert.strictEqual(s.unten.length, 6);
  n = 0; while (!L.done(s)) { assert(n++ < 3000, 'Damm wird nicht fertig'); const h = L.hintBag(s); assert(h, 'Sackgasse'); if (Math.random() < .2) assert(!['fuge', 'rest', 'belegt'].includes(L.put(s, ...h).k)); else L.put(s, r(L.W), 1 + r(3)); } zuege += n;
  for (let i = 1; i < L.ROWS; i++) { assert.strictEqual(L.sum(s.rows[i]), L.W); const a = L.seams(s.rows[i - 1]); for (const x of L.seams(s.rows[i])) assert(!a.has(x)); }
}
console.log('Hochwasser: alles in Ordnung,', Math.round(drei / G * 100) + ' % mit genau 3 Flügen');
