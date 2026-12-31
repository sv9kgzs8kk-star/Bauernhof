// Prüft die Regeln des Staus: node pruefen.js
const L = require('./logik.js'), assert = require('assert'); let lang = 0, neu = 0, n = 600;
for (let g = 0; g < n; g++) {
  const s = L.start(); for (let r = 0; r < 2; r++) {
    assert.strictEqual(s.jams.length, r ? 4 : 3); assert(s.a !== s.b); assert(s.jams.every(e => s.roads.includes(e))); const e0 = s.roads.find(e => !s.jams.includes(e)); assert.strictEqual(L.mark(s, e0), 'frei'); s.jams.slice().forEach((e, i) => assert.strictEqual(L.mark(s, e), i < s.jams.length - 1 ? 'ja' : 'alle'));
    const fahr = () => { let k = 0, a = ''; while (a !== 'ziel') { assert(k++ < 400, 'Sackgasse'); if (Math.random() < .25) { const e = s.way[s.way.length - 1]; a = L.go(s, [e - 1, e + 1, e - 5, e + 5][Math.floor(Math.random() * 4)]); } else a = L.go(s, L.hint(s)[1]); } for (let i = 1; i < s.way.length; i++) assert(!s.jams.includes(L.key(s.way[i - 1], s.way[i]))); assert.strictEqual(new Set(s.way).size, s.way.length); lang = Math.max(lang, s.way.length); };
    fahr(); if (r) { const i = L.surprise(s); if (i >= 0) { neu++; L.replan(s, i); assert(L.hint(s)); fahr(); } } assert.strictEqual(L.next(s), !r);
  }
}
console.log('Stau: alles in Ordnung, längster Weg', lang - 1, 'Straßen, neuer Stau unterwegs in', Math.round(neu / n * 100), '% der Fahrten');
