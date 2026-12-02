/* Prüft die Portalkran-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Geht alle Stände durch (Breitensuche über alle Handgriffe) und prüft: Ziel erreichbar, nirgends eine Sackgasse,
   Teile nie an unmöglichen Orten, Brücke und Führerhaus nur in der richtigen Reihenfolge, Speichern und Laden. */
const L = require('./logik.js');
let ok = true;
const check = (c, text) => { if (!c) { ok = false; console.log('FEHLER: ' + text); } };
const key = s => s.p + s.h + s.from;
const acts = [s => L.liftTruck(s, 'any'), s => L.liftTruck(s, 'leg'), s => L.liftPark(s), ...['park', 'legs', 'bridge', 'cab', 'back'].map(t => s => L.drop(s, t))];
const seen = new Map(), edges = new Map(), q = [L.start()];
seen.set(key(L.start()), L.start());
while (q.length) {
  const s = q.shift(), out = [];
  for (const a of acts) { const r = a(s); if (r.next) { const k = key(r.next); out.push(k); if (!seen.has(k)) { seen.set(k, r.next); q.push(r.next); } } }
  edges.set(key(s), out);
}
// Rückwärts vom Ziel: von jedem Stand aus muss das Ziel erreichbar sein (keine Sackgasse)
const rev = new Map(); for (const [a, outs] of edges) for (const b of outs) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
const good = new Set(); const stack = [...seen.keys()].filter(k => L.done(seen.get(k)));
check(stack.length > 0, 'Ziel nie erreichbar');
while (stack.length) { const k = stack.pop(); if (good.has(k)) continue; good.add(k); for (const a of rev.get(k) || []) stack.push(a); }
for (const [k, s] of seen) {
  check(good.has(k), 'Sackgasse: ' + k);
  const held = s.h >= 0;
  check([...s.p].filter(c => c === 'P').length <= 1, 'Abstellplatz doppelt belegt ' + k);
  check([...s.p].filter(c => c === 'H').length === (held ? 1 : 0), 'Hand und Stand passen nicht ' + k);
  check(L.legsIn(s) <= 2, 'zu viele Stützen ' + k);
  if (s.p[0] === 'S') check(L.legsIn(s) === 2, 'Brücke ohne zwei Stützen ' + k);
  if (s.p[3] === 'S') check(s.p[0] === 'S', 'Führerhaus ohne Brücke ' + k);
  if (s.p[3] !== 'T') check(!L.t1Left(s), 'Führerhaus vor Tieflader 1 weg ' + k);
  if (s.p[3] !== 'T') check(s.p[0] === 'S', 'Führerhaus gehoben, bevor die Brücke lag ' + k);
  check(![1, 2, 3].some(i => s.p[i] === 'P'), 'falsches Teil auf dem Abstellplatz ' + k);
  // Markierung: was gezeigt wird, muss passen
  if (held) { const t = L.hintDrop(s); check(t !== 'back' && L.drop(s, t).why === null, 'Markierung zeigt falsche Stelle ' + k); }
  // Tipps: wo es sie gibt, führen sie nie in einen Fehler
  if (held) { const h = L.hintDrop(s), r = L.drop(s, h); check(r.why === null, 'Tipp zum Absetzen schlägt fehl ' + k + ' ' + h); }
  else if (!L.done(s)) {
    const h = L.hintLift(s), r = h === 'truck' ? L.liftTruck(s, 'any') : h === 'park' ? L.liftPark(s) : null;
    check(r && r.why === null, 'Tipp zum Heben schlägt fehl ' + k + ' ' + h);
    if (r && r.why === null) { const t = L.typeOf(r.i); if (t === 'cab') check(s.p[0] === 'S', 'Tipp: Führerhaus zu früh ' + k); }
  }
  // Speichern und Laden (nur zwischen den Zügen)
  const back = L.restore(JSON.parse(JSON.stringify(L.save(s))));
  if (L.done(s)) check(back === null, 'fertiger Stand wird geladen');
  else check(back && back.p === L.save(s).p && back.h === -1, 'Laden ' + k);
}
// Beispiele der Reihenfolge
let s = L.start();
check(L.liftTruck(s, 'leg').why === 'unter', 'Stütze unter der Brücke hebbar');
s = L.liftTruck(s).next;                                    // Brücke
check(L.drop(s, 'bridge').why === 'stuetzen' && L.drop(s, 'bridge').next.p === 'TTTT' && L.drop(s, 'bridge').next.fails === 1, 'Brücke ohne Stützen');
check(L.drop(s, 'legs').why === 'falsch' && L.drop(s, 'cab').why === 'falsch', 'Brücke auf falschen Platz');
s = L.drop(s, 'park').next; check(s.p === 'PTTT', 'Brücke parkt');
check(L.liftTruck(s).next.p === 'PHTT', 'erste Stütze');
s = L.drop(L.liftTruck(s).next, 'legs').next; s = L.drop(L.liftTruck(s).next, 'legs').next; check(s.p === 'PSST' && !L.t1Left(s), 'beide Stützen');
check(L.liftTruck(s).why === 'bruecke' && L.liftTruck(s).next.fails === 1, 'Führerhaus vor der Brücke hebbar');
check(L.hintLift(s) === 'park', 'Tipp: erst Brücke vom Abstellplatz');
s = L.drop(L.liftPark(s).next, 'bridge').next; check(s.p === 'SSST', 'Brücke aufgesetzt');
s = L.drop(L.liftTruck(s).next, 'cab').next; check(L.done(s) && L.placed(s) === 4, 'fertig');
// Kaputte Stände
for (const bad of [null, undefined, 5, 'x', {}, { p: 'TTT' }, { p: 'TTTX' }, { p: 'PPTT' }, { p: 'TSST' }, { p: 'SSSS' }, { p: 'STTT' }, { p: 'TTTS' }, { p: 'PTTS' }, { p: 'TSTP' }, { p: 'SSPT' }, { p: 'SPST' }])
  check(L.restore(bad) === null, 'kaputter Stand angenommen ' + JSON.stringify(bad));
check(L.restore({ p: 'PTTT', fails: 3 }).fails === 3, 'Fehler merken');
console.log('Stände: ' + seen.size);
console.log(ok ? 'OK – Portalkran-Regel stimmt.' : 'FEHLER gefunden.');
process.exit(ok ? 0 : 1);
