// Prüft die Regeln fürs Licht: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
for (let seed = 1; seed < 1500; seed++) {
  let s = L.start(seed); const seen = [];
  for (let r = 0; r < 3; r++) {
    const g = L.goal(s); assert(!seen.includes(g.dino)); seen.push(g.dino); assert.strictEqual(new Set(g.choice).size, L.ROUNDS[r].pick); assert(g.choice.includes(g.dino)); assert(L.wrong(s), 'Anfang ist schon richtig'); assert(!L.check(s));
    if (r) { assert.strictEqual(L.wrong(s), 'leer'); for (const k of g.choice.filter(k => k !== g.dino)) { assert.strictEqual(L.place(s, k), 'dino'); assert.strictEqual(L.wrong(s), 'dino'); } assert.strictEqual(L.place(s, g.dino), 'ok'); }
    let n = 0;                                                      // nur den Ansagen folgen: führt immer zum Ziel
    while (L.wrong(s)) { assert(n++ < 200, 'Ansagen führen nicht zum Ziel'); const w = L.wrong(s); if (w === 'dreh') L.turn(s); else L.lamp(s, s.d + (w === 'gross' ? .03 : w === 'klein' ? -.03 : 0), s.x + (w === 'links' ? .05 : w === 'rechts' ? -.05 : 0)); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); }
    assert(Math.abs(L.shift(g.x)) + 49 * L.scale(g.d) / 2 < 119, 'Schatten ragt aus der Wand'); assert(L.check(s)); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); assert(s.ok); assert(L.advance(s));
  }
  assert.strictEqual(s.r, 3);
}
assert.strictEqual(L.restore(null).r, 0); assert.strictEqual(L.restore({ r: 1, p: 'quatsch', d: 'x' }).p, '');
console.log('Licht: alles gut');
