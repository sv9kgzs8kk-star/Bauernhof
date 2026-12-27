// Prüft die Regeln des Aufzugs: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
L.SETS.forEach(t => { assert(t.cab.length === 3 && t.cab.reduce((a, b) => a + b) <= 9); for (const [a, b] of t.rides) assert(a !== b && a >= 0 && a < 3 && b >= 0 && b < 3); });
// aus JEDEM Stand der Gewichte führt die Hilfe zum Gleichgewicht (keine Sackgasse)
for (let l = 0; l < 3; l++) for (let q = 0; q < 3; q++) for (let m = 0; m < 64; m++) {
  const s = L.start(l); s.r = 1; s.q = q; s.m = q; s.b = L.RACK.map((w, i) => i).filter(i => m >> i & 1); if (L.counter(s) > L.CAP) continue;
  let n = 0; while (L.diff(s)) { const h = L.help(s); assert(h && ++n < 12, `hängt: ${l} ${q} ${m}`); assert(h.add ? L.put(s, h.i) && L.put(s, h.i) === '' : L.take(s, h.i)); }
}
for (let n = 0; n < 2000; n++) {                                   // Zufallsspiel endet fertig, Speichern/Laden ändert nichts
  let s = L.start(n), g = 0, inside = false;
  while (L.part(s) !== 'done') {
    assert(g++ < 20000); const p = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(p)); assert.strictEqual(JSON.stringify(L.pack(s)), p); const r = k => Math.floor(Math.random() * k), part = L.part(s);
    if (part === 'seil') s.r = 1; else if (part === 'teil') L.mount(s, r(2)); else if (part === 'fahrt') { const a = L.arrive(s, r(3), inside); if (a === 'ein') inside = true; if (a === 'aus') inside = false; }
    else if (!L.level(s)) { const i = r(6); s.b.includes(i) ? L.take(s, i) : L.put(s, i); }
  }
}
for (const z of [null, {}, { l: 9, r: 1, q: 9, m: 9, b: [9, 0, 0, 'x'], p: 9 }, { r: 1, q: 2, m: 0 }]) assert(L.part(L.restore(z)));
console.log('Aufzug: alles in Ordnung');
