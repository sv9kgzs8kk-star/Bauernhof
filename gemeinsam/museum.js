/* =====================================================================
   MUSEUM in der alten Feuerwache (Michael 28.12./30.12.) – gemeinsam für die Stadt und die drei Umbau-Spiele
   torbogen/ (step 0 → 1), licht/ (1 → 2), mosaik/ (2 → 3 = fertig umgebaut). Spielstand save.museum { step, z }.
   Braucht bau.js (drawFireStation, DINOS) und polizei.js (greyCol).
   ===================================================================== */
Object.assign(WORDS, { mbogen: ['TORBOGEN', 'Torbogen'], mlicht: ['SCHATTEN', 'Schatten'], mmosaik: ['MOSAIK', 'Mosaik'],
  msonne: ['SONNE', 'Sonne'], mknochen: ['KNOCHEN', 'Knochen'], mfuss: ['FUSS', 'Fußspur'], mblatt: ['BLATT', 'Blatt'], mei: ['EI', 'Ei'], mzahn: ['ZAHN', 'Zahn'] });

// Sandstein: graue oder rote Farben der alten Wache in warme Steinfarben umrechnen (wie greyCol, nur bunt)
const sandCol = c => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16), l = Math.min(1, (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 215 + .16), m = (a, b) => Math.round(a + (b - a) * l); return `rgb(${m(74, 246)},${m(52, 228)},${m(34, 188)})`; };
const SAND = { d: '#8a6a40', m: '#d9b877', l: '#ecd29a', h: '#f8e8c0', k: '#4a3620' };

// Zeichen auf den Steinen (9 × 9): Unterschied immer über die Form, nie über die Farbe
const MUSEUM_SIGNS = {
  sonne:   ['....#....', '.#..#..#.', '...###...', '..#####..', '#########', '..#####..', '...###...', '.#..#..#.', '....#....'],
  knochen: ['.##...##.', '####.####', '.#######.', '...###...', '...###...', '...###...', '.#######.', '####.####', '.##...##.'],
  fuss:    ['#...#...#', '##..#..##', '##.###.##', '.#######.', '..#####..', '..#####..', '...###...', '...###...', '....#....'],
  blatt:   ['....#....', '...###...', '..##.##..', '.###.###.', '.##...##.', '.###.###.', '..##.##..', '...#.#...', '....#....'],
  ei:      ['...###...', '..#...#..', '.#.....#.', '.#.##..#.', '#..##...#', '#.....#.#', '#.#.....#', '.#.....#.', '..#####..'],
  zahn:    ['#########', '#########', '.#######.', '.#######.', '..#####..', '..#####..', '...###...', '...###...', '....#....'],
  kopf:    ['.######..', '########.', '##.######', '#########', '#########', '#.#.#####', '.#.#.####', '#######..', '.####....'],
};
function drawMuseumSign(F, key, cx, cy, u = 1, col = SAND.k) {
  MUSEUM_SIGNS[key].forEach((row, j) => { for (let i = 0; i < 9; i++) if (row[i] === '#') F(col, Math.round(cx - 4.5 * u) + i * u, Math.round(cy - 4.5 * u) + j * u, u, u); });
}

// Ganzes Skelett eines Dinos (Daten aus DINOS in bau.js), Pixelgröße u
function drawDino(F, dino, x, y, u, col, shade, flip) {
  const D = DINOS[dino], G2 = flip ? (c, a, b, w, h) => F(c, 2 * x + D.w * u - a - w, b, w, h) : F;
  for (const k in D.bones) drawBone(G2, k, x + D.at[k][0] * u, y + D.at[k][1] * u, u, col, shade, dino);
}

// Bilder des Mosaiks: '#' dunkler Stein, 'o' heller Stein mit Punkt, '.' bleibt leer (dieselben Bilder im Spiel und am fertigen Museum)
const MUSEUM_PICS = [
  ['#.#.#', '#.#.#', '#####', '.###.', '..#..'],
  ['..##..', '.#o##.', '####o#', '#o####', '###o##', '.####.'],
  ['..######.', '###o#####', '#########', 'o.o.o####', '.....####', '.o.o#####', '#######..'],
];
function drawMosaicTile(F, x, y, s, k) {                             // s = Kantenlänge
  if (k === '#') { F('#1d3f63', x, y, s, s); if (s > 4) { F('#2f6396', x + 1, y + 1, s - 2, s - 2); F('#4c86bd', x + 1, y + 1, s - 2, 1); } }
  else { F('#8a6200', x, y, s, s); if (s > 4) { F('#ffd95a', x + 1, y + 1, s - 2, s - 2); F('#fff0b0', x + 1, y + 1, s - 2, 1); const q = Math.max(2, s >> 2); F('#8a4a00', x + ((s - q) >> 1), y + ((s - q) >> 1), q, q); } else F('#ffd95a', x, y, s, s); }
}
function drawMosaicPic(F, i, x, y, s, bg) { const P = MUSEUM_PICS[i]; if (bg) F(bg, x - 1, y - 1, P[0].length * s + 2, P.length * s + 2); P.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') drawMosaicTile(F, x + c * s, y + r * s, s, ch); })); }

// Rundbogen von vorne: cx = Mitte, by = Boden, r = Innenradius, h = Höhe der Pfeiler, t = Dicke der Steine; o.glass = Glastür, o.lit = Licht an
function drawMuseumArch(F, cx, by, r, h, t, o = {}) {
  const sy = by - h, C = o.col || (c => c);
  for (let j = -(r + t); j < 0; j++) { const a = Math.sqrt(Math.max(0, (r + t) ** 2 - (j + .5) ** 2)), b = Math.abs(j + .5) < r ? Math.sqrt(r * r - (j + .5) ** 2) : 0, A = Math.round(a), Bi = Math.round(b);
    F(C(SAND.m), cx - A, sy + j, 2 * A, 1); if (Bi) F(o.lit ? '#ffdf8a' : '#22303c', cx - Bi, sy + j, 2 * Bi, 1); }
  F(C(SAND.m), cx - r - t, sy, 2 * (r + t), h); F(o.lit ? '#ffdf8a' : '#22303c', cx - r, sy, 2 * r, h);
  if (t >= 3) { F(C(SAND.h), cx - r - t, sy, t, 1); F(C(SAND.h), cx + r, sy, t, 1); F(C(SAND.d), cx - r - t, by - 1, t, 1); F(C(SAND.d), cx + r, by - 1, t, 1); for (let a = 1; a < 7; a++) { const q = Math.PI * a / 7; for (let d = r; d < r + t; d++) F(C(SAND.d), Math.round(cx - Math.cos(q) * d), Math.round(sy - Math.sin(q) * d), 1, 1); } }
  if (o.glass) { F('#9fd8f0', cx, sy - r + 1, 1, h + r - 1); F('#9fd8f0', cx - r, sy, 2 * r, 1); if (r > 8) { F('#f2d060', cx - 4, sy + h / 2, 2, 5); F('#f2d060', cx + 3, sy + h / 2, 2, 5); } }
}

const MUSEUM_FONT = { M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], U: ['#...#', '#...#', '#...#', '#...#', '.###.'], S: ['.####', '#....', '.###.', '....#', '####.'], E: ['#####', '#....', '####.', '#....', '#####'] };
function drawMuseumWord(F, cx, y, u, col) { let x = Math.round(cx - 17.5 * u); for (const ch of 'MUSEUM') { MUSEUM_FONT[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') F(col, x + i * u, y + j * u, u, u); }); x += 6 * u; } }

// Museum von vorne (212 × 124): links die alte Halle mit 3 Bögen und 3 Mosaiken, rechts das Haupthaus, dahinter der Schlauchturm mit Fahne. x = links, by = Boden
const MUSEUM_FRONT = { w: 212, h: 124 };
function drawMuseumFront(F, x, by, time = 0) {
  const wall = (a, b, w, h) => { F(SAND.d, a, b, w, h); F(SAND.m, a + 1, b + 1, w - 2, h - 1); for (let j = 6; j < h - 2; j += 8) { F('#cda968', a + 1, b + j, w - 2, 1); for (let i = (j >> 3) % 2 ? 6 : 14; i < w - 3; i += 16) F('#cda968', a + i, b + j - 6, 1, 6); } };
  wall(x + 184, by - 116, 18, 60); F(SAND.k, x + 182, by - 119, 22, 4); F('#7a5a34', x + 193, by - 124, 2, 6); const fl = Math.round(Math.sin(time / 260)); F('#2f6396', x + 195, by - 124 + fl, 9, 3); F('#4c86bd', x + 204, by - 123 - fl, 6, 3);
  wall(x, by - 84, 148, 84); wall(x + 148, by - 84, 64, 84); F(SAND.k, x - 3, by - 88, 218, 4); F(SAND.h, x - 2, by - 87, 216, 1);
  [26, 74, 122].forEach((a, i) => { for (let j = -20; j < 0; j++) { const q = Math.round(Math.sqrt(400 - (j + .5) ** 2)); F(SAND.k, x + a - q, by - 14 + j, 2 * q, 1); } F(SAND.k, x + a - 20, by - 14, 40, 14); drawMuseumArch(F, x + a, by, 14, 14, 5, { glass: true, lit: true }); const P = MUSEUM_PICS[i], s = i > 1 ? 4 : 5; F(SAND.h, x + a - 22, by - 80, 44, 36); F('#f3ead2', x + a - 21, by - 79, 42, 34); drawMosaicPic(F, i, x + a - Math.round(P[0].length * s / 2), by - 62 - Math.round(P.length * s / 2), s); });
  for (const [a, b] of [[156, 74], [188, 74], [156, 40], [188, 40]]) { F(SAND.k, x + a, by - b, 16, 20); F('#ffdf8a', x + a + 1, by - b + 1, 14, 18); F(SAND.k, x + a + 7, by - b + 1, 1, 18); F(SAND.k, x + a + 1, by - b + 9, 14, 1); }
  F(SAND.k, x + 174, by - 30, 12, 30); F('#7a4a22', x + 175, by - 29, 10, 29); F('#ffd23f', x + 182, by - 15, 2, 2);
}

// Kleines Bild fürs Bauschild (24 × 15): Giebel, Säulen, Dino-Kopf
function drawMuseumIcon(F, x, y) {
  for (let r = 0; r < 5; r++) F(r === 4 ? SAND.d : SAND.m, x + 10 - r * 2, y + r, 4 + r * 4, 1);
  F(SAND.k, x + 1, y + 13, 22, 2); for (const i of [2, 19]) { F(SAND.m, x + i, y + 5, 3, 8); F(SAND.h, x + i, y + 5, 1, 8); }
  F('#22303c', x + 6, y + 5, 12, 8); drawMuseumSign(F, 'kopf', x + 12, y + 9.5, 1, '#f3ead2'); 
}

// Platz P in der Stadt (48 × 48) nach dem Auszug der Feuerwehr. step 0 zeichnet weiter die graue Wache in baustelle/index.html
function drawMuseumSite(B, x, y, step) {
  const w = 48, h = 48, done = step >= 3, g = done ? sandCol : c => greyCol(c, .72, 48);
  if (done) { B('#b59a6a', x + 1, y + 1, w - 2, h - 2); B('#d9c69a', x + 2, y + 2, w - 4, h - 4); for (let j = 4; j < h - 3; j += 6) B('#c9b484', x + 2, y + j, w - 4, 1); }
  else { B(greyCol('#3f4347'), x + 1, y + 1, w - 2, h - 2); B(greyCol('#5d6267'), x + 2, y + 2, w - 4, h - 4); }
  const fg = drawFireStation((c, ...a) => B(g(c), ...a), x + 2, y + 12, w - 4, h - 20, { step: 5, annex: 2 }), G3 = fg.garage, by = y + h - 8, top = G3.y + G3.d;
  B(g('#c0392b'), G3.x, top, G3.w, by - top);
  for (let i = 0; i < 3; i++) drawMuseumArch(B, Math.round(G3.x + G3.w * (i + .5) / 3), by, 3, 2, 1, { lit: step >= 2 });
  if (!done) return;
  for (const a of [3, 14, 30, 41]) { B('#3f7f3a', x + a, by + 3, 4, 3); B('#62a856', x + a, by + 2, 3, 2); }                  // Blumenkübel vor dem Haus
  const F2 = (c, a, b, ww, hh) => B(c, a, b, ww, hh), sx = x + 1, sy = y + 3; B(SAND.k, sx, sy, 27, 9); B('#f8e8c0', sx + 1, sy + 1, 25, 7); drawMuseumMini(F2, sx + 2, sy + 2);   // Schild: MUSEUM
}
// MUSEUM ganz klein (23 × 5) fürs Schild in der Stadt
function drawMuseumMini(F, x, y) { const S3 = { M: ['#.#', '###', '#.#', '#.#', '#.#'], U: ['#.#', '#.#', '#.#', '#.#', '###'], S: ['###', '#..', '###', '..#', '###'], E: ['###', '#..', '##.', '#..', '###'] }; [...'MUSEUM'].forEach((ch, k) => S3[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '#') F(SAND.k, x + k * 4 + i, y + j, 1, 1); })); }

// Bild so groß, dass das Feld (wmin × hmin) ganz zu sehen ist, höchstens cap Bildschirmpixel je Pixel
function museumFit(wmin, hmin, cap = 7) {
  const iw = innerWidth, ih = innerHeight; let w, h; if (iw / ih >= wmin / hmin) { h = hmin; w = h * iw / ih; } else { w = wmin; h = w * ih / iw; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G); cvs.width = W; cvs.height = H; bg.width = W; bg.height = H; layout(false); ctx.imageSmoothingEnabled = false;
}
// Umbau-Schritt fertig: speichern, Gewinn-Fenster, zurück in die Stadt. Gibt den Timer zurück
function museumWin(step, stars, text) {
  Hof.finishMuseumStep(step, stars); hide('whud'); $('wingain').textContent = stars;
  const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(stars); applyIcons(row);
  show('gwin'); sfx.win(); confetti(); setTimeout(() => say(text), 1300); return setTimeout(() => goHof(''), 5500);
}

// Riesiger T-Rex-Ballon (Einsatz DINO-BALLON der Hauptwache; danach steht er am Museum). Aus runden Formen gerechnet, k = Größe (1 = 46 × 42 Pixel); Rückgabe { w, h, d: [Farbe, x, y, Breite] }
const DINO_BALLOONS = {}; function dinoBalloon(k = 1) {
  if (DINO_BALLOONS[k]) return DINO_BALLOONS[k]; const w = Math.round(46 * k), h = Math.round(42 * k), el = (x, y, a, b, rx, ry) => ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 <= 1, S = [[19, 22, 10, 11], [25, 14, 6.5, 8], [31, 8.5, 8.5, 6], [37, 10.5, 6.5, 4.2], [14, 33, 4.8, 6], [24, 33, 4.8, 6], [16, 38, 5.5, 2.6], [27, 38, 5.5, 2.6], [30, 21, 4.5, 1.7]];
  for (let i = 0; i <= 14; i++) S.push([12 - i * .78, 26 - i * .1 - i * i * .055, 6.5 - i * .37, 6.5 - i * .37]); const G = [];
  const spike = (x, y) => [[11, 13.5], [15.5, 9.5], [19.5, 5.5], [24.5, 2.5]].some(([a, b]) => el(x, y, a, b, 3, 3)), at = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return ''; const x = (i + .5) / k, y = (j + .5) / k - .5, a = x - 1; if (S.some(q => el(a, y, ...q))) return a > 33 && y > 11 && y < 12.6 && x < 43 ? (Math.floor(a / 1.6) % 2 ? '#ffffff' : '#7a1f2b') : el(a, y, 31, 6.5, 2.1, 2.3) ? (a > 31 && y > 5.6 ? '#1a1a1a' : '#ffffff') : el(a, y, 23.5, 24, 5.5, 8.5) ? (Math.floor(y / 2.5) % 2 ? '#d8f0a0' : '#c6e48a') : el(a, y, 15, 17, 2, 3.4) || el(a, y, 27.5, 5, 2.4, 1) ? '#c9f7b0' : el(a, y, 17, 25, 9.5, 8.5) || y < 13 ? '#5cc24a' : '#48a83a'; return spike(a, y) ? '#ffb52e' : ''; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = at(i, j) || (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) ? '#1f4f1a' : ''); if (!c) continue; const l = G[G.length - 1]; if (l && l[0] === c && l[2] === j && l[1] + l[3] === i) l[3]++; else G.push([c, i, j, 1]); }
  return DINO_BALLOONS[k] = { w, h, d: G }; }
const drawDinoBalloon = (F, x, y, k = 1, u = 1) => { for (const [c, a, b, w] of dinoBalloon(k).d) F(c, x + a * u, y + b * u, w * u, u); };
