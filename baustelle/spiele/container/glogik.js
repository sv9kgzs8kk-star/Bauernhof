/* Regeln der Variante Rangieren (Michael 09.12., zweite Fassung; ohne Grafik), geprüft mit node gpruefen.js
   Gleise von oben: Gleis 2 (Mitte) durchgehend, Gleis 1 (oben) und Gleis 3 (unten) mit Weichen auf beiden Seiten; die linken Weichen sind nur Kulisse
   (Gleis 1/3 enden für die Rangierlok links an der Weiche). Rechts eine Weichenstraße: sw = 1, 2 oder 3 = wohin es vom Hauptgleis rechts geht.
   Blaue Zuglok steht auf Gleis 2 (Front links), die Wagen müssen der Reihe nach hinter sie (kleinste Zahl zuerst). Die rote Rangierlok (Front rechts)
   steht auf Gleis 3 mit 3 Wagen; 2 Wagen stehen ohne Lok auf Gleis 1. Adrian fährt die rote Lok mit dem Hebel nach rechts/links, stellt die Weiche und
   kuppelt durch Antippen der Kupplungen ab. Ankuppeln geht von selbst beim Anstoßen; an der blauen Lok nur, wenn der vorderste Wagen der gesuchte ist.
   Strecke d: Abstand vom rechten Bildrand entlang des Wegs (rot fährt nach links = d wächst). Fahrzeug-Mitten haben U = 18 Abstand.
   Zustand { v: 'g', seed, k: an der blauen Lok, sw, r: Weg der roten Lok, d: Lok, c: Wagen ab der Lok nach links, j: an der blauen Lok angestoßen/angekuppelt, p1, p3: [[Zahl, d]] } */
const RangierLogik = (() => {
  const XR = 290, XJ = 180, XS = 160, XL = 44, DY = 24, LD = Math.hypot(XJ - XS, DY), DJ = XR - XJ, U = 18, H = U / 2, N = 5;
  const DSIDE = DJ + LD, DMAX = DSIDE + (XS - (XL + H)), BLUE_X = 50, ZONE = [XS - H, XJ + H];
  function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  // Lage auf dem Gleisbild: route 2 gerade; route 1/3: rechts Hauptgleis, dann Schräge, dann Nebengleis. f = 0 Gleis 2 … 1 Nebengleis
  function at(route, d) {
    if (route === 2 || d <= DJ) return { x: XR - d, f: 0 };
    if (d <= DSIDE) { const t = (d - DJ) / LD; return { x: XJ - (XJ - XS) * t, f: t }; }
    return { x: XS - (d - DSIDE), f: 1 };
  }
  const dSide = x => DSIDE + (XS - x);
  const units = s => [s.d].concat(s.c.map((_, i) => s.d + U * (i + 1)));
  const inZone = (route, d) => { const x = at(route, d).x; return x > ZONE[0] && x < ZONE[1]; };
  const fullyRight = s => units(s).every(d => d <= DJ - H);
  const locked = s => units(s).some(d => inZone(s.r, d));
  const nums = s => { const a = 1 + (s.seed % 15); return [0, 1, 2, 3, 4].map(i => a + i); };      // 5 Zahlen hintereinander, höchstens 19 (passt groß auf den Wagen)
  const next = s => s.k < N ? nums(s)[s.k] : null;
  const trainEnd = s => XR - (s.k ? BLUE_X + U * s.k : BLUE_X);                       // d der letzten Mitte am blauen Zug
  const parked = (s, t) => t === 1 ? s.p1 : t === 3 ? s.p3 : [];
  function start(seed) {
    const r = rng(seed * 7717 + 3), base = { seed }, A = nums(base).slice();
    for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; }
    // Gleis 1: 2 Wagen ganz links; Gleis 3: rote Lok rechts (x 145) mit 3 Wagen
    return { v: 'g', seed, k: 0, sw: 2, r: 3, d: dSide(145), c: A.slice(2), j: false, p1: [[A[0], dSide(XL + H + U)], [A[1], dSide(XL + H)]], p3: [] };
  }
  const clone = s => ({ v: 'g', seed: s.seed, k: s.k, sw: s.sw, r: s.r, d: s.d, c: s.c.slice(), j: s.j, p1: s.p1.map(p => p.slice()), p3: s.p3.map(p => p.slice()) });
  // Fahren: dir +1 = nach rechts, -1 = nach links; dist ≥ 0. Liefert { s, ev } (ev: null, 'ende', 'weiche', 'kuppeln', 'zug', 'falsch', 'leer', 'fest')
  function move(s0, dir, dist) {
    const s = clone(s0);
    if (s.j) return { s, ev: 'fest' };
    if (dir > 0) {
      let allow = s.d - H, ev = 'ende';
      if (!fullyRight(s) && s.r !== s.sw) { const dB = s.r === 2 ? XR - (XS - H) : DSIDE + H; if (s.d - dB < allow) { allow = Math.max(0, s.d - dB); ev = 'weiche'; } }
      const m = Math.min(dist, allow); s.d -= m;
      if (fullyRight(s)) s.r = s.sw;
      return { s, ev: m < dist ? ev : null };
    }
    if (fullyRight(s)) s.r = s.sw;
    const dl = s.d + U * s.c.length;
    let allow, ev, contact = null;
    if (s.r === 2) { allow = trainEnd(s) - U - dl; ev = 'zug'; }
    else {
      allow = DMAX - dl; ev = 'ende';
      const pk = parked(s, s.r).filter(p => p[1] > dl - 0.01).sort((a, b) => a[1] - b[1])[0];
      if (pk && pk[1] - U - dl < allow) { allow = pk[1] - U - dl; ev = 'kuppeln'; contact = pk; }
    }
    allow = Math.max(0, allow);
    const m = Math.min(dist, allow); s.d += m;
    if (m < dist) {
      if (ev === 'kuppeln') {                                                   // zusammenhängende Kette ankuppeln
        const list = parked(s, s.r).sort((a, b) => a[1] - b[1]); let lastD = s.d + U * s.c.length;
        while (list.length && list[0][1] - lastD <= U + .5) { const p = list.shift(); s.c.push(p[0]); lastD = p[1]; }
        if (s.r === 1) s.p1 = list; else s.p3 = list;
        return { s, ev };
      }
      if (ev === 'zug') {
        if (!s.c.length) return { s, ev: 'leer' };
        if (s.c[s.c.length - 1] !== next(s)) return { s, ev: 'falsch' };
        s.j = true; return { s, ev: 'zug' };
      }
      return { s, ev };
    }
    return { s, ev: null };
  }
  function setSwitch(s0, r) {
    if (r !== 1 && r !== 2 && r !== 3) return { s: s0, why: 'weg' };
    if (locked(s0) || s0.j) return { s: s0, why: 'fest' };
    const s = clone(s0); s.sw = r; if (fullyRight(s)) s.r = r; return { s };
  }
  // Kupplung j antippen: j = 0 zwischen Lok und erstem Wagen, j = i zwischen Wagen i-1 und i, j = c.length = am blauen Zug (nur angekuppelt)
  function uncouple(s0, j) {
    const s = clone(s0), part = s.c.slice(j);
    if (j < 0 || j > s.c.length || (j === s.c.length && !s.j)) return { s: s0, why: 'weg' };
    if (s.j) {
      const want = nums(s).slice(s.k, s.k + part.length), got = part.slice().reverse();
      if (got.join() !== want.join()) return { s: s0, why: 'falsch' };
      s.k += part.length; s.c = s.c.slice(0, j); s.j = false; return { s, added: part.length, done: s.k >= N };
    }
    if (s.r === 2) return { s: s0, why: 'hier' };
    const ds = part.map((_, i) => s.d + U * (j + i + 1));
    if (ds.some(d => d < DSIDE + H)) return { s: s0, why: 'hier' };
    part.forEach((n, i) => parked(s, s.r).push([n, ds[i]])); s.c = s.c.slice(0, j);
    return { s };
  }
  const done = s => s.k >= N;
  // Hinweis auf den nächsten sinnvollen Schritt: { type: 'weiche', r } | { type: 'hebel', dir } | { type: 'kupplung', j }
  function hint(s) {
    if (done(s)) return null;
    if (s.j) return { type: 'kupplung', j: s.c.length - 1 };
    const n = next(s), i = s.c.indexOf(n), fr = fullyRight(s), side = s.r === 1 || s.r === 3;
    const exit = () => s.sw !== s.r ? { type: 'weiche', r: s.r } : { type: 'hebel', dir: 1 };
    const goTo = t => fr ? (s.sw !== t ? { type: 'weiche', r: t } : { type: 'hebel', dir: -1 }) : s.r === t ? { type: 'hebel', dir: -1 } : exit();
    if (i >= 0) {
      if (i < s.c.length - 1) {                                                 // Wagen hinter dem gesuchten erst abstellen
        if (side) { const ds = s.c.slice(i + 1).map((_, q) => s.d + U * (i + 2 + q)); return ds.every(d => d >= DSIDE + H) ? { type: 'kupplung', j: i + 1 } : { type: 'hebel', dir: -1 }; }
        const t = s.p1.length <= s.p3.length ? 1 : 3; return goTo(t);
      }
      return goTo(2);
    }
    const t = s.p1.some(p => p[0] === n) ? 1 : 3; return goTo(t);
  }
  const save = s => clone(s);
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'g' || !Array.isArray(o.c) || !Array.isArray(o.p1) || !Array.isArray(o.p3)) return null;
    const s = { v: 'g', seed: o.seed | 0, k: o.k | 0, sw: o.sw | 0, r: o.r | 0, d: +o.d, c: o.c.map(x => x | 0), j: !!o.j, p1: o.p1.map(p => [p[0] | 0, +p[1]]), p3: o.p3.map(p => [p[0] | 0, +p[1]]) };
    if (s.seed < 1 || s.k < 0 || s.k > N || ![1, 2, 3].includes(s.sw) || ![1, 2, 3].includes(s.r) || !isFinite(s.d) || s.d < H - .1 || s.d > DMAX + .1) return null;
    const all = s.c.concat(s.p1.map(p => p[0]), s.p3.map(p => p[0])).sort((a, b) => a - b).join(), want = nums(s).slice(s.k).join();
    if (all !== want) return null;
    return s;
  }
  return { XR, XJ, XS, XL, DY, LD, DJ, DSIDE, DMAX, U, H, N, BLUE_X, at, dSide, units, inZone, fullyRight, locked, nums, next, trainEnd, start, move, setSwitch, uncouple, done, hint, save, restore };
})();
if (typeof module !== 'undefined') module.exports = RangierLogik;
