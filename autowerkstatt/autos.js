/* =====================================================================
   AUTOS der Autowerkstatt: WS_CARS (0–7 normale Kunden, ab 8 besondere Kunden mit Foto), von oben (Halle, Fotowand) und von der Seite (Reparaturen), dazu das eigene Auto mit seinen Teilen.
   Neuer besonderer Kunde: Eintrag in WS_CARS, Zeichnung in drawSpecialTop/drawSpecialSide, SPECIAL in logik.js erhöhen (Fotowand hat 12 Rahmen).
   ===================================================================== */
const WS_CARS = [                                                      // Autos: n Name, c Farbe, d dunkel, h hell, b Form, x Besonderheit
  { n: 'Das rote Auto', c: '#d8432f', d: '#8e1f1f', h: '#ff8a78', b: 'klein' }, { n: 'Der blaue Kombi', c: '#2a6fdb', d: '#173f80', h: '#7fb0f5', b: 'kombi' }, { n: 'Das Taxi', c: '#f3e2b0', d: '#a08a4c', h: '#fff8dc', b: 'klein', x: 'taxi' }, { n: 'Der Eiswagen', c: '#ff9ecb', d: '#b8518a', h: '#ffd0e6', b: 'van', x: 'eis' },
  { n: 'Das Postauto', c: '#ffcf2e', d: '#b38600', h: '#fff0a0', b: 'van', x: 'post' }, { n: 'Der grüne Geländewagen', c: '#3f9a4a', d: '#1f5a2a', h: '#8fd68f', b: 'kombi', x: 'koffer' }, { n: 'Das Blumenauto', c: '#9b6bd6', d: '#5a3490', h: '#cdb0f2', b: 'van', x: 'blume' }, { n: 'Das Fahrschulauto', c: '#eef2f5', d: '#8a95a0', h: '#ffffff', b: 'klein', x: 'schule' },
  // ab 8: besondere Kunden (Foto für die Fotowand), t = eigene Zeichnung
  { n: 'Der Traktor', c: '#3f9a4a', d: '#1f5a2a', h: '#8fd68f', b: 'eigen', t: 'traktor' }, { n: 'Das Polizeiauto', c: '#eef2f5', d: '#5f7488', h: '#ffffff', b: 'kombi', t: 'polizei', bl: 1 }, { n: 'Der Rettungswagen', c: '#ffffff', d: '#8a95a0', h: '#ffffff', b: 'van', t: 'rettung', bl: 1 }, { n: 'Das Feuerwehrauto', c: '#d32f2f', d: '#7a1515', h: '#ff8a78', b: 'eigen', t: 'feuerwehr', bl: 1 },
  { n: 'Das Müllauto', c: '#f08a24', d: '#8f4a0c', h: '#ffc48a', b: 'eigen', t: 'muell' }, { n: 'Der Bus', c: '#ffcf2e', d: '#a87a00', h: '#fff0a0', b: 'eigen', t: 'bus' }, { n: 'Der Betonmischer', c: '#3fa0b8', d: '#1f5a6a', h: '#a0dcea', b: 'eigen', t: 'mischer' }, { n: 'Das Hochzeitsauto', c: '#fff6f0', d: '#a89a94', h: '#ffffff', b: 'klein', t: 'hochzeit', x: 'herz' },
  { n: 'Das Wohnmobil', c: '#f0e4cc', d: '#8f7a58', h: '#fffaf0', b: 'van', t: 'wohnmobil' }, { n: 'Das Piratenauto', c: '#3a3f48', d: '#14171c', h: '#7a828e', b: 'klein', t: 'pirat', x: 'pirat' }, { n: 'Der Zirkuswagen', c: '#e53935', d: '#7a1515', h: '#ffd23f', b: 'van', t: 'zirkus', x: 'stern' }, { n: 'Der Schneepflug', c: '#f08a24', d: '#8f4a0c', h: '#ffc48a', b: 'eigen', t: 'pflug' }];
// Besonderheit des Autos als Bild, 12 × 10 ab (x, y)
function drawCarSign(F, k, x, y) {
  if (k === 'taxi') { F('#1a1a1a', x, y + 2, 12, 6); F('#ffd23f', x + 1, y + 3, 10, 4); for (let i = 0; i < 5; i++) F('#1a1a1a', x + 1 + i * 2, y + 3 + i % 2 * 2, 2, 2); }
  else if (k === 'eis') { F('#c98a4f', x + 4, y + 5, 4, 3); F('#c98a4f', x + 5, y + 8, 2, 2); F('#fff8e8', x + 2, y + 2, 4, 4); F('#7a4a22', x + 6, y + 2, 4, 4); F('#ff5a7a', x + 4, y, 4, 3); }
  else if (k === 'post') { F('#5a3b1c', x, y + 1, 12, 8); F('#ffffff', x + 1, y + 2, 10, 6); for (let i = 0; i < 5; i++) { F('#8a95a0', x + 1 + i, y + 2 + (i >> 1) + (i & 1), 1, 1); F('#8a95a0', x + 10 - i, y + 2 + (i >> 1) + (i & 1), 1, 1); } F('#d63a2f', x + 5, y + 4, 2, 2); }
  else if (k === 'koffer') { F('#5a3b1c', x, y + 2, 12, 7); F('#a0673a', x + 1, y + 3, 10, 5); F('#ffd23f', x + 3, y + 2, 1, 7); F('#ffd23f', x + 8, y + 2, 1, 7); }
  else if (k === 'blume') { for (const [a, b] of [[4, 0], [4, 6], [1, 3], [7, 3]]) F('#ff6b8a', x + a, y + b, 4, 4); F('#ffd23f', x + 4, y + 3, 4, 4); }
  else if (k === 'herz') { for (const [a, b, w, h] of [[1, 1, 4, 4], [7, 1, 4, 4], [1, 3, 10, 2], [2, 5, 8, 1], [3, 6, 6, 1], [4, 7, 4, 1], [5, 8, 2, 1]]) F('#e8407a', x + a, y + b, w, h); F('#ffb0cc', x + 2, y + 2, 2, 1); }
  else if (k === 'pirat') { F('#ffffff', x + 2, y, 8, 5); F('#ffffff', x + 3, y + 5, 6, 2); F('#14171c', x + 3, y + 2, 2, 2); F('#14171c', x + 7, y + 2, 2, 2); F('#14171c', x + 5, y + 5, 1, 2); F('#14171c', x + 7, y + 5, 1, 2); F('#ffffff', x, y + 7, 3, 1); F('#ffffff', x + 9, y + 7, 3, 1); F('#ffffff', x + 2, y + 8, 8, 1); F('#ffffff', x, y + 9, 3, 1); F('#ffffff', x + 9, y + 9, 3, 1); }
  else if (k === 'stern') { F('#ffd23f', x + 5, y, 2, 10); F('#ffd23f', x + 1, y + 3, 10, 2); F('#ffd23f', x + 3, y + 5, 6, 2); F('#ffd23f', x + 2, y + 7, 2, 3); F('#ffd23f', x + 8, y + 7, 2, 3); }
  else if (k === 'schule') { F('#1a4fa0', x, y + 1, 12, 8); F('#ffffff', x + 4, y + 2, 1, 6); F('#ffffff', x + 4, y + 2, 4, 1); F('#ffffff', x + 4, y + 4, 3, 1); }   // Buchstabe F
}
// Auto von oben (Grundmaß 10 × 18, k = Vergrößerung), Front unten
function drawCarTop(F, x, y, k, a) {
  if (a.b === 'eigen') { drawSpecialTop(F, x, y, k, a); return; }
  drawWorkshopCar(F, x, y, k, a.c, a.d); const f = (c, p, q, w, h) => F(c, x + p * k, y + q * k, w * k, h * k);
  if (a.b === 'van') { f(a.d, 1, 1, 8, 10); f(a.c, 1.5, 1.5, 7, 9); f(a.h, 1.5, 1.5, 7, .5); } else if (a.b === 'kombi') { f(a.d, 1.5, 2, 7, 9); f(a.c, 2, 2.5, 6, 8); f(a.h, 2.5, 3, .5, 7); f(a.h, 7, 3, .5, 7); }
  if (a.t) drawSpecialTop(F, x, y, k, a); if (a.x) drawCarSign(F, a.x, Math.round(x + 5 * k - 6), Math.round(y + (a.b === 'klein' ? 8 : 5.5) * k - 5));
}
// Besondere Kunden von oben (Grundmaß 10 × 18, Front unten): b 'eigen' ganz gezeichnet, sonst nur die Zutaten
function drawSpecialTop(F0, x, y, k, a) {
  const f = (c, p, q, w, h) => F0(c, Math.round(x + p * k), Math.round(y + q * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), blue = q => { f('#1a1a1a', 2, q, 6, 1.4); f('#2f8fff', 2.2, q + .2, 2, 1); f('#2f8fff', 5.8, q + .2, 2, 1); }, truck = () => { f('rgba(0,0,0,.25)', 1, 1, 10, 18); for (const q of [2, 6, 13.5]) for (const p of [-1, 10]) f('#1a1a1a', p, q, 1, 3); f(a.d, 0, 12, 10, 6); f(a.c, .6, 12.5, 8.8, 5); f('#9fe3ff', 1, 15, 8, 1.6); f(a.h, 1, 13, 8, .5); f('#ffe066', .6, 17.4, 2, .6); f('#ffe066', 7.4, 17.4, 2, .6); f(a.d, 0, 0, 10, 11.6); };
  if (a.t === 'traktor') { f('rgba(0,0,0,.25)', 0, 2, 11, 16); for (const p of [-1, 8]) { f('#15181b', p, 1, 3, 8); f('#3a4046', p + .6, 2, .8, 6); } for (const p of [.5, 7.5]) f('#15181b', p, 13, 2, 4); f(a.d, 3, 8, 4, 10); f(a.c, 3.5, 8, 3, 9.5); f(a.h, 3.5, 8, .6, 9); f('#ffd23f', 3.5, 16.6, 3, .8); f(a.d, 1.5, 2, 7, 7); f(a.c, 2, 2.5, 6, 6); f('#9fe3ff', 2.5, 7, 5, 1.2); f(a.h, 2.5, 3, 5, .6); f('#5c6670', 7, 10, 1, 1); }
  else if (a.t === 'polizei') { for (const p of [1, 8]) f('#2a6fdb', p, 1, 1, 16); f('#2a6fdb', 2, 14.4, 6, 2); blue(8); }
  else if (a.t === 'rettung') { for (let q = 1; q < 10; q += 2) for (const p of [1, 8]) { f('#ffd23f', p, q, 1, 1); f('#e53935', p, q + 1, 1, 1); } blue(9.4); blue(1.4); f('#e53935', 3, 14.4, 4, 1); }
  else if (a.t === 'feuerwehr') { truck(); f(a.c, .6, .6, 8.8, 10.6); f('#5c6670', 3, 0, .7, 13); f('#5c6670', 6.3, 0, .7, 13); for (let q = 1; q < 13; q += 1.8) f('#d5dce2', 3.6, q, 2.8, .7); f('#ffffff', .6, 5, 1, 4); f('#ffffff', 8.4, 5, 1, 4); blue(12.6); }
  else if (a.t === 'muell') { truck(); f(a.c, .6, 3.4, 8.8, 7.8); f(a.h, 1, 3.8, 8, .6); for (const q of [6, 8.4]) f(a.d, .6, q, 8.8, .5); f('#2a2f36', .8, .6, 8.4, 2.6); f('#5cb64f', 2, 1, 2.4, 1.6); f('#c98a4f', 5.4, 1.2, 2.4, 1.4); }
  else if (a.t === 'mischer') { truck(); f('#5c6670', .6, .6, 8.8, 10.6); f('#e8edf1', 2, .8, 6, 10); f('#e8edf1', 1.4, 2.5, 7.2, 6); for (let q = 0; q < 4; q++) f('#e53935', 1.6 + q * 1.5, 2 + q * 1.8, 2, 1.4); f('#aab4be', 3.4, 0, 3.2, 1.6); }
  else if (a.t === 'bus') { f('rgba(0,0,0,.25)', 1, 1, 10, 18); for (const q of [3, 13]) for (const p of [-1, 10]) f('#1a1a1a', p, q, 1, 3); f(a.d, 0, 0, 10, 18); f(a.c, .8, .6, 8.4, 16.4); f(a.h, 1.4, 1, 7.2, .6); f('#9fe3ff', 1, 16, 8, 1.2); for (const q of [3.5, 9.5]) { f(a.d, 3, q, 4, 3); f('#fff8dc', 3.4, q + .4, 3.2, 2.2); } }
  else if (a.t === 'pflug') { truck(); f('#7f8b99', .8, .8, 8.4, 10); f('#ffffff', 1.4, 1.4, 7.2, 8.6); f('#d8e6f0', 2.4, 3, 4, 2); f('#ffd23f', 4, 12, 2, 1); f('#1a1a1a', -1.4, 17.8, 12.8, 1.8); f('#ffd23f', -1, 18, 12, 1.1); for (const p of [0, 4, 8]) f('#1a1a1a', p, 18, 1.4, 1.1); }
  else if (a.t === 'hochzeit') { f('#ff9ecb', 4.6, 14, .8, 3); f('#ff9ecb', 2, 15, 1, 1); f('#ff9ecb', 7, 15, 1, 1); for (const [p, q] of [[3, -1.4], [5, -2], [7, -1.2]]) f('#aab4be', p, q, 1, 1); }
  else if (a.t === 'wohnmobil') { f('#b5743a', 1.5, 9.4, 7, .8); f('#5c6670', 3, 3, 4, 3.4); f('#bfe6ff', 3.4, 3.4, 3.2, 2.6); f('#7f8b99', 7.4, 1, .6, 7); }
  else if (a.t === 'zirkus') { for (let p = 2; p < 8; p += 2.4) f('#fff8e0', p, 1.5, 1.2, 9); f('#ffd23f', 1.5, 1.2, 7, .7); f('#ffd23f', 1.5, 10, 7, .7); }
}
function wsDisc(F, x, y, r, col) { for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt((r + .4) ** 2 - j * j)); F(col, Math.round(x) - q, Math.round(y) + j, 2 * q + 1, 1); } }
// Rad von der Seite, Mitte (x, y), a = Drehung in Grad
function drawWheel(F, x, y, r, a = 0) {
  for (let i = 0; i < 24; i++) { const w = (a + i * 15) * Math.PI / 180, s = Math.max(2, Math.round(r / 11)); F('#15181b', Math.round(x + Math.sin(w) * r) - (s >> 1), Math.round(y + Math.cos(w) * r) - (s >> 1), s + 1, s + 1); }
  wsDisc(F, x, y, r - 1, '#22272c'); wsDisc(F, x, y, Math.round(r * .84), '#2f353b'); wsDisc(F, x, y, Math.round(r * .64), '#7f8b99'); wsDisc(F, x, y, Math.round(r * .58), '#cfd6dc');
  for (let i = 0; i < 5; i++) { const w = (a + i * 72 + 36) * Math.PI / 180, d = r * .4; wsDisc(F, x + Math.sin(w) * d, y + Math.cos(w) * d, Math.max(1, Math.round(r * .1)), '#8d97a1'); } wsDisc(F, x, y, Math.max(2, Math.round(r * .14)), '#5c6670');
}
// Auto von der Seite, Front rechts: x = Heck, by = Unterkante der Räder, Länge 120, a = Auto
function drawCarSide(F, x, by, a, o = {}) {
  if (a.b === 'eigen') { drawSpecialSide(F, x, by, a, o); return; }
  const y = by - 48, van = a.b === 'van', kom = a.b === 'kombi', B = (c, p, q, w, h) => F(c, Math.round(x + p), Math.round(y + q), Math.round(w), Math.round(h));
  if (van) { B(a.d, 2, -6, 88, 34); B(a.c, 4, -4, 84, 30); B(a.h, 4, -4, 84, 2); for (let i = 0; i < 16; i++) B(a.d, 88 + i, -4 + i * 1.6, 3, 26 - i * 1.4); B('#9fe3ff', 68, 2, 18, 15); for (let i = 0; i < 9; i++) B('#9fe3ff', 88 + i, 2 + i * 1.6, 1, 15 - i * 1.5); }
  else { const e = kom ? 8 : 24; B(a.d, e, 0, 84 - e, 22); for (let i = 0; i < 14; i++) { B(a.d, 84 + i, i * 1.5, 2, 24 - i * 1.5); if (!kom) B(a.d, e - i, i * 1.6, 2, 24 - i * 1.6); } B('#9fe3ff', e + 3, 3, 52 - e, 14); B('#9fe3ff', 59, 3, 24, 14); for (let i = 0; i < 8; i++) B('#9fe3ff', 83 + i, 3 + i * 1.6, 1, 14 - i * 1.6); B('#ffffff', e + 5, 4, 8, 2); }
  B(a.d, 0, 19, 120, 22); B(a.c, 1, 20, 118, 19); B(a.h, 1, 20, 118, 2); B(a.d, 56, 20, 1, 19); B(a.d, 1, 35, 118, 1); B(a.d, 62, 25, 7, 2); B('#ffe066', 116, 23, 4, 6); B('#ff6a5a', 0, 23, 3, 6);
  if (a.t === 'polizei') { B('#2a6fdb', 1, 28, 118, 5); B('#1a1a1a', 48, -4, 20, 4); B('#2f8fff', 50, -4, 7, 3); B('#2f8fff', 60, -4, 7, 3); } else if (a.t === 'rettung') { for (let i = 0; i < 12; i++) B(i % 2 ? '#e53935' : '#ffd23f', 2 + i * 10, 27, 10, 5); B('#2f8fff', 8, -10, 10, 4); B('#2f8fff', 70, -10, 10, 4); }
  else if (a.t === 'wohnmobil') { B('#b5743a', 1, 27, 118, 3); B('#5c6670', 12, 2, 34, 15); B('#9fe3ff', 14, 4, 30, 11); B('#e53935', 14, 4, 5, 11); B('#e53935', 39, 4, 5, 11); } else if (a.t === 'zirkus') for (let i = 0; i < 8; i++) if (i < 2 || i > 4) B('#fff8e0', 5 + i * 10, -4, 5, 30);
  if (a.t === 'hochzeit') for (const [p, q] of [[-8, 34], [-13, 38], [-6, 40]]) B('#aab4be', p, q, 4, 5);
  if (a.x) { if (van) drawCarSign((c, p, q, w, h) => F(c, x + 24 + (p - x) * 1.8, y + 2 + (q - y) * 1.8, Math.ceil(w * 1.8), Math.ceil(h * 1.8)), a.x, x, y); else drawCarSign(F, a.x, x + 46, y - (a.x === 'taxi' ? 8 : 10)); }
  for (const p of [24, 96]) { wsDisc(F, x + p, by - 11, 13, '#1a1d21'); if (!o.noWheels) drawWheel(F, x + p, by - 11, 11, o.a || 0); }
}
function drawSpecialSide(F, x, by, a, o) {
  const y = by - 48, B = (c, p, q, w, h) => F(c, Math.round(x + p), Math.round(y + q), Math.round(w), Math.round(h)), wheel = (p, r = 11) => { wsDisc(F, x + p, by - r, r + 2, '#1a1d21'); if (!o.noWheels) drawWheel(F, x + p, by - r, r, o.a || 0); };
  if (a.t === 'traktor') { B('#5c6670', 92, -14, 4, 22); B(a.d, 48, 8, 66, 24); B(a.c, 50, 10, 62, 20); B(a.h, 50, 10, 62, 2); for (let i = 0; i < 4; i++) B(a.d, 78 + i * 7, 15, 3, 10); B('#ffe066', 110, 14, 4, 6); B(a.d, 14, -12, 40, 4); B(a.d, 16, -8, 4, 34); B(a.d, 48, -8, 4, 30); B('#9fe3ff', 20, -8, 28, 24); B(a.c, 12, 16, 42, 14); wheel(30, 19); wheel(98, 12); return; }
  if (a.t === 'bus') { B(a.d, 0, -10, 120, 50); B(a.c, 2, -8, 116, 46); B(a.h, 2, -8, 116, 2); for (let i = 0; i < 5; i++) { B('#1a1a1a', 7 + i * 18, -3, 15, 16); B('#9fe3ff', 8 + i * 18, -2, 13, 14); } B('#1a1a1a', 98, -3, 20, 18); B('#9fe3ff', 100, -2, 18, 16); B(a.d, 2, 22, 116, 3); B('#ffe066', 116, 28, 4, 6); B('#ff6a5a', 0, 28, 3, 6); wheel(24); wheel(94); return; }
  B('#3a4046', 2, 32, 116, 6); B(a.d, 82, -4, 38, 42); B(a.c, 84, -2, 34, 38); B(a.h, 84, -2, 34, 2); B('#1a1a1a', 94, 2, 24, 16); B('#9fe3ff', 95, 3, 23, 14); B(a.d, 90, 22, 6, 2); B('#ffe066', 116, 26, 4, 6);
  if (a.t === 'feuerwehr') { B(a.d, 0, 0, 82, 38); B(a.c, 2, 2, 78, 34); for (let i = 0; i < 3; i++) { B('#7f8b99', 6 + i * 25, 8, 21, 20); for (let j = 0; j < 4; j++) B('#c3ccd6', 6 + i * 25, 9 + j * 5, 21, 3); } B('#ffffff', 2, 31, 116, 3); B('#5c6670', 2, -8, 84, 2); B('#5c6670', 2, -2, 84, 2); for (let i = 0; i < 10; i++) B('#5c6670', 6 + i * 8, -8, 2, 8); B('#2f8fff', 92, -8, 12, 5); }
  else if (a.t === 'muell') { B(a.d, 14, -8, 68, 46); B(a.c, 16, -6, 64, 42); B(a.h, 16, -6, 64, 2); for (const p of [34, 54]) B(a.d, p, -6, 2, 42); B('#2a2f36', 0, 0, 16, 36); B('#5cb64f', 2, 14, 11, 20); B('#2f7a2a', 1, 12, 13, 3); }
  else if (a.t === 'mischer') { B('#5c6670', 2, 28, 80, 6); for (let i = 0; i < 76; i += 2) { const h = 16 + Math.round(Math.sin((i + 6) / 84 * Math.PI) * 20); B((i + 40) % 24 < 8 ? '#e53935' : '#e8edf1', 4 + i, 10 - h / 2 + (i < 20 ? -4 : 0), 2, h); } B('#aab4be', -4, 6, 10, 6); B('#aab4be', -8, 12, 6, 14); }
  else if (a.t === 'pflug') { B(a.d, 2, 12, 78, 24); B('#7f8b99', 4, 14, 74, 20); for (let i = 0; i < 9; i++) B('#ffffff', 8 + i * 8, 10 - Math.round(Math.sin((i + 1) / 10 * Math.PI) * 8), 8, 10); B('#ffd23f', 98, -8, 10, 5); B('#5c6670', 118, 30, 8, 4); for (let j = 0; j < 7; j++) B(j % 2 ? '#1a1a1a' : '#ffd23f', 126 + Math.abs(j - 3), 18 + j * 4, 5, 4); }
  wheel(22); wheel(46); wheel(100);
}

// ---------- Eigenes Auto von der Seite (200 breit, x = Heck, by = Unterkante der Räder) ----------
// OWN_SPOT: Mitte der Teile ab (x, by). s = { have: eingebaute Teile, x: { w, r, c, s }, paint: schon lackiert }
const OWN_SPOT = {
  oldtimer: { motor: [[150, -39]], rad: [[40, -19], [160, -19]], tuer: [[93, -50]], lampe: [[190, -52]] },
  pickup: { motor: [[168, -38]], rad: [[42, -19], [160, -19]], sitz: [[112, -42]], scheibe: [[152, -66]], tuer: [[117, -50]], lade: [[48, -40]], lampe: [[196, -46]], dach: [[117, -90]] }
}, OWN_SIZE = { motor: [42, 24], rad: [38, 38], tuer: [38, 48], lampe: [16, 16], sitz: [24, 30], scheibe: [18, 26], lade: [82, 26], dach: [50, 16] }, OWN_NAME = { motor: 'der Motor', rad: 'die Räder', tuer: 'die Tür', lampe: 'die Lampe', sitz: 'der Sitz', scheibe: 'die Windschutzscheibe', lade: 'die Ladefläche', dach: 'das Dach', lack: 'die Farbe' }, OWN_RUST = { c: '#9c6b45', d: '#5c3c26', h: '#bb8a5e' }, OWN_BOLT = { motor: [[-17, -8], [17, -8], [-17, 8], [17, 8]], tuer: [[-15, -14], [-15, 16]], lampe: [[0, 0]], sitz: [[-8, 12], [8, 12]], scheibe: [[-5, -9], [6, 9]], lade: [[-36, -8], [36, -8], [-36, 9], [36, 9]], dach: [[-20, 5], [20, 5]] };
function drawOwnRad(F, x, y, r, w) {
  drawWheel(F, x, y, r, 0); const R1 = Math.round(r * .66); if (w === 0) return; wsDisc(F, x, y, R1, w === 1 ? '#f4f1e6' : '#8a6200'); wsDisc(F, x, y, R1 - 3, w === 1 ? '#c0392b' : '#ffd23f');
  if (w === 1) wsDisc(F, x, y, Math.round(r * .2), '#f4f7fa'); else { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; pixLine(F, x, y, x + Math.cos(a) * (R1 - 2), y + Math.sin(a) * (R1 - 2), 2, '#8a6200'); } wsDisc(F, x, y, 3, '#fff0a0'); }
}
function drawOwnPart(F, k, x, y, P, o = {}) {                           // Teil mit der Mitte (x, y), P = Farben des Autos, o = { w, r, car, s }
  const B = (c, a, b, w, h) => F(c, Math.round(x + a), Math.round(y + b), w, h);
  if (k === 'motor') { B('#1a1d21', -21, -12, 42, 24); B('#7f8b99', -20, -8, 40, 19); B('#c0392b', -14, -11, 26, 6); B('#ff8a78', -14, -11, 26, 1); for (let i = 0; i < 4; i++) B('#4a525a', -13 + i * 7, -3, 4, 10); B('#d5dce2', 14, -6, 5, 13); B('#5a3b1c', -20, 4, 5, 4); B('#aab4be', -20, -8, 40, 1); }
  else if (k === 'rad') drawOwnRad(F, x, y, 19, o.w | 0);
  else if (k === 'tuer') { B(P.d, -19, -24, 38, 48); B(P.c, -17, -22, 34, 44); B('#1a1d21', -14, -20, 28, 18); B('#9fe3ff', -13, -19, 26, 16); B('#ffffff', -10, -17, 9, 2); B(P.h, -17, 1, 34, 2); B('#d5dce2', 7, 5, 8, 3); if (o.s >= 0) drawOwnSign(F, o.s, x - 9, y + 6); }
  else if (k === 'lampe') { if (o.car === 'pickup') { B('#1a1d21', -5, -8, 10, 16); B('#ffe066', -4, -7, 8, 14); B('#ffffff', -2, -5, 4, 3); } else { wsDisc(F, x, y, 8, '#1a1d21'); wsDisc(F, x, y, 7, '#d5dce2'); wsDisc(F, x, y, 5, '#ffe066'); B('#ffffff', -2, -3, 3, 2); } }
  else if (k === 'sitz') { B('#3a2412', -12, -15, 10, 30); B('#a0673a', -11, -14, 8, 27); B('#3a2412', -12, 3, 24, 12); B('#a0673a', -11, 4, 22, 9); B('#c98a4f', -11, 4, 22, 2); B('#c98a4f', -11, -14, 8, 2); }
  else if (k === 'scheibe') for (let j = 0; j < 26; j++) { B('#1a1d21', -9 + Math.round(j * .45), -13 + j, 8, 1); if (j > 0 && j < 25) B(j < 6 ? '#e8faff' : '#9fe3ff', -8 + Math.round(j * .45), -13 + j, 6, 1); }
  else if (k === 'lade') { B('#3a2412', -41, -13, 82, 26); for (let j = 0; j < 3; j++) { B(j % 2 ? '#b57a42' : '#c98a4f', -40, -12 + j * 8, 80, 7); B('#e0a868', -40, -12 + j * 8, 80, 1); } for (const a of [-34, -2, 30]) B('#7a4a22', a, -13, 4, 26); }
  else if (k === 'dach') { if ((o.r | 0) === 0) { B('#2a2f36', -22, 0, 44, 4); B('#2a2f36', -20, 3, 3, 5); B('#2a2f36', 17, 3, 3, 5); for (let i = 0; i < 4; i++) { wsDisc(F, x - 16 + i * 11, y - 2, 5, '#1a1d21'); wsDisc(F, x - 16 + i * 11, y - 2, 3, '#ffe066'); } } else if (o.r === 1) { B('#2a2f36', -16, 3, 3, 5); B('#2a2f36', 13, 3, 3, 5); B('#1f6fae', -25, -3, 50, 6); B('#5cc8f0', -23, -2, 46, 4); B('#ffd23f', -23, 0, 46, 1); B('#e53935', -20, -8, 4, 5); } else { B('#2a2f36', -20, 5, 40, 3); B('#5a3b1c', -16, -7, 20, 12); B('#c98a4f', -15, -6, 18, 10); B('#ffd23f', -11, -7, 2, 12); B('#ffd23f', -3, -7, 2, 12); B('#1f5a2a', 6, -4, 12, 9); B('#5cb64f', 7, -3, 10, 7); } }
}
function drawOwnSign(F, s, x, y) {                                        // Zeichen auf der Tür, 14 × 14: Stern, Flamme, Dino, Blitz
  const P = [['......##......', '.....####.....', '##############', '.############.', '...########...', '..####..####..', '.###......###.'], ['......#.......', '......##......', '...#..###.....', '...##.####....', '..#########...', '..####.####...', '..###...###...', '..###...###...', '...###.###....', '....#####.....'], ['.......######.', '......##.#####', '......########', '#....#####....', '##.#########..', '.#########.#..', '..######......', '...##.##......', '...##.###.....'], ['......####....', '.....####.....', '....########..', '......####....', '.....###......', '....##........', '...#..........']][s], C = ['#ffd23f', '#ff8a1a', '#5cd65a', '#ffe94a'][s];
  for (const [d, c] of [[1, '#1a1a1a'], [0, C]]) P.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') F(c, Math.round(x) + i - d, Math.round(y) + j - d + (s === 1 ? 1 : 2), 1 + 2 * d, 1 + 2 * d); }));
}
function drawOwnSide(F, x, by, k, s) {
  const P = s.paint ? OWN_COLS[s.x.c | 0] : OWN_RUST, B = (c, a, b, w, h) => F(c, Math.round(x + a), Math.round(by + b), w, h), has = p => s.have.includes(p), S = OWN_SPOT[k], arch = a => { for (let j = 0; j < 26; j++) { const q = Math.round(Math.sqrt(26 * 26 - j * j)); B(P.d, a - q, -19 - j, 2 * q + 1, 1); } for (let j = 0; j < 24; j++) { const q = Math.round(Math.sqrt(24 * 24 - j * j)); B(P.c, a - q, -19 - j, 2 * q + 1, 1); } for (let j = 0; j < 20; j++) { const q = Math.round(Math.sqrt(400 - j * j)); B('#1a1512', a - q, -19 - j, 2 * q + 1, 1); } };
  B('#2f2723', 12, -27, 176, 7); if (!has('rad')) for (const [a] of S.rad) { B('#3a2412', a - 14, -20, 28, 20); B('#a0673a', a - 13, -19, 26, 8); B('#8a5a2e', a - 13, -10, 26, 9); }
  if (k === 'oldtimer') {
    B(P.d, 10, -54, 32, 34); B(P.c, 12, -52, 30, 30); B(P.h, 12, -52, 28, 2); B(P.d, 36, -84, 84, 62); B(P.c, 38, -82, 80, 58); B(P.h, 40, -82, 76, 2); B(P.d, 34, -86, 90, 4); B('#1a1d21', 44, -74, 24, 22); B('#9fe3ff', 45, -73, 22, 20); B('#ffffff', 48, -71, 8, 2); B('#1a1512', 74, -74, 38, 48);
    B(P.d, 118, -58, 66, 38); B(P.c, 120, -56, 62, 34); B(P.h, 120, -56, 62, 2); if (s.paint) for (let i = 0; i < 6; i++) B(P.d, 130 + i * 7, -48, 3, 16); else B('#1a1512', 128, -52, 44, 26); B('#d5dce2', 182, -58, 5, 34); for (let j = 0; j < 7; j++) B('#7f8b99', 182, -55 + j * 5, 5, 1); B('#d5dce2', 188, -30, 8, 5); B('#5c6670', 184, -27, 6, 2);
    arch(40); arch(160); B(P.d, 64, -23, 72, 5); B(P.h, 64, -23, 72, 1);
  } else {
    B('#5c6670', 4, -30, 90, 4); B(P.d, 88, -82, 62, 60); B(P.c, 90, -80, 56, 56); B(P.h, 90, -80, 56, 2); B('#1a1512', 98, -74, 38, 48); for (let j = 0; j < 28; j++) B(P.d, 146, -82 + j, 2 + Math.round(j * .45), 1); B(P.d, 144, -56, 54, 36); B(P.c, 146, -54, 50, 32); B(P.h, 146, -54, 50, 2); if (s.paint) B(P.d, 150, -40, 40, 1); else B('#1a1512', 147, -50, 42, 24);
    arch(42); arch(160); B('#d5dce2', 192, -28, 10, 6); B('#7f8b99', 192, -23, 10, 1); B('#d5dce2', 0, -28, 6, 6);
  }
  if (!s.paint) for (const [a, b] of k === 'oldtimer' ? [[20, -46], [52, -44], [58, -78], [122, -50], [174, -34], [100, -80], [46, -34], [14, -32]] : [[92, -76], [140, -70], [150, -26], [192, -46], [92, -30], [138, -34]]) { B('#6e4425', a, b, 5, 3); B('#c07a3c', a + 1, b + 1, 2, 1); }
  for (const p of ['motor', 'sitz', 'scheibe', 'lade', 'tuer', 'lampe', 'dach', 'rad']) if (has(p) && !(p === 'motor' && s.paint)) for (const [a, b] of S[p]) drawOwnPart(F, p, x + a, by + b, P, { w: s.x.w, r: s.x.r, car: k, s: s.paint ? s.x.s : -1 });
}
