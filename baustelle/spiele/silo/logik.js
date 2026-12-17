/* Regeln des Silo-Baus (ohne Grafik), geprüft mit node pruefen.js. Michael 16.12.: Konzept „Dach zuerst, dann von oben nach unten bauen“.
   Teil 0 Dach: auf dem ersten Ring (steht schon auf dem Fundament) 3 Dachteile setzen, groß → mittel → klein (Traufring, Kegel, Spitze).
   Teil 1 Ringe: Hebel = Hubzylinder heben das Silo um eine Ringhöhe, ein Lkw bringt einen neuen Ring darunter. Jeder Ring hat ein Leiterstück an
   einer von 5 Stellen vorne (0 links … 4 rechts). Ring drehen (Leiterstück mit dem Finger schieben), bis das Leiterstück unter der Leiter steht (Stelle TARGET), dann Hebel = absenken.
   Steht die Leiter falsch, geht das Silo wieder hoch (Fehler). RINGS Ringe insgesamt (der erste steht schon).
   Teil 2 FÜLLEN: Becherwerk aus ELEV Teilen von unten nach oben aufstellen (Michael 17.12.: stand vorher von Anfang an im Weg), Rohr vom Becherwerk zum Silo einhängen, dann WAGONS Getreidewagen über der Grube entleeren (Klappe antippen).
   Zustand { p: Teil 0–2, r: Dachteile gesetzt, n: Ringe im Silo, up: Silo angehoben 0/1, a: Stelle des Leiterstücks am neuen Ring (-1 = kein Ring da), e: Becherwerk-Teile gesetzt, pipe 0/1, on: Becherwerk eingeschaltet 0/1 (Michael 17.12.: Schalter fehlte), w: entleerte Wagen, fails } */
const SiloLogik = (() => {
  const ROOF = 3, RINGS = 4, POS = 5, TARGET = 3, WAGONS = 3, ELEV = 3;
  const start = () => ({ p: 0, r: 0, n: 1, up: 0, a: -1, e: 0, pipe: 0, on: 0, w: 0, fails: 0 });
  const set = (st, o) => Object.assign({}, st, o);
  const WHY = { gross: 'Erst das große Teil!', dach: 'Das Dach ist schon fertig!', leiter: 'Die Leiter passt noch nicht! Dreh den Ring.', ring: 'Erst muss ein Ring drunter!', hoch: 'Das Silo ist schon oben!', rohr: 'Erst das Rohr!', unten: 'Erst das untere Teil!', turm: 'Erst das Becherwerk aufstellen!', aus: 'Erst das Becherwerk einschalten!' };
  // Dachteil k setzen (0 groß, 1 mittel, 2 klein); falsche Reihenfolge = Fehler
  function roof(st, k) {
    if (st.p !== 0) return { next: st, why: 'dach' };
    if (k !== st.r) return { next: set(st, { fails: st.fails + 1 }), why: 'gross' };
    const r = st.r + 1; return { next: set(st, { r, p: r >= ROOF ? 1 : 0, fails: 0 }) };
  }
  // Hebel nach oben: Silo anheben (nur ohne neuen Ring)
  function lift(st) {
    if (st.p !== 1) return { next: st, why: 'weg' };
    if (st.up) return { next: st, why: 'hoch' };
    return { next: set(st, { up: 1, a: -1 }) };
  }
  // Lkw hat einen Ring mit dem Leiterstück an Stelle a gebracht (nie schon richtig)
  function bring(st, a) {
    if (st.p !== 1 || !st.up || st.a >= 0) return { next: st, why: 'weg' };
    a = ((a | 0) % POS + POS) % POS; if (a === TARGET) a = TARGET >= 2 ? 0 : POS - 1;
    return { next: set(st, { a }) };
  }
  // Ring drehen: Leiterstück an Stelle a schieben (0 … POS-1)
  function turnTo(st, a) {
    if (st.p !== 1 || st.a < 0) return { next: st, why: 'ring' };
    return { next: set(st, { a: Math.max(0, Math.min(POS - 1, a | 0)) }) };
  }
  const turn = (st, d) => turnTo(st, st.a + d);
  // Hebel nach unten: Silo auf den neuen Ring absenken
  function lower(st) {
    if (st.p !== 1 || !st.up) return { next: st, why: 'weg' };
    if (st.a < 0) return { next: st, why: 'ring' };
    if (st.a !== TARGET) return { next: set(st, { fails: st.fails + 1 }), why: 'leiter' };
    const n = st.n + 1; return { next: set(st, { n, up: 0, a: -1, fails: 0, p: n >= RINGS ? 2 : 1 }) };
  }
  // Becherwerk-Teil k setzen (0 = unten in der Grube … ELEV-1 = oben mit Kopf)
  function elev(st, k) {
    if (st.p !== 2 || st.e >= ELEV) return { next: st, why: 'weg' };
    if (k !== st.e) return { next: set(st, { fails: st.fails + 1 }), why: 'unten' };
    return { next: set(st, { e: st.e + 1, fails: 0 }) };
  }
  function pipe(st) { if (st.p !== 2 || st.pipe) return { next: st, why: 'weg' }; if (st.e < ELEV) return { next: st, why: 'turm' }; return { next: set(st, { pipe: 1 }) }; }
  // Becherwerk einschalten (Hebel am Schaltkasten), erst wenn Becherwerk und Rohr fertig sind
  function switchOn(st) {
    if (st.p !== 2 || st.on) return { next: st, why: 'weg' };
    if (st.e < ELEV) return { next: st, why: 'turm' };
    if (!st.pipe) return { next: st, why: 'rohr' };
    return { next: set(st, { on: 1 }) };
  }
  function empty(st) {
    if (st.p !== 2) return { next: st, why: 'weg' };
    if (!st.pipe) return { next: set(st, { fails: st.fails + 1 }), why: 'rohr' };
    if (!st.on) return { next: set(st, { fails: st.fails + 1 }), why: 'aus' };
    if (st.w >= WAGONS) return { next: st, why: 'weg' };
    return { next: set(st, { w: st.w + 1 }) };
  }
  const done = st => st.p === 2 && st.pipe === 1 && st.on === 1 && st.w >= WAGONS;
  // Hinweis zum Drehen: kürzere Richtung (+1 / −1), 0 = passt schon
  const hintTurn = st => st.a < 0 || st.a === TARGET ? 0 : st.a < TARGET ? 1 : -1;
  const save = st => ({ p: st.p, r: st.r, n: st.n, up: st.up, a: st.a, e: st.e, pipe: st.pipe, on: st.on, w: st.w, fails: st.fails });
  function restore(o) {
    if (!o || typeof o !== 'object') return null;
    const st = { p: o.p | 0, r: o.r | 0, n: o.n | 0, up: o.up ? 1 : 0, a: o.a == null ? -1 : o.a | 0, e: o.e == null ? ((o.p | 0) === 2 && o.pipe ? ELEV : 0) : o.e | 0, pipe: o.pipe ? 1 : 0, on: o.on == null ? ((o.w | 0) > 0 ? 1 : 0) : o.on ? 1 : 0, w: o.w | 0, fails: Math.min(99, Math.max(0, o.fails | 0)) };
    if (st.p < 0 || st.p > 2 || st.r < 0 || st.r > ROOF || st.n < 1 || st.n > RINGS || st.a < -1 || st.a >= POS || st.w < 0 || st.w > WAGONS || st.e < 0 || st.e > ELEV) return null;
    if (st.p < 2 && st.e) return null;
    if (st.pipe && st.e !== ELEV) return null;
    if ((st.on && !st.pipe) || (st.w && !st.on)) return null;
    if (st.p === 0 && (st.r >= ROOF || st.n !== 1 || st.up || st.a >= 0 || st.pipe || st.w)) return null;
    if (st.p === 1 && (st.r !== ROOF || st.n >= RINGS || st.pipe || st.w || (!st.up && st.a >= 0))) return null;
    if (st.p === 2 && (st.r !== ROOF || st.n !== RINGS || st.up || st.a >= 0 || (!st.pipe && st.w))) return null;
    return st;
  }
  return { ROOF, RINGS, POS, TARGET, WAGONS, ELEV, WHY, start, roof, lift, bring, turn, turnTo, lower, elev, pipe, switchOn, empty, done, hintTurn, save, restore };
})();
if (typeof module !== 'undefined') module.exports = SiloLogik;
