/* Regeln der Variante Verteilen (Michael 09.12.; Rangieren andersherum; ohne Grafik), geprüft mit node vpruefen.js
   Gleisbild und Fahren wie glogik.js (Strecke d, Weichenstraße rechts sw = 1/2/3, Gleis 1/3 enden links an der Weiche).
   Ein blauer Zug (Front links) steht auf Gleis 2 mit 5 Wagen mit Würfelaugen (1–6, verschieden); die rote Rangierlok steht allein auf Gleis 3.
   Jeder Wagen gehört auf Gleis 1 oder Gleis 3 (Markierungen auf den Gleisen, Reihenfolge egal). Adrian kuppelt Wagen vom blauen Zug ab (Anstoßen = angekuppelt,
   dann die Kupplung antippen, hinter der die Wagen beim blauen Zug bleiben), fährt sie aufs richtige Gleis und kuppelt sie dort ab.
   Abstellen geht nur, wenn alle abgestellten Wagen auf dieses Gleis gehören („Die 4 gehört nach oben!“) → nie ein falscher Wagen auf einem Gleis, keine Sackgasse.
   Fertig: der blaue Zug ist leer und die rote Lok hat keinen Wagen mehr. Dann fährt die blaue Lok weg.
   Zustand { v: 'v', seed, t: Wagen am blauen Zug (links → rechts), sw, r, d, c: Wagen an der roten Lok ab der Lok nach links, j: am blauen Zug angekuppelt, p1, p3: [[Zahl, d]] } */
const VerteilLogik = (() => {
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
  // Würfelzahlen der 5 Wagen und ihr Zielgleis (2 auf das eine, 3 auf das andere Nebengleis)
  const memo = {};
  function plan(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed * 6151 + 11), D = [1, 2, 3, 4, 5, 6];
    for (let i = D.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [D[i], D[j]] = [D[j], D[i]]; }
    const train = D.slice(0, N), many = r() < .5 ? 1 : 3, pick = train.slice(); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
    const goal = {}; pick.forEach((n, i) => { goal[n] = i < 3 ? many : 4 - many; });
    return (memo[seed] = { train, goal });
  }
  const goal = (s, n) => plan(s.seed).goal[n];
  const trainEnd = s => XR - (BLUE_X + U * s.t.length);                              // d der letzten Mitte am blauen Zug (ohne Wagen: die Lok)
  const parked = (s, t) => t === 1 ? s.p1 : t === 3 ? s.p3 : [];
  // rote Lok allein rechts auf Gleis 3 (x 145), blauer Zug mit allen 5 Wagen auf Gleis 2
  const start = seed => ({ v: 'v', seed, t: plan(seed).train.slice(), sw: 2, r: 3, d: dSide(145), c: [], j: false, p1: [], p3: [] });
  const clone = s => ({ v: 'v', seed: s.seed, t: s.t.slice(), sw: s.sw, r: s.r, d: s.d, c: s.c.slice(), j: s.j, p1: s.p1.map(p => p.slice()), p3: s.p3.map(p => p.slice()) });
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
      if (ev === 'zug') {                                                       // am blauen Zug: seine Wagen hängen jetzt mit an der roten Lok
        if (!s.t.length) return { s, ev: 'ende' };
        s.c = s.c.concat(s.t.slice().reverse()); s.t = []; s.j = true; return { s, ev: 'zug' };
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
    if (s.j) { s.t = part.slice().reverse(); s.c = s.c.slice(0, j); s.j = false; return { s, took: j }; }   // was hinter der Kupplung hängt, bleibt am blauen Zug
    if (s.r === 2) return { s: s0, why: 'hier' };
    const ds = part.map((_, i) => s.d + U * (j + i + 1));
    if (ds.some(d => d < DSIDE + H)) return { s: s0, why: 'hier' };
    const bad = part.find(n => goal(s, n) !== s.r); if (bad !== undefined) return { s: s0, why: 'falsch', n: bad, t: goal(s, bad) };
    part.forEach((n, i) => parked(s, s.r).push([n, ds[i]])); s.c = s.c.slice(0, j);
    return { s, parked: part.length, done: done(s) };
  }
  function done(s) { return !s.t.length && !s.c.length && !s.j; }
  // Hinweis auf den nächsten sinnvollen Schritt: { type: 'weiche', r } | { type: 'hebel', dir } | { type: 'kupplung', j }
  function hint(s) {
    if (done(s)) return null;
    // angekuppelt am blauen Zug: die rechten Wagen mit gleichem Ziel mitnehmen (so viele, bis das Ziel wechselt)
    if (s.j) { let j = 1; while (j < s.c.length && goal(s, s.c[j]) === goal(s, s.c[0])) j++; return { type: 'kupplung', j }; }
    const fr = fullyRight(s), side = s.r === 1 || s.r === 3;
    const exit = () => s.sw !== s.r ? { type: 'weiche', r: s.r } : { type: 'hebel', dir: 1 };
    const goTo = t => fr ? (s.sw !== t ? { type: 'weiche', r: t } : { type: 'hebel', dir: -1 }) : s.r === t ? { type: 'hebel', dir: -1 } : exit();
    if (s.c.length) {
      const t = goal(s, s.c[s.c.length - 1]);
      if (side && s.r === t) {                                                  // auf dem richtigen Gleis: alles Passende hinten abkuppeln
        let j = s.c.length; while (j > 0 && goal(s, s.c[j - 1]) === t) j--;
        const ds = s.c.slice(j).map((_, q) => s.d + U * (j + q + 1));
        return ds.every(d => d >= DSIDE + H) ? { type: 'kupplung', j } : { type: 'hebel', dir: -1 };
      }
      return goTo(t);
    }
    return goTo(2);
  }
  const save = s => clone(s);
  function restore(o) {
    if (!o || typeof o !== 'object' || o.v !== 'v' || !Array.isArray(o.t) || !Array.isArray(o.c) || !Array.isArray(o.p1) || !Array.isArray(o.p3)) return null;
    const s = { v: 'v', seed: o.seed | 0, t: o.t.map(x => x | 0), sw: o.sw | 0, r: o.r | 0, d: +o.d, c: o.c.map(x => x | 0), j: !!o.j, p1: o.p1.map(p => [p[0] | 0, +p[1]]), p3: o.p3.map(p => [p[0] | 0, +p[1]]) };
    if (s.seed < 1 || ![1, 2, 3].includes(s.sw) || ![1, 2, 3].includes(s.r) || !isFinite(s.d) || s.d < H - .1 || s.d > DMAX + .1) return null;
    const all = s.t.concat(s.c, s.p1.map(p => p[0]), s.p3.map(p => p[0])).sort((a, b) => a - b).join(), want = plan(s.seed).train.slice().sort((a, b) => a - b).join();
    if (all !== want || s.p1.some(p => goal(s, p[0]) !== 1) || s.p3.some(p => goal(s, p[0]) !== 3) || (s.j && s.t.length)) return null;
    return s;
  }
  return { XR, XJ, XS, XL, DY, LD, DJ, DSIDE, DMAX, U, H, N, BLUE_X, at, dSide, units, inZone, fullyRight, locked, plan, goal, trainEnd, start, move, setSwitch, uncouple, done, hint, save, restore };
})();
if (typeof module !== 'undefined') module.exports = VerteilLogik;
