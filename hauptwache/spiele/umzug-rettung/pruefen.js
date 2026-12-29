// Prüft die Regeln des Rettungsdienst-Umzugs: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), rnd = n => Math.floor(Math.random() * n);
for (let g = 0; g < 400; g++) {
  let s = L.start(), n = 0;
  while (s.ph === 'pack') {
    assert(n++ < 3000); const j = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(j)); assert.strictEqual(JSON.stringify(L.pack(s)), j); if (L.next(s)) continue;
    const k = L.N(s), c = rnd(k * k), v = rnd(k); if (!L.empty(s, c)) { assert.strictEqual(L.put(s, c, v), ''); continue; }
    const a = L.put(s, c, v); if (a === 'ok') assert.strictEqual(L.at(s, c), +s.q[c]); else { assert(v !== +s.q[c] && L.at(s, a.c) === v, 'Grund ist nicht zu sehen'); const h = L.hint(s); assert(!L.clash(s, h.c, h.v)); }
  }
  assert(s.ph === 'trage'); L.brought(s); s = L.restore(JSON.parse(JSON.stringify(L.pack(s)))); assert(s.ph === 'trage' && s.t === 1); L.brought(s); assert(s.ph === 'auto');
}
// Trage: Höhenunterschied immer ausgleichbar; ein langsames Kind (reagiert spät, trifft ungenau) kommt immer an, auch wenn es zwischendurch loslässt
const res = [];
for (const w of [0, 1]) {
  let max = 0; for (let x = L.X0; x <= L.END - L.LEN; x += .5) max = Math.max(max, Math.abs(L.ground(w, x) - L.ground(w, x + L.LEN))); assert(L.NH + max <= L.UMAX && L.NH - max >= L.UMIN, 'zu steil: ' + max);
  const idle = L.carry(w); for (let i = 0; i < 6000; i++) L.step(idle, 1 / 60, true); assert(!L.arrived(idle), 'ohne Hilfe darf man nicht ankommen');
  for (let g = 0; g < 60; g++) { const c = L.carry(w); let t = 0, aim = c.u, wait = 0; while (!L.arrived(c)) { t += 1 / 60; assert(t < 240, 'kommt nicht an'); L.step(c, 1 / 60, rnd(100) > 2); assert(Math.abs(c.sl) <= 9); if ((wait -= 1 / 60) < 0) { wait = .7 + Math.random() * .8; aim = c.u - L.tilt(c) + (Math.random() - .5) * 6; } L.lift(c, c.u + Math.sign(aim - c.u) * Math.min(Math.abs(aim - c.u), .5)); } res.push([w, Math.round(t), c.n]); }
}
for (const z of [null, {}, { ph: 'pack', r: 2, q: '0000', m: 5 }, { ph: 'pack', r: 0, q: '012120201', m: 511 }, { ph: 'trage', t: 9 }, { ph: 'auto' }]) assert(L.restore(z));
const mid = (w, i) => { const a = res.filter(r => r[0] === w).map(r => r[i]).sort((a, b) => a - b); return a[30]; };
console.log('Rettungsdienst-Umzug: alles in Ordnung. Trage, ungeschicktes Kind: Weg 1', mid(0, 1), 's,', mid(0, 2), 'Mal angehalten; Weg 2', mid(1, 1), 's,', mid(1, 2), 'Mal');
