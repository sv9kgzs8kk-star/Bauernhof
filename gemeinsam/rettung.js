/* =====================================================================
   RETTUNGSDIENST gemeinsam (Rettungswache innen + Einsatz-Szene, Michael 15.12.)
   RESCUE_EINSAETZE: neue Einsätze hier eintragen (Schlüssel, Wort, Werkzeuge in der Reihenfolge, Krankenhaus ja/nein).
   Kein Rotes Kreuz (geschütztes Zeichen), stattdessen gelb-rotes Warnmuster. Keine Wunden zeigen, höchstens eine kleine Schramme.
   ===================================================================== */
const RESCUE_EINSAETZE = {
  fahrrad: { word: 'e_fahrrad', tools: ['plaster'], hosp: false },              // Junge am Spielplatz vom Fahrrad gefallen: Pflaster aufs Knie, fährt weiter
  oma:     { word: 'e_oma', tools: ['blanket', 'stretcher'], hosp: true },      // Oma vor ihrem Haus gestürzt: Decke, Trage, Krankenhaus
  fussball: { word: 'e_fussball', tools: ['coldpack', 'splint', 'stretcher'], hosp: true },   // Mädchen auf dem Sportplatz, Knöchel: Kühlpack, Schiene, Trage, Krankenhaus
  biene:   { word: 'e_biene', tools: ['coldpack'], hosp: false },               // Bauer auf dem Bauernhof von einer Biene gestochen: Kühlpack
  // Runde 2 (#166, Michael 16.12.): Orte, die Adrian selbst gebaut hat
  baustelle: { word: 'e_baustelle', tools: ['splint', 'stretcher'], hosp: true }, // Bauarbeiter, Stein auf den Fuß gefallen: Schiene, Trage, Krankenhaus
  teich:   { word: 'e_teich', tools: ['blanket', 'cup'], hosp: false },         // Kind am Angelteich ins Wasser gefallen: Decke, warmer Tee
  bahnhof: { word: 'e_bahnhof', tools: ['cup'], hosp: false },                  // Lokführer am Güterbahnhof, heiß und schwindelig: Becher Wasser, fährt weiter
  feuerwache: { word: 'e_feuerwache', tools: ['mask', 'stretcher'], hosp: true } // Feuerwehrmann hat Rauch eingeatmet: Atemmaske, Trage, Krankenhaus
};
const RESCUE_KEYS = Object.keys(RESCUE_EINSAETZE);
const RESCUE_TOOLS = ['plaster', 'coldpack', 'splint', 'stretcher', 'blanket', 'cup', 'mask'];   // alle Werkzeuge in fester Reihenfolge
const RESCUE_BAR = 5;   // Werkzeugleiste: höchstens 5 (#166: mit mehr Werkzeugen wird sie auf dem iPhone zu eng) = die des Einsatzes + zufällig andere, in fester Reihenfolge
Object.assign(WORDS, {
  e_fahrrad: ['FAHRRADSTURZ', 'Fahrradsturz'], e_oma: ['OMA GESTÜRZT', 'Oma ist gestürzt'],
  e_fussball: ['FUSSBALL', 'Verletzt beim Fußball'], e_biene: ['BIENENSTICH', 'Bienenstich'],
  e_baustelle: ['BAUSTELLE', 'Unfall auf der Baustelle'], e_teich: ['TEICH', 'Ins Wasser gefallen'], cup: ['BECHER', 'Becher'],
  e_bahnhof: ['BAHNHOF', 'Hilfe am Bahnhof'], e_feuerwache: ['FEUERWACHE', 'Hilfe an der Feuerwache'], mask: ['ATEMMASKE', 'Atemmaske'],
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
  } else if (key === 'cup') {                          // Becher: weiß mit blauem Rand, Henkel, warmer Dampf
    P('#ffffff', 5, 0, 1, 3); P('#ffffff', 8, 1, 1, 3); P('#ffffff', 11, 0, 1, 3);
    P('#8a939b', 3, 5, 10, 10); P('#ffffff', 4, 5, 8, 9); P('#3fa9f5', 3, 5, 10, 2); P('#c77a2e', 4, 6, 8, 1);
    P('#8a939b', 13, 7, 2, 6); P('#8a939b', 14, 7, 2, 1); P('#8a939b', 14, 12, 2, 1); P('#e8ecef', 4, 13, 8, 1);
  } else if (key === 'mask') {                         // Atemmaske: durchsichtige Maske mit Band, Schlauch zur grünen Flasche
    P('#2e7d32', 10, 4, 5, 11); P('#43a047', 11, 5, 3, 9); P('#c8ccd0', 11, 2, 3, 2); P('#8a939b', 12, 1, 1, 1);
    P('#7fc3df', 1, 6, 7, 6); P('#d6f0fb', 2, 7, 5, 4); P('#9aa3ab', 0, 7, 1, 3); P('#9aa3ab', 8, 7, 1, 3);
    P('#9aa3ab', 4, 12, 1, 2); P('#9aa3ab', 4, 13, 7, 1); P('#9aa3ab', 10, 13, 1, 1);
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
  } else if (key === 'fussball') {                     // Tor, Ball, Mädchen sitzt und hält den Fuß
    F('#7ed957', x, y + 14, 28, 4); F('#ffffff', x, y + 2, 2, 13); F('#ffffff', x, y + 2, 12, 2); F('#ffffff', x + 11, y + 2, 2, 13);
    for (let i = 2; i < 11; i += 3) F('#cfd4d8', x + i, y + 4, 1, 10);
    F('#ffffff', x + 13, y + 12, 4, 4); F('#222', x + 14, y + 13, 2, 2);
    F('#e0a030', x + 20, y + 2, 6, 3); F('#f1c27d', x + 20, y + 4, 6, 3); F('#2e9e4f', x + 19, y + 7, 8, 5); F('#ffffff', x + 19, y + 12, 8, 2); F('#2e9e4f', x + 17, y + 14, 4, 2);
    F('#ffd23f', x + 16, y + 13, 2, 2);                // Aua-Stelle am Knöchel
  } else if (key === 'biene') {                        // Bienenkästen, Biene, Bauer mit Strohhut
    F('#7ed957', x, y + 14, 28, 4);
    F('#ffd23f', x + 1, y + 6, 10, 4); F('#3fa9f5', x + 1, y + 10, 10, 4); F('#8a5a2b', x + 2, y + 14, 2, 3); F('#8a5a2b', x + 8, y + 14, 2, 3);
    F('#ffd23f', x + 13, y + 3, 3, 2); F('#222', x + 14, y + 3, 1, 2); F('#ffffff', x + 14, y + 2, 2, 1);
    F('#e8c25a', x + 17, y + 2, 10, 2); F('#d4a83a', x + 19, y, 6, 2); F('#f1c27d', x + 19, y + 4, 6, 3); F('#c0392b', x + 18, y + 7, 8, 5); F('#3a5f8a', x + 18, y + 12, 8, 4);
    F('#ff3b2f', x + 26, y + 9, 2, 2);                 // Stich an der Hand
  } else if (key === 'baustelle') {                    // Kran, Steine, Bauarbeiter mit Helm sitzt
    F('#e0c070', x, y + 14, 28, 4); F('#e0b000', x + 2, y, 2, 14); F('#e0b000', x + 2, y, 12, 2); F('#555', x + 12, y + 2, 1, 6); F('#7f858b', x + 10, y + 8, 4, 2);
    F('#b5442e', x + 5, y + 10, 6, 4); F('#9a3826', x + 5, y + 12, 6, 1);
    F('#ffd23f', x + 19, y + 1, 7, 3); F('#e0ac69', x + 20, y + 4, 5, 3); F('#ff8a00', x + 19, y + 7, 7, 5); F('#2f4f8a', x + 17, y + 12, 10, 3);
    F('#8a939b', x + 15, y + 12, 3, 3); F('#ffd23f', x + 17, y + 14, 2, 2);   // Stein am Fuß
  } else if (key === 'teich') {                        // Teich mit Ente und Steg, nasses Kind sitzt am Ufer
    F('#7ed957', x, y + 13, 28, 5); F('#3fa9f5', x + 1, y + 4, 16, 9); F('#9fd8ff', x + 3, y + 5, 6, 1); F('#8a5a2b', x + 11, y + 9, 8, 2);
    F('#ffffff', x + 4, y + 7, 4, 3); F('#ffd23f', x + 3, y + 8, 1, 1); F('#2e7d32', x + 6, y + 6, 2, 1);
    F('#2a1a10', x + 20, y + 3, 6, 3); F('#c68642', x + 20, y + 5, 6, 3); F('#ffd23f', x + 19, y + 8, 8, 5); F('#3a5f8a', x + 19, y + 13, 8, 2);
    F('#6cc4f0', x + 18, y + 9, 1, 2); F('#6cc4f0', x + 27, y + 7, 1, 2);   // Tropfen
  } else if (key === 'bahnhof') {                      // rote Lok auf dem Gleis, Sonne, Lokführer mit Mütze sitzt
    F('#ffd23f', x + 23, y, 5, 4); F('#8a939b', x, y + 13, 28, 1); F('#8a939b', x, y + 16, 28, 1); for (let i = 1; i < 28; i += 4) F('#6b4423', x + i, y + 13, 2, 4);
    F('#c0392b', x + 1, y + 5, 14, 7); F('#e74c3c', x + 2, y + 6, 12, 2); F('#9fe3ff', x + 10, y + 6, 3, 2); F('#222', x + 3, y + 12, 3, 2); F('#222', x + 10, y + 12, 3, 2);
    F('#1f3a6a', x + 19, y + 5, 7, 2); F('#f1c27d', x + 20, y + 7, 5, 3); F('#1f3a6a', x + 19, y + 10, 8, 5); F('#ffd23f', x + 18, y + 3, 1, 1); F('#ffd23f', x + 26, y + 4, 1, 1);
  } else if (key === 'feuerwache') {                   // rote Wache mit Rolltor, Rauch, Feuerwehrmann mit Helm sitzt
    F('#7ed957', x, y + 15, 28, 3); F('#b3261e', x + 1, y + 2, 16, 13); F('#c8ccd0', x + 3, y + 7, 10, 8); F('#9aa3ab', x + 3, y + 9, 10, 1); F('#9aa3ab', x + 3, y + 12, 10, 1);
    F('#8a939b', x + 14, y, 3, 2); F('#b8bcc0', x + 16, y - 1, 3, 2);
    F('#e8e8e8', x + 20, y + 3, 6, 3); F('#e0ac69', x + 20, y + 6, 6, 3); F('#2c3e50', x + 19, y + 9, 8, 5); F('#ffd23f', x + 19, y + 11, 8, 1); F('#8a939b', x + 26, y + 5, 2, 2);
  }
}
