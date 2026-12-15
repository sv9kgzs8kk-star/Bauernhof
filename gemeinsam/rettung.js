/* =====================================================================
   RETTUNGSDIENST gemeinsam (Rettungswache innen + Einsatz-Szene, Michael 15.12.)
   RESCUE_EINSAETZE: neue Einsätze hier eintragen (Schlüssel, Wort, Werkzeuge in der Reihenfolge, Krankenhaus ja/nein).
   Kein Rotes Kreuz (geschütztes Zeichen), stattdessen gelb-rotes Warnmuster. Keine Wunden zeigen, höchstens eine kleine Schramme.
   ===================================================================== */
const RESCUE_EINSAETZE = {
  fahrrad: { word: 'e_fahrrad', tools: ['plaster'], hosp: false },              // Junge am Spielplatz vom Fahrrad gefallen: Pflaster aufs Knie, fährt weiter
  oma:     { word: 'e_oma', tools: ['blanket', 'stretcher'], hosp: true }       // Oma vor ihrem Haus gestürzt: Decke, Trage, Krankenhaus
};
const RESCUE_KEYS = Object.keys(RESCUE_EINSAETZE);
const RESCUE_TOOLS = ['plaster', 'coldpack', 'splint', 'stretcher', 'blanket'];   // Werkzeugleiste (immer alle 5, gleiche Reihenfolge)
Object.assign(WORDS, {
  e_fahrrad: ['FAHRRADSTURZ', 'Fahrradsturz'], e_oma: ['OMA GESTÜRZT', 'Oma ist gestürzt'],
  plaster: ['PFLASTER', 'Pflaster'], coldpack: ['KÜHLPACK', 'Kühlpack'], splint: ['SCHIENE', 'Schiene'],
  stretcher: ['TRAGE', 'Trage'], blanket: ['DECKE', 'Decke'], hospital: ['KRANKENHAUS', 'Krankenhaus'],
  alarm: ['ALARM', 'Alarm'], ambulance: ['RETTUNGSWAGEN', 'Rettungswagen'], thanks: ['DANKE', 'Danke!']
});
const RESCUE_JACKET = { r: '#e2491c', w: '#f2f5a0', b: '#24346b', n: '#222' };   // Rettungsjacke: rot-orange, Reflexstreifen, dunkle Hose

// Werkzeug-Bild (16 × 16 Raster, Pixelgröße s)
function drawRescueToolIcon(F, x, y, s, key) {
  const P = (c, a, b, w, h) => F(c, x + a * s, y + b * s, w * s, h * s);
  if (key === 'plaster') {                             // Pflaster: hautfarbener Streifen, weiße Mitte, Löcher
    P('#c98f5a', 0, 5, 16, 7); P('#f0c08a', 1, 6, 14, 5); P('#ffffff', 5, 6, 6, 5); P('#e8e8e8', 5, 10, 6, 1);
    for (const a of [2, 3, 12, 13]) P('#c98f5a', a, 7, 1, 1), P('#c98f5a', a, 9, 1, 1);
  } else if (key === 'coldpack') {                     // Kühlpack: blaues Kissen mit Eiskristall
    P('#1c5e9e', 2, 2, 12, 12); P('#3fa9f5', 3, 3, 10, 10); P('#9fd8ff', 3, 3, 10, 2);
    P('#ffffff', 7, 4, 2, 8); P('#ffffff', 4, 7, 8, 2); P('#ffffff', 5, 5, 1, 1); P('#ffffff', 10, 5, 1, 1); P('#ffffff', 5, 10, 1, 1); P('#ffffff', 10, 10, 1, 1);
  } else if (key === 'splint') {                       // Schiene: orange, gepolstert, mit 2 Klettbändern
    P('#c0601a', 5, 0, 6, 16); P('#ff8a3c', 6, 0, 4, 16); P('#ffb57a', 6, 0, 1, 16);
    P('#24346b', 3, 3, 10, 2); P('#24346b', 3, 11, 10, 2);
  } else if (key === 'stretcher') {                    // Trage: Matratze auf Gestell mit Rädern
    P('#ffffff', 1, 5, 14, 3); P('#d9dde0', 1, 7, 14, 1); P('#e53935', 1, 4, 3, 1);
    P('#7f858b', 1, 8, 14, 1); P('#7f858b', 3, 9, 1, 3); P('#7f858b', 12, 9, 1, 3); P('#7f858b', 3, 11, 10, 1);
    P('#222', 2, 12, 3, 3); P('#222', 11, 12, 3, 3);
  } else if (key === 'blanket') {                      // Rettungsdecke: gold und silber, gefaltet
    P('#a87f00', 1, 3, 14, 11); P('#ffd23f', 2, 4, 12, 9); P('#fff0a0', 2, 4, 12, 2);
    P('#c8ccd0', 2, 9, 12, 4); P('#eef1f3', 2, 9, 12, 1); P('#a87f00', 1, 8, 14, 1);
  }
}

// Kleines Bild des Einsatzes für den Monitor der Leitstelle (28 × 18 Pixel)
function drawRescueEinsatzIcon(F, x, y, key) {
  if (key === 'fahrrad') {                             // umgefallenes Fahrrad, Kind sitzt daneben
    F('#7ed957', x, y + 14, 28, 4);
    for (const wx of [3, 13]) { F('#222', x + wx, y + 10, 6, 5); F('#ffffff', x + wx + 2, y + 12, 2, 1); }
    F('#e53935', x + 6, y + 10, 10, 2); F('#e53935', x + 11, y + 8, 2, 3);
    F('#5a3b1c', x + 20, y + 2, 5, 3); F('#f1c27d', x + 20, y + 4, 5, 3); F('#3fa9f5', x + 19, y + 7, 7, 5); F('#2c3e50', x + 19, y + 12, 8, 2);
    F('#ffd23f', x + 25, y + 11, 2, 2);                // Aua-Stelle am Knie
  } else if (key === 'oma') {                          // Haus, Oma sitzt davor
    F('#f0e4c8', x + 1, y + 5, 14, 13); F('#b5442e', x, y + 2, 16, 4); F('#6cc4f0', x + 3, y + 8, 4, 3); F('#6b4423', x + 9, y + 10, 4, 8);
    F('#d8d8d8', x + 19, y + 4, 6, 3); F('#f1c27d', x + 19, y + 6, 6, 3); F('#c0396b', x + 18, y + 9, 8, 5); F('#5a4a6a', x + 18, y + 14, 10, 3);
  }
}
