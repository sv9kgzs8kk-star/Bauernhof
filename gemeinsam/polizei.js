/* =====================================================================
   POLIZEIWACHE gemeinsam (Michael 22.12., Plan polizeiwache-plan.md)
   POLICE_PLAN ist der EINZIGE Grundriss: Abstecken, alle weiteren Bauschritte, die Stadt und später der Innenraum lesen ihn,
   damit außen und innen zusammenpassen. Einheit = Kästchen, vorne = unten. L-Form: vorne links ist Platz für den Parkplatz (keine Garage).
   Raumaufteilung wie in der Rettungswache (hinten Räume, Flur, vorne Räume), statt der Halle hinten links die Zelle.
   ===================================================================== */
const POLICE_PLAN = {
  W: 9, H: 5,
  corners: [[0, 0], [9, 0], [9, 5], [3, 5], [3, 3], [0, 3]],            // Ecken des Gebäudes im Uhrzeigersinn, 0 = hinten links
  park: { x: 0, y: 3, w: 3, h: 2 },                                    // Parkplatz fürs Polizeiauto neben dem Gebäude
  rooms: [
    { key: 'cell', x: 0, y: 0, w: 3, h: 2 }, { key: 'control', x: 3, y: 0, w: 2, h: 2 }, { key: 'kitchen', x: 5, y: 0, w: 2, h: 2 }, { key: 'bedroom', x: 7, y: 0, w: 2, h: 2 },
    { key: 'hallway', x: 0, y: 2, w: 9, h: 1 },
    { key: 'lounge', x: 3, y: 3, w: 3, h: 2 }, { key: 'entrance', x: 6, y: 3, w: 1, h: 2 }, { key: 'bath', x: 7, y: 3, w: 2, h: 2 }
  ],
  // Außenwände im Uhrzeigersinn (wie corners): x, y = Anfang (links bzw. oben), n = Länge, side = Seite, zu der die Wand schaut; open = Öffnungen (at = Kästchen ab Anfang)
  walls: [
    { key: 'N', side: 'N', x: 0, y: 0, n: 9, open: [{ k: 'win', at: 3.5 }, { k: 'win', at: 5.5 }, { k: 'win', at: 7.5 }] },   // hinten: Leitstelle, Küche, Schlafraum
    { key: 'E', side: 'E', x: 9, y: 0, n: 5, open: [{ k: 'win', at: .5 }, { k: 'win', at: 3.5 }] },                            // rechts: Schlafraum, Bad
    { key: 'S', side: 'S', x: 3, y: 5, n: 6, open: [{ k: 'win', at: 1 }, { k: 'door', at: 3 }, { k: 'win', at: 4.5 }] },        // vorne: Ruheraum, Haustür, Bad
    { key: 'R', side: 'W', x: 3, y: 3, n: 2, open: [{ k: 'win', at: .5 }] },                                                   // Ruheraum zum Parkplatz
    { key: 'K', side: 'S', x: 0, y: 3, n: 3, open: [{ k: 'door', at: 1 }] },                                                   // Seitentür zum Parkplatz
    { key: 'W', side: 'W', x: 0, y: 0, n: 3, open: [{ k: 'bars', at: .5 }] }                                                   // Gitterfenster der Zelle
  ],
  mast: { x: 6.5, y: 2.5 },                                             // Funkmast auf dem großen Dach
  roof: [{ x: 3, y: 0, w: 6, h: 5 }, { x: 0, y: 0, w: 3, h: 3 }],      // Dach in 2 Teilen
  doors: [{ key: 'front', x: 6, y: 5, w: 1 }, { key: 'parking', x: 1, y: 3, w: 1 }]   // Haustür vorne; Seitentür vom Flur direkt zum Parkplatz
};
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { police: ['POLIZEIWACHE', 'Polizeiwache'], policecar: ['POLIZEIAUTO', 'Polizeiauto'], stakeout: ['ABSTECKEN', 'Abstecken'], peg: ['PFLOCK', 'Pflock'], piles: ['PFÄHLE', 'Pfähle'], walls: ['WÄNDE', 'Wände'], policeroof: ['DACH', 'Dach'], cell: ['ZELLE', 'Zelle'], mast: ['FUNKMAST', 'Funkmast'], mastpart: ['MAST', 'Mast'], ropes: ['SEILE', 'Seile'], radio: ['FUNK', 'Funk'], sign: ['SCHILD', 'Schild'], bluelight: ['BLAULICHT', 'Blaulicht'], parklot: ['PARKPLATZ', 'Parkplatz'], opening: ['ERÖFFNUNG', 'Eröffnung'] });

// Kleines Polizeiauto von der Seite (Bauschild): silber mit blauem Streifen, Blaulicht; Fläche 22 × 12 ab (x, y)
function drawPoliceIcon(F, x, y) {
  F('rgba(0,0,0,.25)', x + 1, y + 11, 21, 2);
  F('#1e88e5', x + 9, y + 1, 4, 2); F('#90caf9', x + 9, y + 1, 2, 1);                             // Blaulicht
  F('#aeb4ba', x + 5, y + 3, 12, 4); F('#9fe3ff', x + 6, y + 4, 4, 3); F('#9fe3ff', x + 11, y + 4, 5, 3);   // Dach, Fenster
  F('#c9ced3', x, y + 6, 22, 5); F('#eef1f3', x + 1, y + 6, 20, 1);                                // Karosserie
  F('#1e5fd0', x, y + 7, 22, 2); F('#ffd23f', x + 21, y + 7, 1, 2); F('#e53935', x, y + 7, 1, 2);  // blauer Streifen, Lichter
  F('#222', x + 3, y + 9, 4, 4); F('#222', x + 15, y + 9, 4, 4); F('#888', x + 4, y + 10, 2, 2); F('#888', x + 16, y + 10, 2, 2);
}
// Holzpflock mit roter Spitze oben; (x, y) = Stelle, an der er im Boden steckt; up = noch nicht eingeschlagen (Pixel)
function drawPeg(F, x, y, up = 0) {
  F('rgba(0,0,0,.3)', x - 1, y, 5, 1);
  const h = 7 + up; F('#5a3b1c', x - 2, y - h, 4, h); F('#b07b45', x - 1, y - h, 2, h); F('#8e1f1f', x - 2, y - h - 2, 4, 3); F('#e53935', x - 1, y - h - 2, 2, 3);
}
// Schild mit weißem P auf Blau (Parkplatz), 11 × 11 ab (x, y)
function drawParkP(F, x, y) {
  F('#ffffff', x, y, 11, 11); F('#1e5fd0', x + 1, y + 1, 9, 9);
  F('#ffffff', x + 3, y + 2, 2, 7); F('#ffffff', x + 5, y + 2, 2, 1); F('#ffffff', x + 7, y + 3, 1, 2); F('#ffffff', x + 5, y + 5, 2, 1);
}
// Wand von vorne: links oben (x, y), Kästchen u Pixel breit, h hoch; weiß-grau mit blauem Streifen, Fugen je Kästchen (zum Zählen)
function paintPoliceWall(F, w, x, y, u, h) {
  const L = w.n * u, r = Math.round, big = u >= 10;
  F('#7f8b99', x, y, L, h); F('#e8edf2', x, y + 1, L, h - 2); F('#2a63c4', x, y + r(h * .68), L, Math.max(1, r(h * .16)));
  for (let i = 1; i < w.n; i++) F('#aab4c0', x + i * u, y + 1, 1, h - 2);
  F('#7f8b99', x, y, 1, h); F('#7f8b99', x + L - 1, y, 1, h);
  for (const o of w.open) {
    const ox = x + r(o.at * u);
    if (o.k === 'door') { F('#3a2a18', ox + 1, y + r(h * .22), u - 1, h - r(h * .22)); F('#8a5a2e', ox + 2, y + r(h * .22) + 1, u - 3, h - r(h * .22) - 1); if (big) F('#ffd23f', ox + u - 4, y + r(h * .62), 1, 2); }
    else { const wy = y + r(h * .2), wh = Math.max(3, r(h * .4)); F('#2b3a4a', ox, wy, u, wh + 1); F(o.k === 'bars' ? '#141a20' : '#7cc8f5', ox + 1, wy + 1, u - 2, wh - 1);
      if (o.k === 'bars') for (let i = 1; i < u - 1; i += big ? 3 : 2) F('#dfe5ea', ox + i, wy + 1, 1, wh - 1); else if (big) { F('#e8f7ff', ox + 2, wy + 2, 2, 2); F('#2b3a4a', ox + r(u / 2), wy + 1, 1, wh - 1); } }
  }
}
// Stehende Wand, schräg von oben gesehen: (x0, y0) = linke obere Ecke des Grundrisses, h = Höhe auf dem Bildschirm (die Wand ragt nach oben)
function drawPoliceWall(F, w, x0, y0, u, h) {
  const x = x0 + w.x * u, y = y0 + w.y * u, t = Math.max(2, Math.round(u / 4));
  if (w.side === 'N' || w.side === 'S') { paintPoliceWall(F, w, x, y - h, u, h); F('#c3ccd6', x, y - h - 1, w.n * u, 2); return; }
  const X = w.side === 'E' ? x - t : x, L = w.n * u; F('#7f8b99', X, y - h - 1, t, L + h + 1); F('#c3ccd6', X, y - h - 1, t, L); F('#d5dce3', X, y + L - h, t - 1, h);
}
const POLICE_ORDER = ['N', 'W', 'E', 'K', 'R', 'S'];                  // hinten nach vorne zeichnen
// Dachteil auf den Wänden (r aus POLICE_PLAN.roof)
function drawPoliceRoof(F, r, x0, y0, u, h) {
  const x = Math.round(x0 + r.x * u), y = Math.round(y0 + r.y * u - h), w = r.w * u, d = r.h * u;
  F('#1f4f9f', x, y - 1, w, d + 1); F('#8b949d', x + 1, y, w - 2, d - 2); F('#a3acb5', x + 1, y, w - 2, 1);
  if (u >= 10) { for (let i = u; i < w; i += u) F('#7c858e', x + i, y + 1, 1, d - 4); F('#5c6166', x + w - 16, y + 8, 9, 7); F('#c3ccd6', x + w - 15, y + 9, 7, 4); }
}
// Ganze Wache von außen (Stadt)
function drawPoliceHouse(F, x0, y0, u, h) {
  F('rgba(0,0,0,.25)', x0 + 3 * u + 2, y0 + 5 * u, 6 * u, 2);
  for (const k of POLICE_ORDER) drawPoliceWall(F, POLICE_PLAN.walls.find(w => w.key === k), x0, y0, u, h);
  for (const r of POLICE_PLAN.roof) drawPoliceRoof(F, r, x0, y0, u, h);
}
// Funkmast von der Seite: 4 Teile, unten breit; Teil i steht mit der Unterkante auf y, Mitte cx; oben ist es so breit wie Teil i + 1 unten
const MAST_W = [24, 18, 12, 6, 2], MAST_H = 15;
function drawMastPart(F, i, cx, y) {
  const a = MAST_W[i], b = MAST_W[i + 1], top = y - MAST_H, col = i % 2 ? '#eef1f3' : '#d63a2f', at = q => (a + (b - a) * q / MAST_H) / 2;   // q = Höhe über y
  for (let q = 0; q < MAST_H; q++) {
    const h = Math.round(at(q)), yy = y - 1 - q;
    F('#1a1a1a', cx - h - 1, yy, 2 * h + 2, 1); F(col, cx - h, yy, 2 * h, 1);
    if (h > 3) { F('#4a5560', cx - h + 2, yy, 2 * h - 4, 1); const t = q % 7 / 6, d = Math.round((h - 2) * (2 * t - 1)); F(col, cx + d - 1, yy, 2, 1); F(col, cx - d - 1, yy, 2, 1); }
  }
  F('#1f262c', cx - a / 2 - 2, y - 2, a + 4, 2); if (i < 3) F('#1f262c', cx - b / 2 - 2, top, b + 4, 1);   // Flansche dunkel: im Grau des Dachs sahen sie wie Luft aus (Michael 23.12.)
  if (a > 8) for (const q of [-1, 1]) F('#c3ccd6', cx + q * (a / 2 - 1) - 1, y - 2, 2, 1);
  if (i === 3) { F('#1a1a1a', cx - 1, top - 12, 2, 12); F('#8b949d', cx - 4, top - 8, 8, 1); F('#8b949d', cx - 3, top - 5, 6, 1); F('#ff4b3a', cx - 2, top - 14, 4, 3); }
}
// Kleiner Mast für die Stadt, Fuß bei (x, y)
function drawPoliceMast(F, x, y) {
  F('rgba(0,0,0,.25)', x - 2, y, 9, 2);
  for (const d of [-7, 7]) for (let i = 0; i <= 14; i++) F('#5c6166', x + Math.round(d * i / 14), y - 14 + i, 1, 1);
  for (let q = 0; q < 18; q++) { const h = q < 6 ? 2 : q < 12 ? 1 : 0; F(Math.floor(q / 4) % 2 ? '#eef1f3' : '#d63a2f', x - h, y - q, 2 * h + 1, 1); }
  F('#1a1a1a', x, y - 22, 1, 5); F('#ff4b3a', x - 1, y - 23, 3, 2);
}
// Schriftzug POLIZEI: Buchstaben 5 × 7 Punkte, Mitte (cx, cy), u Pixel je Punkt, rot = Vierteldrehungen, col mit Rand edge
const POLICE_GLYPH = { P: ['1111.', '1...1', '1...1', '1111.', '1....', '1....', '1....'], O: ['.111.', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'], L: ['1....', '1....', '1....', '1....', '1....', '1....', '11111'],
  I: ['.111.', '..1..', '..1..', '..1..', '..1..', '..1..', '.111.'], Z: ['11111', '....1', '...1.', '..1..', '.1...', '1....', '11111'], E: ['11111', '1....', '1....', '1111.', '1....', '1....', '11111'] };
function drawSignLetter(F, ch, cx, cy, u, rot, col, edge) {
  const cells = []; POLICE_GLYPH[ch].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '1') return; let a = i - 2, b = j - 3; for (let k = 0; k < (rot & 3); k++) [a, b] = [-b, a]; cells.push([Math.round(cx + (a - .5) * u), Math.round(cy + (b - .5) * u)]); }));
  if (edge) for (const [x, y] of cells) F(edge, x - 1, y - 1, u + 2, u + 2); for (const [x, y] of cells) F(col, x, y, u, u);
}
// Kleiner Schriftzug für die Stadt (3 × 5 Punkte je Buchstabe, 27 × 5 ab (x, y))
function drawPoliceWord(F, x, y, col) { const Q = { P: [7, 5, 7, 4, 4], O: [7, 5, 5, 5, 7], L: [4, 4, 4, 4, 7], I: [2, 2, 2, 2, 2], Z: [7, 1, 2, 4, 7], E: [7, 4, 6, 4, 7] }; [...'POLIZEI'].forEach((c, i) => Q[c].forEach((b, j) => { for (let k = 0; k < 3; k++) if (b >> (2 - k) & 1) F(col, x + i * 4 + k, y + j, 1, 1); })); }
// Blaulicht mit Sockel, Unterkante y, Mitte x; on = 0 aus, 1/2 = blinkt
function drawBlueLamp(F, x, y, on) {
  F('#1a1a1a', x - 6, y - 3, 12, 3); F('#8b949d', x - 5, y - 3, 10, 1); F('#12295e', x - 5, y - 10, 10, 7); F('#12295e', x - 4, y - 11, 8, 1);
  F(on === 2 ? '#e8f7ff' : on ? '#4aa8ff' : '#1e5fd0', x - 4, y - 10, 8, 7); F(on ? '#ffffff' : '#6aa0f0', x - 3, y - 9, 2, 4);
}
// Polizeiauto von oben, 32 Drehungen (Bild 0 = Front rechts), erst beim ersten Zeichnen erzeugt
let policeCarFrames = null;
function POLICE_CAR() {
  return policeCarFrames || (policeCarFrames = rotateSprite(sprite(28, R => {
    for (const x of [5, 19]) { R('#1a1a1a', x, 6, 5, 2); R('#1a1a1a', x, 20, 5, 2); }
    R('#7f8b99', 1, 7, 26, 14); R('#e8edf2', 2, 8, 24, 12); R('#1e5fd0', 2, 8, 24, 2); R('#1e5fd0', 2, 18, 24, 2);   // silber, blaue Streifen an den Seiten
    R('#2b3a4a', 6, 10, 14, 8); R('#7cc8f5', 17, 10, 3, 8); R('#7cc8f5', 6, 10, 2, 8); R('#f4f7fa', 9, 10, 7, 8);     // Scheiben, Dach
    R('#1e88e5', 12, 10, 2, 8); R('#90caf9', 12, 10, 2, 2); R('#90caf9', 12, 16, 2, 2);                               // Blaulicht-Balken
    R('#ffd23f', 26, 9, 1, 3); R('#ffd23f', 26, 16, 1, 3); R('#e53935', 1, 9, 1, 3); R('#e53935', 1, 16, 1, 3);
  })));
}
if (typeof module !== 'undefined') module.exports = { POLICE_PLAN };
// Platz der Polizeiwache (48 × 48) ab (x, y) mit st geschafften Schritten: Stadt (Zufahrt links) und Bauwagen-Buch (top = Zufahrt oben links).
// ctx2 = Zeichenfläche für das gedrehte Polizeiauto
// leer = Polizei ist in die Hauptwache gezogen (Michael 28.12.): alles grau, ohne Schriftzug, Blaulicht, Mast und Auto, Bretter vor der Tür, Unkraut
const greyCol = (c, k = .62, o = 26) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16), l = Math.round((.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) * k + o); return `rgb(${l},${l},${l + 3})`; };
function drawPoliceSite(B, x, y, st, ctx2, top = false, leer = false) {
  if (leer) { const b0 = B; B = (c, ...a) => b0(greyCol(c), ...a); }
  const w = 48, h = 48, u = 5, P = POLICE_PLAN, px = x + 2, py = y + 15, fin = st >= POLICE_STEPS;
  B(st ? '#a08060' : '#8fbf5f', x+1, y+1, w-2, h-2); for (let i = 0; i < 30; i++) B(st ? (i % 2 ? '#8a6a4c' : '#b8987a') : (i % 2 ? '#7fae52' : '#a2cf74'), x+3+((i*13)%(w-8)), y+3+((i*7)%(h-8)), 2, 2);
  if (fin) { B('#a8a29a', x+1, y+1, w-2, h-2); for (let i = 0; i < 30; i++) B(i % 2 ? '#9a948b' : '#b8b2a9', x+3+((i*13)%(w-8)), y+3+((i*7)%(h-8)), 2, 2); }   // fertig: Pflaster, kein Bauzaun, kein Schild
  else {
    for (let i = 0; i < w; i += 9) { if (!(top && i >= 3 && i < 20)) B('#d35400', x+i, y, 2, 6); B('#d35400', x+i, y+h-6, 2, 6); }   // Bauzaun, offen zur Straße
    if (top) { B('#ffffff', x, y+2, 3, 2); B('#ffffff', x+21, y+2, w-21, 2); B('#ffffff', x, y+2, 2, h-4); B('#8f8a82', x+4, y-3, 16, 8); B('#c4beb6', x+5, y-3, 14, 7); } else B('#ffffff', x, y+2, w, 2);
    B('#ffffff', x, y+h-4, w, 2); B('#ffffff', x+w-2, y+2, 2, h-4);
  }
  if (st >= 1) {
    const pk = P.park; B('#b9b2a6', px + pk.x*u, py + pk.y*u + 1, pk.w*u - 1, pk.h*u - 1); drawParkP(B, px + pk.x*u + 2, py + pk.y*u);
    if (st >= 2) for (const r of P.rooms) { B('#a8aeb4', px + r.x*u, py + r.y*u, r.w*u, r.h*u); }   // Bodenplatte auf den Pfählen
    const c = P.corners.map(([a, b]) => [px + a*u - (a === P.W ? 1 : 0), py + b*u]);
    c.forEach((a, i) => { const b = c[(i + 1) % c.length]; B(st >= 2 ? '#7d838a' : '#ffffff', Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]) + 1, Math.abs(a[1] - b[1]) + 1); });
    if (st < 2) for (const [a, b] of c) { B('#5a3b1c', a - 1, b - 3, 3, 4); B('#e53935', a - 1, b - 4, 3, 2); }
  }
  if (st >= 3) drawPoliceHouse(B, px, py, u, 7);             // Wände und Dach
  if (st >= 4 && !leer) drawPoliceMast(B, Math.round(px + P.mast.x*u), Math.round(py + P.mast.y*u) - 3);
  if (leer) {
    B('#8d9196', x, py + 3*u + 1, 3*u + 2, 2*u + 4); const br = (a, b, w) => { B('rgb(74,56,40)', a, b + 1, w, 2); B('rgb(134,104,74)', a, b, w, 2); };
    for (const o of P.walls.filter(q => q.side === 'S').flatMap(q => q.open.map(o => ({ a: q.x + o.at, y: q.y })))) { br(px + o.a * u - 1, py + o.y * u - 5, u + 2); br(px + o.a * u - 1, py + o.y * u - 2, u + 2); }   // Bretter vor Tür und Fenstern
    for (const [a, b] of [[4, 34], [12, 41], [21, 43], [30, 42], [41, 43], [44, 30], [9, 30]]) { B('rgb(74,122,62)', x + a, y + b, 1, 3); B('rgb(98,150,80)', x + a + 1, y + b - 1, 1, 4); B('rgb(74,122,62)', x + a + 2, y + b + 1, 1, 2); }   // Unkraut
  } else if (fin) {                                          // Schriftzug an der Dachkante, Blaulicht, Parkplatz mit Strichen und Polizeiauto
    const wx = px + 3*u, wy = py + 5*u - 15; B('#12295e', wx, wy, 30, 9); B('#1f4fa3', wx+1, wy+1, 28, 7); drawPoliceWord(B, wx+1, wy+2, '#ffffff');
    B('#1e88e5', px+2, py-5, 3, 3); B('#90caf9', px+2, py-5, 1, 1);
    B('#8d9196', x, py + 3*u + 1, 3*u + 2, 2*u + 4); B('#ffffff', px+1, py + 3*u + 2, 13, 1); B('#ffffff', px+1, py + 5*u + 3, 13, 1); ctx2.drawImage(POLICE_CAR().frames[0], 3, 3, 28, 28, px - 1, py + 3*u + 1, 14, 14);
  }
}
