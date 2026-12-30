// Prüft die Regeln des Mosaiks: node pruefen.js (liest die Bilder aus gemeinsam/museum.js)
const L = require('./logik.js'), assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../../../gemeinsam/museum.js', 'utf8');
const PICS = eval(/const MUSEUM_PICS = (\[[\s\S]*?\n\]);/.exec(src)[1]); L.setup(PICS);
assert.strictEqual(PICS.length, 3); PICS.forEach(P => P.forEach(r => { assert.strictEqual(r.length, P[0].length); assert(/^[#o.]+$/.test(r)); }));
for (let seed = 1; seed < 600; seed++) {
  let s = L.start(seed), n = 0;
  while (s.r < 3) {
    const w = PICS[s.r][0].length, N = w * PICS[s.r].length, m = L.miss(seed, s.r); assert.strictEqual(m.length, L.MISS[s.r]); if (s.r) assert(m.some(i => L.at(s.r, i) === 'o') && m.some(i => L.at(s.r, i) === '#'));
    while (!L.full(s)) { assert(n++ < 20000); const k = Math.random() < .5 ? '#' : 'o', i = Math.floor(Math.random() * N), a = s.b.length, e = L.put(s, k, i); assert.strictEqual(s.b.length, a + (e === 'ok' ? 1 : 0)); if (!L.full(s)) { const h = L.hint(s, k); assert(L.left(s).includes(h)); } s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); }
    assert(L.advance(s));
  }
}
assert.strictEqual(L.restore({ r: 1, b: [0, 'x', 999] }).b.length, 0);
console.log('Mosaik: alles gut');
