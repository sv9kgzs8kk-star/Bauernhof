/* =====================================================================
   GÜTERBAHNHOF BETRIEB: CONTAINER AUF LKW – Spielregel ohne Grafik (auch mit node testbar: require)
   Eine Runde = 3 Durchgänge. Jeder Durchgang: ein Zug bringt 4 Container, 2 Lkw warten (Farbschild mit Wort, leere Plätze).
   Container der Lkw-Farbe auf den Lkw laden; sind beide Lkw voll, fahren sie weg und zwei neue kommen mit einem neuen Zug.
   Die Plätze der Lkw (cap) passen genau zu den Containern im Zug: nie zu viel, nie eine Sackgasse. Falscher Lkw = Container springt zurück (Fehler kostet nichts).
   Farben: 0 rot, 1 blau, 2 gelb, 3 grün (wie CONTAINER_COLS in bau.js).
   Stand s = { seed, w, load, h, fails }: w = Durchgang 0–2, load = 4 Zeichen (ein Container je Zeichen): '-' noch im Zug, '0'/'1' = auf Lkw 0/1,
   h = Container am Haken (-1 keiner), fails = Fehlversuche in Folge. Gespeichert wird nur zwischen den Zügen (nichts am Haken).
   NACH JEDER ÄNDERUNG: node pruefen.js
   ===================================================================== */
const BetriebLogik = (() => {
  const WAVES = 3, N = 4;
  const rng = seed => { let a = (seed | 0) + 0x9E3779B9 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const CAPS = [[[2, 2]], [[3, 1], [1, 3]], [[2, 2], [3, 1], [1, 3]]];       // mögliche Verteilungen je Durchgang: erst gleichmäßig, dann ungleich (zählen!), dann gemischt
  // Durchgang w einer Runde: { cont: Farbe je Container (Reihenfolge im Zug), trucks: [{ col, cap }, { col, cap }] }; Farbenpaar wechselt von Durchgang zu Durchgang
  function wave(seed, w) {
    const r = rng(seed * 1009 + w * 7919 + 17);
    const prev = w > 0 ? wave(seed, w - 1) : null;
    const pset = prev ? prev.trucks.map(t => t.col) : [];
    let a, b, tries = 0;
    do { a = Math.floor(r() * 4); b = Math.floor(r() * 4); tries++; }
    while ((a === b || (pset.includes(a) && pset.includes(b))) && tries < 50);
    if (a === b) b = (a + 1) % 4;
    const opts = CAPS[Math.min(w, 2)], caps = opts[Math.floor(r() * opts.length)];
    const cont = [];
    for (let i = 0; i < caps[0]; i++) cont.push(a);
    for (let i = 0; i < caps[1]; i++) cont.push(b);
    for (let i = cont.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cont[i], cont[j]] = [cont[j], cont[i]]; }
    return { cont, trucks: [{ col: a, cap: caps[0] }, { col: b, cap: caps[1] }] };
  }
  const start = seed => ({ seed: seed | 0, w: 0, load: '----', h: -1, fails: 0 });
  const mk = (s, o) => Object.assign({}, s, o);
  const put = (str, i, c) => str.slice(0, i) + c + str.slice(i + 1);
  const cur = s => wave(s.seed, s.w);
  const onTruck = (s, t) => [...s.load].filter(c => c === String(t)).length;
  const inTrain = s => [...s.load].filter(c => c === '-').length;
  const waveDone = s => inTrain(s) === 0 && s.h < 0;
  // Container i vom Zug heben
  function lift(s, i) {
    if (s.h >= 0 || i < 0 || i >= N || s.load[i] !== '-') return { why: 'nein' };
    return { why: null, next: mk(s, { h: i }) };
  }
  // Container am Haken auf Lkw t (0/1) setzen oder 'back' (zurück in den Zug ohne Fehler, z. B. beim Drehen des Geräts)
  function drop(s, t) {
    if (s.h < 0) return { why: 'nein' };
    if (t === 'back') return { why: null, next: mk(s, { h: -1 }) };
    const wv = cur(s), tr = wv.trucks[t];
    if (!tr || wv.cont[s.h] !== tr.col) return { why: 'falsch', next: mk(s, { h: -1, fails: s.fails + 1 }) };
    if (onTruck(s, t) >= tr.cap) return { why: 'voll', next: mk(s, { h: -1, fails: s.fails + 1 }) };      // kommt nicht vor (Plätze = Container), nur zur Sicherheit
    return { why: null, next: mk(s, { load: put(s.load, s.h, String(t)), h: -1, fails: 0 }) };
  }
  // Tipp nach 2 Fehlern: welcher Lkw passt zum Container am Haken
  function hintTruck(s) {
    if (s.h < 0) return -1;
    const wv = cur(s); return wv.trucks.findIndex(t => t.col === wv.cont[s.h]);
  }
  const hintLift = s => s.h >= 0 ? -1 : s.load.indexOf('-');
  // nächster Durchgang (null = Runde geschafft)
  const next = s => s.w + 1 >= WAVES ? null : mk(s, { w: s.w + 1, load: '----', h: -1, fails: 0 });
  const WHY = { falsch: 'Das passt hier nicht!', voll: 'Der Lkw ist voll!' };
  const save = s => ({ seed: s.seed, w: s.w, load: s.h >= 0 ? put(s.load, s.h, '-') : s.load });
  function restore(o) {
    if (!o || typeof o !== 'object' || !Number.isInteger(o.seed) || !Number.isInteger(o.w) || o.w < 0 || o.w >= WAVES || typeof o.load !== 'string' || !/^[-01]{4}$/.test(o.load)) return null;
    const s = mk(start(o.seed), { w: o.w, load: o.load }), wv = cur(s);
    for (let i = 0; i < N; i++) if (o.load[i] !== '-' && wv.cont[i] !== wv.trucks[+o.load[i]].col) return null;
    for (const t of [0, 1]) if (onTruck(s, t) > wv.trucks[t].cap) return null;
    return s;
  }
  return { WAVES, N, wave, start, cur, onTruck, inTrain, waveDone, lift, drop, hintTruck, hintLift, next, WHY, save, restore };
})();
if (typeof module !== 'undefined') module.exports = BetriebLogik;
