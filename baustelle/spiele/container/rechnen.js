/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE RECHNEN (Michael 04.12.)
   Gleis 1 und 3: je ein Zug mit leeren Wagen; Straße: 3 Lkw mit leeren Anhängern. Jeder leere Platz ist klein, mittel oder groß und trägt eine Zahl (1–9).
   Auf Gleis 2 kommen nacheinander 3 Züge mit Containern (3–4 je Zug); jeder Container ist klein, mittel oder groß und trägt eine Aufgabe („3+2“, „7-3“).
   Container mit dem Portalkran auf den Platz gleicher Größe mit dem richtigen Ergebnis setzen (genau einer passt). Beim Heben wird die Aufgabe vorgelesen
   und oben links groß mit Zehnerfeld gezeigt (Plus: rote und blaue Punkte, Minus: durchgestrichene Punkte; Michael: Zahlbilder mit „Kraft der Fünf“).
   Falsch: zurück („Der ist zu groß!“, „Der ist zu klein!“, „Rechne nochmal!“), nach 3 Fehlern blinkt der richtige Platz.
   Voller Lkw fährt nach links weg (erst wenn links von ihm frei ist), leerer Container-Zug fährt nach rechts weiter, volle Züge auf Gleis 1/3 fahren
   zwischen zwei Container-Zügen nach rechts über die Weiche weg. Alles leer = 1 Stern. Steuerung wie die anderen Varianten.
   Nutzt aus index.html: geo(), fit(), paintGround(), D, VARIANTS. Regeln in rlogik.js (node rpruefen.js).
   ===================================================================== */
const Rechnen = (() => {
  const L = RechenLogik, U = 14, CH3 = 11, LOK3 = 15, GAP = 2, TAP = 10, SPEED = 100;
  const NUMW = ['Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun'];
  const DIG = {
    0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
    4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
    8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], '+': ['000', '010', '111', '010', '000'], '-': ['000', '000', '111', '000', '000']
  };
  const txtW = (t, sc = 1) => t.length * 4 * sc - sc;
  function drawTxt(t, x, y, col, sc = 1) { let cx = x; for (const ch of t) { const g = DIG[ch]; if (g) g.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(col, cx + i * sc, y + j * sc, sc, sc); }); cx += 4 * sc; } }
  let g, s, hook, queue = [], follow = null, finger = null, down = null, armed = false, idle = 0, paused = false, land = false, bad = null, startedAs = null;
  let phase = 'arrive', pt = 0, midX = 0, leaving = null, leaveWait = 0;
  const gone = { train0: false, train2: false, truck0: false, truck1: false, truck2: false };
  const truckX = [0, 0, 0];                                                     // Verschiebung beim Wegfahren (0 = steht)
  const busy = () => queue.length > 0;
  const to = (x, y, lh, then) => queue.push({ x, y, lh, then });
  const persist = () => Hof.setStationOps(L.save(s));
  const S = () => L.setup(s.seed);
  const hud = () => { $('kcount').textContent = Math.min(s.w + (L.waveDone(s) ? 1 : 0), 3) + '/3'; };
  const cw = size => size * U - 1;                                              // Breite eines Containers bzw. Platzes
  const ww = size => cw(size) + 2;                                              // Breite eines Wagens bzw. Anhänger-Stücks
  // ---------- Orte ----------
  const rx = () => g.ox + g.SW - 18;                                            // rechte Weichen
  const outLen = k => S().trains[k].reduce((a, z) => a + ww(z) + GAP, 0) + LOK3;
  const outHome = k => rx() - 3 - outLen(k);
  const outX = k => leaving && leaving.kind === 'train' && leaving.k === k ? leaving.x : outHome(k);
  function carY(k, cx) {                                                        // Gleis 1/3 → über die rechte Weiche nach Gleis 2
    if (k === 1) return g.ty[1];
    const r0 = rx(); if (cx <= r0) return g.ty[k]; if (cx >= r0 + g.swl) return g.ty[1];
    return Math.round(g.ty[k] + (g.ty[1] - g.ty[k]) * (cx - r0) / g.swl);
  }
  const midSizes = () => L.waveCont(s).map(i => S().cont[i].size);
  const midLen = () => midSizes().reduce((a, z) => a + ww(z) + GAP, 0) + LOK3;
  const midHome = () => g.ox + g.SW - 4 - midLen();
  function wagonX(x0, sizes, j) { let x = x0; for (let i = 0; i < j; i++) x += ww(sizes[i]) + GAP; return x; }
  const truckLayout = () => {                                                   // Lkw nebeneinander, Front links
    const ws = S().trucks.map(t => 12 + t.reduce((a, z) => a + ww(z) + 1, 0));
    const tot = ws.reduce((a, b) => a + b, 0) + 4 * (ws.length - 1); let x = Math.round((W - tot) / 2);
    return ws.map(w => { const r = { x, w }; x += w + 4; return r; });
  };
  function slotBox(si) {
    const sl = S().slots[si];
    if (sl.where === 'train') { const x = Math.round(outX(sl.k)) + wagonX(0, S().trains[sl.k], sl.j) + 1; return { x, y: carY(sl.k, x + cw(sl.size) / 2) - 1, w: cw(sl.size), h: CH3 }; }
    const t = truckLayout()[sl.k], x = Math.round(t.x - truckX[sl.k]) + 13 + wagonX(0, S().trucks[sl.k], sl.j) - sl.j * (GAP - 1);
    return { x, y: g.truckY, w: cw(sl.size), h: CH3 };
  }
  const contIdx = () => L.waveCont(s);
  function contBox(i) { const c = S().cont[i], sizes = midSizes(), x = Math.round(midX) + wagonX(0, sizes, c.j) + 1; return { x, y: g.ty[1] - 1, w: cw(c.size), h: CH3 }; }
  const ctr = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const groupKey = sl => sl.where + sl.k;
  const slotPresent = si => { const sl = S().slots[si]; return !gone[groupKey(sl)] && !(leaving && leaving.key === groupKey(sl)); };
  function contAt(x, y, m) {
    if (phase !== 'play') return -1;
    for (const i of contIdx()) { if (L.placed(s, i) || s.h === i) continue; const b = contBox(i); if (x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) return i; }
    return -1;
  }
  function slotAt(x, y, m) {
    let best = -1, bd = 1e9;
    S().slots.forEach((sl, si) => {
      if (!slotPresent(si)) return;
      const b = slotBox(si);
      if (x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) { const d = Math.hypot(x - (b.x + b.w / 2), y - (b.y + b.h / 2)); if (d < bd) { bd = d; best = si; } }
    });
    return best;
  }
  // ---------- Ablauf ----------
  function enter() {
    startedAs = 'r';
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    const ops = Hof.save.station.ops || {};
    s = L.restore(ops.run);
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); persist(); }
    gone.train0 = L.groupFull(s, 'train', 0); gone.train2 = L.groupFull(s, 'train', 2);
    for (const k of [0, 1, 2]) gone['truck' + k] = L.groupFull(s, 'truck', k);
    build();
    show('khud'); hud();
    if (L.done(s)) { phase = 'end'; return; }
    if (L.waveDone(s)) { const n = L.nextWave(s); if (n) { s = n; persist(); } }
    arrive();
  }
  function build() {
    if (s.h >= 0) s = L.drop(s, 'back').next;
    queue = []; follow = null; finger = null; down = null; armed = false; bad = null;
    land = innerWidth > innerHeight;
    fit(7); layout(false);
    g = geo(146, 28, 18); paintGround(g);
    hook = { x: g.ox + g.SW / 2, y: (g.y1 + g.y2) / 2, lh: 1, vx: 0 };
    if (phase === 'play') midX = midHome();
  }
  function arrive() { phase = 'arrive'; pt = 0; midX = -midLen() - 10; sfx.honk(); hud(); }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'r' || phase === 'done' || !s) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  // ---------- Heben und Absetzen ----------
  function sayTask(c) { say(NUMW[c.a] + (c.op === '+' ? ' plus ' : ' minus ') + NUMW[c.b]); }
  function liftAt(i) {
    const r = L.lift(s, i); if (r.why) return;
    const p = ctr(contBox(i)), ns = r.next; follow = null; sfx.click(); armed = false;
    to(p.x, p.y, 1); to(p.x, p.y, 0, () => { s = ns; sfx.clod(); sayTask(S().cont[i]); });
    to(p.x, p.y, 1, () => { if (finger) follow = { x: finger.x, y: finger.y }; });
  }
  function dropOn(si) {
    if (s.h < 0) return;
    const p = ctr(slotBox(si)), r = L.drop(s, si), held = s.h; follow = null; armed = false;
    to(p.x, p.y, 1);
    to(p.x, p.y, 0, () => {
      if (!r.why) {
        s = r.next; sfx.bonk(); persist();
        for (let n = 0; n < 12; n++) spawn(p.x + rnd(-8, 8), p.y + rnd(-4, 4), rnd(-25, 25), rnd(-20, 5), .5, '#cfc8b8', 30);
        const c = S().cont[held]; setTimeout(() => say(NUMW[c.num] + '!'), 250);
        if (L.waveDone(s)) { phase = 'out'; pt = 0; hud(); }
      } else {
        const o = ctr(contBox(held));
        sfx.beep(); bad = { r: slotBox(si), t: .7 };
        say(L.WHY[r.why] || L.WHY.falsch);
        if (r.next.fails >= L.HINT_AT) setTimeout(() => { if (phase === 'play') say('Schau mal! Hier passt er.'); }, 1700);
        to(o.x, o.y, 1); to(o.x, o.y, 0, () => { s = Object.assign({}, r.next); sfx.clod(); });
        to(o.x, o.y, 1);
        // fails bleiben beim Wieder-Heben desselben Containers erhalten, beim nächsten Container zählt es neu
        lastFailed = held;
      }
    });
    to(p.x, p.y, 1);
  }
  let lastFailed = -1;
  function tapAt(x, y) {
    if (busy() || phase !== 'play') return;
    if (s.h < 0) {
      const i = contAt(x, y, 4); if (i >= 0) { if (i !== lastFailed) s = Object.assign({}, s, { fails: 0 }); liftAt(i); return; }
      if (Ext.tap(g, x, y)) return;
      const si = slotAt(x, y, 0); if (si >= 0 && !L.filled(s, si)) { sfx.click(); say(NUMW[S().slots[si].num]); }
    } else { const si = slotAt(x, y, 5); if (si >= 0) { sfx.click(); dropOn(si); } }
  }
  function onPointer(type, x, y) {
    if (paused || phase !== 'play') return true;
    idle = 0;
    if (type === 'down') { finger = { x, y }; down = { x, y, moved: false }; if (!busy()) follow = { x, y }; return true; }
    if (type === 'move') {
      if (!finger) return true;
      finger = { x, y };
      if (down && Math.hypot(x - down.x, y - down.y) > TAP) down.moved = true;
      if (follow) { follow.x = x; follow.y = y; } else if (!busy() && down && down.moved) follow = { x, y };
      return true;
    }
    if (type === 'up') {
      const d = down; finger = null; down = null;
      if (d && !d.moved) { follow = null; tapAt(d.x, d.y); return true; }
      if (follow) { follow = null; if (s.h >= 0 && !busy()) { const si = slotAt(hook.x, hook.y, 4); if (si >= 0) dropOn(si); } }
    }
    return true;
  }
  const lo = () => ({ x0: g.ox + 8, x1: g.ox + g.SW - 8, y0: g.y1 + 8, y1: g.y2 - 8 });
  function update(dt) {
    if (paused || !hook) return;
    idle += dt; pt += dt;
    if (bad) { bad.t -= dt; if (bad.t <= 0) bad = null; }
    const ox = hook.x, q = queue[0];
    if (q) {
      const d = Math.hypot(q.x - hook.x, q.y - hook.y), sp = 170 * dt;
      if (d > sp) { hook.x += (q.x - hook.x) / d * sp; hook.y += (q.y - hook.y) / d * sp; }
      else { hook.x = q.x; hook.y = q.y; hook.lh = approach(hook.lh, q.lh, 2.2 * dt); if (hook.lh === q.lh) { queue.shift(); if (q.then) q.then(); } }
    } else if (follow) {
      const d = Math.hypot(follow.x - hook.x, follow.y - hook.y), sp = 260 * dt;
      if (d > sp) { hook.x += (follow.x - hook.x) / d * sp; hook.y += (follow.y - hook.y) / d * sp; } else { hook.x = follow.x; hook.y = follow.y; }
      const b = lo(); hook.x = clamp(hook.x, b.x0, b.x1); hook.y = clamp(hook.y, b.y0, b.y1);
      if (s.h < 0 && phase === 'play' && down && down.moved) {
        const i = contAt(hook.x, hook.y, 0); if (i < 0) armed = true; else if (armed) { if (i !== lastFailed) s = Object.assign({}, s, { fails: 0 }); liftAt(i); }
      }
    }
    hook.vx = approach(hook.vx, (hook.x - ox) / Math.max(dt, 1e-3), 600 * dt);
    // Abfahrten: volle Lkw nach links (wenn links von ihnen alles weg ist), volle Züge auf Gleis 1/3 nach rechts (nur wenn Gleis 2 frei ist)
    if (!leaving && !busy()) {
      let cand = null;
      for (const k of [0, 1, 2]) { if (gone['truck' + k]) continue; if (L.groupFull(s, 'truck', k)) cand = { kind: 'truck', k, key: 'truck' + k, x: 0 }; break; }
      const midFree = phase === 'gap' || phase === 'end';
      if (!cand && midFree) for (const k of [0, 2]) if (!gone['train' + k] && L.groupFull(s, 'train', k)) { cand = { kind: 'train', k, key: 'train' + k, x: outHome(k) }; break; }
      if (cand) { leaveWait += dt; if (leaveWait > .8) { leaving = cand; leaveWait = 0; sfx.honk(); } } else leaveWait = 0;
    }
    if (leaving) {
      if (leaving.kind === 'truck') { truckX[leaving.k] += SPEED * dt; const t = truckLayout()[leaving.k]; if (t.x - truckX[leaving.k] + t.w < -6) { gone[leaving.key] = true; leaving = null; } }
      else { leaving.x += SPEED * dt; if (leaving.x > W + 6) { gone[leaving.key] = true; leaving = null; } }
    }
    if (phase === 'arrive') {
      midX = Math.min(midHome(), midX + SPEED * dt);
      if (midX === midHome()) { phase = 'play'; idle = 0; }
    } else if (phase === 'out') {
      if (pt > 1 && !busy()) { midX += SPEED * dt; if (midX > W + 6) { phase = 'gap'; pt = 0; } }
    } else if (phase === 'gap') {
      const pending = !leaving && [0, 2].some(k => !gone['train' + k] && L.groupFull(s, 'train', k));
      if (!leaving && !pending && pt > .5) {
        const n = L.nextWave(s);
        if (n) { s = n; persist(); arrive(); } else phase = 'end';
      }
    } else if (phase === 'end') {
      if (!leaving && Object.values(gone).every(Boolean)) finishRound();
    }
    setEngine(phase === 'play', busy() || !!follow, 30);
  }
  function finishRound() {
    phase = 'done'; hide('khud'); Hof.finishStationRound('rechnen'); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  const glow = (col, r) => { R(col, r.x - 1, r.y - 1, r.w + 2, 2); R(col, r.x - 1, r.y + r.h - 1, r.w + 2, 2); R(col, r.x - 1, r.y - 1, 2, r.h + 2); R(col, r.x + r.w - 1, r.y - 1, 2, r.h + 2); };
  function drawBox(x, y, c) {                                                   // Container mit Aufgabe
    const cc = CONTAINER_COLS[c.col]; drawContainer(R, x, y, cw(c.size), CH3, cc[0], cc[1]);
    const t = c.a + c.op + c.b, w = cw(c.size), lw = Math.min(w - 2, txtW(t) + 4), lx = x + Math.round((w - lw) / 2);
    R('#f6f3ea', lx, y + 2, lw, 7); drawTxt(t, x + Math.round((w - txtW(t)) / 2), y + 3, '#1d1d1d');
  }
  function drawSlot(b, num) {                                                   // leerer Platz mit Ergebnis
    R('#d9d3c2', b.x, b.y + 1, b.w, b.h - 2);
    for (let i = 0; i < b.w; i += 2) { R('#fff', b.x + i, b.y + 1, 1, 1); R('#fff', b.x + i, b.y + b.h - 2, 1, 1); }
    for (let j = 1; j < b.h - 1; j += 2) { R('#fff', b.x, b.y + j, 1, 1); R('#fff', b.x + b.w - 1, b.y + j, 1, 1); }
    drawTxt(String(num), b.x + Math.round((b.w - 3) / 2), b.y + 3, '#1d1d1d');
  }
  const contBySlot = () => { const m = {}; S().cont.forEach(c => { m[c.slot] = c; }); return m; };
  function drawLokRight(lx, ly) {                                               // Lok, Front rechts
    R('rgba(0,0,0,.22)', lx + 1, ly + 2, LOK3, CH3);
    R('#173f80', lx, ly, LOK3, CH3); R('#2a6fdb', lx + 1, ly + 1, LOK3 - 2, CH3 - 2); R('#9fe3ff', lx + LOK3 - 6, ly + 2, 4, CH3 - 4); R('#333', lx + 2, ly + 2, 4, CH3 - 4); R('#ffe066', lx + LOK3 - 2, ly + 1, 2, 2); R('#ffe066', lx + LOK3 - 2, ly + CH3 - 3, 2, 2);
  }
  function drawWagon(x, y, size) { R('rgba(0,0,0,.22)', x + 1, y + 2, ww(size), CH3); R('#3a3f46', x, y, ww(size), CH3); R('#6b6f75', x + 1, y + 1, ww(size) - 2, CH3 - 2); }
  function drawOut(k, m) {
    const sizes = S().trains[k], x0 = Math.round(outX(k));
    sizes.forEach((z, j) => { const x = x0 + wagonX(0, sizes, j), y = carY(k, x + ww(z) / 2) - 1; drawWagon(x, y, z); if (j > 0) R('#555a60', x - GAP, y + 4, GAP, 3); });
    S().slots.forEach((sl, si) => { if (sl.where !== 'train' || sl.k !== k) return; const b = slotBox(si); if (L.filled(s, si)) drawBox(b.x, b.y, m[si]); else drawSlot(b, sl.num); });
    const lx = x0 + wagonX(0, sizes, sizes.length); drawLokRight(lx, carY(k, lx + LOK3 / 2) - 1); R('#555a60', lx - GAP, carY(k, lx) + 3, GAP, 3);
  }
  function drawMid() {
    const sizes = midSizes(), x0 = Math.round(midX), y = g.ty[1] - 1;
    sizes.forEach((z, j) => { const x = x0 + wagonX(0, sizes, j); drawWagon(x, y, z); if (j > 0) R('#555a60', x - GAP, y + 4, GAP, 3); });
    for (const i of contIdx()) { if (L.placed(s, i) || s.h === i) continue; const b = contBox(i); drawBox(b.x, b.y, S().cont[i]); }
    const lx = x0 + wagonX(0, sizes, sizes.length); drawLokRight(lx, y); R('#555a60', lx - GAP, y + 4, GAP, 3);
  }
  function drawTrucks(m) {
    truckLayout().forEach((t, k) => {
      if (gone['truck' + k]) return;
      const x = Math.round(t.x - truckX[k]), y = g.truckY - 1, w = t.w;
      R('rgba(0,0,0,.25)', x + 1, y + 2, w, 14);
      for (const wx of [3, w - 10, w - 5]) { R('#1a1a1a', x + wx, y - 1, 5, 2); R('#1a1a1a', x + wx, y + 13, 5, 2); }
      R('#444', x + 11, y + 1, w - 11, 12); R('#777', x + 12, y + 2, w - 13, 10);
      const cab = ['#a0521f', '#e07a2e'], cab2 = ['#1f6b3a', '#3fae5f'], cab3 = ['#6b2a8a', '#a04bc8'], cc = [cab, cab2, cab3][k];
      R(cc[0], x, y + 1, 10, 12); R(cc[1], x + 1, y + 2, 8, 10); R('#9fe3ff', x + 1, y + 3, 2, 8); R(cc[0], x + 5, y + 2, 1, 10);
    });
    S().slots.forEach((sl, si) => { if (sl.where !== 'truck' || gone['truck' + sl.k]) return; const b = slotBox(si); if (L.filled(s, si)) drawBox(b.x, b.y, m[si]); else drawSlot(b, sl.num); });
  }
  function drawPanel(c) {                                                       // Aufgabe groß mit Zehnerfeld (Kraft der Fünf)
    const t = c.a + c.op + c.b, pw = 34, ph = 26, px = Math.max(2, g.ox), py = Math.max(1, g.oy - ph - 1);
    R('rgba(0,0,0,.3)', px + 1, py + 2, pw, ph); R('#5a3d00', px, py, pw, ph); R('#fff8e0', px + 1, py + 1, pw - 2, ph - 2);
    drawTxt(t, px + Math.round((pw - txtW(t, 2)) / 2), py + 3, '#1d1d1d', 2);
    const fx = px + Math.round((pw - 21) / 2), fy = py + 15;
    R('#5a3d00', fx, fy, 21, 9);
    for (let n = 0; n < 10; n++) {
      const cx = fx + 1 + (n % 5) * 4, cy = fy + 1 + Math.floor(n / 5) * 4;
      R('#fff', cx, cy, 3, 3);
      if (c.op === '+') { if (n < c.a) R('#d83a3a', cx, cy, 3, 3); else if (n < c.a + c.b) R('#2a6fdb', cx, cy, 3, 3); }
      else if (n < c.a) {
        R('#2a6fdb', cx, cy, 3, 3);
        if (n >= c.a - c.b) { R('#cfd4da', cx, cy, 3, 3); R('#d83a3a', cx, cy, 1, 1); R('#d83a3a', cx + 1, cy + 1, 1, 1); R('#d83a3a', cx + 2, cy + 2, 1, 1); R('#d83a3a', cx + 2, cy, 1, 1); R('#d83a3a', cx, cy + 2, 1, 1); }
      }
    }
  }
  function draw(time) {
    if (!hook || !g) return;
    ctx.drawImage(bg, 0, 0);
    Ext.draw(g, time);
    const m = contBySlot();
    for (const k of [0, 2]) if (!gone['train' + k]) drawOut(k, m);
    if (phase === 'arrive' || phase === 'play' || phase === 'out') drawMid();
    drawTrucks(m);
    const a = Math.abs(Math.sin(time / 260)) > .5;
    if (phase === 'play' && s.h >= 0 && !busy()) { const si = L.hintSlot(s); if (si >= 0 && slotPresent(si)) glow(a ? 'rgba(126,217,87,.95)' : 'rgba(126,217,87,.5)', slotBox(si)); }
    if (bad) { const f = Math.abs(Math.sin(bad.t * 22)) > .4; if (f) glow('rgba(230,60,60,.95)', bad.r); }
    const gx = Math.round(hook.x), cy = Math.round(hook.y), mid = (g.y1 + g.y2) / 2;
    drawGantryLeg(R, gx, g.y1, D, 0); drawGantryLeg(R, gx, g.y2, D, 0);
    drawGantryBridge(R, gx, mid, g.y2 - g.y1 - D.ld, D, Math.PI / 2, 0);
    drawGantryCab(R, gx, cy, D, 0);
    if (s.h >= 0) {
      const c = S().cont[s.h], w = cw(c.size), lift = hook.lh, sway = clamp(-hook.vx * .03, -4, 4), bx = Math.round(hook.x + sway - w / 2), by = Math.round(hook.y - CH3 / 2 - lift * 3);
      R('rgba(0,0,0,.25)', bx + 2 + Math.round(lift * 3), by + 3 + Math.round(lift * 4), w, CH3);
      drawBox(bx, by, c);
      R('rgba(255,255,255,.85)', bx - 1, by - 1, w + 2, 1); R('rgba(255,255,255,.85)', bx - 1, by + CH3, w + 2, 1);
      drawPanel(c);
    }
    if (phase !== 'play') return;
    const b = Math.abs(Math.sin(time / 220)) * 4;
    if (!busy() && !follow && s.h < 0 && idle > 3) { const i = L.hintLift(s); if (i >= 0) { const bb = contBox(i); drawArrow(Math.round(bb.x + bb.w / 2 - 3), Math.round(bb.y - 20 - b)); } }
  }
  function resize() {
    if (!g || phase === 'done' || (innerWidth > innerHeight) === land) { layout(false); return; }
    const lv = leaving; build(); leaving = lv;
    if (phase === 'arrive') midX = Math.min(midX, midHome());
  }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, hook, busy: busy(), gone: Object.assign({}, gone), leaving, W, H, g,
      conts: contIdx().map(i => ({ i, box: contBox(i), placed: L.placed(s, i), slot: S().cont[i].slot, size: S().cont[i].size })),
      slots: S().slots.map((sl, si) => ({ si, box: slotBox(si), present: slotPresent(si), filled: L.filled(s, si), size: sl.size, num: sl.num })) }) };
})();
