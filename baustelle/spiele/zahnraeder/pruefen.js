// Prüft die Zahnräder: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
let bad = 0, n = 0;
for (let seed = 1; seed <= 24; seed++) for (let r = 0; r < L.N; r++) {
  const d = L.deal(seed, r), ok = []; assert(d.pegs.every(p => p.every(Number.isFinite)), 'Zapfen ungültig');
  (function all(i, g) {                                              // alle Belegungen durchprobieren (jede Größe höchstens einmal)
    if (i === d.pegs.length) { const s = { seed, r, g, f: 0 }, w = L.wheels(s); if (w.some((a, x) => w.some((b, y) => y > x && L.dist(a.p, b.p) < a.r + b.r - 1.2))) return; n++; if (L.test(s) === 'ok') ok.push(g); const t = L.restore(L.pack(s)); assert.strictEqual(t.g, g);
      let k = 0; while (L.next(s)[0] !== 'hebel') { assert(k++ < 8); const [a, j, z] = L.next(s); if (a === 'weg') assert(L.take(s, j)); else assert.strictEqual(L.put(s, z, j), 'ok', 'Hinweis passt nicht: ' + seed + ',' + r + ',' + s.g); } assert.strictEqual(L.pull(s), 'ok'); return; }
    for (const z of ['-', ...L.KEYS]) if (z === '-' || !g.includes(z)) all(i + 1, g + z);
  })(0, '');
  assert.deepStrictEqual(ok, [d.sol.join('')], 'nicht genau eine Lösung: ' + seed + ',' + r + ' ' + ok);
  assert.notStrictEqual(L.test({ seed, r, g: d.init, f: 0 }), 'ok');
}
assert.strictEqual(L.test({ seed: 1, r: 2, g: 'SL-', f: 0 }), 'falsch', 'Runde 3 muss erst falsch herum laufen');
for (let seed = 1; seed < 200; seed++) { let s = L.start(seed), k = 0; while (s.r < L.N) { assert(k++ < 5000); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); const m = L.deal(seed, s.r).pegs.length, i = Math.floor(Math.random() * m), x = Math.random(); if (x < .5) { if (L.put(s, L.KEYS[Math.floor(Math.random() * 3)], i) === 'gross') bad++; } else if (x < .8) L.take(s, i); else if (L.pull(s) === 'ok') L.advance(s); else bad++; } }
assert.strictEqual(L.restore(null).r, 0); console.log('Zahnräder: alles gut (' + n + ' Belegungen, je Runde genau eine Lösung, ' + bad + ' falsche Versuche)');
