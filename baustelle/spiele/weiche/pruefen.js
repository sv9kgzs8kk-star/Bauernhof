/* Prüft die Weichen-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Geht alle Stände durch und prüft: jede Weiche passt nur in ihre Lücke, jede Fahrt hat Lösungen,
   der Tipp (need) führt mit einem Umlegen näher ans Ziel, nichts bleibt hängen, Speichern und Laden. */
const L = require('./logik.js');
let ok = true;
const check = (c, text) => { if (!c) { ok = false; console.log('FEHLER: ' + text); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Einbauen: nur die passende Richtung geht, falsche zählt als Fehlversuch und ändert nichts
for (let b = 0; b < 4; b++) for (let k = 0; k < L.N; k++) for (const kind of [0, 1]) {
  const s = { b, w: 0, r: 0, fails: 1 }, r = L.build(s, k, kind), right = L.DIR[k] === (kind ? 1 : -1);
  if (b >> k & 1) check(r.why === 'nein', 'schon eingebaut wird nochmal gebaut ' + b + k + kind);
  else if (right) check(r.why === null && r.next.b === (b | 1 << k), 'passende Weiche geht nicht ' + b + k + kind);
  else check(r.why === 'falsch' && r.next.b === b && r.next.fails === 2, 'falsche Weiche ändert den Bau ' + b + k + kind);
}
check(L.build(L.start(), 0, 0).next.b === 1 && L.build(L.start(), 1, 1).next.b === 2, 'Richtungen: A oben, B unten');
check(L.build({ b: 1, w: 0, r: 0, fails: 3 }, 1, 1).next.fails === 0, 'Fehler zurücksetzen nach der letzten Weiche');

// Fahren: alle Stände (beide Weichen eingebaut)
const lanesFor = { 0: new Set(), 1: new Set(), 2: new Set() };
for (let r = 0; r < L.total(); r++) {
  const wins = [];
  for (let w = 0; w < 4; w++) {
    const s = { b: 3, w, r, fails: 0 }, a = L.arrive(s);
    check(a.lane === L.route(s), 'arrive/route ' + w);
    check(a.ok === (a.lane === L.GOALS[r]), 'ok stimmt nicht ' + r + ',' + w);
    check(a.ok ? a.next.r === r + 1 && a.next.fails === 0 : a.next.r === r && a.next.fails === 1 && a.next.w === w, 'Folge einer Fahrt ' + r + ',' + w);
    lanesFor[a.lane].add(w);
    if (a.ok) wins.push(w);
    // Tipp: -1 genau dann, wenn es klappt; sonst führt Umlegen dieser Weiche näher ans Ziel (höchstens 2 Umlegungen bis zum Ziel)
    const n = L.need(s);
    check((n === -1) === a.ok, 'Tipp ' + r + ',' + w + ' = ' + n);
    if (n >= 0) {
      const f = L.flip(s, n); check(f.why === null, 'Tipp nicht umlegbar');
      let t = f.next, flips = 1; while (L.need(t) >= 0 && flips < 4) { t = L.flip(t, L.need(t)).next; flips++; }
      check(L.arrive(t).ok && flips <= 2, 'Tipp führt nicht zum Ziel ' + r + ',' + w);
    }
  }
  check(wins.length >= 1 && wins.length <= 2, 'Fahrt ' + r + ' hat ' + wins.length + ' Lösungen');
}
// Die drei Zielgleise sind alle erreichbar; Fahrt 1 und 2 brauchen verschiedene Stellungen (B zurück bzw. A zurück)
check(lanesFor[0].size && lanesFor[1].size && lanesFor[2].size, 'nicht jedes Gleis erreichbar');
check(L.GOALS.length === 3 && new Set(L.GOALS).size === 3, 'drei verschiedene Ziele');
// Fahrt 2 nach Fahrt 1 (A steht noch auf Abzweig): es muss umgelegt werden, es klappt nicht von allein
check(!L.arrive({ b: 3, w: 1, r: 1, fails: 0 }).ok, 'Fahrt 2 klappt ohne Umlegen');
check(!L.arrive({ b: 3, w: 0, r: 0, fails: 0 }).ok, 'Fahrt 1 klappt ohne Umlegen');
check(!L.arrive({ b: 3, w: 2, r: 2, fails: 0 }).ok, 'Fahrt 3 klappt ohne Umlegen');

// Nicht eingebaute Weichen: nichts umlegbar, Zug fährt geradeaus
check(L.flip(L.start(), 0).why === 'nein', 'Weiche ohne Einbau umlegbar');
check(L.route({ b: 0, w: 3, r: 0, fails: 0 }) === L.START, 'Weiche ohne Einbau wirkt');

// Speichern und Laden
for (let b = 0; b < 4; b++) for (let w = 0; w < 4; w++) for (let r = 0; r < 4; r++) {
  const s = { b, w, r, fails: 2 }, back = L.restore(JSON.parse(JSON.stringify(s)));
  const valid = !(w & ~b) && r < 3 && !(r > 0 && b !== 3);
  check(valid ? same(back, s) : back === null, 'Laden ' + JSON.stringify(s));
}
for (const bad of [null, undefined, 5, 'x', { b: 4 }, { b: -1 }, { b: 3, w: 4 }, { b: 3, r: 3 }, { b: 1, w: 2 }, { b: 1, r: 1 }])
  check(L.restore(bad) === null, 'kaputter Stand angenommen ' + JSON.stringify(bad));
check(same(L.restore({}), { b: 0, w: 0, r: 0, fails: 0 }), 'leerer Stand = Anfang');

console.log(ok ? 'OK – Weichen-Regel stimmt.' : 'FEHLER gefunden.');
process.exit(ok ? 0 : 1);
