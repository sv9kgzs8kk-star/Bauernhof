/* =====================================================================
   FAHRT ZUM EINSATZ MIT RETTUNGSGASSE (#164, Michael 16.12.: Variante A, nur etwa jedes 4. Mal; die Wache entscheidet und hängt &fahrt=1 an)
   Straße von oben mit 2 Spuren in Fahrtrichtung (rechts), Standstreifen und Leitplanke. Der Rettungswagen fährt mit dem Fahrhebel unten links
   (wie im Weichen-Bauspiel: Halt, langsam, schnell; wischen oder antippen, rastet ein). Vorne stehen 2 Staus.
   Ohne Martinshorn hält der Wagen von selbst hinter dem Stau (kein Unfall, kein Scheitern), die Kollegin sagt: „Mach das Martinshorn an!“,
   der Knopf unten rechts blinkt. Martinshorn (Knopf oder Wagen antippen) = 3 s Tatütata: Autos in der Nähe fahren zur Seite
   (obere Spur nach oben, untere nach unten) = Rettungsgasse in der Mitte, der Wagen fährt hindurch; dahinter rücken die Autos wieder zurück.
   Am gelben Feld hält der Wagen von selbst („Wir sind da!“), Abblende, dann beginnt der Einsatz wie sonst.
   Alles in Welt-Pixeln (x nach rechts); Kamera folgt dem Wagen. Bild der Straße einmal vorgezeichnet (wbg), bei Drehen neu.
   ===================================================================== */
const Fahrt = (() => {
  const K = 2, AW = 18 * K, AH = 10 * K, CL = 30, CH = 14, SHIFT = 11;      // Rettungswagen von oben (drawAmbTop, gedreht, doppelt), Autos
  const SPEED = [0, 50, 110], NOTCH_U = [.12, .5, .88], BAR = 64, SIREN = 3.2;
  const J = [{ x0: 360, cars: [[0, 0], [0, 40], [1, 14], [1, 54]] },                     // Stau 1: je Spur 2 Autos (Spur, Abstand)
             { x0: 820, cars: [[0, 0], [0, 40], [0, 80], [1, 16], [1, 56], [1, 96]] }];   // Stau 2: je Spur 3 Autos
  const DEST = 1240, COLS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#546e7a', '#f4f4f4'];
  let active = false, done = null, wbg = null, wctx = null, g, amb, cars, jams, lev, sirenT, t, said, blockT, endT, fade, camX, idle, hintT, horn;
  const lerp = (a, b, k) => a + (b - a) * k;
  const ambY = () => lerp(g.yL, g.yM, amb.m);
  const carY = c => (c.lane ? g.yL : g.yU) + (c.lane ? 1 : -1) * c.off * SHIFT;

  function geo() {
    const area = H - BAR, rh = 72, rt = Math.round((area - rh) / 2);
    const pw = Math.round(Math.min(190, W * 0.55)), panel = { x: 8, y: H - BAR + 6, w: pw, h: BAR - 12 };
    return { rt, rh, yU: rt + 24, yL: rt + 48, yM: rt + 36, panel, horn: { x: W - 62, y: H - BAR + 6, w: 54, h: BAR - 12 }, wl: DEST + W + 160 };
  }
  function enter(onDone) {
    done = onDone; active = true; layout(true); g = geo();
    amb = { x: 24, m: 0, v: 0 }; lev = { u: NOTCH_U[0], notch: 0, drag: false };
    let ci = 3; cars = []; jams = J.map((j, k) => {
      const list = j.cars.map(([lane, dx]) => ({ x: j.x0 + dx, lane, col: COLS[(ci = (ci * 5 + 3) % COLS.length)], off: 0, tgt: 0, delay: 0, jam: k }));
      cars.push(...list); return { k, x0: j.x0, x1: Math.max(...list.map(c => c.x + CL)), seen: false, open: false, said: false };
    });
    sirenT = 0; t = 0; said = {}; blockT = 0; endT = -1; fade = 0; camX = 0; idle = 0; hintT = 0; horn = false;
    paintWorld();
    setWordF('drive');
    setTimeout(() => sayOnce('start', 'Schnell zum Einsatz! Schieb den roten Hebel nach vorne.'), 600);
  }
  function setWordF(key) { const el = $('iword'); if (!el || !WORDS[key]) return; el.dataset.say = key; el.querySelector('.word').textContent = WORDS[key][0]; }
  function sayOnce(k, text) { if (said[k]) return; said[k] = true; say(text); }
  function siren() { for (let i = 0; i < 4; i++) { tone(466, .32, 'square', .09, i * .7); tone(622, .32, 'square', .09, i * .7 + .35); } }

  // ---------- Straße einmal vorzeichnen ----------
  function paintWorld() {
    if (!wbg) { wbg = document.createElement('canvas'); wctx = wbg.getContext('2d'); }
    wbg.width = g.wl; wbg.height = H;
    const B = (col, x, y, w, h) => { wctx.fillStyle = col; wctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    for (let y = 0; y < H; y += T) for (let x = 0; x < g.wl; x += T) wctx.drawImage(pick(tiles.grass), x, y);
    const rt = g.rt, rb = rt + g.rh;
    let s = 11; const rr = () => (s = s * 16807 % 2147483647) / 2147483647;
    B('#5d6166', 0, rt, g.wl, g.rh);                                                              // Asphalt grau mit Körnung
    for (let i = 0; i < g.wl * g.rh / 14; i++) B(rr() < 0.5 ? '#686c72' : '#53575c', Math.floor(rr() * g.wl), rt + Math.floor(rr() * g.rh), 1, 1);
    B('#ffffff', 0, rt + 11, g.wl, 1); B('#ffffff', 0, rb - 12, g.wl, 1);                       // Randlinien zum Standstreifen
    for (let x = 0; x < g.wl; x += 24) B('#ffffff', x, g.yM - 1, 12, 2);                       // Leitlinie zwischen den Spuren
    for (const y of [rt - 4, rb + 1]) { B('#9aa3ab', 0, y, g.wl, 3); B('#d0d5da', 0, y, g.wl, 1); for (let x = 4; x < g.wl; x += 16) B('#6b737a', x, y + (y < rt ? -2 : 3), 2, 2); }   // Leitplanke mit Pfosten
    const disc = (x, y, r, col) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); B(col, x - w, y + j, 2 * w + 1, 1); } };
    const tree = (x, y, r) => { disc(x + 3, y + 3, r, 'rgba(0,0,0,.2)'); disc(x, y, r, '#2f6b2a'); disc(x - 1, y - 1, r - 2, '#3f8f37'); disc(x - 2, y - 2, Math.max(1, r - 5), '#5cb04f'); };
    const bush = (x, y) => { disc(x, y, 3, '#3f8f37'); disc(x + 4, y + 1, 3, '#3f8f37'); disc(x + 1, y - 1, 1, '#5cb04f'); };
    for (let x = 10; x < g.wl; x += 26 + Math.floor(rr() * 30)) {                                 // Bäume und Büsche oben und unten
      const top = rt - 12, bot = H - BAR - (rb + 10);
      if (top > 14) { if (rr() < 0.7) tree(x, 8 + Math.floor(rr() * (top - 14)), 5 + Math.floor(rr() * 4)); else bush(x, 8 + Math.floor(rr() * (top - 10))); }
      if (bot > 14 && rr() < 0.8) { if (rr() < 0.7) tree(x + 12, rb + 12 + Math.floor(rr() * (bot - 12)), 5 + Math.floor(rr() * 4)); else bush(x + 12, rb + 10 + Math.floor(rr() * (bot - 8))); }
    }
    // Ziel: gelbes Feld auf der unteren Spur und ein Schild mit dem Bild des Einsatzes am Rand
    const dx = DEST, yb = g.yL - 12;
    for (let x = 0; x < AW + 12; x += 6) { B('#ffd23f', dx - 6 + x, yb, 4, 2); B('#ffd23f', dx - 6 + x, yb + 22, 4, 2); }
    for (let y = 0; y < 24; y += 6) { B('#ffd23f', dx - 6, yb + y, 2, 4); B('#ffd23f', dx + AW + 4, yb + y, 2, 4); }
    const sx = dx + 2, sy = Math.max(2, rt - 40);
    B('#6b737a', sx + 15, sy + 22, 3, rt - 4 - sy - 22); B('rgba(0,0,0,.25)', sx + 2, sy + 2, 32, 24); B('#ffffff', sx, sy, 32, 24); B('#1e5bb8', sx + 1, sy + 1, 30, 22);
    drawRescueEinsatzIcon(B, sx + 2, sy + 3, KEY);
  }

  // ---------- Zeichnen ----------
  function drawAmbSide(x, y, on) {                       // Rettungswagen von oben, Front nach rechts (drawAmbTop zeigt nach oben: um 90° gedreht)
    drawAmbTop((col, px, py, w, h) => R(col, x + (18 - py - h) * K, y + px * K, h * K, w * K), 0, 0, on);
  }
  function drawCar(x, y, col, brake) {                   // Auto von oben, Front rechts
    R('rgba(0,0,0,.25)', x + 2, y + 2, CL, CH);
    for (const wx of [5, 21]) { R('#1a1a1a', x + wx, y - 1, 5, 2); R('#1a1a1a', x + wx, y + CH - 1, 5, 2); }
    R(col, x, y, CL, CH); R('rgba(0,0,0,.18)', x, y + CH - 2, CL, 2);
    R('rgba(0,0,0,.22)', x + 8, y + 2, 13, CH - 4); R('#9fe3ff', x + 21, y + 2, 3, CH - 4); R('#7fc3df', x + 6, y + 3, 2, CH - 6);
    R('#fff3b0', x + CL - 1, y + 1, 1, 3); R('#fff3b0', x + CL - 1, y + CH - 4, 1, 3);
    R(brake ? '#ff3030' : '#a01818', x, y + 1, 1, 3); R(brake ? '#ff3030' : '#a01818', x, y + CH - 4, 1, 3);
  }
  function drawLever() {
    const p = g.panel, pp = (u, off = 0) => ({ x: p.x + u * p.w, y: p.y + p.h / 2 + 6 - off });
    R('rgba(0,0,0,.3)', p.x + 2, p.y + 2, p.w, p.h); R('#5a3b1c', p.x, p.y, p.w, p.h); R('#d9c8a0', p.x + 2, p.y + 2, p.w - 4, p.h - 4);
    const a = pp(NOTCH_U[0]), b = pp(NOTCH_U[2]); R('#7a6a4a', a.x, a.y - 3, b.x - a.x, 6);
    for (let n = 0; n < 3; n++) {                        // Halt (rot), ein Pfeil (langsam), zwei Pfeile (schnell)
      const c = pp(NOTCH_U[n], 18), cx = Math.round(c.x), cy = Math.round(c.y), on = lev.notch === n;
      if (on) R('#ffd23f', cx - 10, cy - 8, 20, 16);
      if (n === 0) { R('#8e1f1f', cx - 6, cy - 6, 12, 12); R('#d83a3a', cx - 5, cy - 5, 10, 10); R('#ffffff', cx - 4, cy - 1, 8, 2); }
      else for (let k = 0; k < n; k++) for (let i = 0; i < 6; i++) R(n === 1 ? '#c98a00' : '#2f9e44', cx + (n === 1 ? -3 : -7 + k * 7) + i, cy - (5 - i), 1, (5 - i) * 2 + 1);
    }
    const k = pp(lev.u), kx = Math.round(k.x), ky = Math.round(k.y);
    R('rgba(0,0,0,.3)', kx - 4, ky - 11, 12, 24); R('#8e1f1f', kx - 6, ky - 13, 12, 24); R('#d83a3a', kx - 5, ky - 12, 10, 22); R('#ef6a6a', kx - 5, ky - 12, 2, 22);
    return pp(lev.u);
  }
  function drawHorn(time) {                              // Martinshorn-Knopf: Blaulicht mit Schallwellen
    const b = g.horn, x = b.x, y = b.y, blink = horn && Math.floor(time / 250) % 2 === 0, on = sirenT > 0 && Math.floor(time / 150) % 2 === 0;
    R('rgba(0,0,0,.3)', x + 2, y + 2, b.w, b.h);
    if (blink) R('#ffd23f', x - 3, y - 3, b.w + 6, b.h + 6);
    R('#1c2f4a', x, y, b.w, b.h); R('#2c4a72', x + 2, y + 2, b.w - 4, b.h - 4);
    const cx = x + b.w / 2, cy = y + b.h / 2 + 4;
    R('#c9cdd1', cx - 11, cy + 5, 22, 5); R(on ? '#7fd0ff' : '#1e88e5', cx - 8, cy - 6, 16, 11); R(on ? '#ffffff' : '#90caf9', cx - 5, cy - 4, 5, 4);
    for (let i = 0; i < 3; i++) { const c = on ? '#ffffff' : '#90caf9'; R(c, cx - 14 - i * 4, cy - 8 + i * 2 - 4, 2, 8 + i * 2); R(c, cx + 12 + i * 4, cy - 8 + i * 2 - 4, 2, 8 + i * 2); }
  }
  function draw(time) {
    ctx.drawImage(wbg, Math.round(camX), 0, W, H, 0, 0, W, H);
    const cx = Math.round(camX), list = cars.map(c => ({ y: carY(c), c })).concat([{ y: ambY(), amb: true }]).sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.amb) {
        const x = Math.round(amb.x - cx), y = Math.round(o.y - AH / 2), on = sirenT > 0 ? Math.floor(time / 120) % 2 === 0 : false;
        if (sirenT > 0) { const a = 0.18 + 0.12 * Math.sin(time / 60); R(`rgba(60,150,255,${a.toFixed(2)})`, x + AW - 18, y - 6, 16, AH + 12); }
        drawAmbSide(x, y, on);
      } else { const c = o.c; if (c.x - cx > W + 10 || c.x + CL - cx < -10) continue; drawCar(Math.round(c.x - cx), Math.round(o.y - CH / 2), c.col, c.off < 0.2); }
    }
    R('#3a2a1a', 0, H - BAR, W, BAR); R('#4a3826', 0, H - BAR, W, 2);
    const knob = drawLever(); drawHorn(time);
    const bounce = Math.abs(Math.sin(time / 180)) * 4;
    if (horn) drawArrow(Math.round(g.horn.x + g.horn.w / 2 - 3), Math.round(g.horn.y - 20 - bounce));
    else if (endT < 0 && lev.notch === 0 && amb.v < 1 && idle > 3) drawArrow(Math.round(knob.x - 3), Math.round(knob.y - 46 - bounce));
    if (fade > 0) R(`rgba(0,0,0,${fade.toFixed(2)})`, 0, 0, W, H);
  }

  // ---------- Fahren ----------
  function update(dt) {
    t += dt; idle += dt; sirenT = Math.max(0, sirenT - dt);
    if (!lev.drag) lev.u += clamp(NOTCH_U[lev.notch] - lev.u, -dt * 2.4, dt * 2.4);
    const ay = ambY(), front = amb.x + AW;
    // Martinshorn: Autos vor dem Wagen fahren zur Seite, Autos hinter dem Wagen kommen zurück
    for (const c of cars) {
      if (sirenT > 0 && c.tgt === 0 && c.x + CL > amb.x - 10 && c.x < front + 260 && !c.back) { c.tgt = 1; c.delay = Math.max(0, (c.x - front) / 500) + Math.random() * 0.2; jams[c.jam].heard = true; }
      if (c.tgt === 1 && c.x + CL < amb.x - 30) { c.tgt = 0; c.back = true; c.delay = 0.3; }
      if (c.delay > 0) c.delay -= dt; else c.off = approach(c.off, c.tgt, dt / 0.7);
    }
    for (const j of jams) {
      const list = cars.filter(c => c.jam === j.k);
      j.open = list.every(c => c.off > 0.75 || c.back);
      if (!j.seen && j.x0 - front < 200) { j.seen = true; if (!j.open && !j.heard) say(j.k ? 'Noch ein Stau!' : 'Oh, ein Stau!'); }
      if (j.open && j.heard && !j.said && j.x0 - front < 260) { j.said = true; setWordF('gasse');
        setTimeout(() => say(j.k ? 'Super, die Autos machen eine Rettungsgasse!' : 'Die Autos fahren zur Seite. Das ist eine Rettungsgasse!'), Math.max(0, sirenT - 0.3) * 1000); }
    }
    // in die Gasse lenken, solange ein offener Stau vor oder neben dem Wagen ist, sonst zurück auf die rechte Spur
    const inGap = jams.some(j => j.open && j.heard && front > j.x0 - 120 && amb.x < j.x1 + 8);
    amb.m = approach(amb.m, inGap ? 1 : 0, dt * 1.6);
    // Tempo vom Hebel; vor Autos auf der eigenen Spur und am Ziel hält der Wagen von selbst
    let allowed = DEST;
    for (const c of cars) if (c.x > amb.x && Math.abs(carY(c) - ay) < (CH + AH) / 2 - 1) allowed = Math.min(allowed, c.x - 6 - AW);
    const want = endT >= 0 ? 0 : SPEED[lev.notch];
    amb.v = approach(amb.v, want, dt * (want > amb.v ? 120 : 220));
    const room = allowed - amb.x;
    if (room < amb.v * 0.6) amb.v = Math.max(0, Math.min(amb.v, room * 2.2));
    amb.x = Math.min(allowed, amb.x + amb.v * dt);
    const blocked = allowed < DEST && room < 2 && want > 0;
    blockT = blocked ? blockT + dt : 0; hintT -= dt;
    if (blocked && blockT > 1.2 && sirenT <= 0 && hintT <= 0) { horn = true; hintT = 8; say('Mach das Martinshorn an! Dann machen die Autos Platz.'); }
    if (sirenT > 0 || !blocked) horn = horn && blocked && sirenT <= 0;
    if (DEST - amb.x < 200) sayOnce('near', 'Da vorne ist es!');
    if (endT < 0 && DEST - amb.x < 0.5) { endT = 0; lev.notch = 0; amb.v = 0; say('Wir sind da!'); setWordF(E.word); }
    if (endT >= 0) { endT += dt; if (endT > 1.6) fade = Math.min(1, fade + dt * 2); if (fade >= 1 && active) { active = false; const d = done; done = null; d && d(); } }
    camX = clamp(amb.x - W * (H > W ? 0.12 : 0.25), 0, g.wl - W);
  }

  // ---------- Bedienung ----------
  const inR = (b, x, y) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4;
  const notchOf = u => u < .31 ? 0 : u < .69 ? 1 : 2;
  const levU = x => clamp((x - g.panel.x) / g.panel.w, NOTCH_U[0], NOTCH_U[2]);
  function honk() { if (sirenT > 0.6 || endT >= 0) return; sirenT = SIREN; horn = false; siren(); }
  function onPointer(type, x, y) {
    if (type === 'down') idle = 0;
    if (endT >= 0) return true;
    if (type === 'down') {
      if (inR(g.panel, x, y)) { lev.drag = true; lev.u = levU(x); lev.notch = notchOf(lev.u); return true; }
      const ax = amb.x - camX, ay = ambY();
      if (inR(g.horn, x, y) || (x > ax - 6 && x < ax + AW + 6 && Math.abs(y - ay) < AH)) honk();
      return true;
    }
    if (type === 'move' && lev.drag) { lev.u = levU(x); lev.notch = notchOf(lev.u); }
    else if (type === 'up' && lev.drag) lev.drag = false;
    return true;
  }
  function resize() { layout(true); g = geo(); paintWorld(); camX = clamp(amb.x - W * (H > W ? 0.12 : 0.25), 0, g.wl - W); }
  return { enter, update, draw, onPointer, resize, get active() { return active; },
    _dbg: () => ({ amb: { x: amb.x, m: amb.m, v: amb.v }, notch: lev.notch, sirenT, horn, endT, fade, jams: jams.map(j => ({ open: j.open, heard: !!j.heard })), cars: cars.map(c => ({ x: c.x, off: c.off })), g, camX }) };
})();
