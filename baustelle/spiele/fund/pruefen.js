// Prüft die Regeln des Dino-Funds: node pruefen.js
const L = require('./logik.js');
let fail = 0; const bad = m => { fail++; console.log('FEHLER:', m); };
for (let seed = 1; seed <= 3000; seed++) {
  const s = L.start(seed);
  if (s.slots.length !== 4 || !L.KEYS.every(k => s.slots.includes(k))) bad('Umrisse ' + seed);
  if (s.slots.every((k, i) => k === L.KEYS[i])) bad('Umrisse nicht gemischt ' + seed);
  // vor dem Pinseln geht nichts in die Kiste
  if (L.drop(s, 'skull', s.slots.indexOf('skull')) !== 'no') bad('Kiste vor dem Pinseln');
  for (const k of L.KEYS) { if (L.clean(s, k, 0.5)) bad('zu wenig frei zählt'); L.clean(s, k, 0.9); }
  if (!L.allClean(s)) bad('alle frei');
  // zufällige Reihenfolge mit Fehlern: nie Sackgasse, falscher Umriss legt nie ab, Tipp zeigt immer den richtigen
  let x = seed * 7, steps = 0;
  while (!L.done(s) && steps++ < 200) {
    const open = L.KEYS.filter(k => !L.placed(s, k)); const key = open[x % open.length]; x = (x * 31 + 7) % 9973;
    const slot = x % 4; x = (x * 17 + 3) % 9973;
    const before = s.b, r = L.drop(s, key, slot);
    if (r === 'wrong' && s.b !== before) bad('falsch abgelegt');
    if (r === 'ok' && s.slots[slot] !== key) bad('ok am falschen Umriss');
    const h = L.hintSlot(s, key); if (h >= 0 && s.slots[h] !== key) bad('Tipp falsch');
    if (!L.placed(s, key) && (s.fails[key] | 0) >= 2 && h < 0) bad('kein Tipp nach 2 Fehlern');
  }
  if (!L.done(s)) bad('nicht fertig ' + seed);
  // Speichern/Laden
  const r2 = L.restore(JSON.parse(JSON.stringify(s)), 99);
  if (r2.c !== s.c || r2.b !== s.b || r2.slots.join() !== s.slots.join()) bad('Laden ' + seed);
}
const k = L.restore({ c: 99, b: 15, slots: ['x'] }, 5);
if (k.c !== 3 || k.b !== 0 || k.slots.length !== 4) bad('kaputter Stand');
console.log(fail ? fail + ' Fehler' : 'Alles OK (3000 Runden)');
process.exit(fail ? 1 : 0);
