/* Prüft die Gleis-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Geht jeden erreichbaren Stand durch und prüft: genau eine Wahl ist richtig, Falsches ändert nichts am Gleis,
   das Gleis wird immer fertig, Zwischenstände lassen sich speichern und laden. */
const L = require('./logik.js');
let ok = true;
const check = (c, text) => { if (!c) { ok = false; console.log('FEHLER: ' + text); } };
const seen = new Set(), queue = [L.start()];
let finished = 0;
while (queue.length) {
  const s = queue.pop(), key = s.m.join(',');
  if (seen.has(key)) continue;
  seen.add(key);
  if (L.done(s)) { finished++; check(L.restore(s) === null, 'fertiger Stand wird neu begonnen'); continue; }
  check(JSON.stringify(L.restore(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s), 'Laden ' + key);
  const right = [0, 1, 2].filter(p => L.choose(s, p).why === null);
  check(right.length === 1 && right[0] === L.next(s), 'richtige Wahl ' + key);
  for (const p of [0, 1, 2]) {
    const c = L.choose(s, p);
    if (c.why) check(c.next.m.join(',') === key && c.next.fails === s.fails + 1, 'falsche Wahl ändert das Gleis ' + key);
  }
  let moves = 0;
  for (const p of [0, 1, 2]) for (let k = 0; k < L.COUNT[p]; k++) {
    const r = L.place(s, p, k);
    if (!r.why) { check(p === L.next(s), 'falscher Teil einbaubar ' + key); moves++; queue.push(r.next); }
  }
  check(moves > 0, 'Sackgasse ' + key);
}
check(finished === 1, 'genau ein fertiges Gleis');
for (const bad of [null, {}, { m: [0, 1, 0] }, { m: [31, 0, 1] }, { m: [32, 0, 0] }, { m: [-1, 0, 0] }, { i: 1, m: [0, 0, 0] }, { m: [31, 3, 15] }])
  check(L.restore(bad) === null, 'kaputter Stand angenommen ' + JSON.stringify(bad));
console.log(`${seen.size} Stände geprüft`);
console.log(ok ? 'OK' : 'NICHT OK');
process.exit(ok ? 0 : 1);
