/* =====================================================================
   GÜTERBAHNHOF BETRIEB, VARIANTE RECHNEN – Spielregel ohne Grafik (auch mit node testbar: require)  (Michael 04.12.)
   Auf Gleis 1 und 3 steht je ein Zug mit leeren Wagen, auf der Straße 3 Lkw mit leeren Anhängern. Jeder leere Platz hat eine Größe (1, 2, 3 = klein, mittel, groß)
   und eine Zahl (Ergebnis 1–9). Auf Gleis 2 kommen nacheinander 3 Züge mit Containern (3–4 je Zug); jeder Container hat eine Größe und eine Aufgabe (+ oder −,
   einstellige Zahlen, Ergebnis 1–9, nie 0). Ein Container passt nur auf den Platz gleicher Größe mit dem richtigen Ergebnis.
   Eindeutig: innerhalb einer Größe hat jeder Platz ein anderes Ergebnis; jede verwendete Größe kommt mindestens zweimal vor (sonst wäre die Rechnung überflüssig).
   Alle Plätze sind von Anfang an da und jeder Container hat genau einen Platz → nie eine Sackgasse.
   Stand s = { seed, w, f, h, fails }: w = Nummer des Container-Zugs (0–2), f = Zeichen je Platz '0'/'1' (belegt), h = Container am Haken (Nummer, -1 keiner),
   fails = Fehlversuche mit dem aktuellen Container (ab 3 wird der richtige Platz markiert).
   NACH JEDER ÄNDERUNG: node rpruefen.js
   ===================================================================== */
const RechenLogik = (() => {
  const WAVES = 3, CAP_OUT = [5, 0, 6], CAP_MID = 8, CAP_TRUCKS = 7, HINT_AT = 3;
  const rng = seed => { let a = (seed | 0) + 0x5BD1E995 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const sum = a => a.reduce((x, y) => x + y, 0);
  // Aufgabe mit Ergebnis n (1–9): Plus mit beiden Zahlen ≥ 1, Minus mit erster Zahl ≤ 9 und zweiter ≥ 1
  function task(n, r) {
    const canPlus = n >= 2, canMinus = n <= 8;
    const plus = canPlus && (!canMinus || r() < .5);
    if (plus) { const a = 1 + Math.floor(r() * (n - 1)); return { a, op: '+', b: n - a }; }
    const b = 1 + Math.floor(r() * (9 - n)); return { a: n + b, op: '-', b };
  }
  // Wagen eines Zugs: Größen 1–3, 2–3 Wagen, zusammen höchstens cap
  function wagons(cap, r) {
    for (;;) { const n = 2 + Math.floor(r() * 2), w = Array.from({ length: n }, () => 1 + Math.floor(r() * 3)); if (sum(w) <= cap) return w; }
  }
  const cache = new Map();
  // Aufbau einer Runde aus dem Seed
  //   slots[i] = { where: 'train'|'truck', k: Zug (0 = Gleis 1, 2 = Gleis 3) bzw. Lkw (0–2), j: Stelle darin, size, num }
  //   cont[i]  = { size, num, a, op, b, col, w: Container-Zug, j: Stelle darin, slot: richtiger Platz }
  function setup(seed) {
    if (cache.has(seed)) return cache.get(seed);
    const r = rng(seed);
    for (let tries = 0; tries < 500; tries++) {
      const trains = [wagons(CAP_OUT[0], r), null, wagons(CAP_OUT[2], r)];
      const trucks = [];
      for (let t = 0; t < 3; t++) trucks.push(pick([[1], [2], [3], [1, 1], [1, 2], [2, 1]], r));
      if (sum(trucks.flat()) > CAP_TRUCKS) continue;
      const slots = [];
      [0, 2].forEach(k => trains[k].forEach((size, j) => slots.push({ where: 'train', k, j, size })));
      trucks.forEach((tr, k) => tr.forEach((size, j) => slots.push({ where: 'truck', k, j, size })));
      if (slots.length < 9 || slots.length > 11) continue;
      const count = [0, 0, 0, 0]; slots.forEach(sl => count[sl.size]++);
      if (count.some((c, z) => z > 0 && (c === 1 || c > 6))) continue;        // jede verwendete Größe mindestens zweimal, höchstens sechsmal (Ergebnisse 1–9 je Größe verschieden)
      const nums = { 1: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r), 2: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r), 3: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r) };
      const used = { 1: 0, 2: 0, 3: 0 };
      slots.forEach(sl => { sl.num = nums[sl.size][used[sl.size]++]; });
      // Container auf 3 Züge verteilen: 3–4 je Zug, je höchstens CAP_MID Größeneinheiten
      const order = shuffle(slots.map((_, i) => i), r), n = slots.length, split = n === 9 ? [3, 3, 3] : n === 10 ? shuffle([3, 3, 4], r) : shuffle([3, 4, 4], r);
      let ok = false, waves = null;
      for (let t2 = 0; t2 < 50 && !ok; t2++) {
        shuffle(order, r); waves = []; let p = 0;
        for (const c of split) { waves.push(order.slice(p, p + c)); p += c; }
        ok = waves.every(wv => sum(wv.map(i => slots[i].size)) <= CAP_MID);
      }
      if (!ok) continue;
      const cont = [];
      waves.forEach((wv, w) => wv.forEach((si, j) => { const sl = slots[si], t = task(sl.num, r); cont.push({ size: sl.size, num: sl.num, a: t.a, op: t.op, b: t.b, col: Math.floor(r() * 4), w, j, slot: si }); }));
      const res = { trains, trucks, slots, cont, waveCount: WAVES };
      cache.set(seed, res); return res;
    }
    throw new Error('Kein Aufbau für Seed ' + seed);
  }
  const mk = (s, o) => Object.assign({}, s, o);
  const put = (str, i, c) => str.slice(0, i) + c + str.slice(i + 1);
  const start = seed => ({ seed: seed | 0, w: 0, f: '0'.repeat(setup(seed | 0).slots.length), h: -1, fails: 0 });
  const S = s => setup(s.seed);
  const placed = (s, i) => s.f[S(s).cont[i].slot] === '1';
  const filled = (s, si) => s.f[si] === '1';
  const waveCont = (s, w = s.w) => S(s).cont.map((c, i) => i).filter(i => S(s).cont[i].w === w);
  const waveDone = s => s.h < 0 && waveCont(s).every(i => placed(s, i));
  const done = s => s.h < 0 && [...s.f].every(c => c === '1');
  const groupFull = (s, where, k) => S(s).slots.every((sl, si) => sl.where !== where || sl.k !== k || filled(s, si));
  // Container i (aus dem aktuellen Zug) heben
  function lift(s, i) {
    const c = S(s).cont[i];
    if (s.h >= 0 || !c || c.w !== s.w || placed(s, i)) return { why: 'nein' };
    return { why: null, next: mk(s, { h: i }) };
  }
  // Container am Haken auf Platz si setzen, oder 'back' (zurück auf den Zug, ohne Fehler)
  function drop(s, si) {
    if (s.h < 0) return { why: 'nein' };
    if (si === 'back') return { why: null, next: mk(s, { h: -1 }) };
    const c = S(s).cont[s.h], sl = S(s).slots[si];
    if (!sl) return { why: 'nein', next: mk(s, { h: -1 }) };
    const bad = why => ({ why, next: mk(s, { h: -1, fails: s.fails + 1 }) });
    if (filled(s, si)) return bad('voll');
    if (c.size > sl.size) return bad('gross');
    if (c.size < sl.size) return bad('klein');
    if (c.num !== sl.num) return bad('falsch');
    return { why: null, next: mk(s, { f: put(s.f, si, '1'), h: -1, fails: 0 }) };
  }
  const hintSlot = s => s.h >= 0 && s.fails >= HINT_AT ? S(s).cont[s.h].slot : -1;
  const hintLift = s => s.h >= 0 ? -1 : waveCont(s).find(i => !placed(s, i)) ?? -1;
  const nextWave = s => s.w + 1 >= WAVES ? null : mk(s, { w: s.w + 1, h: -1, fails: 0 });
  // Gespeichert wird beim Heben derselbe Stand wie ohne Container am Haken; fails bleibt nicht erhalten
  const save = s => ({ v: 'r', seed: s.seed, w: s.w, f: s.f });
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'r' || !Number.isInteger(o.seed) || !Number.isInteger(o.w) || o.w < 0 || o.w >= WAVES || typeof o.f !== 'string') return null;
    let R; try { R = setup(o.seed); } catch (e) { return null; }
    if (o.f.length !== R.slots.length || !/^[01]+$/.test(o.f)) return null;
    for (const c of R.cont) {                                                    // frühere Züge ganz abgeladen, spätere noch gar nicht
      const p = o.f[c.slot] === '1';
      if (c.w < o.w && !p) return null;
      if (c.w > o.w && p) return null;
    }
    return { seed: o.seed, w: o.w, f: o.f, h: -1, fails: 0 };
  }
  const WHY = { falsch: 'Rechne nochmal!', gross: 'Der ist zu groß!', klein: 'Der ist zu klein!', voll: 'Da ist schon einer drauf!' };
  return { WAVES, HINT_AT, setup, task, start, placed, filled, waveCont, waveDone, done, groupFull, lift, drop, hintSlot, hintLift, nextWave, save, restore, WHY };
})();
if (typeof module !== 'undefined') module.exports = RechenLogik;
