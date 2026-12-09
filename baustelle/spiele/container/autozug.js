/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE AUTOZUG (Michael 08.12.; umgekehrt zu „Autos“, ab fertig markierter Parkfläche, park.step 3)
   Gleiche Ansicht wie autos.js (Gleis 3 oben, Rampe rechts, Straße, Parkfläche A/B/C mit Gasse links), Regeln in zlogik.js (node zpruefen.js).
   1) Lkw: 4 Lkw halten nacheinander auf der Straße und bringen je 3 Autos. Adrian fährt das hinterste Auto selbst (Finger, wie in autos.js) in die Reihe
      mit seinem Buchstaben. Falsche Reihe: Ansage, Auto rollt zurück hinter den Lkw; nach 2 Fehlern blinkt die Reihe. Lkw leer = fährt weg.
   2) Züge: 2 leere Autozüge (je 6 Plätze mit Buchstaben). Der Zug rückt so vor, dass der vorderste freie Platz an der Rampe steht (blinkt, Buchstabe wird vorgelesen).
      Reihe antippen = das vorderste Auto der Reihe fährt durch die Gasse, über die Straße und die Rampe auf den Platz, wenn der Buchstabe passt (Reihenfolge zählt);
      sonst „Der Wagen braucht ein B!“, nach 2 Fehlern blinkt die Reihe. Zug voll = fährt nach rechts weg.
   Zweiter Zug weg = 1 Stern (Hof.finishStationRound). Zwischenstand ops.run { v: 'z', seed, t, u, w, k }.
   Zeichnet mit Autos.kit (drawCar, plate, Bild, Fahrfläche aus autos.js), damit beide Varianten gleich aussehen.
   ===================================================================== */
const AutoZug = (() => {
  const L = ZugLogik, K = Autos.kit, SLOT = 16, SPD = 60;
  let g, s, phase = 'truck', pt = 0, idle = 0, paused = false, startedAs = null, winTimer = null, fails = 0;
  let trainX = 0, dc = null, finger = null, anim = null, truck = null, wob = 0, disp = {};
  const persist = () => Hof.setStationOps(L.save(s));
  const S = () => L.setup(s.seed);
  const carCol = i => K.CAR_COLS[(i * 5 + s.seed) % K.CAR_COLS.length];
  function hud() { $('kcount').textContent = (L.unloading(s) ? L.parked(s) : Math.min(s.w, L.TRAINS) * L.SLOTS + s.k) + '/' + L.N; }
  const laneMid = () => (g.laneY0 + g.laneY1) / 2;
  const truckHome = () => g.ox + 50;
  const truckSlot = p => ({ x: truck.x + 11 + p * 17, y: laneMid() });          // p = 0 hinten … 2 vorne
  const slotOnTrain = k => ({ x: trainX - k * SLOT, y: g.tY });                   // Platz 0 vorne an der Lok
  const trainTarget = () => !L.done(s) && s.k < L.SLOTS ? g.rx + s.k * SLOT : W + 140;
  function rowCars(r) { const l = L.LET[r], idx = S().cars.map((c, i) => c === l && i < L.parked(s) ? i : -1).filter(i => i >= 0); return idx.slice(idx.length - L.inRow(s, l)); }
  // ---------- Ablauf ----------
  function enter() {
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    s = L.restore(Hof.save.station.ops && Hof.save.station.ops.run);
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); persist(); }
    build(); show('khud'); hud();
    if (L.done(s)) { finishRound(); return; }
    if (L.unloading(s)) { trainX = -200; newTruck(); setTimeout(() => say('Fahr die Autos in die richtige Reihe!'), 1200); }
    else newTrain();
  }
  function build() { K.fit(); layout(false); g = K.geo(); K.paint(g); dc = null; finger = null; anim = null; disp = {}; if (truck && truck.state === 'wait') truck.x = truckHome(); }
  function newTruck() { truck = { x: -80, state: 'in' }; phase = 'truck'; fails = 0; dc = null; sfx.honk(); hud(); }
  function newTrain() { truck = null; trainX = -120; phase = 'in'; pt = 0; fails = 0; sfx.honk(); hud(); }
  function onPointer(type, x, y) {
    if (paused || startedAs !== 'z' || phase === 'done') return true;
    idle = 0;
    if (phase === 'drive' && !anim) {
      if (type === 'down' || type === 'move') { finger = { x, y }; if (!dc) { const p = truckSlot(s.u); dc = { x: p.x, y: p.y, dir: 'h' }; } }
      else if (type === 'up') { finger = null; if (dc) release(); }
      return true;
    }
    if (phase === 'load' && !anim && type === 'down') { const r = K.rowAt(g, { x, y }); if (r >= 0) tryLoad(r); }
    return true;
  }
  function release() {
    const r = K.rowAt(g, dc);
    if (r < 0) return;                                                           // auf der Straße: bleibt stehen, weiterfahren geht
    const i = L.parked(s), l = S().cars[i], res = L.park(s, L.LET[r]);
    if (res.why) {
      fails++; sfx.beep(); say('Das ist Reihe ' + L.LET[r] + '! Dein Auto hat ein ' + l + '.');
      const back = { x: truck.x - 10, y: laneMid() };                              // rollt zurück hinter den Lkw
      anim = { i, pts: [{ x: dc.x, y: dc.y }, { x: dc.x, y: laneMid() }, back], t: 0, then: () => { dc = { x: back.x, y: back.y, dir: 'h' }; } };
      dc = null; return;
    }
    const k = L.inRow(s, l), p = K.slotPos(g, r, k);
    s = res.next; persist(); fails = 0; sfx.bonk(); hud();
    anim = { i, pts: [{ x: dc.x, y: dc.y }, { x: p.x, y: p.y }], t: 0, then: () => { disp[i] = { x: p.x, y: p.y }; if (res.empty) { truck.state = 'out'; phase = 'truck'; sfx.honk(); } else setTimeout(() => say(L.nextCar(s)), 300); } };
    dc = null;
  }
  function tryLoad(r) {
    const l = L.LET[r], need = L.want(s), q = rowCars(r), res = L.load(s, l);
    if (res.why) { fails++; sfx.beep(); wob = .5; say(res.why === 'falsch' ? 'Der Wagen braucht ein ' + need + '!' : 'Hier ist kein Auto.'); return; }
    const i = q[0], from = disp[i] || K.slotPos(g, r, 0), ax = K.aisleX(g), ly = laneMid(), to = slotOnTrain(s.k);
    s = res.next; persist(); fails = 0; sfx.click(); hud(); delete disp[i];
    // vorwärts aus der Reihe in die Gasse, hoch zur Straße, zur Rampe und hinauf auf den Platz
    anim = { i, pts: [{ x: from.x, y: from.y }, { x: ax, y: from.y }, { x: ax, y: ly }, { x: g.rx, y: ly }, { x: to.x, y: to.y }], t: 0,
      then: () => { sfx.bonk(); if (res.full) { phase = 'out'; sfx.honk(); setTimeout(() => say('Der Zug ist voll!'), 300); } else { phase = 'in'; pt = 0; } } };
    phase = 'wait';
  }
  function update(dt) {
    if (paused || !g || startedAs !== 'z') return;
    pt += dt; idle += dt; wob = Math.max(0, wob - dt);
    if (anim) {
      const P = anim.pts, len = P.slice(1).reduce((a, q, k) => a + Math.hypot(q.x - P[k].x, q.y - P[k].y), 0) || 1;
      anim.t += dt * SPD * 1.4 / len; if (anim.t >= 1) { const a = anim; anim = null; a.then && a.then(); }
    }
    for (let r = 0; r < 3; r++) rowCars(r).forEach((i, k) => {                 // Autos der Reihe rücken nach
      const p = K.slotPos(g, r, k), d = disp[i]; if (!d) { if (!(anim && anim.i === i)) disp[i] = { x: p.x, y: p.y }; return; }
      d.x = Math.max(p.x, d.x - 40 * dt); d.y = p.y;
    });
    if (truck) {
      if (truck.state === 'in') { truck.x = Math.min(truckHome(), truck.x + 70 * dt); if (truck.x >= truckHome()) { truck.state = 'wait'; phase = 'drive'; idle = 0; setTimeout(() => say(L.nextCar(s)), 200); } }
      else if (truck.state === 'out' && !anim) { truck.x += 80 * dt; if (truck.x > W + 20) { s = L.truckGone(s); persist(); hud(); if (L.unloading(s)) newTruck(); else { newTrain(); setTimeout(() => say('Jetzt kommt der Zug!'), 600); } } }
    }
    if (phase === 'in' || phase === 'out') {                                     // Zug rückt vor bzw. fährt weg
      const tg = trainTarget(), d = tg - trainX; trainX += Math.sign(d) * Math.min(Math.abs(d), 55 * dt);
      if (phase === 'in' && Math.abs(d) < .5) { trainX = tg; phase = 'load'; idle = 0; setTimeout(() => say(L.want(s)), 200); }
      if (phase === 'out' && trainX >= W + 130) { s = L.trainGone(s); persist(); hud(); if (L.done(s)) finishRound(); else { newTrain(); setTimeout(() => say('Noch ein Zug!'), 400); } }
    }
    if (phase === 'drive' && dc && finger && !anim) {
      const t = K.clampDrive(g, finger), dx = t.x - dc.x, dy = t.y - dc.y, d = Math.hypot(dx, dy), m = SPD * dt;
      if (d > .5) { const k = Math.min(1, m / d), n = K.clampDrive(g, { x: dc.x + dx * k, y: dc.y + dy * k }); if (Math.abs(n.x - dc.x) > .05 || Math.abs(n.y - dc.y) > .05) dc.dir = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'; dc.x = n.x; dc.y = n.y; }
    }
    setEngine(phase === 'in' || phase === 'out' || (dc && finger) || (truck && truck.state !== 'wait') || !!anim, true, 40);
  }
  function finishRound() {
    phase = 'done'; setEngine(false, false); hide('khud'); Hof.finishStationRound('autozug'); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  function drawTrain(time) {
    const tx = Math.round(trainX), wv = s.w < L.TRAINS ? s.w : L.TRAINS - 1, T = S().trains[wv];
    R('#2a6fdb', tx + 9, g.tY - 5, 18, 11); R('#173f80', tx + 9, g.tY - 5, 18, 1); R('#9fe3ff', tx + 22, g.tY - 3, 3, 7); R('#ffe066', tx + 26, g.tY - 2, 1, 2); R('#ffe066', tx + 26, g.tY + 2, 1, 2);   // Lok vorne rechts
    for (let k = 0; k < L.SLOTS; k++) {
      const p = slotOnTrain(k), x = Math.round(p.x);
      R('#3a3f46', x - 8, g.tY - 5, SLOT - 1, 11); R('#6b6f75', x - 8, g.tY - 5, SLOT - 1, 1); R('#6b6f75', x - 8, g.tY + 5, SLOT - 1, 1);
      const i = L.carOnSlot(s.seed, wv, k), moving = anim && anim.i === i;
      if (k < s.k && !moving) K.drawCar(p.x, p.y, 'h', carCol(i), T[k]);
      else if (k >= s.k || moving) {
        const cur = k === s.k && phase === 'load', on = !cur || Math.abs(Math.sin(time / 260)) > .4;
        if (on) { R(cur ? '#ffe066' : '#ffffff', x - 7, p.y - 4, 14, 1); R(cur ? '#ffe066' : '#ffffff', x - 7, p.y + 3, 14, 1); }
        K.plate(x, p.y, T[k]);
      }
    }
  }
  function drawTruck() {
    const x = Math.round(truck.x), y = Math.round(laneMid()), len = 6 + L.PER * 17;
    R('rgba(0,0,0,.25)', x + 2, y - 6, len + 14, 13); R('#3a3f46', x, y - 7, len, 14); R('#6b6f75', x, y - 7, len, 1); R('#6b6f75', x, y + 6, len, 1);
    R('#2f8f4e', x + len + 1, y - 6, 11, 12); R('#9fe3ff', x + len + 8, y - 4, 2, 8); R('#ffe066', x + len + 12, y - 5, 1, 2); R('#ffe066', x + len + 12, y + 3, 1, 2);
    const t = Math.min(s.t, L.TRUCKS - 1);
    for (let p = 0; p < L.PER; p++) { const i = t * L.PER + p; if (i >= L.parked(s) && !(dc && i === L.parked(s)) && !(anim && anim.i === i)) { const q = truckSlot(p); K.drawCar(q.x, q.y, 'h', carCol(i), S().cars[i]); } }
  }
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5;
    const hint = r => fails >= 2 && blink && (phase === 'drive' ? L.LET[r] === L.nextCar(s) : phase === 'load' && L.LET[r] === L.want(s));
    for (let r = 0; r < 3; r++) { const rr = K.rowRect(g, r); if (hint(r)) R('rgba(126,217,87,.45)', rr.x, rr.y, rr.w, rr.h - 2); rowCars(r).forEach((i, k) => { if (!(anim && anim.i === i)) { const p = disp[i] || K.slotPos(g, r, k); K.drawCar(p.x, p.y, 'h', carCol(i), S().cars[i]); } }); }
    if (trainX > -200 && trainX < W + 160 && !L.unloading(s)) drawTrain(time);
    if (truck) drawTruck();
    if (dc) K.drawCar(dc.x, dc.y, dc.dir, carCol(L.parked(s)), L.nextCar(s));
    if (anim) {
      const P = anim.pts, lens = P.slice(1).map((q, k) => Math.hypot(q.x - P[k].x, q.y - P[k].y)); let d = anim.t * lens.reduce((a, b) => a + b, 0), k = 0;
      while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
      const a = P[k], b = P[k + 1], f = lens[k] ? Math.min(1, d / lens[k]) : 1;
      K.drawCar(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'h' : 'v', carCol(anim.i), S().cars[anim.i]);
    }
    if (idle > 4 && !anim) {
      const bb = Math.abs(Math.sin(time / 220)) * 4;
      if (phase === 'drive' && !dc && truck) { const p = truckSlot(s.u); drawArrow(Math.round(p.x) - 3, Math.round(p.y - 20 - bb)); }
      else if (phase === 'load') { const r = L.LET.indexOf(L.want(s)), p = K.slotPos(g, r, 0); drawArrow(p.x - 3, Math.round(p.y - 20 - bb)); }
    }
  }
  function resize() { if (!g || phase === 'done') { layout(false); return; } const tx = trainX - g.rx; build(); trainX = g.rx + tx; }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'z' || phase === 'done' || !s) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { if (startedAs !== 'z') return; hide('gpause'); paused = false; });
  return { enter: () => { startedAs = 'z'; enter(); }, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, fails, trainX, dc, want: s && L.want(s), next: s && L.nextCar(s), truck: truck && { x: truck.x, state: truck.state }, anim: !!anim,
      rows: [0, 1, 2].map(r => ({ rect: K.rowRect(g, r), cars: rowCars(r).map((i, k) => K.slotPos(g, r, k)) })), carAt: truck && phase === 'drive' ? truckSlot(s.u) : null, laneY: laneMid(), rx: g.rx }) };
})();
