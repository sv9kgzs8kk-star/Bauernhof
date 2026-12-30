/* Regeln des gemeinsamen Einsatzes BERGRETTUNG (ohne Grafik). Prüfen mit: node pruefen.js */
const BergLogik = (() => {
  const HINT_AT = 2, ORDER = ['heli', 'lf', 'heli'], WATER = ['see', 'bach', ''], N = 6, CALM = .09;
  const rint = (n, r = Math.random) => Math.floor(r() * n), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const same = (a, b) => a.hut === b.hut && a.trees === b.trees && a.water === b.water;
  const LIGHT = ['schirm', 'hut', 'zeitung', 'ballon'], HEAVY = ['stein', 'stumpf'];
  function start() {                                  // 6 Stellen: die gesuchte, je eine mit nur EINEM Unterschied (Hütte, Bäume, Wasser), zwei mit zwei Unterschieden
    const t = { hut: rint(2) === 1, trees: 1 + rint(3), water: WATER[rint(3)] }, ot = () => mix([1, 2, 3].filter(n => n !== t.trees)), ow = () => mix(WATER.filter(w => w !== t.water)), T = ot(), Q = ow();
    const list = [t, { ...t, hut: !t.hut }, { ...t, trees: T[0] }, { ...t, water: Q[0] }, { ...t, hut: !t.hut, trees: T[1] }, { ...t, trees: T[1], water: Q[1] }], places = mix(list.slice());
    return { ph: 0, f: 0, places, t: places.indexOf(t), items: mix(LIGHT.map(k => ({ k, light: true, done: false })).concat(HEAVY.map(k => ({ k, light: false, done: false })))), lamps: [false, false, false, false], ecken: [false, false, false, false] };
  }
  const turn = (s, k) => { if (ORDER[s.ph] === k) { s.f = 0; return true; } s.f++; return false; };
  function find(s, i) { const p = s.places[i], t = s.places[s.t]; if (i === s.t) { s.f = 0; return 'ok'; } s.f++; return p.hut !== t.hut ? 'hut' : p.trees !== t.trees ? 'trees' : 'water'; }   // sonst: worin sich die Stelle unterscheidet
  function pack(s, i) { const o = s.items[i]; if (!o || o.done) return ''; if (!o.light) { s.f++; return 'schwer'; } o.done = true; s.f = 0; return 'ok'; }
  const packed = s => s.items.every(o => o.done || !o.light), lit = s => s.lamps.every(Boolean);
  // Seil als Pendel: o = { a: Winkel, w: Winkelgeschwindigkeit }, ax = Beschleunigung des Hubschraubers, len = Seillänge (Pixel)
  function swing(o, dt, ax, len) { const G = 420, l = Math.max(24, len); o.w += (-G / l * Math.sin(o.a) - ax / l * Math.cos(o.a) * .55 - 1.15 * o.w) * dt; o.a = Math.max(-.7, Math.min(.7, o.a + o.w * dt)); if (Math.abs(o.a) >= .7) o.w *= .5; }
  const amp = (o, len) => Math.hypot(o.a, o.w / Math.sqrt(420 / Math.max(24, len))), calm = (o, len) => amp(o, len) < CALM;
  return { HINT_AT, ORDER, N, LIGHT, HEAVY, CALM, same, start, turn, find, pack, packed, lit, swing, amp, calm };
})();
if (typeof module !== 'undefined') module.exports = BergLogik;
