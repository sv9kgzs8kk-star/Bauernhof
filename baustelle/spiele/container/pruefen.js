/* Prüft die Container-Regel vollständig (nur zum Entwickeln, nicht Teil des Spiels): node pruefen.js
   Für viele Zufallszahlen (Seeds) und alle 3 Durchgänge: Container und Lkw passen genau zusammen, Farben der Lkw verschieden,
   Farbenpaar wechselt, von jedem Stand aus ist der Durchgang schaffbar (keine Sackgasse), falsche Lkw laden nie, Speichern und Laden. */
const L = require('./logik.js');
let ok = true, fails = 0;
const check = (c, text) => { if (!c) { ok = false; if (fails++ < 30) console.log('FEHLER: ' + text); } };
const key = s => s.load + s.h;
let waves = 0, states = 0;
const kinds = new Set();
for (let seed = 0; seed < 3000; seed++) {
  let prev = null;
  for (let w = 0; w < L.WAVES; w++) {
    const wv = L.wave(seed, w); waves++;
    const tag = seed + '/' + w;
    check(wv.cont.length === 4 && wv.cont.every(c => c >= 0 && c < 4), 'Container ' + tag);
    check(wv.trucks.length === 2 && wv.trucks[0].col !== wv.trucks[1].col, 'Lkw-Farben gleich ' + tag);
    check(wv.trucks[0].cap + wv.trucks[1].cap === 4 && wv.trucks.every(t => t.cap >= 1 && t.cap <= 3), 'Plätze ' + tag);
    for (const t of wv.trucks) check(wv.cont.filter(c => c === t.col).length === t.cap, 'Container je Farbe ≠ Plätze ' + tag);
    if (prev) check(!(prev.trucks.every(t => wv.trucks.some(u => u.col === t.col))), 'Farbenpaar wie im Durchgang davor ' + tag);
    if (w === 0) check(wv.trucks[0].cap === 2, 'Durchgang 1 nicht 2 + 2 ' + tag);
    if (w === 1) check(wv.trucks[0].cap !== 2, 'Durchgang 2 nicht 3 + 1 ' + tag);
    kinds.add(w + ':' + wv.trucks[0].cap + wv.trucks[1].cap);
    prev = wv;
    check(JSON.stringify(L.wave(seed, w)) === JSON.stringify(wv), 'nicht reproduzierbar ' + tag);
  }
  // Alle Stände des Durchgangs 0, 1, 2 durchgehen (Breitensuche über alle Handgriffe)
  for (let w = 0; w < L.WAVES; w++) {
    if (seed % 50) break;                                       // die Stände-Suche nur für jeden 50. Seed (gleiche Regeln, spart Zeit)
    const s0 = Object.assign(L.start(seed), { w }), seen = new Map(), edges = new Map(), q = [s0];
    seen.set(key(s0), s0);
    const wv = L.cur(s0);
    while (q.length) {
      const s = q.shift(), out = [];
      const acts = [];
      for (let i = 0; i < 4; i++) acts.push(x => L.lift(x, i));
      for (const t of [0, 1, 'back', 'x']) acts.push(x => L.drop(x, t));
      for (const a of acts) { const r = a(s); if (r.next) { const k = key(r.next); out.push(k); if (!seen.has(k)) { seen.set(k, r.next); q.push(r.next); } } }
      edges.set(key(s), out);
    }
    const rev = new Map(); for (const [a, outs] of edges) for (const b of outs) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
    const good = new Set(), stack = [...seen.keys()].filter(k => L.waveDone(seen.get(k)));
    check(stack.length > 0, 'Ziel nie erreichbar ' + seed + '/' + w);
    while (stack.length) { const k = stack.pop(); if (good.has(k)) continue; good.add(k); for (const a of rev.get(k) || []) stack.push(a); }
    for (const [k, s] of seen) {
      states++;
      check(good.has(k), 'Sackgasse ' + seed + '/' + w + ' ' + k);
      for (const t of [0, 1]) check(L.onTruck(s, t) <= wv.trucks[t].cap, 'Lkw überladen ' + k);
      for (let i = 0; i < 4; i++) if (s.load[i] !== '-') check(wv.cont[i] === wv.trucks[+s.load[i]].col, 'falsche Farbe auf Lkw ' + seed + '/' + w + ' ' + k);
      // Speichern und Laden: nichts am Haken, sonst derselbe Stand
      const sv = L.save(s), re = L.restore(JSON.parse(JSON.stringify(sv)));
      check(re && re.load === sv.load && re.h === -1 && re.w === w, 'Laden ' + seed + '/' + w + ' ' + k);
      // Falscher Lkw: nie laden, Fehler zählt, Container zurück
      if (s.h >= 0) {
        const hc = wv.cont[s.h], wrong = wv.trucks.findIndex(t => t.col !== hc), right = L.hintTruck(s);
        check(right >= 0 && wv.trucks[right].col === hc, 'Tipp zeigt falschen Lkw ' + k);
        const r = L.drop(s, wrong);
        check(r.why === 'falsch' && r.next.h === -1 && r.next.load === s.load && r.next.fails === s.fails + 1, 'falscher Lkw lädt ' + k);
        const r2 = L.drop(s, right); check(r2.why === null && r2.next.load[s.h] === String(right), 'richtiger Lkw lädt nicht ' + k);
        check(L.drop(s, 'back').next.fails === s.fails, 'zurück zählt als Fehler ' + k);
      }
    }
    // Ende des Durchgangs
    const full = Object.assign({}, s0, { load: wv.cont.map(c => wv.trucks.findIndex(t => t.col === c)).join('') });
    check(L.waveDone(full), 'Durchgang nicht fertig ' + seed + '/' + w);
    check(L.restore(L.save(full)) !== null, 'voller Stand lässt sich nicht laden ' + seed + '/' + w);
    const nx = L.next(full);
    if (w < L.WAVES - 1) check(nx && nx.w === w + 1 && nx.load === '----', 'nächster Durchgang ' + seed); else check(nx === null, 'Runde endet nicht ' + seed);
  }
}
// Kaputte Spielstände werden abgelehnt
const wv0 = L.wave(5, 0), bad = [null, 5, {}, { seed: 5, w: 3, load: '----' }, { seed: 5, w: 0, load: '---' }, { seed: 5, w: 0, load: 'xxxx' }, { seed: 5.5, w: 0, load: '----' },
  { seed: 5, w: 0, load: wv0.cont.map(c => wv0.trucks.findIndex(t => t.col === c) ^ 1).join('') }, { seed: 5, w: -1, load: '----' }];
bad.forEach((b, i) => check(L.restore(b) === null, 'kaputter Stand wird geladen: ' + i));
check(L.restore({ seed: 7, w: 1, load: '----' }) !== null, 'guter Stand wird abgelehnt');
console.log('Durchgänge:', waves, ' Stände:', states, ' Arten:', [...kinds].sort().join(' '));
console.log(ok ? 'ALLES IN ORDNUNG' : 'FEHLER GEFUNDEN');
process.exit(ok ? 0 : 1);
