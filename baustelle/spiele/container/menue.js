/* =====================================================================
   BAHNHOF: AUSWAHL-MENÜ MIT KACHELN (Michael 09.12.; ersetzt die Zufallswahl / den Kartenstapel)
   Vor dem Bahnhof zeigt ein Menü eine Kachel je Minispiel. Die Spiele werden nacheinander freigeschaltet: ein Spiel ist offen, wenn alle
   Spiele davor in der Reihenfolge ORDER (die schon möglich sind) einmal komplett gespielt wurden. Gespielt = Runde geschafft
   (Hof.finishStationRound(key) → save.station.menu.done). Nochmal spielen ist jederzeit erlaubt, schaltet aber nichts Neues frei.
   Spiele mit Autorampe (Autos, Autozug) bleiben gesperrt, bis Rampe UND Parkfläche gebaut sind (park.step 3); sie blockieren die Spiele
   dahinter nicht. Gebaut wird über eigene Bau-Kacheln (TILES, #169): Autorampe + Parkfläche, Silo (erst wenn alle Spiele gespielt sind).
   Eine angefangene Runde läuft weiter (ohne Menü), siehe firstScene() in index.html. Test: ?gespielt=farbe,wuerfel (nur githack), ?variante=… startet direkt.
   ===================================================================== */
const Menue = (() => {
  // Reihenfolge = grob vom Leichten zum Schweren (Michael kann sie hier ändern)
  const ORDER = ['farbe', 'wuerfel', 'rechnen', 'autos', 'autozug', 'rangieren', 'verteilen'];
  const NEEDS_RAMP = { autos: true, autozug: true };
  // Bau-Kacheln (Michael 16.12., #169): eigene Kacheln für Bauprojekte am Bahnhof, zwischen den Spielen. TILES = Reihenfolge der Kacheln im Menü.
  // rampe: Autorampe (frei nach RAMP_ROUNDS Runden wie bisher), danach baut dieselbe Kachel die Parkfläche (Baggern, Betonieren, Markieren).
  // silo: frei, wenn alle Spiele in ORDER einmal komplett gespielt wurden. SILO_URL = null, solange es das Bauspiel noch nicht gibt.
  const TILES = ['farbe', 'wuerfel', 'rechnen', 'rampe', 'autos', 'autozug', 'rangieren', 'verteilen', 'silo', 'korn'];
  // korn: Getreide am Silo (#173, Michael 17.12.), erst wenn das Silo steht; Bild und Ziel je nach Phase (Hof.grain().ph): voll = auf Lkw umladen.
  const KORN_URL = '../getreide/index.html?ort=bahnhof';
  const BUILD = { rampe: true, silo: true };
  const SILO_URL = '../silo/index.html?ort=bahnhof';
  const NAMES = { farbe: 'gfarbe', wuerfel: 'gwuerfel', autos: 'gautos', rechnen: 'grechnen', autozug: 'gautozug', rangieren: 'grangieren', verteilen: 'gverteilen', rampe: 'ramp', silo: 'gsilo', korn: 'gkorn' };
  Object.assign(WORDS, { gkorn: ['GETREIDE', 'Getreide'], gfarbe: ['FARBEN', 'Farben'], gwuerfel: ['WÜRFEL', 'Würfel'], gautos: ['AUTOS', 'Autos'], grechnen: ['RECHNEN', 'Rechnen'], gautozug: ['AUTOZUG', 'Autozug'], grangieren: ['RANGIEREN', 'Rangieren'], gverteilen: ['VERTEILEN', 'Verteilen'], gsilo: ['SILO', 'Silo'] });
  const LABEL = { rampe: 'RAMPE' };                                         // kürzerer Name auf der Kachel (AUTORAMPE ist zu breit)
  // Pixelschrift 3 × 5 für die Namen (Ü hat die Punkte in der Zeile darüber)
  const F3 = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
    D: '110101101101110', I: '111010010010111', L: '100100100100111', M: '101111111101101', P: '110101110100100', N: '111101101101101', O: '010101101101010', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '1000110001101011010101010', Z: '111001010100111', 'Ü': '101101101101111'
  };
  const gw3 = ch => { const f = F3[ch]; return f ? f.length / 5 : 3; };            // Breite eines Buchstabens (W ist 5 breit)
  const wordW3 = w => { let n = -1; for (const ch of w) n += gw3(ch) + 1; return n; };
  function word3(w, x, y, col) {
    let cx = x;
    for (const ch of w) {
      const f = F3[ch], gw = gw3(ch);
      if (f) for (let i = ch === 'Ü' ? 3 : 0; i < f.length; i++) if (f[i] === '1') R(col, cx + (i % gw), y + 1 + Math.floor(i / gw), 1, 1);
      if (ch === 'Ü') { R(col, cx, y, 1, 1); R(col, cx + 2, y, 1, 1); }
      cx += gw + 1;
    }
  }
  const DG = { 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 5: '111100111001111' };
  const digit = (n, x, y, col) => { const f = DG[n]; for (let i = 0; i < 15; i++) if (f[i] === '1') R(col, x + (i % 3), y + Math.floor(i / 3), 1, 1); };

  // ---------- Bilder je Spiel (ca. 30 × 20 Pixel, links oben bei (x, y)) ----------
  function car(x, y, col, letter) {                                         // Auto von oben, 12 × 6, Buchstabe als weißes Schild
    R('rgba(0,0,0,.25)', x + 1, y + 1, 12, 6); R('#222', x, y, 12, 6); R(col, x + 1, y + 1, 10, 4); R('#9fe3ff', x + 8, y + 1, 2, 4);
    if (letter) { R('#fff', x + 3, y + 1, 4, 4); }
  }
  const PICS = {
    farbe(x, y) {
      const c = CONTAINER_COLS;
      [[0, 0, 0], [15, 0, 1], [0, 9, 2], [15, 9, 3]].forEach(([dx, dy, i]) => drawContainer(R, x + 1 + dx, y + 1 + dy, 14, 7, c[i][0], c[i][1]));
    },
    wuerfel(x, y) {
      const die = (dx, dy, n) => {
        R('rgba(0,0,0,.25)', dx + 1, dy + 1, 13, 13); R('#2b2b2b', dx, dy, 13, 13); R('#fff', dx + 1, dy + 1, 11, 11);
        const P = { 3: [[2, 2], [5, 5], [8, 8]], 5: [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]] }[n];
        P.forEach(([px, py]) => R('#111', dx + 1 + px, dy + 1 + py, 2, 2));
      };
      die(x + 1, y + 4, 3); die(x + 16, y + 3, 5);
    },
    autos(x, y) {
      R('#5a5f66', x, y + 13, 30, 6); for (let i = 1; i < 30; i += 4) R('#e8e0b0', x + i, y + 16, 2, 1);   // Parkreihe
      car(x + 2, y + 4, '#d63a2f', true); car(x + 16, y + 4, '#2a6fdb', true);
      word3('A', x + 5, y + 5, '#111'); word3('B', x + 19, y + 5, '#111');
    },
    rechnen(x, y) {
      digit(2, x + 3, y + 3, '#2a6fdb'); R('#d63a2f', x + 9, y + 5, 5, 1); R('#d63a2f', x + 11, y + 3, 1, 5); digit(3, x + 16, y + 3, '#2a6fdb');
      R('#2b2b2b', x + 21, y + 4, 5, 1); R('#2b2b2b', x + 21, y + 6, 5, 1);                                  // =
      for (let i = 0; i < 5; i++) R(i < 3 ? '#d63a2f' : '#2a6fdb', x + 3 + i * 5, y + 13, 4, 4);             // Zehnerfeld: 3 rot + 2 blau
    },
    autozug(x, y) {
      R('#3a3f46', x, y + 12, 30, 5); R('#6b6f75', x + 1, y + 13, 28, 3); R('#1a1a1a', x + 3, y + 17, 5, 2); R('#1a1a1a', x + 22, y + 17, 5, 2);
      R('#9aa0a6', x, y + 11, 30, 1);
      car(x + 3, y + 5, '#ffd23f', false); car(x + 16, y + 5, '#3fa055', false);
    },
    rangieren(x, y) {
      R('#3d444b', x, y + 12, 30, 1); R('#3d444b', x, y + 16, 30, 1);                                          // Gleis
      R('#7a1010', x, y + 6, 9, 9); R('#d63a2f', x + 1, y + 7, 7, 7); R('#9fe3ff', x + 5, y + 8, 3, 5);        // Rangierlok
      [10, 20].forEach((dx, i) => { R('#2b2b2b', x + dx, y + 6, 9, 9); R('#fff', x + dx + 1, y + 7, 7, 7); digit(i ? 2 : 1, x + dx + 3, y + 8, '#111'); });
    }
    ,
    silo(x, y) {                                                              // Silo mit Kegeldach und Leiter, daneben ein Getreidewagen
      R('rgba(0,0,0,.25)', x + 10, y + 5, 12, 15); R('#7d838a', x + 9, y + 6, 12, 13); R('#c9ced3', x + 10, y + 6, 10, 13);
      for (let j = y + 9; j < y + 19; j += 3) R('#9aa0a6', x + 10, j, 10, 1);
      for (let i = 0; i < 6; i++) R(i < 2 ? '#7d838a' : '#b0b6bc', x + 10 + i, y + 5 - i + (i > 3 ? 0 : 0), 10 - 2 * i, 1);
      R('#5a3b1c', x + 18, y + 7, 1, 12); for (let j = y + 8; j < y + 19; j += 2) R('#5a3b1c', x + 18, j, 2, 1);
      R('#d9a520', x + 22, y + 15, 7, 4); R('#f2c94c', x + 23, y + 14, 5, 1); R('#1a1a1a', x + 23, y + 19, 2, 1); R('#1a1a1a', x + 27, y + 19, 2, 1);
    },
    auftrag(x, y) {                                                           // Sorte, die der Zug braucht, darunter Lok + 3 Wagen (#179)
      const g = Hof.grain(), crop = g && ['auftrag', 'bereit'].includes(g.ph) ? g.crop : ['wheat', 'corn', 'raps'][((['wheat', 'corn', 'raps'].indexOf(g ? g.crop : 'wheat')) + 1) % 3];
      const ic = ICONS[crop]; ic.px.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') R(ic.pal[ch], x + 10 + i, y + j, 1, 1); }));
      R('#c0392b', x + 1, y + 13, 6, 5); R('#2a2a2a', x + 2, y + 14, 2, 2);
      for (let i = 0; i < 3; i++) { R('#5a3b1c', x + 8 + i * 7, y + 13, 6, 5); R(g && g.ph === 'bereit' ? (CROPS[crop] || CROPS.wheat).grain[0] : '#3a2410', x + 9 + i * 7, y + 14, 4, 2); }
      for (let i = 0; i < 4; i++) R('#1a1a1a', x + 2 + i * 7, y + 18, 3, 2);
    },
    korn(x, y) {                                                              // Silo mit Rohr, darunter ein Lkw mit voller Mulde
      const g = Hof.grain(), col = (CROPS[g ? g.crop : 'wheat'] || CROPS.wheat).grain;
      R('rgba(0,0,0,.25)', x + 19, y + 3, 10, 16); R('#7d838a', x + 18, y + 4, 10, 15); R('#c9ced3', x + 19, y + 4, 8, 15);
      for (let i = 0; i < 4; i++) R(i < 1 ? '#7d838a' : '#b0b6bc', x + 18 + i, y + 3 - i, 10 - 2 * i, 1);
      if (g && g.ph === 'voll') R(col[0], x + 20, y + 8, 2, 10);
      pixLine(R, x + 18, y + 16, x + 10, y + 6, 1, '#5c6166'); R('#5c6166', x + 9, y + 6, 2, 4);
      R('#a0521f', x + 1, y + 11, 6, 7); R('#e07a2e', x + 2, y + 12, 4, 5); R('#9fe3ff', x + 2, y + 12, 2, 2);
      R('#7a5408', x + 7, y + 12, 12, 5); R(g && g.ph === 'voll' ? col[0] : '#3a2a10', x + 8, y + 11, 10, 2);
      R('#1a1a1a', x + 2, y + 18, 3, 2); R('#1a1a1a', x + 9, y + 18, 3, 2); R('#1a1a1a', x + 15, y + 18, 3, 2);
    },
    verlade(x, y) {                                                           // Verladestation: Behälter auf 2 Stützen über dem Gleis, Förderband vom Hof-Silo
      R('#8a9aa6', x + 1, y + 4, 7, 15); R('#b8c6d0', x + 2, y + 4, 2, 15); R('#6f7d88', x + 2, y + 3, 5, 1);
      pixLine(R, x + 8, y + 16, x + 15, y + 5, 1, '#3a3f46');
      R('#d4a017', x + 14, y + 3, 12, 7); R('#a07808', x + 16, y + 10, 8, 2); R('#5c6166', x + 15, y + 10, 1, 9); R('#5c6166', x + 24, y + 10, 1, 9);
      R('#3d444b', x, y + 19, 30, 1); for (let i = 1; i < 30; i += 3) R('#6b4423', x + i, y + 18, 1, 2);
    },
    verteilen(x, y) {
      R('#3d444b', x, y + 12, 30, 1); R('#3d444b', x, y + 16, 30, 1);                                          // Gleis
      R('#173f80', x, y + 6, 9, 9); R('#2a6fdb', x + 1, y + 7, 7, 7); R('#9fe3ff', x + 5, y + 8, 3, 5);        // blaue Lok mit Wagen voller Würfelaugen
      R('#2b2b2b', x + 10, y + 6, 9, 9); R('#fff', x + 11, y + 7, 7, 7); R('#111', x + 12, y + 8, 2, 2); R('#111', x + 15, y + 11, 2, 2); R('#111', x + 12, y + 11, 2, 2);
      for (let i = 0; i < 9; i += 2) { R('#ffd23f', x + 21 + i, y + 6, 1, 1); R('#ffd23f', x + 21 + i, y + 14, 1, 1); }   // gelber Umriss = Platz auf dem Nebengleis
      R('#ffd23f', x + 21, y + 6, 1, 9); R('#ffd23f', x + 29, y + 6, 1, 9);
    }
  };

  // ---------- Zustand ----------
  let tiles = [], cols = 3, tilesT = 0, pressed = null, shake = [], going = false, wob = 0, pageT = 0;
  const doneList = () => { const st = Hof.save && Hof.save.station, m = st && st.menu; return m && Array.isArray(m.done) ? m.done : []; };
  const parkReady = () => stationExt().park >= PARK_STEPS;
  // 'frei' (spielbar), 'reihe' (erst die Spiele davor), 'rampe' (Autorampe fehlt), 'park' (Rampe steht, Parkfläche fehlt)
  function status(k) {
    if (NEEDS_RAMP[k] && !parkReady()) return stationExt().ramp ? 'park' : 'rampe';
    const done = doneList();
    for (const j of ORDER) { if (j === k) break; if (NEEDS_RAMP[j] && !parkReady()) continue; if (!done.includes(j)) return 'reihe'; }
    return 'frei';
  }
  // Bau-Kacheln: 'fertig' (gebaut), 'bauen' (nächster Bauschritt ist frei), 'runden' (Rampe: noch zu wenig Runden), 'reihe' (Silo: erst alle Spiele)
  const allPlayed = () => { const d = doneList(); return parkReady() && ORDER.every(k => d.includes(k)); };
  function buildStatus(k) {
    const e = stationExt();
    if (k === 'rampe') return parkReady() ? 'fertig' : e.ramp || rampOpen() ? 'bauen' : 'runden';
    return e.silo ? 'fertig' : allPlayed() ? 'bauen' : 'reihe';
  }
  // Getreide: 'silo' (Silo fehlt), 'voll' (umladen), 'leer' (neues Getreide vom Bauernhof, folgt)
  // 'bauen' = Silo leer, die Verladestation am Bauernhof fehlt noch (#175): die Kachel schickt auf den Hof
  const kornStatus = () => { const g = Hof.grain(); if (!g) return 'silo'; if (g.ph !== 'leer') return g.ph; return Hof.farmRail().done && Hof.loadStation().done ? 'auftrag' : 'bauen'; };   // bauen: Gleis oder Verladestation am Hof fehlt; auftrag: Zug am Hof wartet auf eine Sorte (#179)   // bauen: Gleis oder Verladestation am Hof fehlt
  const isDone = k => k === 'korn' ? false : BUILD[k] ? buildStatus(k) === 'fertig' : doneList().includes(k);
  const isOpen = k => k === 'korn' ? ['voll', 'bauen', 'auftrag', 'bereit'].includes(kornStatus()) : BUILD[k] ? buildStatus(k) === 'bauen' || buildStatus(k) === 'fertig' : status(k) === 'frei';
  const nextGame = () => TILES.find(k => isOpen(k) && !isDone(k)) || null;

  // ---------- Aufbau ----------
  // Spalten nach Bildschirmform (breit 4 × 2, iPad quer 3 × 3, hochkant 2 × 4); die Bildgröße ergibt sich aus Kachelgröße und Zeilenzahl
  function fitMenu(cap = 6) {                                               // wie fit(), aber ohne Platz für die Parkfläche
    const iw = innerWidth, ih = innerHeight, a = iw / ih;
    cols = a >= 1.6 ? 4 : a >= 0.9 ? 3 : 2;
    const rows = Math.ceil(TILES.length / cols), wmin = cols * 47 + (cols - 1) * 5 + 12, hmin = 15 + rows * 42 + (rows - 1) * 5 + 6;
    let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
    if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
    W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
    cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
  }
  function build() {
    fitMenu(); layout(false);
    for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) bctx.drawImage(pick(bauTiles.gravel), c * G + i * T, r * G + j * T);
    bctx.fillStyle = 'rgba(40,44,50,.45)'; bctx.fillRect(0, 0, W, H);
    const rows = Math.ceil(TILES.length / cols), m = 6, gap = 5, top = 15;
    const tw = Math.min(Math.floor((W - 2 * m - (cols - 1) * gap) / cols), 64), th = Math.min(Math.floor((H - top - m - (rows - 1) * gap) / rows), 52);
    const gw = cols * tw + (cols - 1) * gap, gh = rows * th + (rows - 1) * gap, x0 = Math.round((W - gw) / 2), y0 = top + Math.max(0, Math.round((H - top - m - gh) / 2));
    tiles = TILES.map((k, i) => {                                           // unvollständige letzte Reihe in der Mitte
      const r = Math.floor(i / cols), inRow = Math.min(cols, TILES.length - r * cols), off = Math.round((cols - inRow) * (tw + gap) / 2);
      return { k, x: x0 + off + (i % cols) * (tw + gap), y: y0 + r * (th + gap), w: tw, h: th };
    });
  }
  function enter() {
    Hof.load(); going = false; pressed = null; shake = []; wob = 0; pageT = 0;
    build(); show('mhud');
    setTimeout(() => { const n = nextGame(); if (!n || going) return; if (n === 'korn') say(kornStatus() === 'bauen' ? (Hof.farmRail().done ? 'Bau am Bauernhof die Verladestation!' : 'Bau ein Gleis zum Bauernhof!') : kornStatus() === 'auftrag' ? 'Hol neues Getreide vom Bauernhof!' : kornStatus() === 'bereit' ? 'Fahr den Getreidezug zum Silo!' : 'Lade das Getreide auf die Lastwagen!'); else if (BUILD[n]) say(n === 'rampe' && stationExt().ramp ? 'Jetzt bauen wir den Parkplatz!' : n === 'rampe' ? 'Jetzt kannst du die Autorampe bauen!' : 'Jetzt kannst du ein Silo bauen!'); else sayWord(NAMES[n]); }, 700);
  }
  function exit() { hide('mhud'); }

  // ---------- Eingabe ----------
  function buildTap(k, i) {
    const bs = buildStatus(k);
    if (k === 'silo') {
      if (bs === 'fertig') { shake[i] = .5; sfx.honk(); say('Das Silo ist fertig!'); return; }
      if (bs === 'reihe') { shake[i] = .5; sfx.beep(); say('Spiel erst alle anderen Spiele, dann bauen wir ein Silo!'); return; }
      if (!SILO_URL) { shake[i] = .5; sfx.beep(); say('Das Silo bauen wir bald!'); return; }
      going = true; pressed = { i, t: 0 }; sfx.enter(); say('Silo bauen!'); goBuild(SILO_URL, 30, 20, F => { const r = R; R = F; try { PICS.silo(0, 0); } finally { R = r; } }); return;
    }
    if (bs === 'fertig') { shake[i] = .5; sfx.honk(); say('Autorampe und Parkplatz sind fertig!'); return; }
    if (bs === 'bauen') { going = true; pressed = { i, t: 0 }; }
    else shake[i] = .5;
    buildLocked();
  }
  function kornTap(i) {
    const ks = kornStatus();
    if (ks === 'voll') { going = true; pressed = { i, t: 0 }; sfx.enter(); say('Getreide umladen!'); goBuild(KORN_URL, 30, 20, F => { const r = R; R = F; try { PICS.korn(0, 0); } finally { R = r; } }); return; }
    if (ks === 'bauen') { going = true; pressed = { i, t: 0 }; sfx.enter(); say(Hof.farmRail().done ? 'Zum Bauernhof! Dort bauen wir die Verladestation.' : 'Zum Bauernhof! Dort bauen wir ein Gleis.'); goBuild('../../../hof.html#verladung', 30, 20, F => { const r = R; R = F; try { PICS.verlade(0, 0); } finally { R = r; } }); return; }
    if (ks === 'bereit') { going = true; pressed = { i, t: 0 }; sfx.enter(); say('Der Getreidezug ist da! Fahr ihn zum Silo!'); goBuild('../silo/index.html?ort=bahnhof&zug=1', 30, 20, F => { const r = R; R = F; try { PICS.auftrag(0, 0); } finally { R = r; } }); return; }
    if (ks === 'auftrag') { going = true; pressed = { i, t: 0 }; sfx.enter(); const g = Hof.grain().ph === 'leer' ? Hof.startGrainOrder() : Hof.grain();
      say('Wir brauchen drei Wagen ' + WORDS[g.crop][1] + '! Zum Bauernhof!'); goBuild('../../../hof.html#zug', 30, 20, F => { const r = R; R = F; try { PICS.auftrag(0, 0); } finally { R = r; } }); return; }
    shake[i] = .5; sfx.beep();
    if (ks === 'silo') { say('Erst das Silo bauen!'); const j = tiles.findIndex(t => t.k === 'silo'); if (j >= 0) shake[j] = .8; return; }
    say('Bald holen wir neues Getreide vom Bauernhof!');
  }
  function buildLocked() {
    const e = stationExt();
    if (!e.ramp) {
      if (rampOpen()) { sfx.enter(); say('Autorampe bauen!'); goBuild('../rampe/index.html?ort=bahnhof', RAMP_SIGN_W, RAMP_SIGN_H, F => drawRampSign(F, 0, 0, stationRounds(), true)); return; }
      const left = RAMP_ROUNDS - stationRounds(); sfx.beep();
      say(left === 1 ? 'Noch einmal spielen, dann kannst du die Autorampe bauen!' : 'Noch ' + left + ' mal spielen, dann kannst du die Autorampe bauen!');
      return;
    }
    const names = ['baggern', 'beton', 'markieren'], n = names[e.park]; if (!n) return;
    sfx.enter(); sayWord('parking'); goBuild('../' + n + '/index.html?ort=parken', PARK_SIGN_W, PARK_SIGN_H, F => drawParkSign(F, 0, 0, e.park));
  }
  function onPointer(type, x, y) {
    if (type !== 'down' || going) return true;
    const i = tiles.findIndex(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h); if (i < 0) return true;
    const k = tiles[i].k;
    if (k === 'korn') { kornTap(i); return true; }
    if (BUILD[k]) { buildTap(k, i); return true; }
    const st = status(k);
    if (st === 'frei') {
      going = true; pressed = { i, t: 0 }; sfx.enter(); sayWord(NAMES[k]);
      setTimeout(() => go(VARIANTS[k]), 450);
    } else if (st === 'reihe') {
      shake[i] = .5; sfx.beep(); say('Spiel erst die anderen Spiele!');
    } else {                                                               // Autos/Autozug ohne Rampe und Parkfläche
      shake[i] = .5; sfx.beep(); say('Erst die Autorampe bauen!');
      const j = tiles.findIndex(t => t.k === 'rampe'); if (j >= 0) shake[j] = .8;
    }
    return true;
  }

  // ---------- Zeichnen ----------
  function lock(x, y) {                                                       // Vorhängeschloss 7 × 9
    R('#8a8f94', x + 1, y, 5, 1); R('#8a8f94', x, y + 1, 1, 3); R('#8a8f94', x + 6, y + 1, 1, 3); R('#8a8f94', x + 1, y + 1, 1, 1); R('#8a8f94', x + 5, y + 1, 1, 1);
    R('#5a3d00', x, y + 4, 7, 5); R('#ffd23f', x + 1, y + 5, 5, 3); R('#5a3d00', x + 3, y + 6, 1, 2);
  }
  function tileDraw(t, i, time) {
    const k = t.k, build = !!BUILD[k], st = build ? buildStatus(k) : status(k), done = isDone(k), open = isOpen(k), next = nextGame() === k;
    const sh = shake[i] > 0 ? Math.round(Math.sin(shake[i] * 50) * 2) : 0;
    const pr = pressed && pressed.i === i ? Math.round(Math.min(1, pressed.t * 6) * 2) : 0;
    const bob = next && !going ? Math.round(Math.abs(Math.sin(time / 300)) * 2) : 0;
    const x = t.x + sh, y = t.y - bob + pr, w = t.w, h = t.h;
    R('rgba(0,0,0,.35)', x + 1, y + 2 + bob - pr, w, h);
    const glow = next && !going && Math.sin(time / 180) > 0;
    R(glow ? '#ffd23f' : open ? '#5a3b1c' : '#4a4f55', x - 1, y - 1, w + 2, h + 2);
    R(open ? (done ? '#e4f4d4' : '#fff8e0') : '#9a9fa4', x, y, w, h);
    const px = x + Math.round((w - 30) / 2), py = y + 3;
    if (build) {                                                               // Baustellen-Band gelb-schwarz oben
      for (let j = 0; j < w; j += 4) { R('#f5b700', x + j, y, Math.min(2, w - j), 2); R('#222', x + j + 2, y, Math.min(2, Math.max(0, w - j - 2)), 2); }
      const e = stationExt();
      if (k === 'silo') PICS.silo(px, py + 1);
      else if (!e.ramp || done) { const sx = x + Math.round((w - RAMP_SIGN_W) / 2); drawRampSign(R, sx, y + Math.round((h - 10 - RAMP_SIGN_H) / 2), done ? RAMP_ROUNDS : stationRounds(), open); }
      else { const sx = x + Math.round((w - PARK_SIGN_W) / 2); drawParkSign(R, sx, y + 3, e.park); }
    } else if (k === 'korn' && kornStatus() === 'bauen') { for (let j = 0; j < w; j += 4) { R('#f5b700', x + j, y, Math.min(2, w - j), 2); R('#222', x + j + 2, y, Math.min(2, Math.max(0, w - j - 2)), 2); } PICS.verlade(px, py + 1); }
    else if (k === 'korn' && ['auftrag', 'bereit'].includes(kornStatus())) PICS.auftrag(px, py);
    else PICS[k](px, py);
    if (k === 'korn' && !open) { R('rgba(70,74,80,.55)', x, y, w, h - 10); if (kornStatus() === 'silo') lock(x + Math.round(w / 2) - 3, y + Math.round((h - 10) / 2) - 4); }
    else if (build && !open) { if (k === 'silo') { R('rgba(70,74,80,.55)', x, y + 2, w, h - 12); lock(x + Math.round(w / 2) - 3, y + Math.round((h - 10) / 2) - 4); } }
    else if (!open) {
      R('rgba(70,74,80,.55)', x, y, w, h - 10);
      lock(x + Math.round(w / 2) - 3, y + Math.round((h - 10) / 2) - 4);
    }
    const nm = LABEL[k] || WORDS[NAMES[k]][0], ww = wordW3(nm);
    word3(nm, x + Math.round((w - ww) / 2), y + h - 8, open ? '#3a2a10' : '#d8dbde');
    if (done) {                                                                  // grüner Haken oben rechts (8 × 8, überdeckt das Bild nicht)
      R('#2b6a3a', x + w - 9, y + 1, 8, 8); R('#3fa055', x + w - 8, y + 2, 6, 6);
      [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2]].forEach(([cx, cy]) => R('#fff', x + w - 8 + cx - (cx > 2 ? 0 : 0), y + 1 + cy - 1, 1, 1));
    }
  }
  function update(dt) {
    pageT += dt; wob = Math.max(0, wob - dt);
    shake = shake.map(v => (v > 0 ? Math.max(0, v - dt) : 0));
    if (pressed) pressed.t += dt;
  }
  function draw(time) {
    ctx.drawImage(bg, 0, 0);
    tiles.forEach((t, i) => tileDraw(t, i, time));
  }
  return { enter, update, draw, resize: build, exit, onPointer, status, buildStatus, nextGame, order: ORDER, tiles: TILES, _dbg: () => ({ tiles, st: TILES.map(k => k === 'korn' ? kornStatus() : BUILD[k] ? buildStatus(k) : status(k)), next: nextGame(), done: doneList(), W, H }) };
})();
