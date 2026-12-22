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
  roof: [{ x: 3, y: 0, w: 6, h: 5 }, { x: 0, y: 0, w: 3, h: 3 }],      // Dach in 2 Teilen
  doors: [{ key: 'front', x: 6, y: 5, w: 1 }, { key: 'parking', x: 1, y: 3, w: 1 }]   // Haustür vorne; Seitentür vom Flur direkt zum Parkplatz
};
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { police: ['POLIZEIWACHE', 'Polizeiwache'], policecar: ['POLIZEIAUTO', 'Polizeiauto'], stakeout: ['ABSTECKEN', 'Abstecken'], peg: ['PFLOCK', 'Pflock'], piles: ['PFÄHLE', 'Pfähle'], walls: ['WÄNDE', 'Wände'], policeroof: ['DACH', 'Dach'], cell: ['ZELLE', 'Zelle'] });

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
if (typeof module !== 'undefined') module.exports = { POLICE_PLAN };
