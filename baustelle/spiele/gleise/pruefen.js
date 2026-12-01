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
for (const bad of [null, {}, { m: [0, 1, 0] }, { m: [31, 0, 1] }, { m: [32, 0, 0] }, { m: [-1, 0, 0] }, { m: [31, 3, 15] }])
  check(L.restore(bad) === null, 'kaputter Stand angenommen ' + JSON.stringify(bad));
// Gleis 2: jedes Stück nur in eine gleich lange Lücke, nie eine Sackgasse, Speichern und Laden
{
  const seen2 = new Set(), q = [L.startFit()]; let fin = 0;
  while (q.length) {
    const s = q.pop(), key = JSON.stringify([s.a, s.c]);
    if (seen2.has(key)) continue; seen2.add(key);
    if (L.trackDone(s)) { fin++; check(L.restore(s) === null, 'Gleis 2: fertig wird neu begonnen'); continue; }
    check(JSON.stringify(L.restore(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s), 'Gleis 2: Laden ' + key);
    let moves = 0;
    for (let t = 0; t < L.PIECE.length; t++) for (let k = 0; k < L.GAP.length; k++) {
      const r = L.fit(s, t, k);
      if (!r.why) { check(L.PIECE[t] === L.GAP[k], 'Gleis 2: falsche Länge passt'); moves++; q.push(r.next); }
      else if (r.why === 'zukurz' || r.why === 'zulang') {
        check(L.PIECE[t] !== L.GAP[k] && r.why === (L.PIECE[t] < L.GAP[k] ? 'zukurz' : 'zulang'), 'Gleis 2: Grund ' + t + k);
        check(JSON.stringify(r.next.a) === JSON.stringify(s.a) && r.next.fails === s.fails + 1, 'Gleis 2: Fehlversuch ändert das Gleis');
      }
    }
    for (let n = 0; n < L.JOINTS; n++) { const r = L.screw(s, n); if (!r.why) { check(L.fitDone(s), 'Gleis 2: Schraube vor den Schienen'); moves++; q.push(r.next); } }
    check(moves > 0, 'Gleis 2: Sackgasse ' + key);
  }
  check(fin === 2, 'Gleis 2: zwei fertige Stände (die beiden 3er tauschbar)'); console.log(`Gleis 2: ${seen2.size} Stände geprüft`);
  // Gleich lange Stücke dürfen getauscht liegen (zwei 3er): beide Belegungen führen zum Ziel
  check(L.fit(L.fit(L.startFit(), 1, 0).next, 2, 3).why === null, 'Gleis 2: zweite 3er-Schiene');
}
// Gleis 3: jeder Fehler hat genau ein richtiges Werkzeug, Reihenfolge frei
{
  const seen3 = new Set(), q = [L.startFault()]; let fin = 0;
  while (q.length) {
    const s = q.pop(), key = s.f; if (seen3.has(key)) continue; seen3.add(key);
    if (L.trackDone(s)) { fin++; check(L.restore(s) === null, 'Gleis 3: fertig wird neu begonnen'); continue; }
    check(JSON.stringify(L.restore(JSON.parse(JSON.stringify(s)))) === JSON.stringify(s), 'Gleis 3: Laden ' + key);
    let moves = 0;
    for (let k = 0; k < L.FAULTS; k++) {
      if (s.f >> k & 1) { for (let w = 0; w < 3; w++) check(L.fix(s, k, w).why === 'nein', 'Gleis 3: behobener Fehler'); continue; }
      const right = [0, 1, 2].filter(w => L.fix(s, k, w).why === null);
      check(right.length === 1 && right[0] === L.TOOL[k], 'Gleis 3: genau ein Werkzeug ' + k);
      for (const w of [0, 1, 2]) { const r = L.fix(s, k, w); if (r.why === null) { moves++; q.push(r.next); } else check(r.next.f === s.f && r.next.fails === s.fails + 1, 'Gleis 3: falsches Werkzeug ändert etwas'); }
    }
    check(moves > 0, 'Gleis 3: Sackgasse ' + key);
  }
  check(fin === 1 && seen3.size === 8, 'Gleis 3: alle 8 Stände'); console.log(`Gleis 3: ${seen3.size} Stände geprüft`);
}
for (const bad of [{ i: 1 }, { i: 1, a: [0, -1, -1, -1], c: 0 }, { i: 1, a: [1, 1, -1, -1], c: 0 }, { i: 1, a: [3, -1, -1, -1], c: 0 }, { i: 1, a: [-1, -1, -1, -1], c: 1 }, { i: 1, a: [2, 3, 0, 1], c: 8 }, { i: 1, a: [1, 3, 0, 2], c: 7 },
  { i: 2, f: 7 }, { i: 2, f: -1 }, { i: 2, f: 8 }, { i: 3, f: 0 }])
  check(L.restore(bad) === null, 'kaputter Stand angenommen ' + JSON.stringify(bad));
console.log(`${seen.size} Stände geprüft`);
console.log(ok ? 'OK' : 'NICHT OK');
process.exit(ok ? 0 : 1);
