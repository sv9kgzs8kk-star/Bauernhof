// Prüft die Regeln des Dino-Funds: node pruefen.js
const L = require('./logik.js');
let fail = 0; const bad = m => { fail++; console.log('FEHLER:', m); };
for (let seed = 1; seed <= 3000; seed++) {
  const s = L.start();
  if (L.drop(s, 'skull', 'skull') !== 'no') bad('Kiste vor dem Ausgraben');
  for (const k of L.KEYS) { if (L.clean(s, k, 0.8)) bad('zu wenig frei zählt'); L.clean(s, k, 0.9); }
  if (!L.allClean(s)) bad('alle frei');
  let x = seed * 7, steps = 0;
  while (!L.done(s) && steps++ < 300) {
    const open = L.KEYS.filter(k => !L.placed(s, k)); const key = open[x % open.length]; x = (x * 31 + 7) % 9973;
    const target = L.KEYS[x % L.KEYS.length]; x = (x * 17 + 3) % 9973;
    const before = s.b, r = L.drop(s, key, target);
    if (r !== 'ok' && s.b !== before) bad('falsch abgelegt');
    if (r === 'ok' && target !== key) bad('ok an falscher Stelle');
    if (r === 'wrong' && (s.fails[key] | 0) >= 2 && !L.hint(s, key)) bad('kein Tipp nach 2 Fehlern');
  }
  if (!L.done(s)) bad('nicht fertig ' + seed);
  const r2 = L.restore(JSON.parse(JSON.stringify(s)));
  if (r2.c !== s.c || r2.b !== s.b) bad('Laden ' + seed);
}
const k = L.restore({ c: 3, b: 127 });
if (k.c !== 3 || k.b !== 0) bad('Kiste ohne freie Knochen geladen');
console.log(fail ? fail + ' Fehler' : 'Alles OK (3000 Runden, 7 Knochen)');
process.exit(fail ? 1 : 0);
