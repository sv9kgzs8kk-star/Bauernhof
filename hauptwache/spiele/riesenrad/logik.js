/* Regeln für den gemeinsamen Einsatz RIESENRAD (ohne Grafik; prüfen mit: node pruefen.js)
   Reihenfolge Polizei → Feuerwehr → Rettungsdienst. BAND: geschlossene Linie um Riesenrad und Drehleiter-Platz, alle Zuschauer draußen. KORB: Platz für 3, jede Gondel steigt nur ganz ein; halb leer hinunterfahren ist erlaubt (keine Sackgasse).
   HILFE: 3 von 4 Beschwerden, je genau ein passendes Ding. Koordinaten: Szene 264 × 216, Fußpunkte. */
const RiesenradLogik = (() => {
  const HINT_AT = 2, CAP = 3, ORDER = [0, 2, 4], rint = n => Math.floor(Math.random() * n), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const BASE = { x: 122, y: 112, w: 94, h: 16 }, PARK = { x: 26, y: 134, w: 92, h: 20 };             // Fuß des Riesenrads, Platz für die Drehleiter (dürfen beide nur ganz im Band liegen)
  const GUIDE = [[112, 103], [226, 103], [226, 138], [128, 138], [128, 163], [16, 163], [16, 125], [112, 125]];   // sichere Linie (Hilfe nach 2 Fehlern)
  const CROWDS = [                                                     // Zuschauer: einige stehen in den Ecken, dort muss das Band einen Knick machen
    [[78, 116], [150, 154], [52, 114], [188, 152], [242, 128], [24, 172], [104, 173], [214, 170]],
    [[96, 113], [140, 151], [60, 118], [172, 160], [246, 146], [6, 142], [70, 173], [222, 158]],
    [[86, 118], [160, 150], [34, 116], [206, 154], [240, 118], [44, 173], [120, 174], [182, 172]]];
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const rectIn = (P, r, m = 5) => [0, .25, .5, .75, 1].every(k => inside(P, r.x + m + (r.w - 2 * m) * k, r.y + m) && inside(P, r.x + m + (r.w - 2 * m) * k, r.y + r.h - m));
  function tape(P, crowd) { if (!rectIn(P, BASE)) return { k: 'rad' }; if (!rectIn(P, PARK)) return { k: 'leiter' }; const i = crowd.findIndex(([x, y]) => inside(P, x, y)); return i < 0 ? { k: 'ok' } : { k: 'drin', i }; }
  const len = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };

  // Gondeln: 8 Plätze, 0 = rechts, im Uhrzeigersinn; die beiden untersten (1, 2) sind leer (dort konnte man schon aussteigen)
  const GROUPS = [[2, 1, 2, 1], [3, 1, 2], [1, 2, 1, 2], [2, 2, 1, 1], [1, 3, 2]], SEATS = [0, 3, 4, 5, 6, 7], NEEDS = ['blanket', 'cup', 'plaster', 'coldpack'];
  function start(seed) {
    const n = mix(GROUPS[rint(GROUPS.length)].slice()), at = mix(SEATS.slice()).slice(0, n.length).sort((a, b) => a - b); let id = 0; const gond = Array(8).fill(null).map(() => []); n.forEach((k, i) => { for (let q = 0; q < k; q++) gond[at[i]].push(id++); });
    const who = mix([0, 1, 2, 3, 4, 5]).slice(0, 3), need = mix(NEEDS.slice()).slice(0, 3); return { ph: 0, f: 0, crowd: seed === undefined ? rint(3) : seed % 3, gond, korb: [], unten: [], pat: who.map((p, i) => ({ p, need: need[i], ok: false })), trips: 0 };
  }
  const turn = (s, v) => { if (s.ph > 2) return ''; if (ORDER[s.ph] === v) { s.f = 0; return 'ok'; } s.f++; return ORDER.indexOf(v) < s.ph ? 'fertig' : 'spaeter'; };
  function board(s, g) { const n = s.gond[g].length; if (!n) return ''; if (s.korb.length + n > CAP) { s.f++; return 'voll'; } s.korb.push(...s.gond[g]); s.gond[g] = []; s.f = 0; return 'ok'; }
  function land(s) { if (!s.korb.length) return []; const k = s.korb; s.korb = []; s.unten.push(...k); s.trips++; s.f = 0; return k; }
  const up = s => s.gond.reduce((a, g) => a + g.length, 0), saved = s => !up(s) && !s.korb.length;
  const nextG = s => { const fr = CAP - s.korb.length; let b = -1, bn = 0; s.gond.forEach((g, i) => { if (g.length && g.length <= fr && g.length > bn) { b = i; bn = g.length; } }); return b; };   // passende Gondel, -1 = hinunterfahren
  function give(s, i, k) { const p = s.pat[i]; if (!p || p.ok) return ''; if (p.need !== k) { s.f++; return 'falsch'; } p.ok = true; s.f = 0; return 'ok'; }
  const healed = s => s.pat.every(p => p.ok);
  return { HINT_AT, CAP, ORDER, BASE, PARK, GUIDE, CROWDS, GROUPS, NEEDS, inside, rectIn, tape, len, start, turn, board, land, up, saved, nextG, give, healed };
})();
if (typeof module !== 'undefined') module.exports = RiesenradLogik;
