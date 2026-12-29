// Prüft die Regeln des Polizei-Umzugs: node pruefen.js
const L = require('./logik.js'), assert = require('assert'), fs = require('fs'), path = require('path');
const rnd = n => Math.floor(Math.random() * n), count = {};
for (let g = 0; g < 400; g++) {
  let s = L.start(), n = 0;
  while (s.ph !== 'auto') {
    assert(n++ < 5000); const j = JSON.stringify(L.pack(s)); s = L.restore(JSON.parse(j)); assert.strictEqual(JSON.stringify(L.pack(s)), j);
    if (s.ph === 'pack') { if (L.next(s)) continue; const h = L.hint(s); assert(h, 'Sackgasse'); assert.strictEqual(L.put(L.restore(L.pack(s)), h[0], h[1]), 'ok'); const i = rnd(s.p.length); if (!s.p[i]) { const r = L.put(s, i, rnd(L.load(s).w)); count[r] = (count[r] | 0) + 1; } }
    else { if (L.next(s)) continue; const k = L.now(s), g2 = L.GOODS[k], R = L.ROOMS.find(r => r.key === g2.room), c = rnd(4) ? R : L.ROOMS[rnd(6)], a = L.drop(s, { k, x: c.x + c.w / 2, y: c.y + c.h / 2 }); assert.strictEqual(a === 'ok', c.key === g2.room); }
  }
}
// Grundriss passt zur Hauptwache
const plan = new Function(fs.readFileSync(path.join(__dirname, '../../../gemeinsam/zentrale.js'), 'utf8').match(/const HQ_PLAN = [\s\S]*?(?=\nconst HQ_W)/)[0] + ';return HQ_PLAN')();
assert.deepStrictEqual(plan.rooms.map(r => [r.key, r.x * L.U]), L.ROOMS.map(r => [r.key, r.x - (r.x ? L.T : 0)]));
// Jedes Möbelstück kommt vom Aufzug in sein Zimmer (Drehen erlaubt), der fertige Platz ist frei; Sofa, Pritsche und Schreibtisch nur gedreht
for (const k in L.GOODS) {
  const G = L.GOODS[k]; assert(L.free(k, 0, L.LIFT.x, L.LIFT.y) || L.free(k, 0, L.LIFT.x, L.LIFT.y + 8), k + ' passt nicht aus dem Aufzug'); assert(L.free(k, G.t, ...G.at), k + ' Platz belegt'); assert.strictEqual(L.roomAt(...G.at), G.room);
  const go = turns => { const seen = new Set(), q = [[0, L.LIFT.x, L.free(k, 0, L.LIFT.x, L.LIFT.y) ? L.LIFT.y : L.LIFT.y + 8]]; while (q.length) { const [t, x, y] = q.pop(), key = t + ',' + x + ',' + y; if (seen.has(key) || !L.free(k, t, x, y)) continue; seen.add(key); if (L.roomAt(x, y) === G.room) return true; q.push([t, x + 1, y], [t, x - 1, y], [t, x, y + 1], [t, x, y - 1]); if (turns) q.push([1 - t, x, y]); } return false; };
  assert(go(true), k + ' kommt nicht an'); console.log(k, go(false) ? 'passt so' : 'muss gedreht werden');
  for (let t = 0; t < 40; t++) { const m = { k, t: 0, x: L.LIFT.x, y: 86 }; L.slide(m, rnd(L.MW), rnd(L.MH), 400); if (L.turn(m)) assert(L.free(k, m.t, m.x, m.y)); }
}
for (const z of [null, {}, { ph: 'pack', r: 1, p: [[9, 9], 'x'] }, { ph: 'raum', d: 99 }]) assert(L.restore(z));
console.log('Umzug: alles in Ordnung', JSON.stringify(count));
