/* Regeln: DURCHBRUCH fürs 2. Tor (Autowerkstatt Schritt 2, ohne Grafik). Prüfen: node pruefen.js
   Oben müssen 3 Teile heraus (t: Fenster, Stein, Fenster; 0 = noch drin, 1 = offene Lücke, 2 = Stütze steht drin). Es gibt nur 2 Stützen, und höchstens EINE Lücke darf ohne Stütze sein.
   Dann der Stahlträger (b), die Stützen wieder weg, die 4 unteren Steine (r, Stein 2 liegt unter Stein 0), zuletzt die Plane (h). Nichts stürzt ein. */
(function (root) {
  const PROPS = 2, LOW = [[1, 6], [0, 5], [0, 6], [0, 7]];                                         // untere Steine [Reihe, Spalte]
  const start = () => ({ t: [0, 0, 0], b: 0, r: 0, h: 0, f: 0 }), num = (s, v) => s.t.filter(q => q === v).length;
  const phase = s => !s.b ? (num(s, 0) ? 'oben' : 'traeger') : num(s, 2) ? 'stuetzen' : s.r !== 15 ? 'unten' : !s.h ? 'plane' : 'fertig';
  const bad = (s, e) => { s.f++; return e; }, good = s => { s.f = 0; return 'ok'; };
  function take(s, i) { if (phase(s) !== 'oben' || s.t[i]) return 'warte'; if (num(s, 1)) return bad(s, 'halt'); s.t[i] = 1; return good(s); }
  function prop(s, i) { if (s.b) return 'warte'; if (s.t[i] === 0) return bad(s, 'stein'); if (s.t[i] === 2 || num(s, 2) >= PROPS) return 'voll'; s.t[i] = 2; return good(s); }
  function unprop(s, i) { if (s.t[i] !== 2) return 'warte'; if (!s.b && num(s, 1)) return bad(s, 'halt'); s.t[i] = 1; return good(s); }
  function beam(s) { if (s.b) return 'warte'; if (phase(s) !== 'traeger') return bad(s, 'erst'); s.b = 1; return good(s); }
  function low(s, j) { if (s.r >> j & 1) return 'warte'; if (!s.b) return bad(s, 'traeger'); if (num(s, 2)) return bad(s, 'stuetze'); if (j === 2 && !(s.r & 1)) return bad(s, 'drauf'); s.r |= 1 << j; return good(s); }
  const cover = s => phase(s) === 'plane' ? (s.h = 1, true) : false;
  // nächster sinnvoller Zug: [was, Stelle]
  function next(s) { const p = phase(s); if (p === 'oben') return num(s, 1) ? ['prop', s.t.indexOf(1)] : ['take', s.t.indexOf(0)]; if (p === 'traeger') return ['beam', 0]; if (p === 'stuetzen') return ['unprop', s.t.indexOf(2)]; if (p === 'unten') return ['low', [0, 1, 2, 3].find(j => !(s.r >> j & 1))]; return p === 'plane' ? ['cover', 0] : null; }
  const hint = s => s.f >= 2, pack = s => ({ t: s.t.join(''), b: s.b, r: s.r, h: s.h, f: s.f });
  function restore(x) {
    const s = start(); if (!x || typeof x !== 'object' || !/^[012]{3}$/.test(x.t)) return s; s.t = [...x.t].map(Number); s.f = Math.max(0, x.f | 0);
    if (num(s, 2) > PROPS || (!x.b && num(s, 1) > 1)) return start(); if (x.b && !num(s, 0)) s.b = 1; if (s.b && !num(s, 2)) { s.r = x.r & 15; if (s.r & 4) s.r |= 1; if (s.r === 15 && x.h) s.h = 1; } return s;
  }
  const api = { PROPS, LOW, num, start, phase, take, prop, unprop, beam, low, cover, next, hint, pack, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.StuetzLogik = api;
})(this);
