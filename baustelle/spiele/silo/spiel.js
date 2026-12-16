/* =====================================================================
   MINISPIEL: SILO BAUEN (Güterbahnhof, Ausbau; Michael 16.12.: „Dach zuerst, dann von oben nach unten bauen“, wie echte Stahlsilos)
   Seitenansicht. Start über die Bau-Kachel SILO im Bahnhof-Menü (erst wenn alle Bahnhof-Spiele gespielt sind), zurück ins Menü.
   Teil 0 DACH: Der erste Ring steht auf dem Fundament. Ein Turmdrehkran hebt die 3 Dachteile von der Palette (groß → mittel → klein; antippen).
   Teil 1 RINGE: Hebel antippen = Hubzylinder heben das Silo, ein Lkw bringt einen Ring und schiebt ihn darunter. Das Leiterstück am Ring steht
     woanders → Ring drehen (Pfeile antippen oder über den Ring wischen), bis es genau unter der Leiter steht, dann Hebel = absenken.
     Falsch: das Silo setzt kurz auf, „Die Leiter passt noch nicht!“, geht wieder hoch; nach 2 Fehlern blinkt der richtige Pfeil. 3 neue Ringe.
   Teil 2 FÜLLEN: Kran hängt das Rohr vom Becherwerk ans Silo (Rohr antippen), dann kommen 3 Getreidewagen: Klappe antippen = Getreide fällt in die Grube,
     das Becherwerk fördert es hoch, das Silo füllt sich bis zur nächsten Marke. Voll = fertig, 3 Sterne.
   Regeln in logik.js (node pruefen.js). Zwischenstand save.station.ext.sl (Hof.setStationExt), fertig = save.station.ext.silo 1.
   Test: ?ort=bahnhof&bahnhof=5 (nur githack).
   ===================================================================== */
window.HOF_URL = '../../index.html';
if (ORT !== 'bahnhof') location.replace(location.pathname + '?ort=bahnhof');
const goBack = () => goHof('bahnhof');
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
Object.assign(WORDS, { gsilo: ['SILO', 'Silo'] });
const SW = 160, SH = 116, RH = 10, RW = 30;

function geo() {
  const ox = Math.round((W - SW) / 2), oy = Math.max(20, Math.round((H - SH) / 2)), gy = oy + 88, cx = ox + 54;
  return { ox, oy, gy, cx, base: gy - 3, jib: oy + 4, mast: ox + SW - 8, pal: ox + 96, elev: cx + 26, rail: gy + 12, lever: { x: ox + 4, y: gy - 20, w: 14, h: 20 } };
}
function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 8, hmin = SH + 22;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}
function paintBg(g) {
  const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
  B('#8fd3ff', 0, 0, W, g.gy); B('#b5e3ff', 0, 0, W, Math.round(g.gy * .4));
  for (const [cx, cy] of [[g.ox + 6, g.oy + 18], [g.ox + 104, g.oy + 30]]) { B('#ffffff', cx, cy, 16, 4); B('#ffffff', cx + 4, cy - 3, 8, 3); }
  B('#b4936d', 0, g.gy, W, H - g.gy); for (let i = 0; i < W; i += 5) B(i % 10 ? '#9a7a56' : '#c8a882', i, g.gy + 2 + (i % 3), 2, 1);
  // Gleis 1 vorne (Getreidewagen)
  B('#6a655e', 0, g.rail - 1, W, 4); for (let i = 1; i < W; i += 5) B('#6b4423', i, g.rail, 3, 2); B('#3d444b', 0, g.rail - 2, W, 1);
  // Grube unter dem Becherwerk
  B('#3e2a18', g.elev - 4, g.rail - 3, 14, 3); B('#7d838a', g.elev - 5, g.rail - 4, 16, 1);
  // Fundament
  B('#7d838a', g.cx - 21, g.base, 42, 3); B('#a8adb2', g.cx - 21, g.base, 42, 1);
  // Pumpe mit Hebel (Gehäuse; der Hebel wird im Spiel gezeichnet)
  const l = g.lever; B('rgba(0,0,0,.25)', l.x + 1, g.gy - 8, 14, 9); B('#2a6fdb', l.x, g.gy - 9, 14, 9); B('#173f80', l.x, g.gy - 9, 14, 1); B('#9fe3ff', l.x + 2, g.gy - 7, 4, 2);
  // Schläuche zu den Hubzylindern
  B('#222', l.x + 14, g.gy - 3, g.cx - 22 - l.x - 14, 1);
  // Turmdrehkran rechts: Mast + Ausleger (Katze und Seil im Spiel)
  for (let y = g.jib; y < g.gy; y++) { B('#d4a017', g.mast, y, 1, 1); B('#d4a017', g.mast + 4, y, 1, 1); if ((y - g.jib) % 6 === 0) B('#d4a017', g.mast, y, 5, 1); else if ((y - g.jib) % 6 === 3) B('#b08510', g.mast + 2, y, 1, 1); }
  B('#d4a017', g.ox + 12, g.jib, g.mast - g.ox - 6, 2); B('#b08510', g.ox + 12, g.jib + 2, g.mast - g.ox - 6, 1);
  B('#3a3f46', g.mast - 2, g.jib - 4, 9, 4); B('#9fe3ff', g.mast, g.jib - 3, 3, 2);
  B('#7d838a', g.mast + 6, g.jib - 2, 10, 4);                                                // Gegengewicht
  // Palette
  B('#8a5a2b', g.pal, g.gy - 2, 30, 2); B('#5c3a1a', g.pal + 2, g.gy, 3, 2); B('#5c3a1a', g.pal + 13, g.gy, 3, 2); B('#5c3a1a', g.pal + 25, g.gy, 3, 2);
}

const Silo = (() => {
  const L = SiloLogik, POSX = [-12, -6, 0, 6, 12, null];          // Stelle des Leiterstücks → x vorne am Ring (5 = hinten)
  const LADX = POSX[L.TARGET];
  let g, st, paused = false, idle = 0, winTimer = null, anim = null, blinkL = 0, wrong = 0;
  let lift = 0, truckX = -200, ringIn = 0, trolley = 0, hookY = 0, carry = null, fill = 0, wagon = null, grains = [], swipe = null, turnA = 0;
  const persist = () => Hof.setStationExt('sl', L.save(st));
  const busy = () => !!anim;
  const lifted = () => lift;                                                    // 0..1 → RH Pixel
  const botY = () => Math.round(g.base - lift * RH);                            // Unterkante des Silos (ohne neuen Ring)
  const topY = () => botY() - st.n * RH;
  const ringX = () => g.cx - RW / 2;
  const newRingX = () => Math.round(ringX() - (1 - ringIn) * 70);
  const PIECES = [{ w: 34, h: 3 }, { w: 30, h: 7 }, { w: 10, h: 4 }];
  let order = [0, 1, 2];
  const palX = k => g.pal + 2 + order.indexOf(k) * 10;
  const hud = () => {
    $('scount').textContent = st.p === 0 ? st.r + '/3' : st.p === 1 ? (st.n - 1) + '/3' : st.w + '/3';
    $('spill').querySelector('.word').textContent = st.p === 0 ? 'DACH' : st.p === 1 ? 'RINGE' : 'SILO';
  };
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  // ---------- Kran: Katze fährt zu x, Haken auf y; eins nach dem anderen ----------
  function craneTo(x, y, then) {
    const x0 = trolley, y0 = hookY, d1 = Math.abs(x - x0) / 70 + .2, up = g.jib + 8;
    ani(.35, k => { hookY = y0 + (up - y0) * k; }, () =>
      ani(d1, k => { trolley = x0 + (x - x0) * k; }, () =>
        ani(.45, k => { hookY = up + (y - up) * k; }, then)));
  }
  // ---------- Ablauf ----------
  function startPhase() {
    idle = 0; wrong = 0; hud();
    if (st.p === 0) say(st.r === 0 ? 'Zuerst bauen wir das Dach! Tipp auf das größte Teil.' : 'Jetzt das nächste Teil!');
    else if (st.p === 1) {
      if (!st.up) { lift = 0; say('Drück den Hebel! Dann hebt sich das Silo.'); }
      else { lift = 1; if (st.a < 0) bringRing(); else { ringIn = 1; say('Dreh den Ring, bis die Leiter passt!'); } }
    } else {
      if (!st.pipe) say('Jetzt das Rohr! Tipp auf das Rohr.');
      else nextWagon();
    }
  }
  function bringRing() {
    truckX = g.ox - 120; ringIn = 0; sfx.honk();
    ani(1.6, k => { truckX = g.ox - 120 + (ringX() - 78 - (g.ox - 120)) * k; }, () =>
      ani(1, k => { ringIn = k; }, () => {
        sfx.bonk(); st = L.bring(st, Math.floor(Math.random() * L.POS)).next; persist();
        ani(1.2, k => { truckX = ringX() - 78 - k * 90; }, () => { truckX = -200; });
        say('Die Leiter passt nicht! Dreh den Ring.'); idle = 0;
      }));
  }
  function nextWagon() {
    if (st.w >= L.WAGONS) return;
    wagon = { x: W + 10, open: 0, state: 'in' }; sfx.honk();
    const tx = g.elev - 12;
    ani(1.8, k => { wagon.x = W + 10 + (tx - W - 10) * (1 - (1 - k) * (1 - k)); }, () => { wagon.state = 'wait'; idle = 0; say(st.w ? 'Noch ein Wagen! Mach die Klappe auf.' : 'Mach die Klappe am Wagen auf!'); });
  }
  function emptyWagon() {
    const r = L.empty(st); if (r.why) { sfx.beep(); say(L.WHY[r.why] || ''); return; }
    st = r.next; persist(); hud(); wagon.state = 'pour'; sfx.pour();
    const f0 = fill, f1 = st.w / L.WAGONS;
    ani(3.2, k => { fill = f0 + (f1 - f0) * Math.max(0, (k - .25) / .75); if (Math.random() < .7) grains.push({ x: wagon.x + 12 + Math.random() * 6, y: g.rail - 6, vy: 10 }); }, () => {
      wagon.state = 'out'; sfx.click();
      if (L.done(st)) { say('Das Silo ist voll!'); setTimeout(finish, 1500); }
      else say(['', 'Ein Drittel voll!', 'Fast voll!'][st.w] || '');
      ani(1.5, k => { wagon.x = g.elev - 12 - k * (g.elev + 40); }, () => { wagon = null; if (!L.done(st)) nextWagon(); });
    });
  }
  function finish() {
    clearTimeout(winTimer); setEngine(false, false);
    Hof.finishStationExt('silo', BAU_STARS_STEP, 'sl');
    hide('shud'); $('wingain').textContent = BAU_STARS_STEP;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(BAU_STARS_STEP); applyIcons(row);
    show('gwin'); sfx.win(); st.p = 3;
    setTimeout(() => say('Das Silo ist fertig!'), 900);
    winTimer = setTimeout(goBack, 4500);
  }
  // ---------- Aktionen ----------
  function tapPiece(k) {
    const r = L.roof(st, k);
    if (r.why) { st = r.next; persist(); sfx.beep(); say(L.WHY[r.why]); wrong = .6; return; }
    const px = palX(k) + 4, py = g.gy - 2 - PIECES[k].h;
    craneTo(px, py - 4, () => {
      carry = k; sfx.click();
      const ty = topY() - [0, 3, 10][k] - PIECES[k].h - 4;
      craneTo(g.cx, ty, () => {
        carry = null; st = r.next; persist(); sfx.bonk(); hud();
        ani(.4, k2 => { hookY = ty - k2 * 10; }, () => { if (st.p === 1) { say('Das Dach ist fertig!'); setTimeout(startPhase, 1600); } else startPhase(); });
      });
    });
  }
  function pressLever() {
    if (st.p !== 1) return;
    if (!st.up) {
      const r = L.lift(st); st = r.next; persist(); blinkL = .4; sfx.click(); sfx.pour();
      ani(1.4, k => { lift = k; }, bringRing); return;
    }
    if (st.a < 0 || ringIn < 1) { sfx.beep(); return; }
    const r = L.lower(st); blinkL = .4; sfx.click();
    if (r.why) {                                                                  // setzt kurz auf und geht wieder hoch
      st = r.next; persist(); wrong = 1;
      ani(.5, k => { lift = 1 - k * .5; }, () => { sfx.bonk(); say(L.WHY.leiter); ani(.6, k => { lift = .5 + k * .5; }, () => { idle = 0; }); });
      return;
    }
    ani(1.2, k => { lift = 1 - k; }, () => {
      sfx.bonk(); st = r.next; persist(); ringIn = 0; lift = 0; hud();
      if (st.p === 2) { say('Alle Ringe sind drin!'); setTimeout(startPhase, 1700); }
      else { say(['', '', 'Super! Noch zwei Ringe.', 'Super! Noch ein Ring.'][st.n] || 'Super!'); setTimeout(() => { idle = 0; say('Drück den Hebel!'); }, 1600); }
    });
  }
  function doTurn(d) {
    if (st.p !== 1 || st.a < 0 || ringIn < 1 || busy()) return;
    st = L.turn(st, d).next; persist(); sfx.click(); turnA = d; idle = 0;
    ani(.25, k => { turnA = d * (1 - k); }, () => { turnA = 0; if (st.a === L.TARGET) { sfx.plink(); say('Passt! Jetzt den Hebel!'); } });
  }
  function tapPipe() {
    if (st.p !== 2 || st.pipe) return;
    const px = pipeHome().x + 10, py = pipeHome().y - 3;
    craneTo(px, py, () => {
      carry = 'pipe'; sfx.click();
      const t = pipeSpot();
      craneTo(t.x + 10, t.y - 6, () => {
        carry = null; st = L.pipe(st).next; persist(); sfx.bonk();
        ani(.4, k => { hookY = t.y - 6 - k * 14; }, () => { say('Das Rohr hängt!'); setTimeout(nextWagon, 1200); });
      });
    });
  }
  const pipeHome = () => ({ x: g.pal, y: g.gy - 3 });
  const pipeSpot = () => ({ x: g.cx + 6, y: topY() - 2 });
  // ---------- Treffer ----------
  const inR = (x, y, r, m = 3) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;
  const leverR = () => g.lever;
  const arrowR = d => ({ x: d < 0 ? ringX() - 14 : ringX() + RW + 3, y: g.base - RH + 1, w: 11, h: 9 });
  const ringR = () => ({ x: ringX(), y: g.base - RH, w: RW, h: RH });
  const klappeR = () => wagon ? { x: wagon.x + 8, y: g.rail - 7, w: 14, h: 7 } : null;
  function onPointer(type, x, y) {
    if (!g || paused || st.p > 2) return true;
    if (type === 'down') {
      idle = 0;
      if (busy()) return true;
      if (st.p === 0) { for (const k of [0, 1, 2]) { if (k < st.r) continue; const px = palX(k), p = PIECES[k], w = Math.max(8, Math.min(p.w, 9)); if (x > px - 2 && x < px + w + 2 && y > g.gy - 16 && y < g.gy + 3) { tapPiece(k); return true; } } return true; }
      if (st.p === 1) {
        if (inR(x, y, leverR())) { pressLever(); return true; }
        if (st.a >= 0 && ringIn >= 1) {
          if (inR(x, y, arrowR(-1))) { doTurn(-1); return true; }
          if (inR(x, y, arrowR(1))) { doTurn(1); return true; }
          if (inR(x, y, ringR(), 4)) { swipe = { x, done: false }; return true; }
        }
        return true;
      }
      if (st.p === 2) {
        if (!st.pipe && x > pipeHome().x - 3 && x < pipeHome().x + 26 && y > g.gy - 9 && y < g.gy + 3) { tapPipe(); return true; }
        const k = klappeR(); if (k && wagon.state === 'wait' && inR(x, y, k, 5)) { emptyWagon(); return true; }
      }
      return true;
    }
    if (type === 'move' && swipe && !swipe.done && Math.abs(x - swipe.x) > 6) { swipe.done = true; doTurn(x > swipe.x ? 1 : -1); }
    if (type === 'up') { if (swipe && !swipe.done) doTurn(1); swipe = null; }
    return true;
  }
  // ---------- Hauptschleife ----------
  function enter() {
    Hof.load();
    if ((Hof.station().step | 0) < 5) { goBack(); return; }
    if (stationExt().silo) { location.replace('../container/index.html?ort=bahnhof'); return; }
    st = L.restore(Hof.station().ext && Hof.station().ext.sl) || L.start();
    order = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order[0] === 0) order.push(order.shift());                                 // das große Teil liegt nie vorne
    build(); fill = st.p === 2 ? st.w / L.WAGONS : 0;
    show('shud'); startPhase();
  }
  function build() { fit(); layout(false); g = geo(); paintBg(g); trolley = g.cx + 30; hookY = g.jib + 10; }
  $('pausebtn').addEventListener('click', () => { if (st && st.p > 2) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g) return;
    idle += dt; blinkL = Math.max(0, blinkL - dt); wrong = Math.max(0, wrong - dt);
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
    grains = grains.filter(p => { p.y += p.vy * dt * 3; return p.y < g.rail; });
  }
  // ---------- Zeichnen ----------
  function drawRing(x, y, a, o = {}) {                                           // Ring von der Seite, a = Stelle des Leiterstücks (oder null)
    R('#7d838a', x, y, RW, RH); R('#c9ced3', x + 1, y + 1, RW - 2, RH - 2); R('#e6e9ec', x + 3, y + 1, 5, RH - 2); R('#a8adb2', x + RW - 6, y + 1, 4, RH - 2);
    for (let i = x + 1; i < x + RW - 1; i += 3) R('#b0b6bc', i, y + 3, 1, 1), R('#b0b6bc', i, y + 7, 1, 1);
    R('#5c6166', x - 1, y + RH - 1, RW + 2, 1);                                  // Flansch
    if (o.bad) R('rgba(216,58,58,.35)', x, y, RW, RH);
    if (a != null && POSX[a] != null) { const lx = Math.round(g.cx + POSX[a] + (o.shift || 0) * 6) - 2; R('#5a3b1c', lx, y, 1, RH); R('#5a3b1c', lx + 4, y, 1, RH); for (let j = y + 1; j < y + RH; j += 3) R('#8a5a2b', lx, j, 5, 1); }
  }
  function drawLadder(x, y1, y2) { R('#5a3b1c', x, y1, 1, y2 - y1); R('#5a3b1c', x + 4, y1, 1, y2 - y1); for (let j = y1 + 1; j < y2; j += 3) R('#8a5a2b', x, j, 5, 1); }
  function drawPiece(k, x, y) {                                                    // (x, y) = links oben
    if (k === 0) { R('#5c6166', x, y, 34, 3); R('#a8adb2', x + 1, y, 32, 1); }
    else if (k === 1) { for (let i = 0; i < 7; i++) { const w = 30 - Math.round(i * 20 / 6); R(i < 2 ? '#9aa0a6' : '#b8bdc2', x + Math.round((30 - w) / 2), y + 6 - i, w, 1); } R('#7d838a', x, y + 6, 30, 1); }
    else { R('#5c6166', x, y + 1, 10, 3); R('#9aa0a6', x + 1, y + 1, 8, 1); R('#3a3f46', x + 3, y - 1, 4, 2); }
  }
  function roofParts(yTop) {                                                       // gesetzte Dachteile auf dem obersten Ring
    if (st.r > 0 || st.p > 0) drawPiece(0, g.cx - 17, yTop - 3);
    if (st.r > 1 || st.p > 0) drawPiece(1, g.cx - 15, yTop - 10);
    if (st.r > 2 || st.p > 0) drawPiece(2, g.cx - 5, yTop - 14);
  }
  function drawJacks() {
    const lh = Math.round(lift * RH);
    for (const jx of [g.cx - 21, g.cx + 18]) { R('#3a3f46', jx, g.base - 9, 3, 9); R('#d4a017', jx, g.base - 9 - lh, 3, lh + 1); R('#5c6166', jx - 1, g.base - 10 - lh, 5, 2); }
  }
  function drawTruck(x) {
    const by = g.gy + 6;
    R('rgba(0,0,0,.2)', x + 2, by + 3, 70, 2);
    R('#3a3f46', x, by - 2, 60, 3); for (const wx of [x + 6, x + 40, x + 52]) { R('#1a1a1a', wx, by, 6, 5); R('#888', wx + 2, by + 2, 2, 1); }
    R('#a0521f', x + 60, by - 13, 13, 14); R('#e07a2e', x + 61, by - 12, 11, 12); R('#9fe3ff', x + 66, by - 11, 5, 5);   // Fahrerhaus rechts
  }
  function drawWagon(w) {
    const x = Math.round(w.x), y = g.rail - 12;
    R('#1a1a1a', x + 3, g.rail - 3, 5, 3); R('#1a1a1a', x + 22, g.rail - 3, 5, 3);
    R('#a07010', x, y, 30, 9); R('#f2c94c', x + 1, y + 1, 28, 7); for (let i = x + 4; i < x + 28; i += 6) R('#d9a520', i, y + 1, 1, 7);
    if (w.state !== 'out' && st.w < L.WAGONS) R('#e8c050', x + 2, y - 2, 26, 2);                                         // Getreide oben
    const open = w.state === 'pour' || w.state === 'out';
    R(open ? '#3a3f46' : '#d83a3a', x + 11, y + 9, 8, 2);                                                                   // Klappe
  }
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5, by = botY(), ty = topY();
    // Silo: Ringe von unten (neuester) nach oben, Leiter oben drauf
    drawJacks();
    for (let i = 0; i < st.n; i++) drawRing(ringX(), by - (i + 1) * RH, L.TARGET);
    if (st.p >= 2 || (st.p === 1)) roofParts(ty); else roofParts(ty);
    drawLadder(g.cx + LADX - 2, ty, by);
    // Füllstand im Sichtfenster + Marken
    if (st.p >= 2) {
      const wx = g.cx - 11, h = st.n * RH - 2; R('#3a3f46', wx, ty + 1, 3, h); const fh = Math.round(h * fill); if (fh > 0) R('#f2c94c', wx + 1, ty + 1 + h - fh, 1, fh);
      for (let m = 1; m <= L.WAGONS; m++) R('#d83a3a', wx - 2, ty + 1 + h - Math.round(h * m / L.WAGONS), 2, 1);
    }
    // neuer Ring unten (wird vom Lkw hereingeschoben)
    if (st.p === 1 && st.up && (anim || st.a >= 0 || ringIn > 0)) {
      const a = st.a >= 0 ? st.a : 1, ok = st.a === L.TARGET;
      drawRing(newRingX(), g.base - RH, ringIn >= 1 || st.a >= 0 ? a : 1, { shift: turnA, bad: wrong > 0 && blink });
      if (ringIn >= 1 && st.a >= 0 && !busy()) {
        const hint = st.fails >= 2 ? L.hintTurn(st) : 0;
        for (const d of [-1, 1]) {
          const r = arrowR(d), hl = hint === d && blink;
          R('#5a3b1c', r.x, r.y, r.w, r.h); R(hl ? '#7ed957' : '#fff8e0', r.x + 1, r.y + 1, r.w - 2, r.h - 2);
          for (let i = 0; i < 4; i++) R('#2a6fdb', d < 0 ? r.x + 2 + i : r.x + r.w - 3 - i, r.y + 4 - i, 1, 1 + 2 * i);
        }
        if (ok && blink) R('rgba(126,217,87,.5)', g.cx + LADX - 3, g.base - RH, 7, RH);
      }
    }
    // Becherwerk + Rohr (ab Teil 2)
    if (st.p >= 2) {
      const ex = g.elev, top = ty - 8;
      R('#7d838a', ex, top, 6, g.rail - 3 - top); R('#a8adb2', ex + 1, top, 4, g.rail - 3 - top); R('#5c6166', ex - 1, top - 2, 8, 3);
      const run = wagon && wagon.state === 'pour';
      for (let j = top + 2; j < g.rail - 4; j += 4) R(run ? '#f2c94c' : '#5c6166', ex + 2, j + (run ? Math.floor(time / 90) % 4 : 0), 2, 1);
      if (st.pipe) { const p = pipeSpot(); pixLine(R, ex, top, p.x + 2, p.y, 2, '#5c6166'); if (run) pixLine(R, ex, top + 1, p.x + 2, p.y + 1, 1, '#f2c94c'); }
      else if (carry !== 'pipe') { const p = pipeHome(); R('#5c6166', p.x, p.y - 2, 24, 3); R('#9aa0a6', p.x, p.y - 2, 24, 1); }
    }
    // Dachteile auf der Palette
    if (st.p === 0) for (const k of [0, 1, 2]) {
      if (k < st.r || carry === k) continue;
      const px = palX(k), sc = k === 0 ? { w: 9, h: 3 } : k === 1 ? { w: 9, h: 7 } : { w: 9, h: 5 };
      const glow = idle > 5 && k === st.r && blink;
      if (glow) R('#7ed957', px - 1, g.gy - 3 - sc.h, sc.w + 2, sc.h + 2);
      if (k === 0) { R('#5c6166', px, g.gy - 5, 9, 3); R('#5c6166', px, g.gy - 8, 9, 3); R('#a8adb2', px, g.gy - 8, 9, 1); R('#a8adb2', px, g.gy - 5, 9, 1); }    // Stapel Traufbleche
      else if (k === 1) { for (let i = 0; i < 7; i++) R('#b8bdc2', px + Math.round(i * .6), g.gy - 3 - i, 9 - Math.round(i * 1.2), 1); }
      else drawPiece(2, px - 1, g.gy - 6);
    }
    // Lkw mit Ring
    if (truckX > -150) { drawTruck(Math.round(truckX)); if (ringIn <= 0 && st.p === 1 && st.up) drawRing(Math.round(truckX) + 8, g.gy + 4 - RH, 1); }
    // Kran: Katze, Seil, Haken, Last
    const tx = Math.round(trolley), hy = Math.round(hookY);
    R('#3a3f46', tx - 3, g.jib + 2, 7, 3); R('#222', tx, g.jib + 5, 1, hy - g.jib - 5); R('#3a3f46', tx - 2, hy, 5, 2); R('#3a3f46', tx + 1, hy + 2, 1, 2);
    if (typeof carry === 'number') drawPiece(carry, tx - Math.round(PIECES[carry].w / 2), hy + 4);
    else if (carry === 'pipe') { R('#5c6166', tx - 12, hy + 4, 24, 3); R('#9aa0a6', tx - 12, hy + 4, 24, 1); }
    // Getreidewagen + Körner
    if (wagon) drawWagon(wagon);
    for (const p of grains) R('#f2c94c', Math.round(p.x), Math.round(p.y), 1, 1);
    // Hebel
    const l = g.lever, up = st.p === 1 && st.up, need = st.p === 1 && !busy() && (!st.up || st.a === L.TARGET);
    const lx = l.x + 6, ang = up ? -1 : 1;
    if (need && blink) R('rgba(255,210,63,.6)', l.x - 2, l.y - 2, l.w + 4, l.h - 6);
    pixLine(R, lx, l.y + 11, lx + ang * 4, l.y + 1, 2, '#3a3f46'); R('#d83a3a', lx + ang * 4 - 2, l.y - 1, 4, 3);
    // Hinweispfeile nach 5 s Stillstand
    if (!busy() && idle > 5 && st.p <= 2) {
      const b = Math.abs(Math.sin(time / 220)) * 4;
      if (st.p === 0) drawArrow(palX(st.r) + 1, Math.round(g.gy - 26 - b));
      else if (need) drawArrow(l.x + 3, Math.round(l.y - 16 - b));
      else if (st.p === 1 && st.a >= 0) { const d = L.hintTurn(st), r = arrowR(d || 1); drawArrow(r.x + 2, Math.round(r.y - 16 - b)); }
      else if (st.p === 2 && !st.pipe) drawArrow(pipeHome().x + 9, Math.round(g.gy - 20 - b));
      else if (wagon && wagon.state === 'wait') drawArrow(wagon.x + 12, Math.round(g.rail - 28 - b));
    }
  }
  function resize() { if (!g) return; const keep = { lift, ringIn }; build(); lift = keep.lift; ringIn = keep.ringIn; if (wagon && wagon.state === 'wait') wagon.x = g.elev - 12; }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer, _dbg: () => ({ st, busy: busy(), lift, ringIn, wagon, g, palX: [0, 1, 2].map(palX), lever: g && g.lever, arrows: g && [arrowR(-1), arrowR(1)], klappe: klappeR(), pipe: g && pipeHome() }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Silo);
