/* =====================================================================
   AUTOWERKSTATT in der alten Rettungswache (Michael 28.12./30.12., Plan autowerkstatt-plan.md) – gemeinsam für die Stadt und die vier Umbau-Spiele
   neuplan/ (step 0 → 1), durchbruch/ (1 → 2), zahnraeder/ (2 → 3), magnet/ (3 → 4 = fertig umgebaut). Spielstand save.workshop { step, z }.
   WORKSHOP_PLAN ist der EINZIGE Grundriss: Umbau-Spiele, Stadt und später der Innenraum lesen ihn. Er richtet sich nach der Vorderwand (rmauer/logik.js).
   x in Steinen der Vorderwand (0–12), y in Zehnteln der Tiefe (0 = hinten, 10 = vorne). Türen nur als Mitte, Breite im Innenraum immer 28 Pixel.
   ===================================================================== */
const WORKSHOP_PLAN = {
  W: 12, H: 10, door: 10, gates: [[1, 3], [5, 7]],                     // Haustür (Stein), Rolltore (Steine von–bis); das zweite Tor ist neu
  // Wände: d 'v' senkrecht / 'h' waagrecht, n = Länge, weg = kommt beim Umbau weg, hang = diese Wände hängen an ihr und müssen vorher weg, to = dorthin faltet sie sich zusammen
  walls: [
    { k: 'a', x: 6, y: 0, n: 4, d: 'v', weg: 1, hang: [], to: 'min' }, { k: 'b', x: 4, y: 4, n: 4, d: 'h', weg: 1, doors: [5, 7], hang: ['a'], to: 'max' },
    { k: 'c', x: 4, y: 0, n: 4, d: 'v', weg: 1, hang: ['b'], to: 'min' }, { k: 'd', x: 4, y: 6, n: 4, d: 'h', weg: 1, doors: [6], hang: [], to: 'max' },
    { k: 'e', x: 4, y: 6, n: 4, d: 'v', weg: 1, hang: ['d'], to: 'max' }, { k: 'f', x: 8, y: 4, n: 4, d: 'h', weg: 1, doors: [10], hang: [], to: 'max' },
    { k: 'g', x: 8, y: 0, n: 4, d: 'v' }, { k: 'h', x: 8, y: 6, n: 4, d: 'v' }, { k: 'i', x: 8, y: 6, n: 2, d: 'h', doors: [9] }, { k: 'j', x: 10, y: 6, n: 4, d: 'v' }],
  alt: [{ key: 'hall', x: 0, y: 0, w: 4, h: 10 }, { key: 'bedroom', x: 4, y: 0, w: 2, h: 4 }, { key: 'control', x: 6, y: 0, w: 2, h: 4 }, { key: 'kitchen', x: 8, y: 0, w: 4, h: 4 },
    { key: 'hallway', x: 4, y: 4, w: 8, h: 2 }, { key: 'lounge', x: 4, y: 6, w: 4, h: 4 }, { key: 'bath', x: 8, y: 6, w: 2, h: 4 }, { key: 'entrance', x: 10, y: 6, w: 2, h: 4 }],
  rooms: [{ key: 'hall', x: 0, y: 0, w: 8, h: 10 }, { key: 'break', x: 8, y: 0, w: 4, h: 6 }, { key: 'bath', x: 8, y: 6, w: 2, h: 4 }, { key: 'entrance', x: 10, y: 6, w: 2, h: 4 }],
  bays: [{ x: 2.5, key: 'lift' }, { x: 6.5, key: 'tyre' }], post: { x: 4, y: 5 },     // zwei Arbeitsplätze (Mitte hinter dem Tor), Stütze in der Halle
  shelf: { x: 4.6, w: 3.2 }, bench: { x: .4, w: 3.2 },                 // Reifenregal und Werkbank an der Rückwand der Halle
  machine: { x: 5, y: 7.4 },                                           // Reifenmaschine links neben Platz 2 (Mitte)
  // Öffnung in der Vorderwand (r = Reihe von unten 0–3, c = Stein): 'gate', 'door', 'win' oder null; neu = nach dem Umbau
  hole(r, c, neu) {
    if (r <= 2 && ((c >= 1 && c <= 3) || (neu && c >= 5 && c <= 7))) return 'gate';
    if (c === 10 && r <= 1) return 'door';
    if ((c === 9 || c === 11) && r === 1) return 'win';
    return (c === 5 || c === 7) && (r === 1 || r === 2) ? 'win' : null;
  }
};
if (typeof module !== 'undefined') module.exports = { WORKSHOP_PLAN };
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { workshop: ['AUTOWERKSTATT', 'Autowerkstatt'], wplan: ['NEUER PLAN', 'Neuer Plan'], wstuetze: ['STÜTZEN', 'Stützen'], wzahn: ['ZAHNRAD', 'Zahnrad'], wmagnet: ['MAGNET', 'Magnet'] });

// Blasse Farben des verlassenen Hauses: k = 0 bunt, 1 ganz grau
const wsPale = (c, k = .55) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, l = (.3 * r + .59 * g + .11 * b) * .8 + 20, m = v => Math.round(v + (l - v) * k); return `rgb(${m(r)},${m(g)},${m(b)})`; };

// Reifen von der Seite, s = Durchmesser
function drawTyre(F, x, y, s = 9) { const q = Math.max(1, Math.round(s / 5)); F('#15181b', x + q, y, s - 2 * q, s); F('#15181b', x, y + q, s, s - 2 * q); F('#3a4046', x + q, y + q, s - 2 * q, 1); const r = Math.round(s * .3); F('#c3c9cf', x + r, y + r, s - 2 * r, s - 2 * r); F('#6b7178', x + (s >> 1), y + (s >> 1), 1, 1); }
// Auto und Reifen, Fläche 22 × 12 ab (x, y) (Bauschild)
function drawWorkshopIcon(F, x, y) {
  F('#1c4f9e', x + 3, y + 2, 7, 4); F('#9fe3ff', x + 4, y + 3, 5, 2); F('#2a6fdb', x, y + 5, 14, 4); F('#7fb0f5', x, y + 5, 14, 1); F('#ffe066', x + 13, y + 6, 1, 1);
  F('#1a1a1a', x + 2, y + 8, 3, 3); F('#1a1a1a', x + 9, y + 8, 3, 3); drawTyre(F, x + 15, y + 3, 8);
}
// Auto von oben, Front unten; Grundmaß 10 × 18, k = Vergrößerung
function drawWorkshopCar(F0, x, y, k, col, dark) {
  const F = (c, a, b, w, h) => F0(c, x + a * k, y + b * k, w * k, h * k);
  F('rgba(0,0,0,.25)', 1, 1, 10, 18); for (const [a, b] of [[-1, 3], [10, 3], [-1, 12], [10, 12]]) F('#1a1a1a', a, b, 1, 3);
  F(dark, 0, 0, 10, 18); F(col, 1, 1, 8, 16); F(dark, 1, 6, 8, 6); F(col, 2, 6, 6, 6); F('#9fe3ff', 2, 12, 6, 2); F('#9fe3ff', 2, 4, 6, 1); F('#ffe066', 1, 17, 2, 1); F('#ffe066', 7, 17, 2, 1); F('#ff6a5a', 1, 0, 2, 1); F('#ff6a5a', 7, 0, 2, 1);
}

// Eigenes Auto (im Innenraum aus geschenkten Teilen gebaut) von oben, a = { k: oldtimer|pickup|rennwagen|monster|dino, w: Räder, r: Dach, c: Farbe, s: Zeichen }; Grundmaß 10 × 18, Front unten
const OWN_COLS = [{ c: '#d8432f', d: '#8e1f1f', h: '#ff8a78', n: 'Rot' }, { c: '#2a6fdb', d: '#173f80', h: '#7fb0f5', n: 'Blau' }, { c: '#3f9a4a', d: '#1f5a2a', h: '#8fd68f', n: 'Grün' }, { c: '#ffcf2e', d: '#a87a00', h: '#fff0a0', n: 'Gelb' }, { c: '#9b6bd6', d: '#5a3490', h: '#cdb0f2', n: 'Lila' }, { c: '#f4f7fa', d: '#8a95a0', h: '#ffffff', n: 'Weiß' }];
function drawOwnTop(F0, x, y, k, a, col) {
  const P = col || OWN_COLS[a.c | 0] || OWN_COLS[0], F = (c, p, q, w, h) => F0(c, Math.round(x + p * k), Math.round(y + q * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), hub = ['#c3ccd6', '#f4f1e6', '#ffd23f'][a.w | 0];
  F('rgba(0,0,0,.25)', 1, 1, 10, 18); for (const q of [2.4, 12.6]) for (const p of [-1, 10]) { F('#1a1a1a', p, q, 1, 3.4); F(hub, p, q + 1.2, 1, 1); }
  if (a.k === 'rennwagen') { F('#2a2f36', -1, 3.6, 12, .8); F('#2a2f36', -1, 13.8, 12, .8); F(P.d, 2, 1, 6, 11); F(P.c, 2.6, 1.4, 4.8, 10.2); F(P.d, 3.4, 11, 3.2, 6.6); F(P.c, 4, 11, 2, 6.4); F('#1a1d21', 3.4, 7, 3.2, 3.4); F('#ffd23f', 4.2, 7.8, 1.6, 1.6); F(P.h, 4.7, 2, .6, 4); F('#1a1d21', 0, 16.6, 10, 1.4); F(P.c, .4, 16.9, 9.2, .7); F('#1a1d21', .4, 0, 9.2, 1.8); F(P.c, .8, .4, 8.4, .9); }
  else if (a.k === 'monster') { for (const q of [1, 12]) for (const p of [-2, 9]) { F('#1a1a1a', p, q, 3, 5.4); F(hub, p + 1, q + 1.8, 1, 1.6); } F(P.d, 1, .6, 8, 17); F('#5c6670', 1.8, 1.4, 6.4, 5); F(P.c, 1.6, 7, 6.8, 10); F('#9fe3ff', 2, 11.6, 6, 1.4); F(P.h, 2, 7.6, 6, .5); F('#ffd23f', 4, 14, 2, 2.4); F('#c3ccd6', 1.4, 6, 1.2, 1.2); F('#ffe066', 1.4, 17, 1.8, .8); F('#ffe066', 6.8, 17, 1.8, .8); if ((a.r | 0) === 0) { F('#fff3d0', -.6, 9, 3, .9); F('#fff3d0', 7.6, 9, 3, .9); } else if (a.r === 1) { F('#1a1d21', 2.2, 8.6, 2.4, 1.8); F('#1a1d21', 5.4, 8.6, 2.4, 1.8); } else { F('#ffffff', 2.8, 8.4, 4.4, 2.2); F('#1a1a1a', 2.8, 8.4, 1.1, 1.1); F('#1a1a1a', 5, 8.4, 1.1, 1.1); F('#1a1a1a', 3.9, 9.5, 1.1, 1.1); F('#1a1a1a', 6.1, 9.5, 1.1, 1.1); } }
  else if (a.k === 'dino') { F(P.d, 3.8, -1, 2.4, 4); F(P.c, 4.3, -.6, 1.4, 4); F(P.d, .6, 2.4, 8.8, 10); F(P.c, 1.2, 3, 7.6, 8.8); F(P.d, 2.4, 11.6, 5.2, 6.8); F(P.c, 3, 12, 4, 5.8); for (const p of [2, 6.6]) { F('#ffffff', p, 12.6, 1.4, 1.4); F('#1a1a1a', p + .4, 13.2, .6, .6); } F('#ffffff', 3, 17.8, 1, .8); F('#ffffff', 6, 17.8, 1, .8); F('#9fe3ff', 3, 9.8, 4, 1.4); for (let q = 0; q < 4; q++) F(['#ff8a1a', '#ffd23f', ['#e53935', '#ffd23f', '#5cd65a', '#5cc8f0'][q]][a.r | 0], 4.2, 2.6 + q * 1.8, 1.6, 1.1); }
  else if (a.k === 'pickup') { F(P.d, 0, 0, 10, 18); F('#7a4a22', .8, .6, 8.4, 6.6); for (const p of [1.4, 4, 6.6]) F('#c98a4f', p, .8, 2, 6.2); F(P.c, .8, 7.6, 8.4, 9.6); F('#9fe3ff', 1.6, 12, 6.8, 1.6); F(P.h, 1.6, 8.2, 6.8, .6); F('#ffe066', .8, 17, 2, 1); F('#ffe066', 7.2, 17, 2, 1); if ((a.r | 0) === 0) for (const p of [1.6, 3.6, 5.6, 7.4]) F('#ffe066', p, 10.6, 1, 1); else if (a.r === 1) { F('#1f6fae', 4, 6.6, 2, 7); F('#5cc8f0', 4.4, 7, 1.2, 6); } else { F('#5a3b1c', 2.6, 8.8, 3, 2.6); F('#5cb64f', 6, 9, 2, 2.2); } }
  else { F(P.d, 1.4, 0, 7.2, 11); F(P.c, 2, .6, 6, 9.8); F(P.h, 2.6, 1.4, 4.8, .6); F('#9fe3ff', 2, 9.6, 6, 1.2); F(P.d, 2.4, 11, 5.2, 7); F(P.c, 3, 11, 4, 6.4); F(P.h, 4.7, 11, .6, 6.2); for (const q of [2, 12]) for (const p of [0, 7.8]) { F(P.d, p, q, 2.2, 4.4); F(P.c, p + .4, q + .4, 1.4, 3.6); } F('#ffe066', 1.4, 16.6, 1.6, 1.4); F('#ffe066', 7, 16.6, 1.6, 1.4); F('#d5dce2', 3, 17.4, 4, .6); }
}
// Einrichtung der Halle von oben, Mitte (x, y) (Umbau-Spiel magnet/ und Innenraum)
const WS_EQ = { lift: { w: 52, h: 60, say: 'Die Hebebühne' }, tyre: { w: 34, h: 34, say: 'Die Reifenmaschine' }, shelf: { w: 76, h: 14, say: 'Das Reifenregal' } };
function drawWsEq(F, k, x, y) { const e = WS_EQ[k]; x = Math.round(x - e.w / 2); y = Math.round(y - e.h / 2);
  if (k === 'lift') { F('rgba(0,0,0,.25)', x + 2, y + 3, e.w, e.h); for (const a of [0, e.w - 9]) { F('#8a6200', x + a, y + 18, 9, 24); F('#f5b700', x + a + 1, y + 19, 7, 22); F('#fff0a0', x + a + 1, y + 19, 7, 2); } for (const [a, b] of [[8, 6], [8, 46]]) { F('#22282e', x + a, y + b, 14, 7); F('#7d8790', x + a + 1, y + b + 1, 12, 5); F('#22282e', x + e.w - a - 14, y + b, 14, 7); F('#7d8790', x + e.w - a - 13, y + b + 1, 12, 5); } pixLine(F, x + 6, y + 22, x + 10, y + 10, 3, '#5c6670'); pixLine(F, x + e.w - 7, y + 22, x + e.w - 11, y + 10, 3, '#5c6670'); pixLine(F, x + 6, y + 38, x + 10, y + 49, 3, '#5c6670'); pixLine(F, x + e.w - 7, y + 38, x + e.w - 11, y + 49, 3, '#5c6670'); }
  else if (k === 'tyre') { F('rgba(0,0,0,.25)', x + 2, y + 3, e.w, e.h); F('#1c3f7a', x, y + 4, e.w, e.h - 4); F('#2f6fd0', x + 1, y + 5, e.w - 2, e.h - 6); drawTyre(F, x + 5, y + 8, 22); F('#22282e', x + 25, y, 8, 12); F('#f5b700', x + 26, y + 1, 6, 5); F('#7d8790', x + 16, y + 12, 12, 3); }
  else { F('rgba(0,0,0,.25)', x + 1, y + 2, e.w, e.h); F('#4a2f14', x, y, e.w, e.h); F('#8a5a2b', x + 1, y + 1, e.w - 2, 2); for (let i = 3; i + 10 < e.w; i += 12) drawTyre(F, x + i, y + 3, 10); } }

// Platz in der Stadt (48 × 48) ab (x, y): step 0 verlassen mit Brettern, 1 ohne Bretter, 2 breite Zufahrt und blaue Plane, 3 Farbe zurück und Licht in beiden Toren, 4 fertig mit Schild und zwei Autos.
// own = fertige eigene Autos (parken davor, das neueste rechts neben der Zufahrt), band = Musterreihe der Wand, lay = Felder ohne Solarpaneel, U = Zeichnen ohne Grau
function drawWorkshopSite(U, x, y, step, band, lay, own = []) {
  const w = 48, h = 48, px = x + 6, py = y + 21, pw = 36, ph = 21, B = step >= 3 ? U : (c, ...a) => U(greyCol(c, .68, 22), ...a), wide = step >= 2;
  B('#a8a29a', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 30; i++) B(i % 2 ? '#8f8a82' : '#c4beb6', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2);
  B('#55595e', px + 2, y, wide ? 24 : 12, py - y); for (const m of wide ? [7, 19] : [7]) for (let j = y + 2; j < py - 2; j += 5) B('#e3e7ea', px + m, j, 2, 3);
  B('rgba(0,0,0,.25)', px + 2, py + 2, pw, ph); B('#8d9196', px, py, pw, ph); B('#e3e7ea', px + 1, py + 3, pw - 2, ph - 4);
  for (let i = 0, k = 0; i < pw; i += 3, k++) B(RESCUE_STONE[band[k % band.length]][1], px + i, py + 1, 3, 2);
  const cw = Math.floor((pw - 4) / 6), ch = Math.floor((ph - 6) / 4); for (let b = 0; b < 4; b++) for (let a = 0; a < 6; a++) if (!lay.has(a + ',' + b)) { B('#c9cdd1', px + 2 + a * cw, py + 3 + b * ch, cw, ch); B('#1d3f8f', px + 2 + a * cw, py + 3 + b * ch, cw - 1, ch - 1); }
  if (step < 4) for (const q of [9, 4]) B('#1e88e5', px + pw - q, py + ph - 4, 2, 2);                                          // alte Blaulichter
  if (step === 0) {                                                    // Bretter vor dem Tor, Unkraut
    for (const o of [2, 6]) { U('rgb(74,56,40)', px + 2, py - o + 1, 12, 2); U('rgb(134,104,74)', px + 2, py - o, 12, 2); }
    for (const [a, b] of [[4, 14], [2, 42], [17, 44], [43, 43]]) { U('#4a7a3e', x + a, y + b, 1, 3); U('#629650', x + a + 1, y + b - 1, 1, 4); U('#4a7a3e', x + a + 2, y + b + 1, 1, 2); }
  }
  const gate = (gx, lit) => { U('#4a4f55', gx - 1, py - 1, 11, 4); U(lit ? '#ffe27a' : '#aeb4ba', gx, py, 9, 2); };
  if (step >= 1) gate(px + 3, step >= 3);
  if (step === 2) { U('#173f80', px + 14, py - 2, 11, 5); U('#2a6fdb', px + 15, py - 2, 9, 4); for (let i = 1; i < 9; i += 3) U('#7fb0f5', px + 15 + i, py - 2, 1, 4); }
  if (step >= 3) gate(px + 15, true);
  if (step < 4) return;
  if (own.length > 2) drawOwnTop(U, px + 3, y + 1, 1, own[own.length - 3]); else drawWorkshopCar(U, px + 3, y + 1, 1, '#d8432f', '#8e1f1f'); if (own.length > 1) drawOwnTop(U, px + 15, y + 1, 1, own[own.length - 2]); else drawWorkshopCar(U, px + 15, y + 2, 1, '#2a6fdb', '#173f80');   // Kunden auf der Zufahrt
  if (own.length) { U('#e3e7ea', px + 27, y + 1, 1, 18); U('#55595e', px + 28, y, 12, 20); drawOwnTop(U, px + 29, y + 1, 1, own[own.length - 1]); }
  const sx = px + 5, sy = py + 5; U('rgba(0,0,0,.3)', sx + 1, sy + 1, 28, 15); U('#5a3b1c', sx, sy, 28, 15); U('#fff8e0', sx + 1, sy + 1, 26, 13); drawWorkshopIcon(U, sx + 2, sy + 1);   // Schild auf dem Dach
}
// Bauschild mit 4 Kästchen: rechts neben der schmalen Zufahrt, ab der breiten Zufahrt (Schritt 2) auf dem Dach
function drawWorkshopSign(B, x, y, step) {
  const sx = step < 2 ? x + 21 : x + 11, sy = step < 2 ? y + 1 : y + 25;
  B('rgba(0,0,0,.25)', sx + 1, sy + 1, 26, 19); B('#5a3b1c', sx, sy, 26, 19); B('#fff8e0', sx + 1, sy + 1, 24, 17); drawWorkshopIcon(B, sx + 2, sy + 1);
  for (let i = 0; i < WORKSHOP_STEPS; i++) { B('#5a3b1c', sx + 6 + i * 3, sy + 14, 4, 4); B(i < step ? '#7ed957' : '#fff8e0', sx + 7 + i * 3, sy + 15, 2, 2); }
}

// ---------- Hilfen für die vier Umbau-Spiele ----------
// Bild so groß, dass das Feld (wmin × hmin) ganz zu sehen ist, höchstens cap Bildschirmpixel je Pixel
function wsFit(wmin, hmin, cap = 7) {
  const iw = innerWidth, ih = innerHeight; let w, h; if (iw / ih >= wmin / hmin) { h = hmin; w = h * iw / ih; } else { w = wmin; h = w * ih / iw; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G); cvs.width = W; cvs.height = H; bg.width = W; bg.height = H; layout(false); ctx.imageSmoothingEnabled = false;
}
// Darf dieser Schritt jetzt gespielt werden?
const wsOk = name => (Hof.save.rescue && Hof.save.rescue.step | 0) >= RESCUE_STEPS && Hof.hqMoved('rescue') && (Hof.workshop().step | 0) === stepIdx(name);
// Umbau-Schritt fertig: speichern, Gewinn-Fenster, zurück in die Stadt. Gibt den Timer zurück
function wsWin(step, text) {
  Hof.finishWorkshopStep(step, 3); hide('whud'); $('wingain').textContent = 3;
  const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(3); applyIcons(row);
  show('gwin'); sfx.win(); confetti(); setTimeout(() => say(text), 1300); return setTimeout(() => goHof(''), 5500);
}
function wsRing(x, y, r, col = '#7ed957') { for (const [q, c, s] of [[r + 1, '#1a1a1a', 3], [r, col, 2]]) for (let i = 0; i < 28; i++) { const a = i / 14 * Math.PI; R(c, Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q), s, s); } }
function wsFrame(x, y, w, h, col = '#7ed957') { for (const [d, c] of [[2, '#1a1a1a'], [1, col]]) { R(c, x - d, y - d, w + 2 * d, d); R(c, x - d, y + h, w + 2 * d, d); R(c, x - d, y - d, d, h + 2 * d); R(c, x + w, y - d, d, h + 2 * d); } }
// Gelber Pfeil nach oben, Spitze bei (x, y)
function wsArrowUp(x, y) { for (const [e, c] of [[1, '#1a1a1a'], [0, '#ffd23f']]) { for (let j = 0; j < 7; j++) R(c, x - j - e, y + j - e, 2 * j + 1 + 2 * e, 1 + 2 * e); R(c, x - 2 - e, y + 7 - e, 5 + 2 * e, 9 + 2 * e); } }
// Bauarbeiter (gelber Helm, orange Weste)
const WS_WORKER = { h: '#ffd23f', r: '#ff7a1a', w: '#fff3b0', b: '#24346b', n: '#111' };
