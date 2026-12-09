// Prüft die Regeln von „Platz räumen“ für alle Feldgrößen: node pruefen.js
const L0 = require('./logik.js');
let fail = 0, checks = 0;
const bad = (m) => { fail++; if (fail < 20) console.log('FEHLER:', m); };
for (let gc = 8; gc <= 26; gc++) for (let gr = 8; gr <= 20; gr++) {
  const L = L0.layout(gc, gr), tag = gc + 'x' + gr;
  const things = [L.bag, L.kip, ...L.cones];
  // nichts liegt übereinander, alles im Feld
  const seen = new Set();
  for (const t of things) {
    const k = t.r + ',' + t.c; if (seen.has(k)) bad(tag + ' doppelt ' + k); seen.add(k);
    if (t.r < 0 || t.c < 0 || t.r >= gr || t.c >= gc) bad(tag + ' außerhalb ' + k);
  }
  for (const t of [L.bag, L.kip, L.cones[2], L.cones[3]]) if (t.r < 2 || t.c < 2) bad(tag + ' nicht im Hof ' + t.r + ',' + t.c);
  if (L.cab < 1 || L.gate[1] > gr - 2 || L.ramp !== L.gate[0]) bad(tag + ' Tieflader/Tor');
  const pos = { bag: L.bag, kip: L.kip };
  // Anfang: Tor zu, kein Fahrzeug kommt raus
  const s0 = L0.restore(null);
  if (L0.canExit(L, s0, 'bag', pos) || L0.canExit(L, s0, 'kip', pos)) bad(tag + ' Tor ist am Anfang nicht zu');
  if (!L0.gateBlocked(L, s0)) bad(tag + ' gateBlocked');
  // Jede Kombination aus weggeräumten Hütchen und weggefahrenen Fahrzeugen, dazu jede Stellung der Fahrzeuge im Hof:
  // Ist ein Tor-Hütchen weg, kommt mindestens ein Fahrzeug raus (keine Sackgasse); Hütchen kann man immer wegräumen.
  const cells = [];
  for (let r = 2; r < gr; r++) for (let c = 1; c < gc; c++) if (c >= 2 || L.gate.includes(r)) cells.push({ r, c });
  for (let p = 0; p < 16; p++) for (const b of [0, 1]) for (const k of [0, 1]) {
    const s = { b, k, p }; if (L0.done(s)) continue;
    const open = !L0.gateBlocked(L, s);
    const bagCells = b ? [null] : cells, kipCells = k ? [null] : cells;
    const step = Math.max(1, Math.floor(cells.length / 14));             // Stichprobe der Stellungen (alle wäre bei großen Feldern sehr viel)
    for (let i = 0; i < bagCells.length; i += b ? 1 : step) for (let j = 0; j < kipCells.length; j += k ? 1 : step) {
      const bp = bagCells[i], kp = kipCells[j];
      if (bp && kp && bp.r === kp.r && bp.c === kp.c) continue;
      if (bp && L0.coneAt(L, s, bp.r, bp.c) >= 0) continue;
      if (kp && L0.coneAt(L, s, kp.r, kp.c) >= 0) continue;
      checks++;
      const ps = { bag: bp, kip: kp };
      const any = (!b && L0.canExit(L, s, 'bag', ps)) || (!k && L0.canExit(L, s, 'kip', ps));
      if (open && !b && !k && !any) bad(tag + ' Sackgasse ' + JSON.stringify({ s, bp, kp }));
      if (open && (b ^ k)) { const who = b ? 'kip' : 'bag'; if (!L0.canExit(L, s, who, ps)) bad(tag + ' allein kein Weg ' + who + ' ' + JSON.stringify({ s, bp, kp })); }
      if (!open && any) bad(tag + ' Tor zu, trotzdem raus ' + JSON.stringify({ s, bp, kp }));
    }
  }
  // Fahrzeuge fahren nie auf den Tieflader-Platz über der Rampe oder auf die obere Straße
  for (const who of ['bag', 'kip']) for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) {
    const f = L0.free(L, { b: 1, k: 1, p: 15 }, who, r, c, {});
    if (f && c === 0 && r < L.ramp) bad(tag + ' Tieflader-Feld frei');
    if (f && r < 2 && c > 0) bad(tag + ' obere Straße/Zaun frei');
  }
}
// Spielstand laden: kaputte Werte werden zu sicheren
const r1 = L0.restore({ b: 'x', k: null, p: 99 });
if (r1.b !== 1 || r1.k !== 0 || r1.p !== (99 & 15)) bad('restore');
if (!L0.done({ b: 1, k: 1, p: 15 }) || L0.done({ b: 1, k: 1, p: 7 })) bad('done');
console.log(fail ? fail + ' Fehler' : 'Alles OK', '(' + checks + ' Stellungen geprüft)');
process.exit(fail ? 1 : 0);
