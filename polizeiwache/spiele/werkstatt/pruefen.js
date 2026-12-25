// Prüft: jeder Schaden kommt genau einmal vor, zu jedem gehört genau ein Werkzeug, Fahrräder sind an der Besonderheit eindeutig zu erkennen.
const L = require('./logik.js'), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 5000; g++) { const b = L.bikes(); ok(b.length === 3 && b.flatMap(q => q.bad).sort().join() === L.BAD.slice().sort().join(), 'Schäden'); ok(new Set(b.map(q => q.f)).size === 3 && new Set(b.map(q => q.c)).size === 3, 'eindeutig'); for (const q of b) { while (q.bad.length) { const t = Object.keys(L.TOOL).filter(k => L.TOOL[k] === q.bad[0]); ok(t.length === 1 && L.helps(q, t[0]), 'Werkzeug'); ok(L.fix(q, q.bad[0]), 'reparieren'); } ok(!Object.keys(L.TOOL).some(k => L.helps(q, k)), 'ganz'); } }
console.log('Alles OK');
