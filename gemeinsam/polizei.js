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
  doors: [{ key: 'front', x: 6, y: 5, w: 1 }, { key: 'parking', x: 1, y: 3, w: 1 }]   // Haustür vorne; Seitentür vom Flur direkt zum Parkplatz
};
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { police: ['POLIZEIWACHE', 'Polizeiwache'], policecar: ['POLIZEIAUTO', 'Polizeiauto'], stakeout: ['ABSTECKEN', 'Abstecken'], peg: ['PFLOCK', 'Pflock'], piles: ['PFÄHLE', 'Pfähle'], cell: ['ZELLE', 'Zelle'] });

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
if (typeof module !== 'undefined') module.exports = { POLICE_PLAN };
