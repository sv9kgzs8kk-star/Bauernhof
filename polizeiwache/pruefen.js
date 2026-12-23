// Prüft die Regeln der Polizei-Einsätze (gemeinsam/dieb.js): Ablauf Fangen → Zelle → 2 Wünsche → Reue, Aussehen wechselt, Fußspuren eindeutig, Rezept geht immer auf, Speichern/Laden, kaputte Stände.
const L = require('../gemeinsam/dieb.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
let last = null;
for (let g = 0; g < 3000; g++) {
  const l = L.look(last); ok(L.okLook(l), 'Aussehen'); if (last) ok(l.h !== last.h && l.c !== last.c, 'sieht aus wie der letzte'); last = l;
  const t = L.caught('keksdieb', l), same = () => ok(JSON.stringify(L.restore(JSON.parse(JSON.stringify(t)))) === JSON.stringify(t), 'Speichern/Laden');
  ok(L.wish(t) === null && !L.sorry(t) && !L.give(t, 'apple'), 'vor der Zelle'); same(); ok(L.lock(t) && !L.lock(t), 'einsperren'); same(); ok(t.w[0] !== t.w[1], 'zwei verschiedene Wünsche');
  let n = 0; while (t.n < L.N) { ok(++n < 500, 'Wünsche enden nicht'); const w = L.wish(t), q = L.WISH[ri(3)]; ok(!L.sorry(t), 'zu früh'); ok(L.give(t, q) === (q === w), 'Wunsch'); same(); }
  ok(L.sorry(t) && t.st === 'reue', 'Reue'); same();
  for (const a of L.trail()) ok(a.slice().sort().join() === '0,1,2', 'Fußspur');
  const r = L.recipe(), b = {}; n = 0; let z; do { ok(++n < 500, 'Teig'); const f = L.FOOD[ri(4)], v = b[f] | 0; z = L.add(r, b, f); ok((z === 'gut' || z === 'fertig') === ((b[f] | 0) === v + 1), 'Zutat'); } while (z !== 'fertig');
  ok(!b.gurke && b.mehl === r.mehl && b.ei === r.ei && b.milch === r.milch, 'Rezept');
}
ok(L.restore(null) === null && L.restore(0) === null, 'kein Dieb'); for (const z of [{}, { st: 'x', n: 9 }, { look: { h: 99 }, w: [1] }, { st: 'bring', n: 2 }]) ok(L.ST.includes(L.restore(z).st), 'kaputter Stand');
const E = { a: { thief: true }, b: {}, c: {} }; for (let g = 0; g < 2000; g++) { let deck = [], lastK = null; const done = [], seen = {}; for (let i = 0; i < 30; i++) { const busy = !ri(3), z = L.draw(E, deck, lastK, done, busy); deck = z.deck; if (!z.key) { ok(false, 'kein Einsatz'); } ok(z.key !== lastK, 'zweimal derselbe'); ok(!(busy && E[z.key].thief), 'Dieb trotz voller Zelle'); lastK = z.key; seen[z.key] = 1; if (!done.includes(z.key)) done.push(z.key); } ok(Object.keys(seen).length === 3, 'ein Einsatz kam nie'); }
{ const z = L.draw({ a: { thief: true }, b: {} }, [], 'b', ['a', 'b'], true); ok(z.key === null, 'Zelle voll, nur der letzte passt: Pause'); ok(L.draw({ a: { thief: true }, b: {} }, [], 'a', ['a'], false).key === 'b', 'neuer zuerst'); }
console.log('Alles OK');
