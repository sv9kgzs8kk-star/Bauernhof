// Prüft Dinos und Schätze des Museums: node museum/pruefen.js
const S = require('../gemeinsam/schatz.js'), assert = require('assert'), eq = assert.deepStrictEqual;
for (const s of [undefined, {}, { rescue: null, cities: null }, { cities: { A: null, B: {} } }, { rescue: { step: 1, dino: { s: 1 } } }]) eq(S.museumDinos(s), []);
eq(S.museumDinos({ rescue: { step: 1, dino: { s: 2 } } }), ['trex']); eq(S.museumDinos({ rescue: { step: 6 } }), ['trex']);          // sehr alte Grube ohne Fund-Eintrag
eq(S.museumDinos({ cities: { A: { rescue: { step: 2 } }, C: { rescue: { step: 1, dino: { s: 2 } } }, D: { rescue: { step: 1 } }, B: { fire: { step: 5 } } } }), ['stego', 'diplo']);
const K = S.TREASURE_KEYS, n = {}; eq(K.length, 12);
for (const k of K) { const t = S.TREASURES[k]; n[t.art] = (n[t.art] || 0) + 1; eq(t.pic.length, 16, k); t.pic.forEach((r, j) => { eq(r.length, 16, k + ' Reihe ' + j); for (const c of r) assert(c === '.' || c === 'k' || t.pal[c], k + ': Farbe ' + c); }); assert(t.word && t.say); }
eq(n, { grube: 6, acker: 4, schutt: 2 });
for (const a of K) for (const b of K) if (a < b) { let d = 0; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if ((S.TREASURES[a].pic[j][i] === 'k') !== (S.TREASURES[b].pic[j][i] === 'k')) d++; assert(d > 45, a + ' und ' + b + ' sehen sich zu ähnlich: ' + d); }
eq(S.museumShown({}), []); eq(S.museumShown({ museum: { fund: { vitrine: ['auto', 'x', 'ei', 'ei'] } } }), ['ei', 'auto']);
// Schatzsuche: nie doppelt, nichts geht verloren, höchstens so viele Nieten wie erlaubt, ein Platz wird nur einmal ausgelost
const L = S.SchatzLogik, neu = () => ({ kiste: [], vitrine: [], niete: {}, stelle: {} }), J = JSON.stringify; assert.strictEqual(S.TREASURES.truhe.open.pic.length, 16);
for (const T of [S.TREASURES.truhe.open, ...S.STONES]) T.pic.forEach((r, j) => { eq(r.length, 16, 'Reihe ' + j + ' ' + r); for (const c of r) assert(c === '.' || c === 'k' || T.pal[c], c); });
const avg = {};
for (let z = 0; z < 3000; z++) for (const art of ['grube', 'acker', 'schutt']) {
  const f = neu(), all = K.filter(k => S.TREASURES[k].art === art); let n = 0, m = 0;
  while (f.kiste.length + f.vitrine.length < all.length) {
    const small = Math.random() < .2, a = L.lot(f, 'x', art, small).slice(); eq(L.lot(f, 'x', art, small), a, 'zweimal ausgelost'); assert(a.length === (art === 'grube' && !small ? 2 : 1) && a.filter(q => q === 't').length < 2); let hit = 0;
    if (Math.random() < .3) { const g = JSON.parse(J(f)); eq(L.lot(g, 'x', art, small), a); }
    for (let q = 0; q < a.length; q++) { const k = L.take(f, 'x', art); assert(k === 'stein' || all.includes(k)); if (k !== 'stein') hit = 1; } assert.strictEqual(L.take(f, 'x', art), null); delete f.stelle.x; m = hit ? 0 : m + 1; assert(m <= L.RATE[art].max, 'zu viele Nieten'); n++;
    if (Math.random() < .5 && f.kiste.length) f.vitrine.push(f.kiste.shift()); eq(new Set(f.kiste.concat(f.vitrine)).size, f.kiste.length + f.vitrine.length);
  }
  avg[art] = (avg[art] || 0) + n / 3000; for (let q = 0; q < 6; q++) { L.lot(f, 'y', art, false); assert(f.stelle.y.every(e => e === 's')); while (f.stelle.y.length) eq(L.take(f, 'y', art), 'stein'); delete f.stelle.y; }
}
console.log('Bis alles gefunden ist (Durchgänge):', Object.entries(avg).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
for (let t = 1; t < 70; t++) for (const n of [0, 1, 2]) for (let z = 0; z < 60; z++) { const w = L.when(t, n); eq(w.length, n); w.forEach((a, i) => assert(a >= 1 && a <= Math.max(1, t - 1) && (!i || a > w[i - 1] || t < 4), [t, w])); }
console.log('Museum: alles in Ordnung');
