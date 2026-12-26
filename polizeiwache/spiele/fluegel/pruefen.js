// Prüft die Kurve: außen herum klappt, die Mitte und innen nicht; nach einem Stoß rollt der Lkw zurück; mit Hilfe schafft es jeder Weg, und Zufallsfahrten kommen immer durch.
const L = require('./logik.js'), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } }, R = Math.random;
const out = t => { for (let i = 0; i < 260; i++) if (L.step(t, [t.f[0], -900], 1, true) === 'bumm') return 'bumm'; return 'durch'; };
function drive(t, P) { for (const z of P) for (let k = 0; k < 600 && L.dist(t.f, z) > 4; k++) { const r = L.step(t, z); if (r === 'bumm') return 'bumm'; if (!r) break; if (L.through(t)) return out(t); } return L.through(t) ? out(t) : 'steht'; }
ok(drive(L.truck(), [[206, 150], [206, 10]]) === 'durch', 'außen'); ok(drive(L.truck(), [[198, 142], [198, 10]]) === 'durch', 'halb außen'); ok(drive(L.truck(), [[190, 134], [190, 10]]) === 'bumm', 'Mitte'); ok(drive(L.truck(), [[174, 120], [174, 10]]) !== 'durch', 'innen');
let most = 0;
for (let g = 0; g < 3000; g++) {
  const t = L.truck(); let n = 0, r; for (;;) { ok(++n < 3000, 'kommt nicht durch ' + t.f); const z = R() < .4 ? [150 + R() * 60, R() * 160] : [R() * 264, R() * 204]; r = drive(t, [z]); if (r === 'durch') break; if (r === 'bumm') { while (!L.back(t)); ok(t.f[0] < 100 && t.f[1] > 100 || L.through(t) || !t.hist.length, 'zurück'); } ok(isFinite(t.r[0]) && Math.abs(L.dist(t.a, t.r) - L.LR) < 1 && Math.abs(L.dist(t.f, t.a) - L.LA) < 1, 'Länge'); }
  if (t.help) { ok(t.bad === L.HELP, 'Hilfe zu spät'); } most = Math.max(most, t.bad);
}
for (let g = 0; g < 500; g++) { const t = L.truck(); t.help = true; let n = 0; while (drive(t, [R() < .5 ? [200, 0] : [R() * 264, R() * 204]]) !== 'durch') { ok(++n < 3000, 'Hilfe hängt ' + t.f); ok(L.gap(t) > 8, 'Hilfe: durch die Laterne'); } }
for (const I of L.ITEMS) ok(I.every(o => L.GOAL[o.k]) && I.filter(o => o.k === 'auto').length <= 2, 'Sachen');
console.log('Alles OK, meiste Stöße ' + most);
