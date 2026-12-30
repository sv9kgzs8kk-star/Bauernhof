/* =====================================================================
   KRANKENHAUS gemeinsam (Michael 30.12.: Adrian hat es ausgesucht; Plan krankenhaus-plan.md im Projekt)
   Die alte Polizeiwache wird umgebaut: Grundriss, Wände und Öffnungen bleiben POLICE_PLAN (gemeinsam/polizei.js, vorher einbinden).
   Kein Rotes Kreuz (geschütztes Zeichen), stattdessen ein weißes H auf Blau.
   ===================================================================== */
// Weißes H auf Blau, 9 × 9 ab (x, y)
function drawClinicH(F, x, y) { F('#ffffff', x, y, 9, 9); F('#1e5fd0', x + 1, y + 1, 7, 7); F('#ffffff', x + 2, y + 2, 2, 5); F('#ffffff', x + 5, y + 2, 2, 5); F('#ffffff', x + 4, y + 4, 1, 1); }
// Kleines Krankenhaus (Bauschild), Fläche 22 × 13 ab (x, y)
function drawClinicIcon(F, x, y) {
  F('rgba(0,0,0,.25)', x + 1, y + 12, 21, 2); F('#7f8b99', x, y, 22, 13); F('#f4f7fa', x + 1, y + 2, 20, 11); F('#c3ccd6', x + 1, y + 1, 20, 1);
  for (const a of [2, 17]) for (const b of [4, 8]) { F('#2b3a4a', x + a, y + b, 3, 3); F('#7cc8f5', x + a, y + b, 3, 2); }
  drawClinicH(F, x + 6, y + 1); F('#2b3a4a', x + 9, y + 10, 4, 3); F('#9fe3ff', x + 10, y + 11, 2, 2);
}
// Obergeschoss (Schritt 2): 5 fertige Zimmer nebeneinander, x und n in Kästchen wie POLICE_PLAN (0–2 = über der Zelle, weiter hinten; ab 3 = vorne). Gleich lange Zimmer unterscheiden sich in den Fenstern (win).
const CLINIC_OG = [{ x: 0, n: 2, win: 'zwei' }, { x: 2, n: 1, win: 'rund' }, { x: 3, n: 2, win: 'breit' }, { x: 5, n: 1, win: 'hoch' }, { x: 6, n: 3, win: 'drei' }];
if (typeof module !== 'undefined') module.exports = { CLINIC_OG };
// Fenster eines Zimmers als Rechtecke [x, y, w, h] in Kästchen bzw. Anteilen der Wandhöhe
const CLINIC_WIN = { zwei: [[.22, .22, .56, .42], [1.22, .22, .56, .42]], rund: [[.2, .22, .6, .3]], breit: [[.25, .22, 1.5, .42]], hoch: [[.25, .12, .5, .76]], drei: [[.25, .22, .5, .42], [1.25, .22, .5, .42], [2.25, .22, .5, .42]] };
// Neues Zimmer von vorne ab (x, y), u Pixel je Kästchen, h hoch; plan = nur Umrisse (Bauplan)
function paintClinicRoom(F, q, x, y, u, h, plan = false) {
  const r = Math.round, L = q.n * u, big = u >= 10;
  if (plan) { for (const [a, b, w, d] of [[1, 1, L - 2, 1], [1, h - 2, L - 2, 1], [1, 1, 1, h - 2], [L - 2, 1, 1, h - 2]]) F('#e8f4ff', x + a, y + b, w, d); }
  else { F('#7f8b99', x, y, L, h); F('#f7f9fb', x + (big ? 1 : 0), y + 1, L - (big ? 2 : 0), h - 2); F('#c3ccd6', x + (big ? 1 : 0), y + r(h * .72), L - (big ? 2 : 0), Math.max(1, r(h * .12))); }
  for (const [a, b, w, d] of CLINIC_WIN[q.win]) {
    const X = x + r(a * u), Y = y + r(b * h), Wd = Math.max(2, r(w * u)), D = Math.max(2, r(d * h)), rund = q.win === 'rund' && big;
    if (rund) { const R0 = Wd / 2, cy = Y + R0; for (let j = 0; j < Wd; j++) { const t = (j + .5) / R0 - 1, k = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * R0), cx = X + r(R0); F(plan ? '#e8f4ff' : '#2b3a4a', cx - k, r(cy - R0) + j, k * 2, 1); if (k > 2 && j > 0 && j < Wd - 1) F(plan ? '#2f6fd0' : '#7cc8f5', cx - k + 1, r(cy - R0) + j, k * 2 - 2, 1); } if (!plan) F('#e8f7ff', X + 3, Y + 3, 2, 2); continue; }
    F(plan ? '#e8f4ff' : '#2b3a4a', X, Y, Wd, D); if (Wd > 2) F(plan ? '#2f6fd0' : '#7cc8f5', X + 1, Y + 1, Wd - 2, D - 2);
    if (big && !plan) F('#e8f7ff', X + 2, Y + 2, 2, 3); if (big && q.win === 'breit') for (const k of [1, 2]) F(plan ? '#e8f4ff' : '#2b3a4a', X + r(Wd * k / 3), Y, 1, D); if (big && q.win === 'hoch') F(plan ? '#e8f4ff' : '#2b3a4a', X, Y + r(D / 2), Wd, 1);
  }
}
// Fenster beleuchtet: F zeichnet alles, RAW das gelbe Glas (unverfälscht, auch wenn F grau oder dunkel macht)
const clinicLit = (F, RAW) => (c, ...a) => c === '#7cc8f5' ? RAW('#ffe27a', ...a) : c === '#e8f7ff' ? RAW('#fff6c8', ...a) : F(c, ...a);
// Obergeschoss mit Dach für die Stadt; (x0, y0) = Ecke des Grundrisses, h = Höhe einer Etage, GF = Farbe fürs alte Dach
function drawClinicOG(B, GF, x0, y0, u, h) {
  drawPoliceHouse(GF, x0, y0 - h, u, h);
  for (const q of CLINIC_OG) paintClinicRoom(B, q, x0 + q.x * u, y0 + (q.x < 3 ? 3 : 5) * u - 2 * h, u, h);
}
// Platz in der Stadt (48 × 48) ab (x, y) mit st geschafften Umbauschritten: 0 = verlassen mit Brettern und Unkraut, 1 = entrümpelt (noch grau, sauberes Pflaster), 2 = aufgestockt (neue weiße Etage unter dem alten Dach), 3 = Wasser und Strom (Licht in allen Fenstern)
function drawClinicSite(B, x, y, st, ctx2) {
  if (st < 1) { drawPoliceSite(B, x, y, POLICE_STEPS, ctx2, false, true); return; }
  const w = 48, h = 48, u = 5, px = x + 2, py = y + 15, GF = (c, ...a) => B(greyCol(c), ...a);
  B('#a8a29a', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 30; i++) B(i % 2 ? '#9a948b' : '#b8b2a9', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2);
  const lit = st >= 3; drawPoliceHouse(lit ? clinicLit(GF, B) : GF, px, py, u, 7); if (st >= 2) drawClinicOG(lit ? clinicLit(B, B) : B, GF, px, py, u, 7); B('#8d9196', x, py + 3 * u + 1, 3 * u + 2, 2 * u + 4);
}
