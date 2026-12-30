// Prüft die Regeln vom Betrieb der Autowerkstatt: node autowerkstatt/pruefen.js
const { WerkstattLogik: L, LochLogik, ReifenLogik, KlapperLogik, LampenLogik, BatterieLogik, BeulenLogik } = require('./logik.js'), A = require('assert'), J = JSON.stringify, r = n => Math.floor(Math.random() * n);
// Kreislauf: IMMER mindestens ein Auto mit offener Aufgabe, auch wenn lange kein neues von selbst kommt
const kinds = {}, looks = {}, lens = {}; let twice = 0, all = 0, rush = 0;
for (let g = 0; g < 300; g++) {
  let s = L.start(), last = '', lazy = g % 3 === 0;
  const ok = () => { A(s.c.some(c => c && c.t.length), 'kein Auto mit Aufgabe'); s.c.forEach((c, i) => { if (!c) return; A(c.t.length >= 1 && c.t.length <= 3); A.strictEqual(new Set(c.t).size, c.t.length); c.t.forEach(k => A(L.BAY[i].includes(k), k + ' geht auf Platz ' + i + ' nicht')); }); if (s.c[0] && s.c[1]) { A(s.c[0].l !== s.c[1].l, 'zwei gleiche Autos'); A(!s.c[0].t.some(k => s.c[1].t.includes(k)), 'dieselbe Reparatur auf beiden Plätzen'); } };
  A(s.c[0] && s.c[1], 'am Anfang zwei Autos'); ok();
  for (let n = 0; n < 200; n++) {
    const p = J(L.pack(s)); s = L.restore(JSON.parse(p)); A.strictEqual(J(L.pack(s)), p, 'Speichern/Laden');
    const w = [0, 1].filter(i => s.c[i]), i = w[r(w.length)], c = s.c[i], k = L.task(s, i), d = s.d, nxt = c.t[1]; kinds[k] = (kinds[k] | 0) + 1; looks[c.l] = 1; all++; if (k === last) twice++; last = k;
    const q = L.finish(s, i); A.strictEqual(q.k, k); A.strictEqual(s.d, d + 1); A.strictEqual(q.weg, !nxt); if (q.weg) { A.strictEqual(s.c[i], 0); if (q.neu >= 0) { rush++; A.strictEqual(q.neu, 1 - i); } } ok();
    if (!lazy) for (const j of [0, 1]) if (!s.c[j] && r(2)) { L.arrive(s, j); lens[s.c[j].t.length] = 1; A(s.c[j].l !== s.g, 'dasselbe Auto kommt gleich wieder'); ok(); }
  }
}
A.strictEqual(Object.keys(kinds).length, L.KINDS.length); A.strictEqual(Object.keys(looks).length, L.LOOKS); A(lens[1] && lens[2] && lens[3] && rush > 100); A(twice / all < .06, 'zu oft dieselbe Reparatur hintereinander: ' + twice / all);
for (const k of L.KINDS) A(kinds[k] / all > .08, k + ' kommt zu selten: ' + kinds[k] / all);
for (const z of [null, {}, { c: [0, 0] }, { c: [1, 2] }, { c: [{ l: 99, t: ['loch'] }, { l: 1, t: ['klappern'] }] }, { c: [{ l: 1, t: [] }, 0], k: 7 }, { c: [{ l: 2, t: ['beule', 'beule', 'x'] }, 0] }]) A(L.restore(z).c.some(c => c && c.t.length), J(z));
for (const k of L.KINDS) { const s = L.start(), i = L.force(s, k); A.strictEqual(L.task(s, i), k); }
// Reparaturen: ein ungeschicktes Kind kommt immer ans Ende, Falsches ändert nichts
const play = (Lg, moves, seen) => { for (let g = 0; g < 400; g++) { const s = Lg.start(); let n = 0; while (s.p !== 'fertig') { A(++n < 3000, 'kein Ende ' + J(s)); moves(s); } seen && seen(s); } };
play(LochLogik, s => { const L = LochLogik; if (s.p === 'suchen') { const i = r(3); A(![0, 1, 2].some(j => L.wet(s, j, 0)), 'am Anfang schon nass'); if (!(s.seen >> i & 1)) { A.strictEqual(L.tap(s, i), 'trocken'); L.look(s, r(360)); } else A.strictEqual(L.tap(s, i), i === s.h ? 'ok' : 'dicht'); } else if (s.p === 'ziehen') L.pull(s); else if (s.p === 'flicken') { const k = r(3), sh = s.sh; A.strictEqual(L.patch(s, k), k === sh ? 'ok' : 'form'); } else L.test(s); });
play(ReifenLogik, s => { const L = ReifenLogik; if (s.p === 'holen') { A.strictEqual(new Set(s.r).size, 4); A(s.r.includes(s.w)); L.take(s, r(4)); } else { A(L.can(s).length > 0, 'Sackgasse bei den Schrauben ' + s.b); const i = r(5), had = s.b.includes(i), c = L.can(s).includes(i); A.strictEqual(L.bolt(s, i), had ? '' : c ? 'ok' : 'schief'); } });
play(KlapperLogik, s => { const L = KlapperLogik; if (s.p === 'heben') { A(s.k[0] !== s.k[1] && s.l[0] !== s.l[1]); L.lift(s); } else if (s.p === 'suchen') { const i = r(5), lo = L.loose(s, i); if (r(2)) A.strictEqual(L.shake(s, i), lo ? 'locker' : 'fest'); else { const k = r(3); A.strictEqual(L.fix(s, i, k), lo ? k === s.fit[i] ? 'ok' : 'form' : 'fest'); } } else L.lower(s); });
play(LampenLogik, s => { const L = LampenLogik; A(L.LAMPS[s.x[0]] !== L.LAMPS[s.x[1]] && s.sh[0] !== s.sh[1]); if (s.p === 'birne') { const k = r(3), w = s.sh[s.x.indexOf(s.cur)]; A.strictEqual(L.bulb(s, k), k === w ? 'ok' : 'form'); } else if (!r(4)) L.press(s, r(3)); else { const i = r(10), t = s.seen >> L.BTN.indexOf(L.LAMPS[i]) & 1, b = L.broken(s, i); A.strictEqual(L.tap(s, i), !t ? 'test' : b ? 'ok' : 'heil'); } });
play(BatterieLogik, s => { const L = BatterieLogik; if (s.p === 'holen') { A.strictEqual(new Set(s.v).size, 3); L.take(s, r(3)); } else if (s.p === 'kabel') { const c = r(4), q = r(4), used = s.c[c] >= 0 || s.c.includes(q), fit = L.plus(s, q) === L.sign(c); for (let i = 0; i < 4; i++) if (s.c[i] < 0) A(L.free(s, i).length, 'Klemme ohne Platz'); A.strictEqual(L.clamp(s, c, q), used ? '' : fit ? 'ok' : 'pol'); } else L.go(s); });
play(BeulenLogik, s => { const L = BeulenLogik; if (s.on >= 0) { let v = 0, t = 0; while (v < L.PULL - .5) { v = L.pull(v, Math.min(L.PULL, v + 10), .016); t += .016; A(v >= 0 && t < 3); } A(t > .8, 'Beule geht zu schnell heraus'); A.strictEqual(L.pull(0, L.PULL, .016), -1); L.out(s); } else { const i = r(3), k = r(3), d = s.done >> i & 1, z = s.z[i]; A.strictEqual(L.put(s, i, k), d ? '' : k === z ? 'ok' : k < z ? 'klein' : 'gross'); } });
console.log('Autowerkstatt-Betrieb: alles in Ordnung (' + L.KINDS.map(k => k + ' ' + Math.round(kinds[k] / all * 100) + ' %').join(', ') + '; dieselbe hintereinander ' + (twice / all * 100).toFixed(1) + ' %)');
