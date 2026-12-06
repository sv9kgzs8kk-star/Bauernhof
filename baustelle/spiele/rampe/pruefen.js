/* Prüft die Rampen-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Breitensuche über alle Handgriffe (jede Stütze an jede Stelle, jede Platte auf jedes Feld): Ziel immer erreichbar (keine Sackgasse),
   falsche Höhe stellt nie, Platten nie vor den Stützen, Tipps führen nie in einen Fehler, Speichern und Laden. */
const L = require('./logik.js');
let ok = true;
const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
const key = s => s.s + '/' + s.p;
const seen = new Map(), edges = new Map(), q = [L.start()];
seen.set(key(L.start()), L.start());
while (q.length) {
  const s = q.shift(), out = [];
  for (let k = 0; k < L.N; k++) for (let i = 0; i < L.N; i++) {
    const r = L.place(s, k, i);
    if (!r.why) { check(L.height(k) === L.need(i), 'falsche Höhe gestellt ' + key(s)); out.push(r.next); }
    else check(r.next.s === s.s && r.next.p === s.p, 'Fehlversuch ändert den Bau ' + key(s));
  }
  for (let j = 0; j < L.PLATES; j++) {
    const r = L.plate(s, j);
    if (!r.why) { check(L.supportsDone(s), 'Platte vor den Stützen ' + key(s)); out.push(r.next); }
  }
  edges.set(key(s), out.map(key));
  for (const n of out) if (!seen.has(key(n))) { seen.set(key(n), n); q.push(n); }
  // Tipps
  const k = L.hintPiece(s); if (k >= 0) check(!L.place(s, k, L.hintSlot(s, k)).why, 'Tipp Stütze falsch ' + key(s));
  const j = L.hintSeg(s); if (j >= 0) check(!L.plate(s, j).why, 'Tipp Platte falsch ' + key(s));
  if (!L.done(s)) check(k >= 0 || j >= 0, 'kein Tipp, aber nicht fertig ' + key(s));
  // Speichern/Laden
  const b = L.restore(JSON.parse(JSON.stringify(L.save(s)))); check(b && key(b) === key(s), 'Speichern/Laden ' + key(s));
}
// Ziel von jedem Stand aus erreichbar
const goal = [...seen.values()].filter(L.done).map(key);
check(goal.length === 1, 'genau ein Ziel');
const reach = new Set(goal); let grow = true;
while (grow) { grow = false; for (const [a, bs] of edges) if (!reach.has(a) && bs.some(b => reach.has(b))) { reach.add(a); grow = true; } }
for (const a of seen.keys()) check(reach.has(a), 'Sackgasse ' + a);
// Fehler zählen und zurücksetzen
let s = L.start(); s = L.place(s, 3, 0).next; s = L.place(s, 0, 2).next; check(s.fails === 2 && s.s === 0, 'Fehler zählen');
s = L.place(s, 0, 0).next; check(s.fails === 0 && s.s === 1, 'Treffer setzt Fehler zurück');
// Ungültige Spielstände
for (const bad of [null, 5, 'x', { s: 99 }, { s: -1 }, { s: 3, p: 1 }, { s: 15, p: 64 }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
check(key(L.restore({})) === '0/0', 'leerer Stand = Anfang');
console.log((ok ? 'OK: ' : 'FEHLER: ') + seen.size + ' Stände, keine Sackgasse, falsche Höhe stellt nie, Speichern/Laden');
process.exit(ok ? 0 : 1);
