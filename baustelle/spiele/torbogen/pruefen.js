// Prüft die Regeln der Torbögen: node pruefen.js
const L = require('./logik.js'), assert = require('assert');
for (let seed = 1; seed < 600; seed++) for (let r = 0; r < 3; r++) {
  const d = L.deal(seed, r); d.sign.forEach((z, i) => assert.strictEqual(z, d.sign[d.n - 1 - i], 'nicht spiegelgleich'));
  assert.strictEqual(new Set(d.tray).size, d.tray.length, 'Zeichen doppelt'); assert(d.tray.length <= 6);
  assert.deepStrictEqual(d.seq.map(q => q[0]).sort((a, b) => a - b), [...Array(d.n).keys()]); assert.strictEqual(d.seq[d.n - 1][0], d.mid);
  d.seq.forEach(([a, who], i) => { const da = d.seq.slice(0, i).map(q => q[0]); if (a > 0 && a < d.mid) assert(da.includes(a - 1)); if (a > d.mid && a < d.n - 1) assert(da.includes(a + 1)); if (who === 'k') assert(d.tray.includes(d.sign[a])); });
}
let bad = 0;                                                        // Kind probiert alles durch: immer fertig, keine Sackgasse, Speichern an jeder Stelle
for (let seed = 1; seed < 300; seed++) {
  let s = L.start(seed), n = 0;
  while (L.phase(s) !== 'ende') {
    assert(n++ < 4000); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); const p = L.phase(s), d = L.deal(seed, s.r);
    if (p === 'kran') { assert.strictEqual(L.put(s, d.tray[0], 0), 'warte'); assert(L.crane(s)); } else if (p === 'hammer') L.hit(s); else if (p === 'geruest') L.pull(s); else if (p === 'fertig') L.advance(s);
    else { const free = d.tray.filter(z => !L.used(s, z)), k = s.k, q = L.next(s); assert(free.includes(q.sign), 'Stein fehlt'); const e = L.put(s, free[Math.floor(Math.random() * free.length)], Math.floor(Math.random() * d.n)); if (e !== 'ok') { bad++; assert.strictEqual(s.k, k); if (s.f >= 2) assert(L.hint(s)); } }
  }
}
assert.strictEqual(L.phase(L.restore(null)), 'kran'); assert.strictEqual(L.phase(L.restore({ r: 99, k: -4, t: 'x' })), 'ende');
console.log('Torbögen: alles gut (' + bad + ' falsche Versuche, nie eine Sackgasse)');
