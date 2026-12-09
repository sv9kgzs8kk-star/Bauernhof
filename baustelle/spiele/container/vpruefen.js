/* Prüft die Variante Verteilen: node vpruefen.js
   1) 2000 Seeds: wer den Hinweisen folgt, wird immer fertig (keine Sackgasse, keine Endlosschleife).
   2) 2000 Seeds mit Zufallsbedienung (Hebel, Weiche, Kupplungen), zwischendurch Hinweise: nie überlappende Fahrzeuge, nie Wagen auf der Weiche abgestellt,
      falsche Eingaben ändern nichts, Speichern/Laden, und am Ende mit Hinweisen immer noch lösbar. */
const L = require('./vlogik.js');
let ok = true; const check = (c, t) => { if (!c) { ok = false; console.log('FEHLER: ' + t); } };
const K = s => JSON.stringify(L.save(s));
function drive(s, dir) { let g = 0; for (;;) { const r = L.move(s, dir, 4); s = r.s; if (r.ev || ++g > 200) return { s, ev: r.ev }; } }
function apply(s, h) {
  if (h.type === 'weiche') { const r = L.setSwitch(s, h.r); check(!r.why, 'Hinweis-Weiche geht nicht ' + K(s)); return r.s; }
  if (h.type === 'kupplung') { const r = L.uncouple(s, h.j); check(!r.why, 'Hinweis-Kupplung geht nicht ' + K(s) + ' ' + r.why); return r.s; }
  return drive(s, h.dir).s;
}
function solve(s, max = 120) { let n = 0; while (!L.done(s) && n++ < max) s = apply(s, L.hint(s)); return { s, n }; }
function sane(s) {
  for (const t of [1, 3]) { const ds = (t === 1 ? s.p1 : s.p3).map(p => p[1]).sort((a, b) => a - b); ds.forEach((d, i) => { check(d >= L.DSIDE + L.H - .01, 'Wagen auf der Weiche abgestellt'); if (i) check(d - ds[i - 1] >= L.U - .01, 'Wagen überlappen'); }); }
  const u = L.units(s); check(u[0] >= L.H - .01 && u[u.length - 1] <= L.DMAX + .01, 'rote Lok außerhalb');
  if (s.r !== 2) for (const p of (s.r === 1 ? s.p1 : s.p3)) check(u.every(d => Math.abs(d - p[1]) >= L.U - .01), 'rot überlappt abgestellten Wagen');
  for (const t of [1, 3]) for (const p of (t === 1 ? s.p1 : s.p3)) check(L.goal(s, p[0]) === t, 'falscher Wagen abgestellt');
}
let maxSteps = 0;
for (let seed = 1; seed <= 2000; seed++) {
  const s0 = L.start(seed); sane(s0);
  const P = L.plan(seed); check(P.train.length === 5 && new Set(P.train).size === 5 && P.train.every(n => n >= 1 && n <= 6), 'Würfel ' + seed);
  check([1, 3].every(t => P.train.filter(n => P.goal[n] === t).length >= 2), 'Ziele ' + seed);
  const r = solve(s0); check(L.done(r.s), 'Hinweise lösen nicht ' + seed + ' ' + K(r.s)); maxSteps = Math.max(maxSteps, r.n);
  let s = s0, x = seed * 31 % 997; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let step = 0; step < 150 && !L.done(s); step++) {
    const q = rnd(), before = K(s);
    if (q < .35) s = drive(s, rnd() < .5 ? 1 : -1).s;
    else if (q < .55) { const res = L.setSwitch(s, 1 + Math.floor(rnd() * 3)); if (res.why) check(K(res.s) === before, 'Weiche fest ändert etwas'); s = res.s; }
    else if (q < .8) { const res = L.uncouple(s, Math.floor(rnd() * (s.c.length + 1))); if (res.why) check(K(res.s) === before, 'falsche Kupplung ändert etwas'); s = res.s; }
    else s = apply(s, L.hint(s));
    sane(s);
    const b = L.restore(JSON.parse(K(s))); check(b && K(b) === K(s), 'Speichern/Laden ' + K(s));
  }
  const e = solve(s, 200); check(L.done(e.s), 'nach Zufall nicht mehr lösbar ' + seed + ' ' + K(e.s));
}
for (const bad of [null, {}, { v: 'g' }, { v: 'v', seed: 5, t: [1], sw: 3, r: 3, d: 100, c: [], j: false, p1: [], p3: [] }]) check(L.restore(bad) === null, 'ungültig angenommen ' + JSON.stringify(bad));
console.log((ok ? 'OK: ' : 'FEHLER: ') + `2000 Seeds mit Hinweisen gelöst (höchstens ${maxSteps} Schritte), 2000 Zufallsverläufe ohne Überlappung/Sackgasse, falsch ändert nichts, Speichern/Laden`);
process.exit(ok ? 0 : 1);
