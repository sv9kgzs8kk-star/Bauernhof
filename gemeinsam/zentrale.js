/* =====================================================================
   HAUPTWACHE gemeinsam (Feuerwehr, Rettungsdienst und Polizei in einem Haus; Michael 27.12., Plan im Projekt blaulichtzentrum-plan.md)
   EG Fahrzeughalle, 1. OG Zelle, Einsatzzentrale, Sozialräume, auf dem Dach 2 Hubschrauber-Landeplätze.
   HQ_PLAN = Felder zwischen den 4 Stützen (Kästchen) von vorne; alle Bauschritte, die Stadt und später der Innenraum lesen ihn.
   ===================================================================== */
const HQ_PLAN = { bays: [3, 5, 4], floors: 2 };
const HQ_W = HQ_PLAN.bays.reduce((a, b) => a + b, 0), HQ_COLS = HQ_PLAN.bays.reduce((a, b) => a.concat(a[a.length - 1] + b), [0]);   // Stützen bei 0, 3, 8, 12
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { hq: ['HAUPTWACHE', 'Hauptwache'], steelframe: ['STAHLGERÜST', 'Stahlgerüst'], column: ['STÜTZEN', 'Stützen'], girder: ['TRÄGER', 'Träger'], lift: ['AUFZUG', 'Aufzug'], weights: ['GEWICHTE', 'Gewichte'], testride: ['PROBEFAHRT', 'Probefahrt'], glassfront: ['GLASFASSADE', 'Glasfassade'] });
// Kleine Hauptwache mit Feuerwehrauto, Rettungswagen und Polizeiauto (Bauschild), Fläche 30 × 14 ab (x, y)
function drawHQIcon(F, x, y) {
  F('#5c6166', x, y, 30, 14); F('#c3ccd6', x + 1, y + 1, 28, 4); for (const [i, c] of [[2, '#c0392b'], [12, '#ffffff'], [21, '#1e5fd0']]) F(c, x + i, y + 2, 7, 2);
  F('#2b3138', x + 1, y + 6, 28, 8);
  for (const [i, c, d] of [[2, '#d83a3a', '#ffffff'], [11, '#f4f7fa', '#ffd23f'], [20, '#e8edf2', '#1e5fd0']]) { F('#4aa8ff', x + i + 3, y + 7, 2, 1); F(c, x + i, y + 8, 8, 4); F('#9fe3ff', x + i + 1, y + 8, 6, 1); F(d, x + i, y + 10, 8, 1); F('#111', x + i + 1, y + 12, 2, 1); F('#111', x + i + 5, y + 12, 2, 1); }
}
// Stahlgerüst schräg von vorne: vorderer und hinterer Rahmen; (x, gy) = vorne links unten, u = Kästchen, fh = Etagenhöhe, d = Tiefe
function drawHQFrame(F, x, gy, u, fh, d) {
  const w = HQ_W * u, H = fh * HQ_PLAN.floors;
  for (const [o, c, hi] of [[-d, '#6d3a2c', '#8a4c3b'], [0, '#a8452f', '#d06a4e']]) {
    for (const k of HQ_COLS) { F(c, x + k * u - 1, gy + o - H, 3, H); F(hi, x + k * u - 1, gy + o - H, 1, H); }
    for (let f = 1; f <= HQ_PLAN.floors; f++) { F(c, x - 1, gy + o - f * fh, w + 3, 3); F(hi, x - 1, gy + o - f * fh, w + 3, 1); }
    if (o) for (const k of HQ_COLS) for (let f = 1; f <= HQ_PLAN.floors; f++) F('#8a4c3b', x + k * u, gy - d - f * fh + 3, 1, d - 3);
  }
}
// Aufzugschacht aus Glas in der Stadt: steht hinten im rechten Feld, (x, gy) = links unten, h = Höhe (ragt übers Dach)
function drawHQLift(F, x, gy, h) {
  F('#3d444b', x, gy - h, 10, h); F('#9fd3ee', x + 1, gy - h + 4, 8, h - 5); F('#d8f0fb', x + 1, gy - h + 4, 2, h - 5); for (let y = gy - h + 13; y < gy - 3; y += 10) F('#3d444b', x, y, 10, 1);
  F('#f5b700', x + 2, gy - 23, 6, 9); F('#8a6a00', x + 5, gy - 22, 1, 7); F('#333333', x + 5, gy - h + 4, 1, h - 27); F('#7d838a', x - 1, gy - h, 12, 4); F('#aeb6bd', x - 1, gy - h, 12, 1);
}
// Glasfassade im 1. OG (Stadt) mit dem Schriftzug HAUPTWACHE; (x, gy) = vorne links unten, u = Kästchen, fh = Etagenhöhe
const HQ_GLYPH = { H: '101101111101101', A: '010101111101101', U: '101101101101111', P: '110101110100100', T: '111010010010010', W: '1000110001101011010101010', C: '011100100100011', E: '111100110100111' };
function drawHQGlass(F, x, gy, u, fh) {
  const y = gy - 2 * fh + 3, h = fh - 3;
  ['HAU', 'PTWA', 'CHE'].forEach((t, i) => {
    const x0 = x + HQ_COLS[i] * u + 2, w = HQ_PLAN.bays[i] * u - 3, ww = c => HQ_GLYPH[c].length / 5; let cx = x0 + Math.round((w - [...t].reduce((a, c) => a + ww(c) + 1, -1)) / 2);
    F('#9fd3ee', x0, y, w, h); F('#e4f5fc', x0, y, w, 1); for (const c of t) { const n = ww(c); [...HQ_GLYPH[c]].forEach((v, k) => { if (v === '1') F('#17335c', cx + k % n, y + 4 + Math.floor(k / n), 1, 1); }); cx += n + 1; }
  });
}
// Platz der Hauptwache (72 × 72) mit st geschafften Schritten; road = Seite der Straße ('R' rechts, 'D' unten)
function drawHQSite(B, x, y, st, road = 'R') {
  const w = 72, h = 72, px = x + 6, gy = y + 63;
  B('#a08060', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 45; i++) B(i % 2 ? '#8a6a4c' : '#b8987a', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2);
  B('#7d838a', px - 3, gy - 24, HQ_W * 5 + 7, 28); B('#b0b6bc', px - 2, gy - 23, HQ_W * 5 + 5, 26); for (let i = 1; i < 5; i++) B('#a2a9b0', px - 2 + i * 13, gy - 23, 1, 26);   // Fundament
  if (st < 1) for (const k of HQ_COLS) for (const o of [-20, 0]) { B('#5c6166', px + k * 5 - 1, gy + o - 1, 4, 3); B('#ffd23f', px + k * 5, gy + o - 2, 1, 2); }   // Schrauben für die Stützen
  else { if (st >= 2) drawHQLift(B, px + 46, gy - 12, 46); drawHQFrame(B, px, gy, 5, 15, 20); if (st >= 3) drawHQGlass(B, px, gy, 5, 15); }
  for (let i = 0; i < w; i += 9) { B('#d35400', x + i, y, 2, 6); if (!(road === 'D' && i > 24 && i < 46)) B('#d35400', x + i, y + h - 6, 2, 6); }   // Bauzaun, offen zur Straße
  B('#ffffff', x, y + 2, w, 2); B('#ffffff', x, y + 2, 2, h - 4);
  if (road === 'D') { B('#ffffff', x, y + h - 4, 27, 2); B('#ffffff', x + 46, y + h - 4, 26, 2); B('#ffffff', x + w - 2, y + 2, 2, h - 4); }
  else { B('#ffffff', x, y + h - 4, w, 2); B('#ffffff', x + w - 2, y + 2, 2, 22); }
}
