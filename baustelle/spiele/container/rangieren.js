/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE RANGIEREN (Michael 09.12., zweite Fassung; Regeln in glogik.js, node gpruefen.js)
   Von oben, Gleis 2 in der Mitte, Gleis 1 oben und Gleis 3 unten mit Weichen auf beiden Seiten (links nur Kulisse).
   Vorspann (nur beim ersten Öffnen einer Runde): gleichzeitig schiebt rote Lok A 2 Wagen von rechts auf Gleis 1 (kuppelt ab, fährt nach rechts weg) und zieht rote Lok B
   3 Wagen von links auf Gleis 3 (bleibt = Rangierlok); sind beide fertig, kommt die blaue Zuglok von rechts auf Gleis 2 und wartet (Front links).
   Gesuchte Zahl: Sprechblase links an der blauen Lok und gelber Umriss hinter dem Zug (Ziffern doppelt groß, Michael: besser lesbar).
   Bedienung: Fahrhebel unten (Knauf wischen oder antippen: links / Halt / rechts, Michael 09.12. wie im Weichen-Bauspiel) fährt die rote Lok, sie hält von selbst (Ende, Weiche falsch, Anstoßen); Stellhebel rechts neben der Weiche antippen (oberer Hebel = Gleis 1,
   unterer = Gleis 3, nochmal = Gleis 2; Hebel kippt zur Weiche, Lampe grün); Kupplung antippen = abkuppeln. Ankuppeln beim Anstoßen von selbst, an der blauen Lok nur mit der gesuchten Zahl vorne.
   Hinweise nach 6 s Stillstand oder 2 Fehlern (glogik hint): Weiche, Hebelseite oder Kupplung blinkt. 5 Wagen an der blauen Lok = sie fährt weg, 1 Stern.
   Zwischenstand ops.run (glogik save), nach jedem Halt gespeichert.
   ===================================================================== */
const Rangieren = (() => {
  const L = RangierLogik, SWr = L.XR + 4, SHr = 132, SPD = 34, ISPD = 70, WL = 17, WH = 13;
  const COLS = ['#c0392b', '#2e86c1', '#27ae60', '#d68910', '#8e44ad', '#16a085', '#a04000'];
  const DIGS = { 0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111'] };
  let g, s, phase = 'intro', idle = 0, paused = false, startedAs = null, winTimer = null, fails = 0, lv = 0, wob = { sw: 0, t: 0 }, intro = null, blueX = null, outX = 0, sayT = 0;
  const persist = () => Hof.setStationOps(L.save(s));
  const hud = () => { $('kcount').textContent = s.k + '/' + L.N; };
  // ---------- Bild ----------
  function fit(cap = 6) {
    const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SWr + 4, hmin = SHr + 22;
    let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
    if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
    W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
    cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
  }
  function geo() {
    const ox = Math.round((W - SWr) / 2) + 2, oy = Math.max(22, Math.round((H - SHr) / 2) + 4), y1 = oy + 22, y2 = y1 + L.DY, y3 = y2 + L.DY;
    const lp = { x: ox + Math.round(L.XR / 2) - 48, y: y3 + 20, w: 96, h: 40 };
    return { ox, oy, y1, y2, y3, lp, lx: lp.x + 48, ly: lp.y + 27 };
  }
  const yOf = t => t === 1 ? g.y1 : t === 3 ? g.y3 : g.y2;
  function P(route, d) { const a = L.at(route, d); return { x: g.ox + a.x, y: route === 2 ? g.y2 : g.y2 + (yOf(route) - g.y2) * a.f }; }
  // Stellhebel der rechten Weiche zu Gleis t (Michael: Hebel neben der Weiche, klar wo man tippt): rechts der Weiche über bzw. unter Gleis 2
  const stand = t => ({ x: g.ox + L.XJ + 20, y: t === 1 ? g.y2 - 19 : g.y2 + 19 });
  // Fahrhebel (Michael: wischen wie beim Weichen-Bauspiel): Knauf in einer Rinne, Raststellen links / Halt / rechts
  const NU = { '-1': .14, '0': .5, '1': .86 }, notchOf = u => u < .32 ? -1 : u < .68 ? 0 : 1;
  const levU = x => clamp((x - g.lp.x) / g.lp.w, NU[-1], NU[1]);
  let lev = { u: .5, drag: false };
  function paint() {
    for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) bctx.drawImage(pick(bauTiles.gravel), c * G + i * T, r * G + j * T);
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    const straight = (x0, x1, y) => { B('#6a655e', x0, y - 8, x1 - x0, 17); B('#c4beb6', x0, y - 7, x1 - x0, 15); for (let x = x0 + 1; x < x1 - 2; x += 5) B('#6b4423', x, y - 7, 3, 15); B('#3d444b', x0, y - 5, x1 - x0, 2); B('#3d444b', x0, y + 4, x1 - x0, 2); };
    const X = x => g.ox + x;
    for (const t of [1, 3]) { drawTrackDiag(B, X(L.XS), yOf(t), X(L.XJ), g.y2, 15); drawTrackDiag(B, X(L.XL - 20), g.y2, X(L.XL), yOf(t), 15); }
    straight(0, W, g.y2);
    for (const t of [1, 3]) {
      straight(X(L.XL), X(L.XS) + 1, yOf(t));
      drawTrackDiagRails(B, X(L.XS), yOf(t), X(L.XJ), g.y2, 15); drawTrackDiagRails(B, X(L.XL - 20), g.y2, X(L.XL), yOf(t), 15);
      drawSwitchStand(B, X(L.XL - 14), t === 1 ? g.y2 - 15 : g.y2 + 10);              // linke Weichen: Kulisse
    }
  }
  // ---------- Fahrzeuge zeichnen ----------
  function num(n, cx, cy, col, sc = 2) {
    if (n === null || n === undefined) return;
    const t = String(n), gl = ch => ch === '1' ? ['01', '11', '01', '01', '01'] : DIGS[ch];   // schmale 1, damit 10–19 gut auf den Wagen passen
    const w = [...t].reduce((a, ch) => a + gl(ch)[0].length * sc + sc, -sc); let x = Math.round(cx - w / 2); const y = Math.round(cy - 5 * sc / 2);
    for (const ch of t) { const G2 = gl(ch); G2.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') R(col, x + i * sc, y + j * sc, sc, sc); }); x += (G2[0].length + 1) * sc; }
  }
  function wagon(cx, cy, n) {
    const x = Math.round(cx - WL / 2), y = Math.round(cy - WH / 2);
    R('rgba(0,0,0,.25)', x + 1, y + 2, WL, WH); R('#2b2b2b', x, y, WL, WH); R(COLS[n % COLS.length], x + 1, y + 1, WL - 2, WH - 2);
    R('#ffffff', x + 1, y + 1, WL - 2, WH - 2); R(COLS[n % COLS.length], x + 1, y + 1, WL - 2, 1); R(COLS[n % COLS.length], x + 1, y + WH - 2, WL - 2, 1);
    num(n, cx, cy, '#111111');
  }
  function loco(cx, cy, red, frontRight) {
    const x = Math.round(cx - WL / 2), y = Math.round(cy - WH / 2), dk = red ? '#7a1010' : '#173f80', lt = red ? '#d63a2f' : '#2a6fdb';
    R('rgba(0,0,0,.25)', x + 1, y + 2, WL, WH); R(dk, x, y, WL, WH); R(lt, x + 1, y + 1, WL - 2, WH - 2);
    const fx = frontRight ? x + WL - 6 : x + 2; R('#9fe3ff', fx, y + 2, 4, WH - 4); R('#333', frontRight ? x + 2 : x + WL - 6, y + 3, 4, WH - 6);
    R('#ffe066', frontRight ? x + WL - 1 : x, y + 1, 1, 2); R('#ffe066', frontRight ? x + WL - 1 : x, y + WH - 3, 1, 2);
  }
  function coupler(x, y, col) { R(col, Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
  // ---------- Ablauf ----------
  function begin() {
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    s = L.restore(Hof.save.station.ops && Hof.save.station.ops.run);
    build(); show('khud');
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); hud(); startIntro(); return; }
    hud(); if (L.done(s)) { finishRound(); return; }
    phase = 'play'; blueX = L.BLUE_X; idle = 0; setTimeout(() => say('Häng die ' + L.next(s) + ' an die blaue Lok!'), 600);
  }
  function build() { fit(); layout(false); g = geo(); paint(); }
  // Vorspann: Fahrzeuge folgen Pfaden in logischen Koordinaten (Gleis, d bzw. x)
  function startIntro() {
    phase = 'intro'; lv = 0;
    const A = s.p1.map(p => p[0]);                                               // [0] rechts (bei x 71), [1] links (x 53)
    intro = { t: 0, a: { d: -30, cars: A, stage: 0 }, b: { x: -60, on: true }, blue: { x: L.XR + 30, on: false }, say: false };
    s = Object.assign({}, s, { sw: 1 });
    sfx.honk();
  }
  function introStep(dt) {
    const I = intro, aEnd = L.dSide(L.XL + L.H + 2 * L.U);                        // Lok A hält, wenn ihre Wagen bei x 53/71 stehen
    if (I.a.stage === 0) { I.a.d = Math.min(aEnd, I.a.d + ISPD * dt); if (I.a.d >= aEnd) { I.a.stage = 1; I.a.wait = .5; sfx.bonk(); } }
    else if (I.a.stage === 1) { I.a.wait -= dt; if (I.a.wait <= 0) { I.a.stage = 2; sfx.click(); } }
    else if (I.a.stage === 2) { I.a.d -= ISPD * dt; if (I.a.d < -30) I.a.stage = 3; }
    if (I.b.on && I.b.x < 145) I.b.x = Math.min(145, I.b.x + ISPD * dt);
    if (I.a.stage === 3 && !I.blue.on && I.b.x >= 145) { I.blue.on = true; s = Object.assign({}, s, { sw: 2 }); sfx.honk(); }
    if (I.blue.on) { I.blue.x = Math.max(L.BLUE_X, I.blue.x - ISPD * dt); if (I.blue.x <= L.BLUE_X) { intro = null; phase = 'play'; blueX = L.BLUE_X; persist(); idle = 0; sfx.bonk(); setTimeout(() => say('Häng die Wagen der Reihe nach an die blaue Lok! Zuerst die ' + L.next(s) + '.'), 300); } }
  }
  // Lok B kommt von links über die linke Weiche auf Gleis 3 (Pfad in x: links auf Gleis 2, Schräge, Gleis 3)
  function pathB(x) {
    const xa = L.XL - 20, xb = L.XL;
    if (x <= xa) return { x: g.ox + x, y: g.y2 };
    if (x <= xb) return { x: g.ox + x, y: g.y2 + (g.y3 - g.y2) * (x - xa) / (xb - xa) };
    return { x: g.ox + x, y: g.y3 };
  }
  function lever(dir) {
    if (phase !== 'play' || dir === lv) return;
    if (dir && s.j && dir > 0) { sfx.beep(); say('Erst die rote Lok abkuppeln!'); fails++; lv = 0; return; }
    lv = dir; sfx.click();
  }
  function onEvent(ev) {
    lv = 0; lev.drag = false; persist(); hud();
    if (ev === 'ende') sfx.bonk();
    else if (ev === 'weiche') { sfx.beep(); fails++; wob.sw = .6; say('Stell die Weiche!'); }
    else if (ev === 'kuppeln') { sfx.bonk(); say('Angekuppelt!'); }
    else if (ev === 'zug') { sfx.bonk(); fails = 0; say('Angekuppelt! Jetzt die rote Lok abkuppeln.'); }
    else if (ev === 'falsch') { sfx.beep(); fails++; say('Erst die ' + L.next(s) + '!'); }
    else if (ev === 'leer') { sfx.beep(); say('Hol erst einen Wagen!'); }
    else if (ev === 'fest') { sfx.beep(); say('Erst abkuppeln!'); }
  }
  // Kupplungen der roten Lok (j, Bildpunkt); ok = lässt sich gerade lösen (Michael: großes Feld daneben, nur wenn schaltbar),
  // Feld (bx, by) über dem Gleis (Gleis 3: darunter), Linie zur Kupplung
  function couplings() {
    const u = L.units(s), out = [], side = s.r === 3 ? 1 : -1;
    for (let j = 0; j < s.c.length; j++) { const a = P(s.r, u[j]), b = P(s.r, u[j + 1]); out.push({ j, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
    if (s.j) { const a = P(2, u[u.length - 1]); out.push({ j: s.c.length, x: a.x - L.H, y: a.y }); }
    out.forEach(c => { c.ok = phase === 'play' && !lv && !L.uncouple(s, c.j).why; c.bx = c.x; c.by = c.y + side * 14; });
    return out;
  }
  function onPointer(type, x, y) {
    if (paused || startedAs !== 'g' || phase !== 'play') return true;
    idle = 0;
    // Fahrhebel: antippen oder wischen; beim Loslassen rastet er in der nächsten Stellung ein
    if (type === 'move' || type === 'up') {
      if (lev.drag) { if (type === 'move') { lev.u = levU(x); lever(notchOf(lev.u)); } else lev.drag = false; }
      return true;
    }
    if (type !== 'down') return true;
    const P0 = g.lp;
    if (x >= P0.x - 4 && x <= P0.x + P0.w + 4 && y >= P0.y - 4 && y <= P0.y + P0.h + 4) { lev.drag = true; lev.u = levU(x); lever(notchOf(lev.u)); return true; }
    // Kupplungen (nur im Stand)
    if (!lv) for (const c of couplings()) if (c.ok && ((Math.abs(x - c.bx) <= 7 && Math.abs(y - c.by) <= 7) || (Math.abs(x - c.x) <= 6 && Math.abs(y - c.y) <= 8))) {
      const r = L.uncouple(s, c.j);
      if (r.why) { sfx.beep(); fails++; say(r.why === 'hier' ? 'Hier können die Wagen nicht stehen bleiben!' : r.why === 'falsch' ? 'Das passt noch nicht! Nur die ' + L.next(s) + '.' : ''); return true; }
      s = r.s; sfx.click(); fails = 0; persist(); hud();
      if (r.added) { say(r.done ? 'Der Zug ist fertig!' : 'Prima! Jetzt die ' + L.next(s) + '.'); if (r.done) { phase = 'out'; outX = 0; sfx.honk(); } }
      else say('Abgekuppelt!');
      return true;
    }
    // Weiche rechts: Stellhebel (oder die Schräge) antippen
    for (const t of [1, 3]) {
      const st = stand(t), mid = P(t, L.DJ + L.LD / 2);
      if ((Math.abs(x - st.x) <= 10 && Math.abs(y - st.y) <= 11) || (Math.abs(x - mid.x) <= 10 && Math.abs(y - mid.y) <= 7)) {
        const r = L.setSwitch(s, s.sw === t ? 2 : t);
        if (r.why) { sfx.beep(); wob.sw = .6; say('Die Weiche ist besetzt!'); return true; }
        s = r.s; sfx.click(); persist(); say(s.sw === 2 ? 'Gleis zwei' : s.sw === 1 ? 'Gleis eins' : 'Gleis drei'); return true;
      }
    }
    // Wagen / Loks antippen = vorlesen
    const u = L.units(s);
    for (let i = 0; i < s.c.length; i++) { const p = P(s.r, u[i + 1]); if (Math.abs(x - p.x) <= 9 && Math.abs(y - p.y) <= 7) { say(String(s.c[i])); return true; } }
    for (const t of [1, 3]) for (const q of (t === 1 ? s.p1 : s.p3)) { const p = P(t, q[1]); if (Math.abs(x - p.x) <= 9 && Math.abs(y - p.y) <= 7) { say(String(q[0])); return true; } }
    if (Math.abs(x - (g.ox + L.BLUE_X)) <= 22 && Math.abs(y - g.y2) <= 14) { say('Die ' + L.next(s) + ' kommt als Nächstes!'); return true; }
    return true;
  }
  function update(dt) {
    if (paused || !g || startedAs !== 'g') return;
    idle += dt; wob.sw = Math.max(0, wob.sw - dt);
    if (phase === 'intro' && intro) introStep(dt);
    if (phase === 'play' && lv) { const r = L.move(s, lv, SPD * dt); s = r.s; idle = 0; if (r.ev) onEvent(r.ev); }
    if (!lev.drag) lev.u += clamp(NU[lv] - lev.u, -dt * 2.4, dt * 2.4);           // Knauf rastet ein bzw. springt nach dem Halt zurück
    if (phase === 'out') { outX += 45 * dt; if (outX > L.BLUE_X + L.U * 6 + 30) finishRound(); }
    setEngine(phase === 'intro' || phase === 'out' || !!lv, true, 40);
  }
  function finishRound() {
    phase = 'done'; setEngine(false, false); hide('khud'); Hof.finishStationRound('rangieren'); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .45, h = phase === 'play' && !lv && (idle > 6 || fails >= 2) ? L.hint(s) : null, hb = h && blink;
    // rechte Weiche: Stellböcke und befahrener Weg (gelb)
    const swCol = '#ffd23f', jx = g.ox + L.XJ;
    if (s.sw === 2) R(swCol, jx - 22, g.y2 - 1, 24, 2);
    else { for (let i = 0; i <= 20; i++) { const p = P(s.sw, L.DJ + L.LD * i / 20); R(swCol, Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2); } }
    for (const t of [1, 3]) {                                                    // Stellhebel: Sockel, Stellseil zur Weiche, Hebel kippt zur Weiche hin, Lampe
      const st = stand(t), on = s.sw === t, dx = wob.sw ? Math.round(Math.sin(wob.sw * 40)) : 0, x = Math.round(st.x) + dx, y = Math.round(st.y), sg = t === 1 ? 1 : -1;
      if (hb && h.type === 'weiche' && (h.r === t || (h.r === 2 && s.sw === t))) R('rgba(126,217,87,.6)', x - 10, y - 11, 21, 22);
      for (let i = 0; i < 14; i += 2) R('#6b6f75', jx + 3 + Math.round((x - 4 - jx - 3) * i / 14), Math.round(g.y2 + sg * 5 + (y + sg * 2 - g.y2 - sg * 5) * i / 14), 1, 1);
      R('#1d1d1d', x - 7, y + 2, 14, 7); R('#5a3b1c', x - 6, y + 3, 12, 5);                        // Sockel
      const tip = on ? -5 : 5;                                                    // auf Abzweig kippt der Hebel nach links (zur Weiche), sonst nach rechts
      for (let i = 0; i < 9; i++) R('#dcdcdc', x + Math.round(tip * i / 9), y + 2 - i, 2, 1);
      for (let i = 1; i < 9; i += 3) R('#c0392b', x + Math.round(tip * i / 9), y + 2 - i, 2, 1);
      R('#7a1010', x + tip - 2, y - 9, 5, 4); R('#d63a2f', x + tip - 1, y - 8, 3, 2);                 // Griff
      R('#1d1d1d', x + 8, y + 1, 5, 5); R(on ? '#7ed957' : '#c0392b', x + 9, y + 2, 3, 3);          // Lampe: grün = Weiche führt auf Gleis t
    }
    // abgestellte Wagen
    for (const t of [1, 3]) for (const q of (t === 1 ? s.p1 : s.p3)) { if (intro && t === 1 && intro.a.stage < 2) continue; const p = P(t, q[1]); wagon(p.x, p.y, q[0]); }
    // blauer Zug (Front links) mit angehängten Wagen
    if (phase !== 'intro' || (intro && intro.blue.on)) {
      const bx = phase === 'intro' ? intro.blue.x : L.BLUE_X - outX, N = L.nums(s);
      loco(g.ox + bx, g.y2, false, false);
      for (let i = 0; i < s.k; i++) { const cx = g.ox + bx + L.U * (i + 1); coupler(cx - L.H, g.y2, '#333'); wagon(cx, g.y2, N[i]); }
      if (phase === 'play' && s.k < L.N && !s.j) {                              // gelber Umriss mit der gesuchten Zahl
        const cx = g.ox + bx + L.U * (s.k + 1), x0 = Math.round(cx - WL / 2), y0 = g.y2 - Math.round(WH / 2);
        for (let i = 0; i < WL; i += 2) { R('#ffd23f', x0 + i, y0, 1, 1); R('#ffd23f', x0 + i, y0 + WH - 1, 1, 1); } for (let j = 0; j < WH; j += 2) { R('#ffd23f', x0, y0 + j, 1, 1); R('#ffd23f', x0 + WL - 1, y0 + j, 1, 1); }
        num(N[s.k], cx, g.y2, '#ffd23f');
      }
      if (phase === 'play' && s.k < L.N) {                                       // Sprechblase links an der blauen Lok
        const bxx = g.ox + 1, byy = g.y2 - 36, w = 26, hh = 20;
        R('#1d1d1d', bxx - 1, byy - 1, w + 2, hh + 2); R('#ffffff', bxx, byy, w, hh); R('#ffffff', bxx + 18, byy + hh, 4, 3); R('#ffffff', bxx + 20, byy + hh + 3, 3, 3);
        num(N[s.k], bxx + w / 2, byy + hh / 2, '#1d1d1d');
      }
    }
    // Vorspann: Lok A mit Wagen, Lok B mit Wagen
    if (intro) {
      const A = intro.a;
      if (A.stage < 3) { const p = P(1, A.d); loco(p.x, p.y, true, true); if (A.stage < 2) A.cars.forEach((n, i) => { const q = P(1, A.d + L.U * (i + 1)); coupler((p.x + q.x) / 2, q.y, '#333'); wagon(q.x, q.y, n); }); }
      if (intro.b.on) { const p = pathB(intro.b.x); loco(p.x, p.y, true, true); s.c.forEach((n, i) => { const q = pathB(intro.b.x - L.U * (i + 1)); wagon(q.x, q.y, n); }); }
    } else {
      // rote Rangierlok mit Wagen
      const u = L.units(s), lp = P(s.r, u[0]);
      loco(lp.x, lp.y, true, true);
      s.c.forEach((n, i) => { const q = P(s.r, u[i + 1]); wagon(q.x, q.y, n); });
      if (phase === 'play') for (const c of couplings()) {
        coupler(c.x, c.y, '#333');
        if (!c.ok) continue;
        const hot = hb && h.type === 'kupplung' && h.j === c.j, bx = Math.round(c.bx), by = Math.round(c.by), dir = c.by > c.y ? 1 : -1;
        for (let yy = Math.round(c.y) + dir * 2; yy !== by - dir * 5; yy += dir) R('#1d1d1d', bx, yy, 1, 1);          // Linie zur Kupplung
        R('#1d1d1d', bx - 6, by - 6, 13, 13); R(hot ? '#7ed957' : '#ffd23f', bx - 5, by - 5, 11, 11);                // Feld zum Abkuppeln
        R('#1d1d1d', bx - 4, by - 1, 3, 3); R('#1d1d1d', bx + 2, by - 1, 3, 3); R('#1d1d1d', bx - 1, by, 3, 1);     // Kupplungs-Bild: zwei Haken
      }
    }
    // Fahrhebel wie im Weichen-Bauspiel: Holzkasten, Rinne, oben Bilder (Pfeil links, Halt, Pfeil rechts), roter Knauf zum Wischen
    const P0 = g.lp, ly = g.ly, ux = u => Math.round(P0.x + u * P0.w);
    R('rgba(0,0,0,.3)', P0.x + 2, P0.y + 2, P0.w, P0.h); R('#5a3b1c', P0.x, P0.y, P0.w, P0.h); R('#d9c8a0', P0.x + 2, P0.y + 2, P0.w - 4, P0.h - 4);
    R('#7a6a4a', ux(NU[-1]), ly - 3, ux(NU[1]) - ux(NU[-1]), 6);
    for (const n of [-1, 0, 1]) {
      const cx = ux(NU[n]), cy = P0.y + 10, on = lv === n;
      if (on) R('#ffd23f', cx - 10, cy - 8, 20, 16);
      if (hb && h.type === 'hebel' && h.dir === n) R('#7ed957', cx - 10, cy - 8, 20, 16);
      if (n === 0) { R('#8e1f1f', cx - 6, cy - 6, 12, 12); R('#d83a3a', cx - 5, cy - 5, 10, 10); R('#ffffff', cx - 4, cy - 1, 8, 2); }
      else for (let i = 0; i < 7; i++) R('#2f9e44', cx - n * 3 + n * i, cy - (6 - i), 1, (6 - i) * 2 + 1);
    }
    const kx = ux(lev.u); R('rgba(0,0,0,.3)', kx - 4, ly - 7, 12, 18); R('#8e1f1f', kx - 6, ly - 9, 12, 18); R('#d83a3a', kx - 5, ly - 8, 10, 16); R('#ef6a6a', kx - 5, ly - 8, 2, 16);
    if (phase === 'play' && idle > 6 && h) {
      const bb = Math.round(Math.abs(Math.sin(time / 220)) * 4);
      if (h.type === 'hebel') drawArrow(ux(NU[h.dir]) - 3, P0.y - 18 - bb);
      else if (h.type === 'weiche') { const st = stand(h.r === 2 ? s.sw : h.r); drawArrow(st.x - 3, st.y - 28 - bb); }
      else { const c = couplings().find(c => c.j === h.j); if (c) drawArrow(Math.round(c.bx) - 3, Math.round(c.by) - (c.by < c.y ? 24 : -10) - bb); }
    }
  }
  function resize() { build(); }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'g' || phase === 'done' || !s) return; paused = true; lv = 0; show('gpause'); });
  $('gresume').addEventListener('click', () => { if (startedAs !== 'g') return; hide('gpause'); paused = false; });
  return { enter: () => { startedAs = 'g'; begin(); }, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, fails, lv, next: s && L.next(s), hint: s && phase === 'play' ? L.hint(s) : null,
      lever: g && { l: { x: g.lp.x + NU[-1] * g.lp.w, y: g.ly }, m: { x: g.lp.x + NU[0] * g.lp.w, y: g.ly }, r: { x: g.lp.x + NU[1] * g.lp.w, y: g.ly } }, levU: lev.u,
      stands: g && { 1: stand(1), 3: stand(3) }, couplings: g && s && phase === 'play' ? couplings() : [] }) };
})();
