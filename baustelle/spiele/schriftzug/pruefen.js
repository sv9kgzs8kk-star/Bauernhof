// Prüft: genau 3 verdrehte Buchstaben (nur solche, bei denen man es sieht), nie schon richtig sortiert, Hinweis immer gültig, Zufallsspiel endet mit POLIZEI, Speichern/Laden, kaputte Stände.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n);
const ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } };
for (let g = 0; g < 3000; g++) {
  let s = L.start(), n = 0; const at = {};
  ok(s.r.filter(v => v).length === 3 && s.r.every((v, i) => !v || L.TURN.includes(i)), 'verdreht'); ok(s.o.map(i => L.WORD[i]).join('') !== L.WORD, 'schon sortiert');
  while (L.part(s) !== 'done') {
    ok(++n < 5000, 'kommt nicht ans Ende'); const p = L.part(s);
    if (p === 'schild') {
      const i = ri(7), free = !(s.p >> i & 1), h = L.hint(s, i); if (free) ok(h >= 0 && L.WORD[h] === L.WORD[i] && !(s.m >> h & 1), 'Hinweis');
      if (Math.random() < .4) { const b = s.r[i]; ok(L.turn(s, i) === b > 0, 'drehen'); }
      const j = Math.random() < .3 ? h : ri(7), was = s.m, r = L.put(s, i, j); if (r === 'ok') { at[j] = L.WORD[i]; ok(L.WORD[i] === L.WORD[j] && s.m !== was, 'passt'); } else ok(s.m === was, 'verändert');
    } else { ok(!L.step(s, p === 'band' ? 'auto' : 'band'), 'Reihenfolge'); L.step(s, p); }
    ok(JSON.stringify(L.restore(JSON.parse(JSON.stringify(L.pack(s))))) === JSON.stringify(s), 'Speichern/Laden');
  }
  ok([0, 1, 2, 3, 4, 5, 6].map(j => at[j]).join('') === 'POLIZEI', 'Wort');
}
for (const z of [null, 1, {}, { o: [1, 1], r: [9], p: 3, m: 12 }, { m: 127, p: 127, l: 9, g: 1, a: 1, c: 1, b: 1 }, { p: 127, m: 127, c: 1 }]) ok(L.part(L.restore(z)), 'kaputter Stand');
console.log('Alles OK');
