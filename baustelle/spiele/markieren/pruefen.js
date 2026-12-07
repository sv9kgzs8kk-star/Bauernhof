/* Prüft die Markier-Regeln (nur zum Entwickeln): node pruefen.js
   Genaues Nachfahren macht jeden Strich fertig (in beide Richtungen), ein Strich daneben oder Kritzeln weit weg nicht,
   alle Striche liegen im Raster, Ablauf A → B → C endet, Speichern/Laden. */
const L = require('./logik.js');
let ok = true; const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
let n = 0;
for (const l of L.ROWS) for (const [si, pts] of L.strokes(l).entries()) {
  n++;
  for (const [x, y] of pts) check(x >= 0 && x <= 10 && y >= 0 && y <= 14, `${l}${si} außerhalb`);
  for (const dir of [1, -1]) {                                              // genau nachfahren, vorwärts und rückwärts
    const hit = pts.map(() => false), seq = dir > 0 ? pts : [...pts].reverse();
    for (const [x, y] of seq) L.trace(pts, hit, x + .3, y - .3);
    check(L.strokeDone(hit), `${l}${si} genau nachgefahren nicht fertig`);
  }
  const far = pts.map(() => false);                                         // 3 Einheiten daneben
  for (const [x, y] of pts) L.trace(pts, far, x + 3, y + 3);
  check(!L.strokeDone(far), `${l}${si} zählt 3 Einheiten daneben`);
  const half = pts.map(() => false);                                        // nur halb
  for (const [x, y] of pts.slice(0, Math.floor(pts.length / 2))) L.trace(pts, half, x, y);
  check(!L.strokeDone(half), `${l}${si} halb gilt als fertig`);
}
let st = L.start(), steps = 0; while (!L.done(st) && steps < 20) { st = L.next(st); steps++; }
check(steps === 9 && L.done(st), 'Ablauf A-B-C hat nicht 9 Schritte');
for (let r = 0; r < 3; r++) for (let ph = 0; ph < 3; ph++) { const b = L.restore(JSON.parse(JSON.stringify({ r, ph }))); check(b && b.r === r && b.ph === ph, 'Speichern/Laden'); }
for (const bad of [null, 3, { r: 5 }, { r: 1, ph: 4 }, { r: -1 }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
console.log((ok ? 'OK: ' : 'FEHLER: ') + n + ' Striche (A, B, C) genau nachgefahren fertig, daneben/halb nicht, Ablauf und Speichern/Laden');
process.exit(ok ? 0 : 1);
