/* =====================================================================
   GETREIDE AM SILO (#173, Michael 17.12.): Getreide-Kreislauf am Güterbahnhof, Start über die Kachel GETREIDE im Bahnhof-Menü, zurück ins Menü.
   Teil UMLADEN (Silo voll, Hof.grain().ph 'voll'): Seitenansicht, links unter dem Verladerohr hält ein Lkw nach dem anderen (3 Lkw, Mulden für 1, 2, 3 Portionen).
     Bedienung wie beim Silo-Bau: ZIEHEN. Lkw mit dem Finger unter das Rohr ziehen (grün gestrichelte Stelle), Hebel am Schaltkasten nach OBEN ziehen =
     die Förderschnecke läuft, Getreide fällt in die Mulde. Ist sie voll, leuchtet die Lampe am Rohr grün: Hebel nach UNTEN ziehen. Zu spät = die Mulde läuft über,
     das Silo schaltet nach kurzer Zeit selbst ab („Halt! Zu viel!“, zählt als Fehler; nach 2 Fehlern sagt das Spiel „Hebel runter!“). Voller Lkw fährt hupend weg.
     Ohne Lkw unter dem Rohr geht der Hebel nicht auf („Erst den Lastwagen unter das Rohr!“). Alle 3 voll = Silo leer, 1 Stern (Hof.finishGrainUnload).
   Später (Teil 4): Getreidezug vom Bauernhof einfahren lassen und hier entladen.
   Regeln in logik.js (UmladeLogik, node pruefen.js). Zwischenstand save.station.grain.u (Hof.setGrainUnload).
   ===================================================================== */
window.HOF_URL = '../../index.html';
if (ORT !== 'bahnhof') location.replace(location.pathname + '?ort=bahnhof');
const MENU_URL = '../container/index.html?ort=bahnhof';
const goBack = () => { location.href = MENU_URL; };
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
Object.assign(WORDS, { gkorn: ['GETREIDE', 'Getreide'] });
const SW = 184, SH = 112, RH = 10, RW = 30, RINGS = 4;

function geo() {
  const ox = Math.round((W - SW) / 2), oy = Math.max(16, Math.round((H - SH) / 2)), gy = oy + 84, cx = ox + 104;
  const base = gy - 3, top = base - RINGS * RH, elev = cx + 26;
  return { ox, oy, gy, cx, base, top, elev, elevTop: top - 26, rail: gy + 18,
    spout: { x: ox + 46, y: gy - 40, bot: gy - 25 },                 // Verladerohr: Kopf oben, Fallrohr endet über der Mulde
    pole: ox + 70,                                                     // Stütze der Schnecke, rechts neben dem längsten Lkw
    box: { x: cx - 30, y: gy - 10, w: 7, h: 10 },                    // Schaltkasten der Förderschnecke am Silofuß
    rim: gy - 16 };                                                    // Oberkante der Mulde
}
function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 6, hmin = SH + 18;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}

const Korn = (() => {
  const L = UmladeLogik, RATE = 0.8, OVER_WAIT = 1.2, OVER_STOP = 2.2, CAB = 14;
  const MUL = { 1: 16, 2: 22, 3: 28 };                                  // Muldenlänge je Größe
  let g, st, gs, col, paused = false, idle = 0, winTimer = null, anim = null, msgT = 0;
  let truck = null, lv = 0, drag = null, fill = 0, overT = -1, flow = 0, grains = [], spill = 0, wobT = 0;
  const busy = () => !!anim;
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  const once = (txt, t = 2) => { if (msgT <= 0) { say(txt); msgT = t; } };
  const persist = () => Hof.setGrainUnload(L.save(st));
  const hud = () => { $('kcount').textContent = st.t + '/' + st.o.length; };
  // ---------- Lkw ----------
  const cap = () => truck ? truck.n : (L.size(st) || 1);                 // Mulde des Lkw, der gerade da ist (bleibt beim Wegfahren gleich)
  const mulL = () => MUL[cap()];
  const mulX = x => x + CAB + 2;                                        // linke Kante der Mulde
  const midOf = x => mulX(x) + mulL() / 2;
  const tol = () => Math.max(3, Math.floor(mulL() / 2) - 4);
  const placed = () => truck && truck.in && Math.abs(midOf(truck.x) - g.spout.x) <= 0.5;
  const parkX = () => g.spout.x - mulL() / 2 - CAB - 2;                  // x, bei dem die Mulde genau unter dem Rohr steht
  const maxX = () => g.pole - 2 - (CAB + 2 + mulL() + 3);               // nicht gegen die Stütze der Schnecke
  const truckR = () => truck && truck.in && !busy() ? { x: truck.x - 2, y: g.gy - 24, w: CAB + 2 + mulL() + 6, h: 26 } : null;
  function bringTruck() {
    if (L.done(st)) return;
    fill = 0; overT = -1; spill = 0;
    truck = { x: 0, in: false, n: L.size(st) };
    const to = Math.max(g.ox + 1, parkX() - 26), from = -CAB - mulL() - 30;
    truck.x = from;
    sfx.honk();
    ani(2.2, k => { truck.x = from + (to - from) * (1 - (1 - k) * (1 - k)); }, () => { truck.in = true; idle = 0; say(st.t ? 'Der nächste Lastwagen! Zieh ihn unter das Rohr.' : 'Zieh den Lastwagen unter das Rohr!'); });
  }
  function truckFull(over) {
    st = L.full(st, over).next; persist(); hud(); flow = 0;
    say(over ? 'Halt! Zu viel! Der Lastwagen ist voll.' : 'Voll! Gut gemacht!');
    const x0 = truck.x; truck.in = false;
    setTimeout(() => {
      sfx.honk();
      ani(2, k => { truck.x = x0 - k * k * (x0 + CAB + 40 + W * .2); }, () => {
        truck = null;
        if (L.done(st)) setTimeout(finish, 400); else setTimeout(bringTruck, 500);
      });
    }, 900);
  }
  function finish() {
    clearTimeout(winTimer); flow = 0;
    Hof.finishGrainUnload(1);
    hide('khud'); $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); sfx.win(); st.end = true;
    setTimeout(() => say('Das Silo ist leer!'), 900);
    winTimer = setTimeout(goBack, 4500);
  }
  // ---------- Hebel ----------
  function leverUp() {
    const r = L.open(st, placed(), fill);
    if (r.why) { sfx.beep(); say(L.WHY[r.why]); lv = 0; drag = null; if (r.why === 'lkw') wobT = .6; return; }
    lv = 1; flow = 1; sfx.pour(); idle = 0;
  }
  function leverDown() {
    lv = 0; const wasOpen = flow > 0; flow = 0; sfx.click();
    if (!wasOpen) return;
    if (fill >= cap()) truckFull(false);
    else once('Noch nicht voll! Mach nochmal auf.');
  }
  const inR = (x, y, r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const knob = () => { const b = g.box, px = b.x + 3, py = b.y, a = (1 - lv) * 1.1; return { x: Math.round(px + Math.sin(a) * 8), y: Math.round(py - Math.cos(a) * 8), px, py }; };
  const leverR = () => { const b = g.box; return { x: b.x - 6, y: b.y - 14, w: b.w + 14, h: b.h + 16 }; };
  function onPointer(type, x, y) {
    if (paused || !g || st.end) return true;
    if (type === 'down') {
      idle = 0;
      if (inR(x, y, leverR()) && !busy()) { drag = { kind: 'lever', y0: y, lv0: lv, moved: false }; return true; }
      const tr = truckR();
      if (tr && inR(x, y, tr) && !flow) { drag = { kind: 'truck', dx: truck.x - x, fx: x, x0: x, moved: false }; return true; }
      if (tr && inR(x, y, tr) && flow) { once('Erst den Hebel runter!'); return true; }
      return true;
    }
    if (!drag) return true;
    if (type === 'move') {
      idle = 0;
      if (drag.kind === 'truck') { if (Math.abs(x - drag.x0) > 2) drag.moved = true; drag.fx = x; }
      else {
        const v = clamp(drag.lv0 + (drag.y0 - y) / 14, 0, 1);
        if (Math.abs(drag.y0 - y) > 3) drag.moved = true;
        if (!flow && v > .7) { drag = null; leverUp(); return true; }
        if (flow && v < .3) { drag = null; leverDown(); return true; }
        lv = v;
      }
      return true;
    }
    if (type === 'up') {
      const d = drag; drag = null;
      if (d.kind === 'lever') { lv = flow ? 1 : 0; if (!d.moved) once(flow ? 'Zieh den Hebel nach unten!' : 'Zieh den Hebel nach oben!'); }
      else if (!d.moved) once('Zieh den Lastwagen unter das Rohr!');
      else if (truck && Math.abs(midOf(truck.x) - g.spout.x) <= tol()) { truck.x = parkX(); sfx.click(); idle = 0; if (!fill) once('Jetzt den Hebel nach oben ziehen!'); }
    }
    return true;
  }
  function enter() {
    Hof.load();
    gs = Hof.grain();
    if ((Hof.station().step | 0) < 5 || !gs || gs.ph !== 'voll') { location.replace(MENU_URL); return; }
    col = (CROPS[gs.crop] || CROPS.wheat).grain;
    st = L.restore(gs.u) || L.start(); persist();
    build(); hud(); show('khud'); bringTruck();
  }
  function build() { fit(); layout(false); g = geo(); paintBg(); }
  $('pausebtn').addEventListener('click', () => { if (st && st.end) return; paused = true; drag = null; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g || !st) return;
    idle += dt; msgT -= dt; wobT = Math.max(0, wobT - dt);
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
    if (drag && drag.kind === 'truck' && truck && truck.in) {                        // Lkw folgt dem Finger mit Fahrtempo
      const tx = clamp(drag.fx + drag.dx, parkX() - 40, maxX()), sp = 70 * dt;
      truck.x += clamp(tx - truck.x, -sp, sp);
    }
    if (flow) {
      const n = cap();
      if (fill < n) { fill = Math.min(n, fill + RATE * dt); if (fill >= n) { overT = 0; sfx.plink(); if (st.fails >= 2) say('Hebel runter!'); else once('Voll!', 1); } }
      else {
        overT += dt;
        if (overT > OVER_WAIT) spill = Math.min(1, spill + dt);
        if (overT > OVER_STOP) { lv = 0; drag = null; sfx.beep(); truckFull(true); }
      }
      if (Math.random() < .9) grains.push({ x: g.spout.x - 1 + Math.random() * 3, y: g.spout.bot, vx: 0, vy: 30 });
      if (spill > 0 && Math.random() < .5) { const s = Math.random() < .5 ? -1 : 1; grains.push({ x: g.spout.x + s * (mulL() / 2 - 1), y: g.rim - 2, vx: s * 12, vy: 10 }); }
    }
    const heapY = truck && !L.done(st) ? g.gy - 8 - Math.round(8 * Math.min(1, fill / cap())) : g.gy;
    grains = grains.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt * 2; return p.y < (p.vx ? g.gy : heapY); });
  }
  // ---------- Zeichnen ----------
  function paintBg() {
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    B('#8fd3ff', 0, 0, W, g.gy); B('#b5e3ff', 0, 0, W, Math.round(g.gy * .4));
    for (const [cx, cy] of [[g.ox + 10, g.oy + 12], [g.ox + 140, g.oy + 6]]) { B('#ffffff', cx, cy, 16, 4); B('#ffffff', cx + 4, cy - 3, 8, 3); }
    B('#b4936d', 0, g.gy, W, H - g.gy); for (let i = 0; i < W; i += 5) B(i % 10 ? '#9a7a56' : '#c8a882', i, g.gy + 2 + (i % 3), 2, 1);
    B('#8a8f94', 0, g.gy, g.cx - 22, 3); B('#a8adb2', 0, g.gy, g.cx - 22, 1);                     // Lkw-Platz (Beton)
    B('#3e2a18', g.elev - 5, g.rail + 1, 16, 9); B('#2a1c10', g.elev - 4, g.rail + 7, 14, 3);       // Grube unter dem Gleis
    B('#6a655e', 0, g.rail - 1, W, 4); for (let i = 1; i < W; i += 5) B('#6b4423', i, g.rail, 3, 2); B('#3d444b', 0, g.rail - 2, W, 1);
    for (let i = g.elev - 4; i < g.elev + 10; i += 2) B('#9aa0a6', i, g.rail - 1, 1, 3);
    B('#7d838a', g.cx - 21, g.base, 42, 3); B('#a8adb2', g.cx - 21, g.base, 42, 1);                 // Fundament
  }
  function drawRing(x, y) {
    R('#7d838a', x, y, RW, RH); R('#c9ced3', x + 1, y + 1, RW - 2, RH - 2); R('#e6e9ec', x + 3, y + 1, 5, RH - 2); R('#a8adb2', x + RW - 6, y + 1, 4, RH - 2);
    for (let i = x + 1; i < x + RW - 1; i += 3) R('#b0b6bc', i, y + 3, 1, 1), R('#b0b6bc', i, y + 7, 1, 1);
    R('#5c6166', x - 1, y + RH - 1, RW + 2, 1);
  }
  function drawSilo(time) {
    const x = g.cx - RW / 2, ty = g.top;
    for (let i = 0; i < RINGS; i++) drawRing(x, g.base - (i + 1) * RH);
    R('#5c6166', g.cx - 17, ty - 3, 34, 3); R('#a8adb2', g.cx - 16, ty - 3, 32, 1);             // Dach: Rand, Kegel, Kappe
    for (let i = 0; i < 7; i++) { const w = 30 - Math.round(i * 20 / 6); R(i === 0 ? '#7d838a' : i > 4 ? '#9aa0a6' : '#b8bdc2', g.cx - 15 + Math.round((30 - w) / 2), ty - 4 - i, w, 1); }
    R('#3a3f46', g.cx - 2, ty - 15, 4, 2); R('#5c6166', g.cx - 5, ty - 13, 10, 3);
    const lx = g.cx + 4; R('#5a3b1c', lx, ty, 1, g.base - ty); R('#5a3b1c', lx + 4, ty, 1, g.base - ty); for (let j = ty + 1; j < g.base; j += 3) R('#8a5a2b', lx, j, 5, 1);
    // Sichtfenster: Füllstand und Marken
    const wx = g.cx - 11, h = RINGS * RH - 2, lvl = (L.left(st) - (truck && truck.in ? Math.min(fill, cap()) : 0)) / L.SILO;
    R('#3a3f46', wx, ty + 1, 3, h); const fh = Math.round(h * lvl); if (fh > 0) R(col[0], wx + 1, ty + 1 + h - fh, 1, fh);
    for (let m = 1; m <= 3; m++) R('#d83a3a', wx - 2, ty + 1 + h - Math.round(h * m / 3), 2, 1);
    // Becherwerk (steht still) und Rohr zum Silo
    const ex = g.elev, bot = g.rail + 9;
    R('#7d838a', ex, g.elevTop, 6, bot - g.elevTop); R('#a8adb2', ex + 1, g.elevTop, 4, bot - g.elevTop); R('#5c6166', ex - 1, g.elevTop - 3, 8, 4);
    for (let j = g.elevTop + 3; j < bot - 1; j += 4) R('#5c6166', ex + 2, j, 2, 1);
    pixLine(R, ex + 3, g.elevTop + 1, g.cx + 5, ty - 12, 2, '#5c6166');
  }
  function drawAuger(time) {                                                         // Förderschnecke vom Silofuß schräg hoch zum Verladerohr
    const a = { x: g.cx - 16, y: g.base - 4 }, s = g.spout;
    pixLine(R, a.x, a.y, s.x + 3, s.y + 2, 4, '#5c6166'); pixLine(R, a.x, a.y - 1, s.x + 3, s.y + 1, 1, '#9aa0a6');
    if (flow) { const tt = (time / 260) % 1; for (let q = 0; q < 4; q++) { const u = (tt + q / 4) % 1; R(col[0], Math.round(a.x + (s.x + 3 - a.x) * u), Math.round(a.y + (s.y + 2 - a.y) * u), 1, 1); } }
    R('#3a3f46', a.x - 3, a.y - 3, 6, 6); R('#5c6166', a.x - 2, a.y - 2, 4, 4);               // Auslauf am Silo
    R('#3a3f46', s.x - 3, s.y - 2, 9, 6); R('#5c6166', s.x - 2, s.y - 1, 7, 4);               // Kopf
    R('#5c6166', s.x - 1, s.y + 4, 4, s.bot - s.y - 4); R('#9aa0a6', s.x - 1, s.y + 4, 1, s.bot - s.y - 4);   // Fallrohr
    R('#3a3f46', s.x - 2, s.bot - 1, 6, 2);
    const full = truck && fill >= cap() && flow;                                // Lampe am Kopf: grün = Mulde voll
    R('#222', s.x + 6, s.y - 1, 3, 3); R(full ? (Math.sin(time / 120) > 0 ? '#3fff3f' : '#2a9a2a') : '#6a1a1a', s.x + 7, s.y, 1, 1);
    // Stütze unter der Schnecke (rechts neben dem Lkw-Platz)
    const py = Math.round(s.y + 2 + (a.y - s.y - 2) * (g.pole - s.x - 3) / (a.x - s.x - 3));
    R('#5c6166', g.pole, py + 2, 2, g.gy - py - 2); R('#3a3f46', g.pole - 2, g.gy - 1, 6, 1); R('#3a3f46', g.pole - 1, py + 1, 4, 2);
  }
  function drawTruck(time) {
    if (!truck) return;
    const x = Math.round(truck.x) + (wobT > 0 ? Math.round(Math.sin(time / 30)) : 0), y = g.gy, ml = mulL(), mx = mulX(x), n = cap();
    R('rgba(0,0,0,.25)', x + 2, y - 2, CAB + ml + 6, 3);
    R('#a0521f', x, y - 17, CAB, 13); R('#e07a2e', x + 1, y - 16, CAB - 2, 11); R('#9fe3ff', x + 1, y - 15, 6, 5); R('#ffe066', x, y - 7, 1, 2);   // Fahrerhaus, Front links
    R('#3a3f46', x + CAB, y - 6, ml + 5, 3);                                         // Rahmen
    R('#7a5408', mx, y - 16, ml, 10); R('#d4a017', mx + 1, y - 15, ml - 2, 8); for (let i = mx + 4; i < mx + ml - 2; i += 5) R('#b08510', i, y - 15, 1, 8);
    // Ladung: Haufen wächst in der Mulde, darüber hinaus beim Überlaufen
    const k = Math.min(1, fill / n), hh = Math.round(8 * k);
    if (hh > 0) { R(col[0], mx + 1, y - 7 - hh, ml - 2, hh); R(col[1], mx + 1, y - 7 - hh, ml - 2, 1); }
    if (fill >= n) { const sp = Math.ceil(2 + spill * 2); for (let i = 0; i < sp; i++) R(i ? col[0] : col[1], mx + 2 + i * 3, y - 17 - i, ml - 4 - i * 6, 1); }
    else for (let i = 0; i < ml - 2; i += 2) R('rgba(255,255,255,.55)', mx + 1 + i, y - 16, 1, 1);   // leer: gestrichelte Füll-Linie oben
    for (const wx of [x + 2, x + CAB + 4, x + CAB + ml - 4]) { R('#1a1a1a', wx, y - 4, 5, 4); R('#888', wx + 2, y - 3, 1, 1); }
    if (spill > 0) { const sh = Math.round(spill * 2); R(col[0], mx - 3, y - sh, 3, sh); R(col[0], mx + ml, y - sh, 3, sh); }
  }
  function drawLever(time, blink) {
    const b = g.box, kn = knob(), needUp = truck && truck.in && placed() && !flow && fill < cap() && !busy(), needDown = flow && fill >= cap();
    R('rgba(0,0,0,.25)', b.x + 1, b.y + 1, b.w, b.h); R('#d4a017', b.x, b.y, b.w, b.h); R('#8a6a10', b.x, b.y, b.w, 1);
    R('#222', b.x + b.w, b.y + 5, g.cx - 16 - b.x - b.w, 1);
    R(flow ? '#3fbf3f' : '#d83a3a', b.x + 2, b.y + 5, 3, 3);
    pixLine(R, kn.px, kn.py, kn.x, kn.y, 1, '#3a3f46'); R((needUp || needDown) && blink ? '#ffd23f' : '#3a3f46', kn.x - 1, kn.y - 1, 3, 3);
    const bb = Math.round(Math.abs(Math.sin(time / 220)) * 3), ax = b.x - 6;
    if (needUp && idle > 1.5) for (let i = 0; i < 4; i++) R('#ffffff', ax + 3 - i, b.y - 12 + i - bb, 1 + 2 * i, 1);
    if (needDown) for (let i = 0; i < 4; i++) R('#ffffff', ax + 3 - i, b.y - 2 - i + bb, 1 + 2 * i, 1);
  }
  function draw(time) {
    if (!g || !st) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5;
    drawSilo(time);
    // Zielstelle für die Mulde (solange der Lkw noch nicht drunter steht)
    if (truck && truck.in && !placed()) {
      const ml = mulL(), zx = Math.round(g.spout.x - ml / 2);
      if (blink || drag) for (let i = 0; i < ml; i += 2) { R('#3fbf3f', zx + i, g.rim - 1, 1, 1); R('#3fbf3f', zx + i, g.gy - 6, 1, 1); }
      if (blink || drag) for (let j = g.rim - 1; j < g.gy - 6; j += 2) { R('#3fbf3f', zx, j, 1, 1); R('#3fbf3f', zx + ml - 1, j, 1, 1); }
    }
    drawTruck(time);
    drawAuger(time);
    for (const p of grains) R(col[0], Math.round(p.x), Math.round(p.y), 1, 1);
    drawLever(time, blink);
    // Hinweis: Finger-Punkt vom Lkw zur Zielstelle
    if (truck && truck.in && !placed() && !busy() && !drag && idle > 4) {
      const fx0 = midOf(truck.x), fx1 = g.spout.x, u = (time / 1200) % 1, fy = g.gy - 11;
      for (let s = 0; s < Math.abs(fx1 - fx0); s += 4) R('rgba(255,255,255,.85)', Math.round(fx0 + Math.sign(fx1 - fx0) * s), fy, 1, 1);
      const fx = Math.round(fx0 + (fx1 - fx0) * u); R('#ffd23f', fx - 2, fy - 2, 5, 5); R('#5a3d00', fx - 1, fy - 1, 3, 3);
    }
  }
  function resize() { if (!g) return; const keep = truck && { dx: truck.x - g.ox, p: placed() }; build(); if (truck) truck.x = keep.p ? parkX() : g.ox + keep.dx; }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ st, busy: busy(), truck: truck && { ...truck, mid: midOf(truck.x), park: parkX() }, placed: placed(), fill, flow, lv, g, knob: g && knob(), truckR: truckR(), spill, overT }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Korn);
