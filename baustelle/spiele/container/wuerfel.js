/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE WÜRFEL (Michael 02.12.)
   Auf jedem Gleis steht ein Zug (Gleis 1 und 3: 3 bzw. 4 Wagen, Gleis 2: 5 Wagen), auf jedem leeren Wagen Würfelaugen.
   Immer nur ein Lkw bringt 1–3 Container mit Würfelaugen (Farbe zufällig, ohne Bezug zur Zahl). Container mit dem Portalkran auf einen leeren Wagen
   mit derselben Zahl setzen (gibt es die Zahl in zwei Zügen, ist beides richtig). Falscher Wagen: Container springt zurück („Zähl nochmal!“),
   nach 2 Fehlern blinken die passenden Wagen. Lkw leer → fährt weg, der nächste kommt. Zug voll → tutet und fährt mit der Lok voraus über die Weiche nach links weg (Lok steht links, Michael 02.12.).
   Alle 3 Züge weg = 1 Stern. Steuerung wie in der Farben-Variante (Antippen hebt/setzt ab, Ziehen bewegt den Haken).
   Nutzt aus index.html: geo(), fit(), paintGround(), D, Laufkatze/Brücke aus bau.js. Regeln in wlogik.js (node wpruefen.js).
   ===================================================================== */
const Wuerfel = (() => {
  const L = WuerfelLogik, CW2 = 16, CH2 = 10, PIT = 18, WG = 17, LOK = 17, TAP = 10, SPEED = 100;
  const NUMW = ['', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'];
  const PIPS = { 1: [[4, 4]], 2: [[1, 1], [7, 7]], 3: [[1, 1], [4, 4], [7, 7]], 4: [[1, 1], [7, 1], [1, 7], [7, 7]], 5: [[1, 1], [7, 1], [4, 4], [1, 7], [7, 7]], 6: [[1, 1], [1, 4], [1, 7], [7, 1], [7, 4], [7, 7]] };
  let g, s, hook, queue = [], follow = null, finger = null, down = null, armed = false, idle = 0, paused = false, land = false, bad = null;
  let phase = 'truckin', pt = 0, truckX = 0, leaving = null, leaveWait = 0;
  const gone = [false, false, false];
  const busy = () => queue.length > 0;
  const to = (x, y, lh, then) => queue.push({ x, y, lh, then });
  const persist = () => Hof.setStationOps(L.save(s));
  const hud = () => { $('kcount').textContent = gone.filter(Boolean).length + '/3'; };
  const S = () => L.setup(s.seed);
  // ---------- Orte ----------
  const te = () => g.ox + g.SW - 2;
  const trainLen = k => S().trains[k].n * PIT + LOK;
  const trainHome = k => te() - 17 - trainLen(k);                             // letzter Wagen kurz vor den rechten Weichen, die Lok zeigt nach links (Richtung Weiche und Bauernhof)
  const trainX = k => leaving && leaving.k === k ? leaving.x : trainHome(k);
  const present = k => !gone[k];
  // Höhe eines Wagens auf seinem Weg: über die Weiche von Gleis 1/3 nach Gleis 2 (nur beim Abfahren)
  function carY(k, cx) {
    if (k === 1) return g.ty[1];
    const sx = k === 0 ? g.sw1 : g.sw3;
    if (cx >= sx) return g.ty[k];
    if (cx <= sx - g.swl) return g.ty[1];
    return Math.round(g.ty[k] + (g.ty[1] - g.ty[k]) * (sx - cx) / g.swl);
  }
  const wagonBox = (k, j) => { const x = Math.round(trainX(k)) + LOK + 1 + j * PIT; return { x, y: carY(k, x + WG / 2) - 1, w: WG, h: CH2 + 1 }; };   // Lok links vorne, Wagen dahinter (Michael 02.12.: Züge fahren mit der Lok voraus weg)
  const contOnWagon = (k, j) => { const b = wagonBox(k, j); return { x: b.x, y: b.y, w: CW2, h: CH2 }; };
  const truckW = () => 11 + PIT * L.truck(s).length;
  const truckHome = () => g.ox + Math.round((g.SW - truckW()) / 2);
  const slotBox = i => ({ x: Math.round(truckX) + 11 + i * PIT, y: g.truckY, w: CW2, h: CH2 });
  const ctr = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  function contAt(x, y, m) {                                                   // Container auf dem Lkw unter (x, y)
    for (let i = 0; i < s.u.length; i++) { if (s.u[i] !== '0' || s.h === i) continue; const b = slotBox(i); if (x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) return i; }
    return -1;
  }
  function wagonAt(x, y, m, empty = true) {                                    // Wagen unter (x, y): [k, j] oder null; bei zwei Treffern der nähere
    let best = null, bd = 1e9;
    for (let k = 0; k < 3; k++) {
      if (!present(k) || (leaving && leaving.k === k)) continue;
      for (let j = 0; j < S().trains[k].n; j++) {
        if (empty && L.filled(s, k, j)) continue;
        const b = wagonBox(k, j);
        if (x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) { const d = Math.hypot(x - (b.x + b.w / 2), y - (b.y + b.h / 2)); if (d < bd) { bd = d; best = [k, j]; } }
      }
    }
    return best;
  }
  // ---------- Ablauf ----------
  function enter() {
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    const ops = Hof.save.station.ops || {};
    s = L.restore(ops.run);
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); persist(); }
    for (let k = 0; k < 3; k++) gone[k] = L.trainFull(s, k);                  // volle Züge sind beim Laden schon abgefahren
    build();
    show('khud'); hud();
    if (L.done(s)) { finishRound(); return; }
    if (L.truckEmpty(s)) nextTruck(); else truckIn();
    setTimeout(() => { if (phase !== 'done') say('Zähl die Punkte!'); }, 1500);
  }
  function build() {
    if (s.h >= 0) s = L.drop(s, 'back').next;
    queue = []; follow = null; finger = null; down = null; armed = false; bad = null;
    land = innerWidth > innerHeight;
    fit(7); layout(false);
    g = geo(146, 28, 18); paintGround(g);
    hook = { x: g.ox + g.SW / 2, y: (g.y1 + g.y2) / 2, lh: 1, vx: 0 };
    if (phase === 'play' || phase === 'truckin') truckX = truckHome();
  }
  function truckIn() { phase = 'truckin'; pt = 0; truckX = W + 10; sfx.honk(); }
  function nextTruck() {
    const n = L.nextTruck(s);
    if (!n) { phase = 'end'; return; }
    s = n; persist(); truckIn();
  }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'w' || phase === 'done' || !s) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  let startedAs = null;
  // ---------- Heben und Absetzen ----------
  function liftAt(i) {
    const r = L.lift(s, i); if (r.why) return;
    const p = ctr(slotBox(i)), ns = r.next; follow = null; sfx.click(); armed = false;
    to(p.x, p.y, 1); to(p.x, p.y, 0, () => { s = ns; sfx.clod(); say(NUMW[L.truck(s)[i]]); });
    to(p.x, p.y, 1, () => { if (finger) follow = { x: finger.x, y: finger.y }; });
  }
  function dropOn(k, j) {
    if (s.h < 0) return;
    const p = ctr(contOnWagon(k, j)), r = L.drop(s, k, j), held = s.h; follow = null; armed = false;
    to(p.x, p.y, 1);
    to(p.x, p.y, 0, () => {
      if (!r.why) {
        s = r.next; sfx.bonk(); persist();
        for (let n = 0; n < 12; n++) spawn(p.x + rnd(-8, 8), p.y + rnd(-4, 4), rnd(-25, 25), rnd(-20, 5), .5, '#cfc8b8', 30);
        if (L.trainFull(s, k)) setTimeout(() => { sfx.honk(); say('Der Zug ist voll!'); }, 400);
      } else {
        const o = ctr(slotBox(held));
        sfx.beep(); bad = { r: wagonBox(k, j), t: .7 };
        say(L.WHY[r.why] || L.WHY.falsch);
        if (r.next.fails >= 2) setTimeout(() => { if (phase === 'play') say('Schau mal! Hier passt es.'); }, 1700);
        to(o.x, o.y, 1); to(o.x, o.y, 0, () => { s = r.next; sfx.clod(); });
        to(o.x, o.y, 1);
      }
    });
    to(p.x, p.y, 1);
  }
  function tapAt(x, y) {
    if (busy() || phase !== 'play') return;
    if (s.h < 0) {
      const i = contAt(x, y, 4); if (i >= 0) { liftAt(i); return; }
      if (Ext.tap(g, x, y)) return;
      const w = wagonAt(x, y, 0); if (w) { sfx.click(); say(NUMW[L.num(s, w[0], w[1])]); }
    } else { const w = wagonAt(x, y, 5); if (w) { sfx.click(); dropOn(w[0], w[1]); } }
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
      if (follow) { follow = null; if (s.h >= 0 && !busy()) { const w = wagonAt(hook.x, hook.y, 4); if (w) dropOn(w[0], w[1]); } }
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
      if (s.h < 0 && phase === 'play' && down && down.moved) {                  // Drüberziehen hebt nur, wenn der Haken vorher draußen war
        const i = contAt(hook.x, hook.y, 0); if (i < 0) armed = true; else if (armed) liftAt(i);
      }
    }
    hook.vx = approach(hook.vx, (hook.x - ox) / Math.max(dt, 1e-3), 600 * dt);
    // Abfahrt voller Züge, einer nach dem anderen: Lok voraus nach links über die Weiche
    if (!leaving && !busy()) {
      for (let k = 0; k < 3; k++) if (!gone[k] && L.trainFull(s, k)) { leaveWait += dt; if (leaveWait > 1.2) { leaving = { k, x: trainHome(k) }; leaveWait = 0; } break; }
    }
    if (leaving) {
      leaving.x -= SPEED * dt;
      if (leaving.x + trainLen(leaving.k) < -6) { gone[leaving.k] = true; leaving = null; hud(); }
    }
    if (phase === 'truckin') {
      truckX = Math.max(truckHome(), truckX - SPEED * dt);
      if (truckX === truckHome()) { phase = 'play'; idle = 0; }
    } else if (phase === 'play') {
      if (L.truckEmpty(s) && !busy()) { phase = 'truckout'; pt = 0; }
    } else if (phase === 'truckout') {
      if (pt > .6) truckX -= SPEED * dt;
      if (truckX + truckW() < -6) nextTruck();
    } else if (phase === 'end') {
      if (!leaving && gone.every(Boolean)) finishRound();
    }
    setEngine(phase === 'play', busy() || !!follow, 30);
  }
  function finishRound() {
    phase = 'done'; hide('khud'); Hof.finishStationRound('wuerfel'); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  const glow = (col, r) => { R(col, r.x - 1, r.y - 1, r.w + 2, 2); R(col, r.x - 1, r.y + r.h - 1, r.w + 2, 2); R(col, r.x - 1, r.y - 1, 2, r.h + 2); R(col, r.x + r.w - 1, r.y - 1, 2, r.h + 2); };
  function drawFace(x, y, n) {                                                 // Würfelfläche 10 × 10 mit Augen 2 × 2
    R('#2b2b2b', x - 1, y, 12, CH2); R('#f6f3ea', x, y, 10, CH2);
    for (const [px, py] of PIPS[n] || []) R('#1d1d1d', x + px, y + py, 2, 2);
  }
  function drawBox(x, y, col, n) { const c = CONTAINER_COLS[col]; drawContainer(R, x, y, CW2, CH2, c[0], c[1]); drawFace(x + 3, y, n); }
  function drawTrainK(k) {
    const T = S().trains[k];
    for (let j = 0; j < T.n; j++) {
      const b = wagonBox(k, j);
      R('rgba(0,0,0,.22)', b.x + 1, b.y + 2, WG, b.h);
      R('#3a3f46', b.x, b.y, WG, b.h); R('#6b6f75', b.x + 1, b.y + 1, WG - 2, b.h - 2);
      if (j > 0) R('#555a60', b.x - 1, b.y + 4, 1, 3);                        // Kupplung
      if (L.filled(s, k, j)) { const c = contOnWagon(k, j); drawBox(c.x, c.y, (k * 5 + j * 3 + s.seed) % 4, T.nums[j]); }
      else for (const [px, py] of PIPS[T.nums[j]] || []) R('#f6f3ea', b.x + 3 + px, b.y + py, 2, 2);   // leerer Wagen: weiße Augen direkt auf dem grauen Wagen (beladen = bunter Container mit Würfelfläche)
    }
    const lx = Math.round(trainX(k)), ly = carY(k, lx + LOK / 2) - 1;           // Lok vorne links (fährt mit der Lok voraus weg)
    R('rgba(0,0,0,.22)', lx + 1, ly + 2, LOK, CH2 + 1);
    R('#173f80', lx, ly, LOK, CH2 + 1); R('#2a6fdb', lx + 1, ly + 1, LOK - 2, CH2 - 1); R('#9fe3ff', lx + 2, ly + 2, 4, CH2 - 3); R('#333', lx + LOK - 7, ly + 2, 4, CH2 - 3); R('#ffe066', lx, ly + 1, 2, 2); R('#ffe066', lx, ly + CH2 - 2, 2, 2);
    R('#555a60', lx + LOK, ly + 4, 1, 3);                                       // Kupplung zum ersten Wagen
  }
  function drawTruck() {
    const n = L.truck(s).length, x = Math.round(truckX), y = g.truckY - 1, w = truckW(), cols = L.truckCols(s);
    R('rgba(0,0,0,.25)', x + 1, y + 2, w, 13);
    for (const wx of [3, w - 10, w - 5]) { R('#1a1a1a', x + wx, y - 1, 5, 2); R('#1a1a1a', x + wx, y + 12, 5, 2); }
    R('#444', x + 10, y + 1, w - 10, 11); R('#777', x + 11, y + 2, w - 12, 9);
    R('#a0521f', x, y + 1, 10, 11); R('#e07a2e', x + 1, y + 2, 8, 9); R('#9fe3ff', x + 1, y + 3, 2, 7); R('#a0521f', x + 5, y + 2, 1, 9);   // Fahrerhaus (Front links)
    for (let i = 0; i < n; i++) if (s.u[i] === '0' && s.h !== i) { const b = slotBox(i); drawBox(b.x, b.y, cols[i], L.truck(s)[i]); }
  }
  function draw(time) {
    if (!hook || !g) return;
    ctx.drawImage(bg, 0, 0);
    Ext.draw(g, time);
    for (let k = 0; k < 3; k++) if (present(k)) drawTrainK(k);
    if (phase !== 'end' && phase !== 'done') drawTruck();
    const a = Math.abs(Math.sin(time / 260)) > .5;
    if (phase === 'play' && s.h >= 0 && s.fails >= 2 && !busy()) for (const [k, j] of L.hintWagons(s)) if (present(k)) glow(a ? 'rgba(126,217,87,.95)' : 'rgba(126,217,87,.5)', wagonBox(k, j));
    if (bad) { const f = Math.abs(Math.sin(bad.t * 22)) > .4; if (f) glow('rgba(230,60,60,.95)', bad.r); }
    const gx = Math.round(hook.x), cy = Math.round(hook.y), mid = (g.y1 + g.y2) / 2;
    drawGantryLeg(R, gx, g.y1, D, 0); drawGantryLeg(R, gx, g.y2, D, 0);
    drawGantryBridge(R, gx, mid, g.y2 - g.y1 - D.ld, D, Math.PI / 2, 0);
    drawGantryCab(R, gx, cy, D, 0);
    if (s.h >= 0) {
      const lift = hook.lh, sway = clamp(-hook.vx * .03, -4, 4), bx = Math.round(hook.x + sway - CW2 / 2), by = Math.round(hook.y - CH2 / 2 - lift * 3);
      R('rgba(0,0,0,.25)', bx + 2 + Math.round(lift * 3), by + 3 + Math.round(lift * 4), CW2, CH2);
      drawBox(bx, by, L.truckCols(s)[s.h], L.truck(s)[s.h]);
      R('rgba(255,255,255,.85)', bx - 1, by - 1, CW2 + 2, 1); R('rgba(255,255,255,.85)', bx - 1, by + CH2, CW2 + 2, 1);
    }
    if (phase !== 'play') return;
    const b = Math.abs(Math.sin(time / 220)) * 4;
    if (!busy() && !follow && s.h < 0 && idle > 3) { const i = L.hintLift(s); if (i >= 0) { const bb = slotBox(i); drawArrow(Math.round(bb.x + CW2 / 2 - 3), Math.round(bb.y - 20 - b)); } }
  }
  function resize() {
    if (!g || phase === 'done' || (innerWidth > innerHeight) === land) { layout(false); return; }
    const lv = leaving; build(); leaving = lv;
    if (phase === 'truckout' || phase === 'end') truckX = phase === 'end' ? -999 : truckX;
  }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  return { enter: () => { startedAs = 'w'; enter(); }, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, hook, busy: busy(), gone: gone.slice(), leaving, truckX, W, H, g,
      wagons: [0, 1, 2].map(k => present(k) ? Array.from({ length: S().trains[k].n }, (_, j) => wagonBox(k, j)) : []),
      nums: S().trains.map(t => t.nums), slots: Array.from({ length: L.truck(s).length }, (_, i) => slotBox(i)), truck: L.truck(s) }) };
})();
