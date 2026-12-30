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
console.log('Museum: alles in Ordnung');
