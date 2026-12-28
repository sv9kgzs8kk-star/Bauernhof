/* =====================================================================
   HAUPTWACHE gemeinsam (Feuerwehr, Rettungsdienst und Polizei in einem Haus; Michael 27.12., Plan im Projekt blaulichtzentrum-plan.md)
   EG Fahrzeughalle, 1. OG Zelle, Einsatzzentrale, Sozialräume, auf dem Dach 2 Hubschrauber-Landeplätze.
   HQ_PLAN = Felder zwischen den 4 Stützen (Kästchen) von vorne; alle Bauschritte, die Stadt und später der Innenraum lesen ihn.
   ===================================================================== */
const HQ_PLAN = { bays: [3, 5, 4], floors: 2,
  // Einfahrten von links: Fahrzeug und seine Höhe (alle Tore sind gleich hoch, Michael 28.12.; gilt auch für den Innenraum), x = Mitte in Kästchen
  gates: [{ k: 'pol', h: 2 }, { k: 'lf', h: 5 }, { k: 'dlk', h: 6 }, { k: 'rw', h: 4 }, { k: 'rtw', h: 3 }], gx: [1.5, 4.3, 6.7, 9, 11],
  // Innenraum (Kästchen von links): Aufzug und Rutschstange auf allen Etagen an derselben Stelle; Räume im 1. OG, back = hinten, sonst vorne an der Glasfassade
  lift: 6.2, pole: 4.95, rooms: [{ key: 'cell', x: 0, w: 2.4, back: 1 }, { key: 'bath', x: 2.4, w: 2, back: 1 }, { key: 'bedroom', x: 7.5, w: 4.5, back: 1 }, { key: 'kitchen', x: 0, w: 4 }, { key: 'control', x: 4, w: 4 }, { key: 'lounge', x: 8, w: 4 }] };
const HQ_W = HQ_PLAN.bays.reduce((a, b) => a + b, 0), HQ_COLS = HQ_PLAN.bays.reduce((a, b) => a.concat(a[a.length - 1] + b), [0]);   // Stützen bei 0, 3, 8, 12
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { hq: ['HAUPTWACHE', 'Hauptwache'], steelframe: ['STAHLGERÜST', 'Stahlgerüst'], column: ['STÜTZEN', 'Stützen'], girder: ['TRÄGER', 'Träger'], lift: ['AUFZUG', 'Aufzug'], weights: ['GEWICHTE', 'Gewichte'], testride: ['PROBEFAHRT', 'Probefahrt'], glassfront: ['GLASFASSADE', 'Glasfassade'], hqgates: ['ROLLTORE', 'Rolltore'], hqpads: ['LANDEPLÄTZE', 'Landeplätze'] });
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
// Aufzugschacht aus Glas in der Stadt: steht hinten im mittleren Feld (auf dem Dach zwischen den Landeplätzen), (x, gy) = links unten, h = Höhe (ragt übers Dach)
function drawHQLift(F, x, gy, h) {
  F('#3d444b', x, gy - h, 10, h); F('#9fd3ee', x + 1, gy - h + 4, 8, h - 5); F('#d8f0fb', x + 1, gy - h + 4, 2, h - 5); for (let y = gy - h + 13; y < gy - 3; y += 10) F('#3d444b', x, y, 10, 1);
  F('#f5b700', x + 2, gy - 23, 6, 9); F('#8a6a00', x + 5, gy - 22, 1, 7); F('#333333', x + 5, gy - h + 4, 1, h - 27); F('#7d838a', x - 1, gy - h, 12, 4); F('#aeb6bd', x - 1, gy - h, 12, 1);
}
// Glasfassade im 1. OG (Stadt): eine Fläche vor den Stahlträgern (Michael 28.12.) mit dem Schriftzug HAUPTWACHE; (x, gy) = vorne links unten, u = Kästchen, fh = Etagenhöhe
const HQ_GLYPH = { H: '101101111101101', A: '010101111101101', U: '101101101101111', P: '110101110100100', T: '111010010010010', W: '1000110001101011010101010', C: '011100100100011', E: '111100110100111' };
function drawHQGlass(F, x, gy, u, fh) {
  const y = gy - 2 * fh, h = fh + 3, w = HQ_W * u + 3; x -= 1;
  F('#9fd3ee', x, y, w, h); for (const [m, b] of [[10, 3], [40, 4], [47, 1]]) for (let j = 0; j < h; j++) F('#b9e2f5', x + m + 8 - (j >> 1), y + j, b, 1); F('#e4f5fc', x, y, w, 1); F('#5c7f92', x, y + h - 1, w, 1);
  drawHQWord(F, x + w / 2, y + 7, 1, 2);
}
// Schriftzug HAUPTWACHE, gleichmäßig verteilt: cx = Mitte, y = oben, p = Pixelgröße, gap = Abstand (in p)
function drawHQWord(F, cx, y, p, gap) {
  const T = [...'HAUPTWACHE'], ww = c => HQ_GLYPH[c].length / 5; let x = Math.round(cx - (T.reduce((a, c) => a + ww(c) + gap, -gap)) * p / 2);
  for (const c of T) { const n = ww(c); [...HQ_GLYPH[c]].forEach((v, k) => { if (v === '1') F('#17335c', x + k % n * p, y + Math.floor(k / n) * p, p, p); }); x += (n + gap) * p; }
}
// Fahrzeuge von vorne, 28 breit, Höhe = h × 8 (mit Blaulicht); x = Mitte, by = Boden, on = Blaulicht blinkt (0/1, null = aus)
function drawHQFront(F, k, x, by, on = null) {
  const h = HQ_PLAN.gates.find(q => q.k === k).h * 8, x0 = Math.round(x) - 14, K = '#1a1a1a', red = k !== 'pol' && k !== 'rtw', C = red ? '#d32f2f' : '#f7fafc', D = red ? '#a32020' : '#cfd8de', A = red ? '#ffffff' : k === 'pol' ? '#1e6fe0' : '#f5b700'; by = Math.round(by); let y = by - h;
  if (k === 'dlk') { F(K, x0 + 4, y, 20, 9); F('#f5b700', x0 + 5, y + 1, 18, 7); F(K, x0 + 7, y + 3, 14, 4); F('#8a9198', x0 + 8, y + 9, 2, 6); F('#8a9198', x0 + 18, y + 9, 2, 6); F('#c3ccd6', x0 + 8, y + 11, 12, 1); y += 13; }   // Leiterkorb
  if (k === 'rw') { F('#8a9198', x0 + 13, y, 2, 5); F(K, x0 + 8, y, 12, 4); F('#fff3b0', x0 + 9, y + 1, 4, 2); F('#fff3b0', x0 + 15, y + 1, 4, 2); y += 4; }   // Lichtmast
  for (const [a, i] of [[4, 0], [18, 1]]) { F(K, x0 + a - 1, y, 8, 4); F(on === null ? '#3b7fd6' : on === i ? '#8fd0ff' : '#1e5fd0', x0 + a, y + 1, 6, 3); }
  y += 4; const low = k === 'pol', bh = by - 3 - y; F(K, x0 + 1, by - 6, 6, 6); F(K, x0 + 21, by - 6, 6, 6);
  if (low) { F(K, x0 + 4, y, 20, 5); F(C, x0 + 5, y, 18, 5); F('#9fe3ff', x0 + 6, y + 1, 16, 4); F(K, x0, y + 4, 28, 6); F(C, x0 + 1, y + 5, 26, 4); F(A, x0 + 1, y + 7, 26, 1); F('#fff3b0', x0 + 2, y + 5, 4, 2); F('#fff3b0', x0 + 22, y + 5, 4, 2); F('#4a5058', x0 + 9, y + 6, 10, 2); return; }
  F(K, x0, y, 28, bh); F(C, x0 + 1, y + 1, 26, bh - 2); F(D, x0 + 1, y + 1, 26, 1); const wy = y + 3 + Math.max(0, bh - 20 >> 2), wh = Math.max(6, Math.min(11, bh - 13));
  F(K, x0 + 2, wy, 24, wh); F('#9fe3ff', x0 + 3, wy + 1, 22, wh - 2); F('#d8f4ff', x0 + 4, wy + 1, 3, wh - 2); F(K, x0 + 13, wy, 1, wh);
  F(A, x0 + 1, wy + wh + 1, 26, 2); if (k === 'rtw') for (let i = 0; i < 26; i += 6) F('#d32f2f', x0 + 1 + i, wy + wh + 1, 3, 2);
  F('#4a5058', x0 + 9, by - 9, 10, 3); F('#fff3b0', x0 + 2, by - 9, 5, 3); F('#fff3b0', x0 + 21, by - 9, 5, 3); F('#c3ccd6', x0 + 1, by - 5, 26, 1);
}
// Rolltor von vorne: x = Mitte, gy = Boden, w breit, n Lamellen hoch (je u), down = so viel davon ist unten (in Pixeln)
function drawHQGate(F, x, gy, w, n, u, down) {
  x = Math.round(x - w / 2); const top = gy - n * u, d = Math.round(Math.min(n * u, down)); if (d < 1) return; F('#c3ccd6', x, top, w, d);
  for (let y = top + d - 1; y >= top; y -= u) { F('#8a9198', x, y, w, 1); if (u > 4 && y - u + 2 >= top) F('#e4e9ed', x, y - u + 2, w, 1); } F('#5c6166', x, top + d - 1, w, 1);
}
// Erdgeschoss in der Stadt: rote Wand mit 5 gleichen Rolltoren
function drawHQGates(F, x, gy, u, fh) {
  for (let i = 0; i < 3; i++) F('#b5342c', x + HQ_COLS[i] * u + 2, gy - fh + 3, HQ_PLAN.bays[i] * u - 3, fh - 3);
  HQ_PLAN.gx.forEach(gx => { const cx = x + gx * u + 1; F('#5c1a16', Math.round(cx - 4.5), gy - 11, 9, 11); drawHQGate(F, cx, gy, 7, 5, 2, 99); });
}
// Hubschrauber von oben, Nase unten, (x, y) = Mitte; k = 'rtw' (weiß, rot-weiße Streifen) oder 'pol' (blau, blau-weiße Kästchen); etwa 28 × 60, ohne Rotor
function drawHQHeli(F, k, x, y, on = 0) {
  x = Math.round(x) - 22; y = Math.round(y) - 34; const P = (c, a, b, w, h) => F(c, x + a, y + b, w, h), K = '#1a1a1a', A = k === 'pol', C = A ? '#1e5fd0' : '#f7fafc', D = A ? '#174a9f' : '#cfd8de', S = A ? '#ffffff' : '#d32f2f';
  for (const a of [7, 34]) { P(K, a, 24, 3, 26); P('#5c6166', a + 1, 25, 1, 24); } for (const b of [29, 43]) P(K, 9, b, 26, 2);                                   // Kufen
  P(K, 19, 1, 6, 24); P(S, 20, 2, 4, 22); P(A ? '#cfd8de' : '#a32020', 23, 2, 1, 22); P(K, 14, 4, 16, 5); P(C, 15, 5, 14, 3); P(K, 26, 0, 3, 10); P('#8a9198', 27, 1, 1, 8);   // Heck
  for (let j = -17; j <= 17; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - j * j / 306)) * 11); if (w) P(K, 22 - w, 37 + j, 2 * w, 1); }
  for (let j = -16; j <= 16; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - j * j / 272)) * 10); if (!w) continue; P(j > 6 && j < 14 ? '#9fe3ff' : C, 22 - w, 37 + j, 2 * w, 1); P(j > 6 && j < 14 ? '#6cc4f0' : D, 22 + w - 2, 37 + j, 2, 1); }
  P(K, 21, 44, 2, 8); P('#d8f4ff', 15, 45, 2, 4);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) P(A ? ((i + j) % 2 ? '#ffffff' : '#0f3a8a') : i % 2 ? '#ffffff' : '#d32f2f', 13 + i * 2, 38 + j * 2, 2, 2);                    // Band wie der Ring auf seinem Platz
  P(K, 19, 20, 6, 4); P(on ? '#8fd0ff' : '#3b7fd6', 20, 21, 4, 2);
}
// Dach in der Stadt: Deck mit 2 Landeplätzen und Hubschraubern; (x, y) = links hinten, w × d
function drawHQRoof(F, x, y, w, d) {
  F('#5c6166', x, y, w, d); F('#8d949b', x + 1, y + 1, w - 2, d - 2); F('#a2a9b0', x + 1, y + 1, w - 2, 1);
  [['rtw', 15, '#d32f2f'], ['pol', w - 18, '#1e5fd0']].forEach(([k, cx, c]) => {
    for (let j = -8; j <= 8; j++) { const q = Math.round(Math.sqrt(1 - j * j / 72) * 13); F(j & 1 ? '#ffffff' : c, x + cx - q, y + (d >> 1) + 1 + j, 2 * q, 1); const e = Math.round(Math.sqrt(Math.max(0, 1 - j * j / 42)) * 10); if (e) F('#4a5058', x + cx - e, y + (d >> 1) + 1 + j, 2 * e, 1); }
    const hx = x + cx, hy = y + (d >> 1) + 1, C = k === 'pol' ? '#2f74e8' : '#ffffff', T = k === 'pol' ? '#ffffff' : '#d32f2f';
    F('#ffffff', hx - 8, hy - 3, 1, 7); F('#ffffff', hx + 7, hy - 3, 1, 7);
    F('#1a1a1a', hx - 1, hy - 9, 2, 6); F(T, hx - 1, hy - 9, 2, 5); F(T, hx - 3, hy - 8, 6, 1); F('#1a1a1a', hx - 4, hy - 4, 8, 9); F(C, hx - 3, hy - 4, 6, 8); F('#9fe3ff', hx - 3, hy + 1, 6, 2); F(T, hx - 3, hy - 1, 6, 1); for (let i = -7; i <= 7; i++) { F('rgba(30,30,30,.7)', hx + i, hy - 2 + Math.round(i / 2), 1, 1); F('rgba(30,30,30,.7)', hx + i, hy - 2 - Math.round(i / 2), 1, 1); }
  });
}
// Platz der Hauptwache (72 × 72) mit st geschafften Schritten; road = Seite der Straße ('R' rechts, 'D' unten)
function drawHQSite(B, x, y, st, road = 'R') {
  const w = 72, h = 72, px = x + 6, gy = y + 63;
  const done = st >= 5; if (done) { B('#a5adb5', x, y, w, h); for (let i = 0; i < 30; i++) B('#b3bac1', x + 2 + ((i * 13) % (w - 6)), y + 2 + ((i * 7) % (h - 5)), 3, 1); B('#4c5258', x, gy + 1, w, y + h - gy - 1); for (let i = 3; i < w - 6; i += 9) B('#e8e8e8', x + i, gy + 5, 5, 1); }   // fertig: Pflaster und Ausfahrt
  else { B('#a08060', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 45; i++) B(i % 2 ? '#8a6a4c' : '#b8987a', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2); }
  B('#7d838a', px - 3, gy - 24, HQ_W * 5 + 7, 28); B('#b0b6bc', px - 2, gy - 23, HQ_W * 5 + 5, 26); for (let i = 1; i < 5; i++) B('#a2a9b0', px - 2 + i * 13, gy - 23, 1, 26);   // Fundament
  if (st < 1) for (const k of HQ_COLS) for (const o of [-20, 0]) { B('#5c6166', px + k * 5 - 1, gy + o - 1, 4, 3); B('#ffd23f', px + k * 5, gy + o - 2, 1, 2); }   // Schrauben für die Stützen
  else { if (st >= 2 && !done) drawHQLift(B, px + 26, gy - 12, 46); drawHQFrame(B, px, gy, 5, 15, 20); if (st >= 3) drawHQGlass(B, px, gy, 5, 15); if (st >= 4) drawHQGates(B, px, gy, 5, 15); }
  if (done) { drawHQRoof(B, px - 1, gy - 51, HQ_W * 5 + 3, 21); B('#3d444b', px + 26, gy - 58, 10, 12); B('#9fd3ee', px + 27, gy - 55, 8, 8); B('#d8f0fb', px + 27, gy - 55, 2, 8); B('#aeb6bd', px + 25, gy - 59, 12, 3); return; }   // Aufzug hinten zwischen den Plätzen
  for (let i = 0; i < w; i += 9) { B('#d35400', x + i, y, 2, 6); if (!(road === 'D' && i > 24 && i < 46)) B('#d35400', x + i, y + h - 6, 2, 6); }   // Bauzaun, offen zur Straße
  B('#ffffff', x, y + 2, w, 2); B('#ffffff', x, y + 2, 2, h - 4);
  if (road === 'D') { B('#ffffff', x, y + h - 4, 27, 2); B('#ffffff', x + 46, y + h - 4, 26, 2); B('#ffffff', x + w - 2, y + 2, 2, h - 4); }
  else { B('#ffffff', x, y + h - 4, w, 2); B('#ffffff', x + w - 2, y + 2, 2, 22); }
}
