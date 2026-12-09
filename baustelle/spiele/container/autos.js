/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE AUTOS (Michael 07.12.; ab fertig markierter Parkfläche, park.step 3)
   Eigene, größere Ansicht von oben: oben Gleis 3 mit Autozug, rechts die Rampe, darunter die Straße, unten die Parkfläche mit den Reihen A, B, C.
   1) Abladen: Zwei Züge nacheinander mit je 6 Autos (Michael 07.12.). Der Zug rückt so vor, dass das nächste Auto an der Rampe steht. Adrian fährt es selbst (Michael: „erstmal selbst fahren, einfach“):
      Finger irgendwo hinlegen = Auto fährt dorthin (bleibt auf Rampe, Straße und Parkfläche). In der Reihe mit seinem Buchstaben loslassen = parkt.
      Falsche Reihe: „Das ist Reihe B!“, Auto rollt zurück auf die Straße; nach 2 Fehlern blinkt die richtige Reihe.
   2) Lkw: halten nacheinander auf der Straße, auf der Ladefläche die Buchstaben, die sie brauchen (4 Lkw mit A, B, C oder 2 mit A, B, C und 3 mit 2 Buchstaben).
      Reihe antippen = das vorderste Auto fährt durch die Gasse links der Reihen (Michael: nicht über die anderen Autos) auf die Straße und von hinten auf den Lkw
      bis ganz nach vorne; die übrigen Autos der Reihe rücken nach. Auf dem Lkw rücken die geladenen Autos nach vorne, hinten bleiben die Umrisse der noch fehlenden Buchstaben.
      Braucht der Lkw den Buchstaben nicht: „Der Lastwagen braucht kein B!“. Voll = fährt weg.
   Alle Lkw weg = 1 Stern (Hof.finishStationRound, zählt als Betriebsrunde). Regeln in alogik.js (node apruefen.js). Zwischenstand ops.run { v: 'a', seed, u, t, f }.
   Autos tragen nur den Buchstaben (weißes Schild auf dem Dach), keine Reihenfarbe, damit der Buchstabe zählt und nicht die Farbe.
   ===================================================================== */
const Autos = (() => {
  const L = AutoLogik, SWa = 164, SHa = 118, SLOT = 16, SPD = 60, CAR_COLS = ['#f2f2f2', '#b0b6bc', '#3a3f46', '#8a5a3b', '#d9c7a0', '#2f6f6f'];
  let g, s, phase = 'in', pt = 0, idle = 0, paused = false, startedAs = null, winTimer = null, fails = 0;
  let trainX = 0, tn = 0, dc = null, finger = null, anim = null, truck = null, wob = 0, disp = {};
  const persist = () => Hof.setStationOps(L.save(s));
  const S = () => L.setup(s.seed);
  const carCol = i => CAR_COLS[(i * 5 + s.seed) % CAR_COLS.length];
  function hud() { $('kcount').textContent = L.unloading(s) ? s.u + '/' + L.N : Math.min(s.t, S().trucks.length) + '/' + S().trucks.length; }
  // ---------- Bild ----------
  function fitA(cap = 6) {
    const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SWa + 8, hmin = SHa + 26;
    let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
    if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
    W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
    cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
  }
  function geoA() {
    const ox = Math.round((W - SWa) / 2), oy = Math.max(24, Math.round((H - SHa) / 2));
    const slab = { x: ox + 4, y: oy + 43, w: SWa - 8, h: 69 };
    return { ox, oy, tY: oy + 8, rx: ox + 128, laneY0: oy + 24, laneY1: oy + 40, slab, rowH: 23 };
  }
  const rowRect = r => ({ x: g.slab.x, y: g.slab.y + r * g.rowH, w: g.slab.w, h: g.rowH });
  const slotPos = (r, k) => ({ x: g.slab.x + 34 + k * 20, y: g.slab.y + r * g.rowH + 11 });
  const aisleX = () => g.slab.x + 20;                                          // Gasse links der Reihen zur Straße
  const laneMid = () => (g.laneY0 + g.laneY1) / 2;
  const trainTarget = () => L.unloading(s) && Math.floor(s.u / L.TRAIN) === tn ? g.rx + (s.u % L.TRAIN) * SLOT : W + 140;
  const carOnTrain = i => ({ x: trainX - (i - tn * L.TRAIN) * SLOT, y: g.tY });
  function paint() {
    for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) bctx.drawImage(pick(bauTiles.gravel), c * G + i * T, r * G + j * T);
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    B('#6a655e', 0, g.tY - 6, W, 13); for (let x = 0; x < W; x += 5) B('#6b4423', x, g.tY - 5, 3, 11); B('#9aa0a6', 0, g.tY - 4, W, 1); B('#9aa0a6', 0, g.tY + 4, W, 1);   // Gleis 3
    B('#4b4f55', 0, g.laneY0, W, g.laneY1 - g.laneY0); for (let x = 2; x < W; x += 12) B('#e8e0b0', x, Math.round(laneMid()), 6, 1);   // Straße
    B('#8a8f94', 0, g.laneY1, W, 2);
    B('#4b4f55', aisleX() - 5, g.laneY1, 10, g.slab.y + g.slab.h - g.laneY1);   // Gasse (wird nach der Platte nochmal gezeichnet)
    drawRampTop(B, g.rx - 8, g.tY + 6, 16, g.laneY0 - g.tY - 6);
    const s2 = g.slab, cols = parkCols();
    B('#6a7076', s2.x - 2, s2.y - 1, s2.w + 4, s2.h + 3); B('#b8bdc2', s2.x, s2.y, s2.w, s2.h);
    for (let i = 0; i < s2.w * s2.h / 40; i++) B(i % 2 ? '#a8adb2' : '#c6cbd0', s2.x + (i * 31) % s2.w, s2.y + (i * 19) % s2.h, 2, 1);
    B('#5a5e64', aisleX() - 5, s2.y - 1, 10, s2.h + 1); for (let y = s2.y + 2; y < s2.y + s2.h - 2; y += 6) B('#e8e0b0', aisleX(), y, 1, 3);
    L.LET.forEach((l, r) => {
      const rr = rowRect(r); B(cols[r], rr.x + 26, rr.y + rr.h - 2, rr.w - 28, 2);
      PARK_GLYPH[l].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') B(cols[r], rr.x + 4 + i * 3, rr.y + 4 + j * 3, 3, 3); });
    });
  }
  // ---------- Fahrbare Fläche: Rampe, Straße, Parkfläche ----------
  function clampDrive(p) {
    const rects = [{ x0: g.rx - 4, x1: g.rx + 4, y0: g.tY, y1: g.laneY0 + 7 }, { x0: 8, x1: W - 8, y0: g.laneY0 + 4, y1: g.laneY1 - 3 }, { x0: g.slab.x + 8, x1: g.slab.x + g.slab.w - 8, y0: g.laneY1 - 6, y1: g.slab.y + g.slab.h - 5 }];   // Flächen überlappen, sonst bleibt das Auto am Übergang hängen
    let best = null, bd = 1e9;
    for (const r of rects) { const q = { x: clamp(p.x, r.x0, r.x1), y: clamp(p.y, r.y0, r.y1) }, d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  const rowAt = p => { for (let r = 0; r < 3; r++) { const rr = rowRect(r); if (p.y >= rr.y && p.y < rr.y + rr.h && p.x > rr.x && p.x < rr.x + rr.w) return r; } return -1; };
  // Autos in den Reihen als Schlange: vorne (an der Gasse) das zuerst geparkte; das vorderste fährt zuerst auf den Lkw
  function rowCars(r) { const l = L.LET[r], idx = S().cars.map((c, i) => c === l && i < s.u ? i : -1).filter(i => i >= 0); return idx.slice(idx.length - L.inRow(s, l)); }
  const truckN = () => S().trucks[Math.min(s.t, S().trucks.length - 1)].length;
  function truckSlot(p) { return { x: truck.x + 11 + p * 17, y: laneMid() }; }   // p = 0 hinten … n-1 vorne am Fahrerhaus
  // ---------- Ablauf ----------
  function enter() {
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    s = L.restore(Hof.save.station.ops && Hof.save.station.ops.run);
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); persist(); }
    build(); show('khud'); hud();
    if (L.done(s)) { finishRound(); return; }
    tn = Math.min(Math.floor(s.u / L.TRAIN), L.N / L.TRAIN - 1);
    if (L.unloading(s)) { trainX = -40; phase = 'in'; sfx.honk(); setTimeout(() => say('Fahr die Autos in die richtige Reihe!'), 1200); }
    else { trainX = W + 140; newTruck(); }
  }
  function build() { fitA(); layout(false); g = geoA(); paint(); dc = null; finger = null; anim = null; disp = {}; if (truck) truck.x = truck.state === 'wait' ? truckHome() : truck.x; }
  const truckHome = () => g.ox + 50;
  function newTruck() { truck = { x: -80, state: 'in', loaded: S().trucks[Math.min(s.t, S().trucks.length - 1)].map((l, j) => s.f >> j & 1 ? { i: -1 - j, l } : null).filter(Boolean) }; phase = 'truck'; fails = 0; sfx.honk(); hud(); }
  function onPointer(type, x, y) {
    if (paused || startedAs !== 'a' || phase === 'done') return true;
    idle = 0;
    if (phase === 'drive' && !anim) {
      if (type === 'down' || type === 'move') { finger = { x, y }; if (!dc) { dc = carOnTrain(s.u); dc.dir = 'v'; } }
      else if (type === 'up') { finger = null; if (dc) release(); }
      return true;
    }
    if (phase === 'truck' && truck && truck.state === 'wait' && !anim && type === 'down') {
      const r = rowAt({ x, y }); if (r >= 0) tryLoad(r);                       // Reihe oder Auto darin antippen = vorderstes Auto fährt
    }
    return true;
  }
  function release() {
    const r = rowAt(dc);
    if (r < 0) return;                                                           // auf Rampe oder Straße: bleibt stehen, weiterfahren geht
    const l = S().cars[s.u], res = L.park(s, L.LET[r]);
    if (res.why) {
      fails++; sfx.beep(); say('Das ist Reihe ' + L.LET[r] + '! Dein Auto hat ein ' + l + '.');
      const back = { x: dc.x, y: laneMid() };                                     // Auto rollt zurück auf die Straße
      anim = { i: s.u, pts: [{ x: dc.x, y: dc.y }, back], t: 0, then: () => { dc = { x: back.x, y: back.y, dir: 'h' }; } };
      dc = null; return;
    }
    const k = L.inRow(s, l), p = slotPos(r, k), i = s.u;
    s = res.next; persist(); fails = 0; sfx.bonk(); hud();
    anim = { i, pts: [{ x: dc.x, y: dc.y }, { x: p.x, y: p.y }], t: 0, park: true, then: () => { disp[i] = { x: p.x, y: p.y }; if (L.unloading(s) && Math.floor(s.u / L.TRAIN) === tn) { phase = 'in'; pt = 0; } else { phase = 'out'; pt = 0; } } };
    dc = null;
  }
  function tryLoad(r) {
    const l = L.LET[r], q = rowCars(r), res = L.load(s, l);
    if (res.why) { fails++; sfx.beep(); wob = .5; say(res.why === 'braucht' ? 'Der Lastwagen braucht kein ' + l + '!' : 'Hier ist kein Auto.'); return; }
    const i = q[0], from = disp[i] || slotPos(r, 0), n = truckN(), to = truckSlot(n - 1 - truck.loaded.length), ax = aisleX(), ly = laneMid();
    s = res.next; persist(); fails = 0; sfx.click(); say(l); delete disp[i];
    // vorwärts aus der Reihe in die Gasse, hoch zur Straße, hinter den Lkw und von hinten bis ganz nach vorne
    anim = { i, pts: [{ x: from.x, y: from.y }, { x: ax, y: from.y }, { x: ax, y: ly }, { x: truck.x - 10, y: ly }, to], t: 0, then: () => { truck.loaded.push({ i, l }); sfx.bonk(); if (res.full) { truck.state = 'out'; sfx.honk(); setTimeout(() => say('Der Lastwagen ist voll!'), 300); } } };
  }
  function update(dt) {
    if (paused || !g || startedAs !== 'a') return;
    pt += dt; idle += dt; wob = Math.max(0, wob - dt);
    if (anim) {
      const P = anim.pts, seg = P.length - 1, len = P.slice(1).reduce((a, q, k) => a + Math.hypot(q.x - P[k].x, q.y - P[k].y), 0) || 1;
      anim.t += dt * SPD * 1.4 / len; if (anim.t >= 1) { const a = anim; anim = null; a.then && a.then(); }
    }
    for (let r = 0; r < 3; r++) rowCars(r).forEach((i, k) => {                 // Autos der Reihe rücken nach
      const p = slotPos(r, k), d = disp[i]; if (!d) { if (!(anim && anim.i === i)) disp[i] = { x: p.x, y: p.y }; return; }
      d.x = Math.max(p.x, d.x - 40 * dt); d.y = p.y;
    });
    if (phase === 'in' || phase === 'out') {                                     // Zug rückt vor bzw. fährt weg
      const tg = trainTarget(), d = tg - trainX; trainX += Math.sign(d) * Math.min(Math.abs(d), 55 * dt);
      if (phase === 'in' && Math.abs(d) < .5) { trainX = tg; phase = 'drive'; idle = 0; if (pt > .3) setTimeout(() => say(S().cars[s.u]), 200); }
      if (phase === 'out' && trainX >= W + 130) {
        if (L.unloading(s)) { tn = Math.floor(s.u / L.TRAIN); trainX = -120; phase = 'in'; pt = 0; sfx.honk(); setTimeout(() => say('Noch ein Zug!'), 400); }   // zweiter Zug
        else { newTruck(); setTimeout(() => say(needSay()), 1600); }
      }
    }
    if (phase === 'drive' && dc && finger && !anim) {
      const t = clampDrive(finger), dx = t.x - dc.x, dy = t.y - dc.y, d = Math.hypot(dx, dy), m = SPD * dt;
      if (d > .5) { const k = Math.min(1, m / d), n = clampDrive({ x: dc.x + dx * k, y: dc.y + dy * k }); if (Math.abs(n.x - dc.x) > .05 || Math.abs(n.y - dc.y) > .05) dc.dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'; dc.x = n.x; dc.y = n.y; }
    }
    if (truck) {
      if (truck.state === 'in') { truck.x = Math.min(truckHome(), truck.x + 70 * dt); if (truck.x >= truckHome()) { truck.state = 'wait'; idle = 0; } }
      else if (truck.state === 'out' && !anim) { truck.x += 80 * dt; if (truck.x > W + 20) { s = L.truckGone(s); persist(); hud(); truck = null; if (L.done(s)) finishRound(); else { newTruck(); setTimeout(() => say(needSay()), 1200); } } }
    }
    setEngine(phase === 'in' || phase === 'out' || (dc && finger) || (truck && truck.state !== 'wait') || !!anim, true, 40);
  }
  function needSay() { const n = L.needs(s); return 'Der Lastwagen braucht ' + (n.length === 3 ? n[0] + ', ' + n[1] + ' und ' + n[2] : n.join(' und ')) + '!'; }
  function finishRound() {
    phase = 'done'; setEngine(false, false); hide('khud'); Hof.finishStationRound('autos'); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  function plate(x, y, l) { R('#ffffff', x - 2, y - 3, 5, 7); R('#3a3f46', x - 3, y - 3, 1, 7); R('#3a3f46', x + 3, y - 3, 1, 7); PARK_GLYPH[l].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R('#1a1a1a', x - 1 + i, y - 2 + j, 1, 1); }); }
  function drawCar(cx, cy, dir, col, l) {                                       // Auto von oben, Mitte (cx, cy), 14 × 8 (waagrecht) bzw. 8 × 14
    const x = Math.round(cx), y = Math.round(cy), hz = dir !== 'v', w = hz ? 14 : 8, h = hz ? 8 : 14, x0 = x - w / 2, y0 = y - h / 2;
    R('rgba(0,0,0,.25)', x0 + 1, y0 + 1, w, h); R('#1a1a1a', x0, y0, w, h); R(col, x0 + 1, y0 + 1, w - 2, h - 2);
    if (hz) { R('#9fe3ff', x0 + w - 4, y0 + 2, 2, h - 4); R('#9fe3ff', x0 + 2, y0 + 2, 1, h - 4); } else { R('#9fe3ff', x0 + 2, y0 + 2, w - 4, 2); R('#9fe3ff', x0 + 2, y0 + h - 3, w - 4, 1); }
    plate(x, y, l);
  }
  function drawTrain() {
    const tx = Math.round(trainX);
    R('#2a6fdb', tx + 9, g.tY - 5, 18, 11); R('#173f80', tx + 9, g.tY - 5, 18, 1); R('#9fe3ff', tx + 22, g.tY - 3, 3, 7); R('#ffe066', tx + 26, g.tY - 2, 1, 2); R('#ffe066', tx + 26, g.tY + 2, 1, 2);   // Lok vorne rechts
    for (let i = tn * L.TRAIN; i < (tn + 1) * L.TRAIN; i++) {
      const p = carOnTrain(i); R('#3a3f46', Math.round(p.x) - 8, g.tY - 5, SLOT - 1, 11); R('#6b6f75', Math.round(p.x) - 8, g.tY - 5, SLOT - 1, 1); R('#6b6f75', Math.round(p.x) - 8, g.tY + 5, SLOT - 1, 1);
      if (i >= s.u && !(dc && i === s.u) && !(anim && anim.i === i)) drawCar(p.x, p.y, 'h', carCol(i), S().cars[i]);
    }
  }
  function drawTruck() {
    const x = Math.round(truck.x), y = Math.round(laneMid()), n = truckN(), len = 6 + n * 17, dx = wob ? Math.round(Math.sin(wob * 40)) : 0;
    R('rgba(0,0,0,.25)', x + 2 + dx, y - 6, len + 14, 13); R('#3a3f46', x + dx, y - 7, len, 14); R('#6b6f75', x + dx, y - 7, len, 1); R('#6b6f75', x + dx, y + 6, len, 1);
    R('#e07a2e', x + len + 1 + dx, y - 6, 11, 12); R('#9fe3ff', x + len + 8 + dx, y - 4, 2, 8); R('#ffe066', x + len + 12 + dx, y - 5, 1, 2); R('#ffe066', x + len + 12 + dx, y + 3, 1, 2);
    truck.loaded.forEach((c, j) => { const p = truckSlot(n - 1 - j); drawCar(p.x + dx, p.y, 'h', c.i >= 0 ? carCol(c.i) : CAR_COLS[(-c.i + s.seed) % CAR_COLS.length], c.l); });   // vorne die geladenen
    L.needs(s).forEach((l, p) => { const q = truckSlot(p); R('#ffffff', q.x - 7 + dx, q.y - 4, 14, 1); R('#ffffff', q.x - 7 + dx, q.y + 3, 14, 1); plate(q.x + dx, q.y, l); });   // hinten die fehlenden
  }
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5;
    // Hinweis: richtige Reihe nach 2 Fehlern (Abladen) bzw. Reihen mit gebrauchten Buchstaben (Lkw)
    const hint = r => fails >= 2 && blink && (phase === 'drive' ? L.LET[r] === S().cars[s.u] : phase === 'truck' && L.needs(s).includes(L.LET[r]) && rowCars(r).length);
    for (let r = 0; r < 3; r++) { const rr = rowRect(r); if (hint(r)) { R('rgba(126,217,87,.45)', rr.x, rr.y, rr.w, rr.h - 2); } rowCars(r).forEach((i, k) => { if (!(anim && anim.i === i)) { const p = disp[i] || slotPos(r, k); drawCar(p.x, p.y, 'h', carCol(i), S().cars[i]); } }); }
    if (trainX > -200 && trainX < W + 160) drawTrain();
    if (truck) drawTruck();
    if (dc) drawCar(dc.x, dc.y, dc.dir, carCol(s.u), S().cars[s.u]);
    if (anim) {
      const P = anim.pts, lens = P.slice(1).map((q, k) => Math.hypot(q.x - P[k].x, q.y - P[k].y)), tot = lens.reduce((a, b) => a + b, 0) || 1; let d = anim.t * tot, k = 0;
      while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
      const a = P[k], b = P[k + 1], f = lens[k] ? Math.min(1, d / lens[k]) : 1;
      drawCar(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'h' : 'v', carCol(anim.i), S().cars[anim.i]);
    }
    if (idle > 4 && !anim) {
      const bb = Math.abs(Math.sin(time / 220)) * 4;
      if (phase === 'drive' && !dc) { const p = carOnTrain(s.u); drawArrow(Math.round(p.x) - 3, Math.round(p.y - 20 - bb)); }
      else if (phase === 'truck' && truck && truck.state === 'wait') { const r = L.LET.findIndex(l => L.needs(s).includes(l) && rowCars(L.LET.indexOf(l)).length); if (r >= 0) { const p = slotPos(r, 0); drawArrow(p.x - 3, Math.round(p.y - 20 - bb)); } }
    }
  }
  function resize() { if (!g || phase === 'done') { layout(false); return; } const tx = trainX - g.rx; build(); trainX = g.rx + tx; }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'a' || phase === 'done' || !s) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { if (startedAs !== 'a') return; hide('gpause'); paused = false; });
  // Gemeinsames Bild für die Variante Autozug (autozug.js): dieselbe Szene, dieselben Autos. Funktionen mit g arbeiten mit dem g des Aufrufers.
  const withG = (gg, f) => (...a) => { const o = g; g = gg; try { return f(...a); } finally { g = o; } };
  const kit = { CAR_COLS, fit: fitA, geo: geoA, drawCar, plate,
    paint: gg => withG(gg, paint)(), rowAt: (gg, p) => withG(gg, rowAt)(p), rowRect: (gg, r) => withG(gg, rowRect)(r), slotPos: (gg, r, k) => withG(gg, slotPos)(r, k),
    aisleX: gg => withG(gg, aisleX)(), clampDrive: (gg, p) => withG(gg, clampDrive)(p) };
  return { kit, enter: () => { startedAs = 'a'; enter(); }, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, fails, trainX, dc, truck: truck && { x: truck.x, state: truck.state }, anim: !!anim, cars: S().cars, trucks: S().trucks, needs: s ? L.needs(s) : [],
      tn, rows: [0, 1, 2].map(r => ({ rect: rowRect(r), cars: rowCars(r).map((i, k) => slotPos(r, k)) })), carAt: s && L.unloading(s) ? carOnTrain(s.u) : null, laneY: laneMid(), rx: g.rx }) };
})();
