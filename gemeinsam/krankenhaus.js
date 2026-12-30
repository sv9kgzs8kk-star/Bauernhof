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
// Streifenfarben zur Auswahl (Schritt 4, save.clinic.color = Nummer; fehlt = Blau)
const CLINIC_COLS = [{ c: '#1e6fd0', say: 'Blau' }, { c: '#2e9e4f', say: 'Grün' }, { c: '#d63a2f', say: 'Rot' }, { c: '#f0b400', say: 'Gelb' }, { c: '#8e44ad', say: 'Lila' }];
// Wache bzw. Zimmer in der Streifenfarbe zeichnen (F malt, die Polizei-Farbe wird ersetzt)
const clinicPaint = (F, col) => (c, ...a) => F(c === '#2a63c4' || c === '#1f4f9f' ? col : c, ...a), clinicRoomPaint = (F, col) => (c, ...a) => F(c === '#c3ccd6' ? col : c, ...a);
// Obergeschoss (Schritt 2): 5 fertige Zimmer nebeneinander, x und n in Kästchen wie POLICE_PLAN (0–2 = über der Zelle, weiter hinten; ab 3 = vorne). Gleich lange Zimmer unterscheiden sich in den Fenstern (win).
const CLINIC_OG = [{ x: 0, n: 2, win: 'zwei' }, { x: 2, n: 1, win: 'rund' }, { x: 3, n: 2, win: 'breit' }, { x: 5, n: 1, win: 'hoch' }, { x: 6, n: 3, win: 'drei' }];
// Räume innen, EINZIGE Stelle: [Erdgeschoss, Obergeschoss], Kästchen wie POLICE_PLAN. Unten stehen die Wände der alten Wache, oben passen die vorderen Zimmer zu CLINIC_OG (gleiche Fenster)
const CLINIC_ROOMS = [
  [{ key: 'xray', x: 0, y: 0, w: 3, h: 2 }, { key: 'treat', x: 3, y: 0, w: 2, h: 2 }, { key: 'castroom', x: 5, y: 0, w: 2, h: 2 }, { key: 'reception', x: 7, y: 0, w: 2, h: 2 }, { key: 'hallway', x: 0, y: 2, w: 9, h: 1 }, { key: 'waiting', x: 3, y: 3, w: 3, h: 2 }, { key: 'entrance', x: 6, y: 3, w: 1, h: 2 }, { key: 'bath', x: 7, y: 3, w: 2, h: 2 }],
  [{ key: 'tea', x: 0, y: 0, w: 3, h: 2 }, { key: 'ward', x: 3, y: 0, w: 4, h: 2 }, { key: 'liftroom', x: 7, y: 0, w: 2, h: 2 }, { key: 'hallway', x: 0, y: 2, w: 9, h: 1 }, { key: 'play', x: 3, y: 3, w: 2, h: 2 }, { key: 'linen', x: 5, y: 3, w: 1, h: 2 }, { key: 'staff', x: 6, y: 3, w: 3, h: 2 }]];
if (typeof module !== 'undefined') module.exports = { CLINIC_OG, CLINIC_COLS, CLINIC_ROOMS };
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
// Platz in der Stadt (48 × 48) ab (x, y) mit st geschafften Umbauschritten: 0 = verlassen mit Brettern und Unkraut, 1 = entrümpelt (noch grau, sauberes Pflaster), 2 = aufgestockt (neue weiße Etage unter dem alten Dach), 3 = Wasser und Strom (Licht in allen Fenstern), 4 = fertig: weiß mit Streifen in der gewählten Farbe (color), H auf dem Dach, Rettungswagen
function drawClinicSite(B, x, y, st, ctx2, color) {
  if (st < 1) { drawPoliceSite(B, x, y, POLICE_STEPS, ctx2, false, true); return; }
  const w = 48, h = 48, u = 5, px = x + 2, py = y + 15, GF = (c, ...a) => B(greyCol(c), ...a);
  B('#a8a29a', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 30; i++) B(i % 2 ? '#9a948b' : '#b8b2a9', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2);
  if (st >= 4) {
    const col = (CLINIC_COLS[color | 0] || CLINIC_COLS[0]).c, F = clinicPaint(B, col); B('#8d9196', x, py + 3 * u + 1, 3 * u + 2, 2 * u + 4); drawPoliceHouse(F, px, py, u, 7); drawClinicOG(clinicRoomPaint(B, col), F, px, py, u, 7); drawClinicH(B, px + 25, py - 8);
    const a = x + 1, b = py + 3 * u + 4; B('rgba(0,0,0,.25)', a + 1, b + 1, 15, 8); B('#aeb4ba', a, b, 15, 8); B('#ffffff', a, b, 15, 7); B('#2b3a4a', a + 1, b + 1, 2, 5); B('#7cc8f5', a + 1, b + 2, 2, 3); for (let i = 0; i < 4; i++) B(i % 2 ? '#e53935' : '#ffd23f', a + 6 + i * 2, b + 6, 2, 1); B('#1e88e5', a + 4, b + 1, 1, 2); B('#1e88e5', a + 4, b + 4, 1, 2);   // Rettungswagen von oben vor der Seitentür
    return;
  }
  const lit = st >= 3; drawPoliceHouse(lit ? clinicLit(GF, B) : GF, px, py, u, 7); if (st >= 2) drawClinicOG(lit ? clinicLit(B, B) : B, GF, px, py, u, 7); B('#8d9196', x, py + 3 * u + 1, 3 * u + 2, 2 * u + 4);
}
// Rettungswagen von der Seite, Front links; Fläche 62 × 30 ab (x, y); on = 0/1 Blaulicht im Wechsel, −1 = aus. Kein Rotes Kreuz
function drawClinicAmb(F, x, y, on = -1) {
  F('rgba(0,0,0,.25)', x + 2, y + 28, 60, 3); F('#1a1a1a', x + 14, y, 48, 26); F('#1a1a1a', x, y + 11, 16, 15); F('#1a1a1a', x + 5, y + 4, 12, 8); F('#ffffff', x + 15, y + 1, 46, 24); F('#ffffff', x + 1, y + 12, 15, 13); F('#ffffff', x + 8, y + 5, 8, 8); F('#2b3a4a', x + 6, y + 5, 8, 8); F('#9fe3ff', x + 7, y + 6, 6, 6);
  for (let i = 0; i < 11; i++) F(i % 2 ? '#e53935' : '#ffd23f', x + 15 + i * 4, y + 17, Math.min(4, 46 - i * 4), 5); F('#c3ccd6', x + 15, y + 23, 46, 2); drawClinicH(F, x + 34, y + 4); F('#2b3a4a', x + 19, y + 5, 10, 8); F('#9fe3ff', x + 20, y + 6, 8, 6); F('#ffd23f', x, y + 17, 2, 3); F('#1a1a1a', x + 18, y - 4, 10, 4); F(on === 0 ? '#90caf9' : '#1e88e5', x + 19, y - 3, 4, 3); F(on === 1 ? '#90caf9' : '#1e88e5', x + 23, y - 3, 4, 3);
  for (const a of [6, 45]) { F('#1a1a1a', x + a, y + 20, 10, 10); F('#3a4047', x + a + 1, y + 21, 8, 8); F('#c3ccd6', x + a + 3, y + 23, 4, 4); }
}
