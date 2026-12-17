/* =====================================================================
   GLEIS ZUM BAUERNHOF LEGEN (#177, Michael 17.12.: vor der Verladestation; Gleisbauzug)
   Start auf der Hof-Karte (Pflöcke in der obersten Reihe, 0,8 s auf dem Gleis-Bauplatz stehen) oder über die Kachel GETREIDE; frei, sobald das Silo am Bahnhof steht.
   Von oben: links endet das alte Gleis aus der Stadt, gelbe Pflöcke stecken die Strecke zum Hof ab (eine Kurve um einen Baum). Auf dem Gleis stehen
   der Gleisbaukran und ein Wagen mit den fertigen Gleisstücken (unten groß im Korb). Gleisstück aus dem Korb aufs leuchtende Feld vor dem Kran ZIEHEN:
   passt die Form zu den Pflöcken, legt der Kran es hin; sonst bringt er es zurück („Das passt nicht zu den Pflöcken!“, nach 2 Fehlern blinkt das passende Stück).
   Dann den Fahrhebel unten rechts nach rechts ziehen: der Zug fährt bis ans neue Gleisende. 5 Stücke, dann Prellbock am Hof, 3 Sterne, zurück auf den Hof.
   Regeln in logik.js (GleisLogik, node pruefen.js). Zwischenstand save.farm.rail.z (Hof.setFarmRail), fertig = farm.rail.done (Hof.finishFarmRail).
   ===================================================================== */
const BACK_URL = '../../../hof.html#gleis';
const goBack = () => { location.href = BACK_URL; };
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
Object.assign(WORDS, { ggleis: ['GLEIS', 'Gleis'] });
const C = 24, COLS = 6, ROWS = 4, SW = 168, SH = 146;

function geo() {
  const ox = Math.round((W - SW) / 2), oy = Math.max(16, Math.round((H - SH) / 2));
  const fx = ox + 12, fy = oy + 2;                                       // linke obere Ecke des Rasters
  const ky = fy + ROWS * C + 8;                                          // Korb und Hebel darunter
  return { ox, oy, fx, fy, korb: { x: ox + 2, y: ky, slot: 26, n: 5 }, lever: { x: ox + SW - 34, y: ky + 8, w: 30, h: 12 } };
}
function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 6, hmin = SH + 18;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}

// Gleisbaukran (gelb, Front rechts) und Flachwagen mit Gleisstücken, von oben
const CRANECAR = rotateSprite(sprite(20, R => {
  R('#5c6166', 1, 4, 18, 12); R('#d4a017', 2, 5, 16, 10); R('#f0c030', 3, 6, 6, 8); R('#a07808', 2, 14, 16, 1);
  R('#2a6fdb', 14, 6, 4, 8); R('#9fe3ff', 16, 7, 2, 6);                 // Kabine vorne
  R('#3a3f46', 7, 8, 4, 4);                                             // Drehkranz
}));
const FLATCAR = rotateSprite(sprite(20, R => {
  R('#3a3f46', 1, 5, 18, 10); R('#6b6f75', 2, 6, 16, 8);
  for (let i = 3; i < 17; i += 3) R('#8a5a2b', i, 6, 2, 8);             // Schwellen der gestapelten Gleisstücke
  R('#9aa0a6', 2, 7, 16, 1); R('#9aa0a6', 2, 12, 16, 1);
}));

const Gleis = (() => {
  const L = GleisLogik, SIDES = { H: ['W', 'E'], WN: ['W', 'N'], SE: ['S', 'E'], WS: ['W', 'S'], NE: ['N', 'E'] };
  const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' };
  let g, st, lay, paused = false, idle = 0, winTimer = null, anim = null, msgT = 0;
  let path = [], ends = [], s = 0, drag = null, crane = null, lever = 0, wob = 0;
  const busy = () => !!anim;
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  const once = (txt, t = 2) => { if (msgT <= 0) { say(txt); msgT = t; } };
  const persist = () => Hof.setFarmRail(L.save(st));
  const hud = () => { $('gcount').textContent = st.n + '/' + lay.cells.length; };
  const cellXY = (c, r) => ({ x: g.fx + c * C, y: g.fy + r * C });
  // ---------- Strecke als Punktfolge (Mittellinie) ----------
  function edge(c, r, side) { const p = cellXY(c, r); return { W: { x: p.x, y: p.y + 12 }, E: { x: p.x + C, y: p.y + 12 }, N: { x: p.x + 12, y: p.y }, S: { x: p.x + 12, y: p.y + C } }[side]; }
  function piecePts(c, r, k, from) {                                      // Punkte von der Eingangs- zur Ausgangsseite
    const sd = SIDES[k], to = sd[0] === from ? sd[1] : sd[0], a = edge(c, r, from), b = edge(c, r, to), out = [];
    if (k === 'H') { for (let i = 1; i <= 8; i++) out.push({ x: a.x + (b.x - a.x) * i / 8, y: a.y + (b.y - a.y) * i / 8 }); return { pts: out, to }; }
    const p = cellXY(c, r), cx = p.x + (sd.includes('E') ? C : 0), cy = p.y + (sd.includes('S') ? C : 0);
    let a0 = Math.atan2(a.y - cy, a.x - cx), a1 = Math.atan2(b.y - cy, b.x - cx), d = a1 - a0;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    for (let i = 1; i <= 10; i++) { const t = a0 + d * i / 10; out.push({ x: cx + Math.cos(t) * 12, y: cy + Math.sin(t) * 12 }); }
    return { pts: out, to };
  }
  function buildPath() {
    const y = g.fy + lay.row * C + 12; path = [{ x: g.fx - 70, y }, { x: g.fx + C, y }];
    let dir = 'E'; ends = [];
    for (const [c, r, k] of lay.cells) { const q = piecePts(c, r, k, OPP[dir]); path.push(...q.pts); dir = q.to; ends.push(path.length - 1); }
    for (let i = 0; i < path.length; i++) path[i].d = i ? path[i - 1].d + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y) : 0;
  }
  const endS = n => path[n ? ends[n - 1] : 1].d;                         // Gleisende nach n gelegten Stücken
  function at(d) {                                                       // Lage und Richtung auf der Strecke
    d = clamp(d, 0, path[path.length - 1].d);
    let i = 1; while (i < path.length - 1 && path[i].d < d) i++;
    const a = path[i - 1], b = path[i], u = (d - a.d) / ((b.d - a.d) || 1);
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  // ---------- Korb (die Gleisstücke auf dem Wagen, groß) ----------
  function slots() { const k = g.korb; return st.o.map((t, i) => ({ i, t, x: k.x + 2 + i * k.slot, y: k.y + 3, used: !!(st.u & (1 << i)) })); }
  const nextCell = () => st.n < lay.cells.length ? lay.cells[st.n] : null;
  function tryPlace(i) {
    const cell = nextCell(); if (!cell) return;
    const r = L.place(st, i);
    if (r.why === 'vor') { sfx.beep(); say(L.WHY.vor); return; }
    if (r.why && r.why !== 'form') return;
    const wrong = r.why === 'form', from = at(s - 32), tgt = cellXY(cell[0], cell[1]);
    crane = { i, t: st.o[i], x: from.x, y: from.y, wrong };
    sfx.click(); idle = 0;
    ani(1.1, k => { const e = k * k * (3 - 2 * k); crane.x = from.x + (tgt.x + 12 - from.x) * e; crane.y = from.y + (tgt.y + 12 - from.y) * e; }, () => {
      if (wrong) {
        st = r.next; persist(); sfx.beep(); say(L.WHY.form); crane.red = true; wob = .6;
        ani(.5, () => {}, () => { crane.red = false; ani(1, k => { crane.x = tgt.x + 12 + (from.x - tgt.x - 12) * k; crane.y = tgt.y + 12 + (from.y - tgt.y - 12) * k; }, () => { crane = null; }); });
        return;
      }
      st = r.next; persist(); hud(); crane = null; sfx.bonk();
      say(st.n === lay.cells.length ? 'Das letzte Stück! Jetzt vorfahren.' : 'Passt! Jetzt mit dem Hebel vorfahren.');
    });
  }
  function drive() {
    if (!L.canDrive(st)) { lever = 0; sfx.beep(); say(st.n === lay.cells.length && st.p === st.n ? '' : 'Erst ein Gleisstück hinlegen!'); return; }
    st = L.drive(st); persist(); const s0 = s, s1 = endS(st.n) - 1; sfx.honk();
    ani(Math.max(.6, (s1 - s0) / 28), k => { s = s0 + (s1 - s0) * k; }, () => {
      lever = 0; idle = 0;
      if (L.done(st)) { sfx.honk(); say('Das Gleis zum Bauernhof ist fertig!'); setTimeout(finish, 1200); }
      else say('Welches Stück passt zu den Pflöcken?');
    });
  }
  function finish() {
    clearTimeout(winTimer);
    Hof.finishFarmRail(BAU_STARS_STEP);
    hide('ghud'); $('wingain').textContent = BAU_STARS_STEP;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(BAU_STARS_STEP); applyIcons(row);
    show('gwin'); sfx.win(); st.end = true;
    winTimer = setTimeout(goBack, 4500);
  }
  // ---------- Eingabe ----------
  const inR = (x, y, r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  function onPointer(type, x, y) {
    if (paused || !g || st.end) return true;
    if (type === 'down') {
      idle = 0; if (busy()) return true;
      const lv = g.lever; if (inR(x, y, { x: lv.x - 4, y: lv.y - 8, w: lv.w + 8, h: lv.h + 16 })) { drag = { kind: 'lever', x0: x, moved: false }; return true; }
      const sl = slots().find(q => !q.used && inR(x, y, { x: q.x, y: q.y, w: 24, h: 24 }));
      if (sl) { drag = { kind: 'piece', i: sl.i, x, y, x0: x, y0: y, moved: false }; return true; }
      const cr = at(s - 10); if (Math.hypot(x - cr.x, y - cr.y) < 14) { once('Zieh ein Gleisstück aus dem Korb vor den Kran!'); return true; }
      return true;
    }
    if (!drag) return true;
    if (type === 'move') {
      if (Math.hypot(x - (drag.x0), y - (drag.y0 || y)) > 3) drag.moved = true;
      if (drag.kind === 'lever') { lever = clamp((x - drag.x0) / (g.lever.w - 8), 0, 1); if (lever > .75) { drag = null; lever = 1; drive(); } }
      else { drag.x = x; drag.y = y; }
      idle = 0; return true;
    }
    if (type === 'up') {
      const d = drag; drag = null;
      if (d.kind === 'lever') { if (!busy()) lever = 0; if (!d.moved) once('Zieh den Hebel nach rechts, dann fährt der Zug!'); return true; }
      if (!d.moved) { once('Zieh das Gleisstück vor den Kran!'); return true; }
      const cell = nextCell(); if (!cell) return true;
      const p = cellXY(cell[0], cell[1]);
      if (inR(x, y, { x: p.x - 6, y: p.y - 6, w: C + 12, h: C + 12 })) tryPlace(d.i);
      else if (st.p < st.n && inR(x, y, { x: g.fx, y: g.fy, w: COLS * C, h: ROWS * C })) { sfx.beep(); say(L.WHY.vor); }
    }
    return true;
  }
  function enter() {
    Hof.load();
    if (!Hof.loadOpen() || Hof.farmRail().done) { location.replace(BACK_URL); return; }
    st = L.restore(Hof.farmRail().z) || L.start(); lay = L.lay(st); persist();
    build(); hud(); show('ghud');
    s = endS(st.p) - 1;
    const s1 = s; s = s1 - 50; sfx.honk();
    ani(1.8, k => { s = s1 - 50 * (1 - k) * (1 - k); }, () => { say(st.n ? 'Weiter geht es! Welches Stück passt?' : 'Bau das Gleis zum Bauernhof! Zieh ein Gleisstück vor den Kran.'); });
  }
  function build() { fit(); layout(false); g = geo(); buildPath(); paintBg(); }
  $('pausebtn').addEventListener('click', () => { if (st && st.end) return; paused = true; drag = null; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g || !st) return;
    idle += dt; msgT -= dt; wob = Math.max(0, wob - dt);
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
  }
  // ---------- Zeichnen ----------
  function paintBg() {
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    const rr = seeded(77);
    for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) bctx.drawImage(tiles.grass[(rr() * tiles.grass.length) | 0], x, y);
    // rechts der Hof (Spalte 5): Feldweg, Zaun, Ecke der Scheune und Silo
    const h = cellXY(5, 0); B('#c8a46a', h.x, g.fy, C, ROWS * C);
    B('#8e1f1f', h.x + 6, g.fy - 2, C - 4, 10); B('#b83227', h.x + 7, g.fy - 1, C - 6, 8);
    B('#8a9aa6', h.x + 8, g.fy + ROWS * C - 20, 12, 12); B('#b8c6d0', h.x + 10, g.fy + ROWS * C - 18, 4, 8);
    for (let y = g.fy; y < g.fy + ROWS * C; y += 6) B('#7a4a22', h.x, y, 2, 4);
    // Baum innen in der Kurve
    const t = cellXY(lay.tree[0], lay.tree[1]); drawObstacle(bctx, 't', t.x, t.y);
    // Korb-Bereich: Holzpalette
    const k = g.korb; B('#5a3b1c', k.x, k.y, k.n * k.slot + 2, 30); B('#a0673a', k.x + 1, k.y + 1, k.n * k.slot, 28);
    for (let i = 0; i < k.n; i++) B('#7a4a22', k.x + 1 + i * k.slot, k.y + 1, 1, 28);
    // Fahrhebel: Holzkasten mit Rinne
    const lv = g.lever; B('#5a3b1c', lv.x - 3, lv.y - 3, lv.w + 6, lv.h + 6); B('#a0673a', lv.x - 2, lv.y - 2, lv.w + 4, lv.h + 4); B('#3a2410', lv.x + 2, lv.y + 5, lv.w - 4, 2);
  }
  const TIE = 6;                                                         // Abstand der Schwellen, überall gleich (Michael 17.12.: waren verschieden)
  function drawTrack(pts, F = R, start = 0) {                            // Schwellen quer alle TIE Pixel entlang der Linie (gezählt ab `start`), dann zwei Schienen
    const seg = []; let d = start;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y); seg.push({ a, b, d0: d, l }); d += l; }
    let next = Math.ceil((start + 0.001) / TIE) * TIE - TIE / 2; if (next < start) next += TIE;
    for (const q of seg) while (next <= q.d0 + q.l) {
      const u = q.l ? (next - q.d0) / q.l : 0, x = q.a.x + (q.b.x - q.a.x) * u, y = q.a.y + (q.b.y - q.a.y) * u, ang = Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x), nx = -Math.sin(ang), ny = Math.cos(ang);
      pixLine(F, Math.round(x - nx * 7), Math.round(y - ny * 7), Math.round(x + nx * 7), Math.round(y + ny * 7), 2, '#7a4a22'); next += TIE;
    }
    const nrm = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], ang = Math.atan2(b.y - a.y, b.x - a.x); return { x: -Math.sin(ang), y: Math.cos(ang) }; };
    for (const o of [-4, 4]) for (let i = 1; i < pts.length; i++) {
      const n0 = nrm(i - 1), n1 = nrm(i), a = pts[i - 1], b = pts[i];
      pixLine(F, Math.round(a.x + n0.x * o), Math.round(a.y + n0.y * o), Math.round(b.x + n1.x * o), Math.round(b.y + n1.y * o), 1, '#c9ced3');
    }
  }
  function cellPts(c, r, k) {                                            // Punkte eines Feldes (für Pflöcke und Korb-Bild), Eingang = erste Seite
    const q = piecePts(c, r, k, SIDES[k][0]); return [edge(c, r, SIDES[k][0]), ...q.pts];
  }
  function drawPiece(k, x, y, col) {                                     // Gleisstück als Bild 24 × 24 (wie es liegen wird)
    const sd = SIDES[k], a = { W: [0, 12], E: [24, 12], N: [12, 0], S: [12, 24] }, pts = [];
    if (k === 'H') for (let i = 0; i <= 8; i++) pts.push({ x: x + 3 * i, y: y + 12 });
    else {
      const cx = x + (sd.includes('E') ? 24 : 0), cy = y + (sd.includes('S') ? 24 : 0);
      const p0 = a[sd[0]], p1 = a[sd[1]]; let a0 = Math.atan2(y + p0[1] - cy, x + p0[0] - cx), a1 = Math.atan2(y + p1[1] - cy, x + p1[0] - cx), d = a1 - a0;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      for (let i = 0; i <= 10; i++) { const t = a0 + d * i / 10; pts.push({ x: cx + Math.cos(t) * 12, y: cy + Math.sin(t) * 12 }); }
    }
    if (col) { for (const p of pts) R(col, Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); return; }
    drawTrack(pts, (c, px, py, w, h) => { const x0 = Math.max(px, x), y0 = Math.max(py, y), x1 = Math.min(px + w, x + 24), y1 = Math.min(py + h, y + 24); if (x1 > x0 && y1 > y0) R(c, x0, y0, x1 - x0, y1 - y0); });   // nur innerhalb des Feldes
  }
  function draw(time) {
    if (!g || !st) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5;
    // altes Gleis aus der Stadt und alle gelegten Stücke als eine Linie (gleichmäßige Schwellen), dann Pflöcke für den Rest
    drawTrack(path.slice(0, (st.n ? ends[st.n - 1] : 1) + 1));
    lay.cells.forEach(([c, r, k], i) => {
      if (i < st.n) return;
      const pts = cellPts(c, r, k);                                        // Pflöcke auf der Mittellinie, etwa alle 6 Pixel
      let acc = 3; for (let j = 1; j < pts.length; j++) { acc += Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y); if (acc >= 6) { acc -= 6; const px = Math.round(pts[j].x), py = Math.round(pts[j].y); R('#3a2410', px - 1, py - 1, 3, 3); R('#ffd23f', px - 1, py - 2, 3, 2); } }
    });
    // nächstes Feld leuchtet (nur wenn der Zug schon am Ende steht)
    const cell = nextCell();
    if (cell && st.p === st.n && !busy()) { const p = cellXY(cell[0], cell[1]); if (blink || drag) for (let i = 0; i < C; i += 4) { R('#3fbf3f', p.x + i, p.y, 2, 2); R('#3fbf3f', p.x + i, p.y + C - 2, 2, 2); R('#3fbf3f', p.x, p.y + i, 2, 2); R('#3fbf3f', p.x + C - 2, p.y + i, 2, 2); } }
    // Prellbock am Ende, wenn fertig
    if (L.done(st)) { const e = path[path.length - 1]; R('#d83a3a', Math.round(e.x) - 2, Math.round(e.y) - 8, 3, 16); R('#ffffff', Math.round(e.x) - 2, Math.round(e.y) - 2, 3, 4); }
    // Zug: Flachwagen hinten, Kran vorne
    const wg = at(s - 32), cr = at(s - 10);
    ctx.drawImage(FLATCAR.shadows[frameIdx(wg.a)], Math.round(wg.x) - 15, Math.round(wg.y) - 14); ctx.drawImage(FLATCAR.frames[frameIdx(wg.a)], Math.round(wg.x) - 17, Math.round(wg.y) - 17);
    ctx.drawImage(CRANECAR.shadows[frameIdx(cr.a)], Math.round(cr.x) - 15, Math.round(cr.y) - 14); ctx.drawImage(CRANECAR.frames[frameIdx(cr.a)], Math.round(cr.x) - 17, Math.round(cr.y) - 17);
    // Kranausleger: vom Drehkranz zum Stück am Haken bzw. nach vorne
    const hx = crane ? crane.x : cr.x + Math.cos(cr.a) * 10, hy = crane ? crane.y : cr.y + Math.sin(cr.a) * 10;
    pixLine(R, Math.round(cr.x), Math.round(cr.y), Math.round(hx), Math.round(hy), 2, '#e0b000');
    if (crane) { const wx = wob > 0 ? Math.round(Math.sin(time / 30)) : 0; drawPiece(crane.t, Math.round(crane.x) - 12 + wx, Math.round(crane.y) - 12, crane.red ? 'rgba(216,58,58,.8)' : null); if (!crane.red) drawPiece(crane.t, Math.round(crane.x) - 12, Math.round(crane.y) - 12); }
    R('#3a3f46', Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);
    // Korb mit den Stücken (das gezogene folgt dem Finger)
    const hintI = st.fails >= 2 && st.p === st.n && !crane ? (L.hint(st) || {}).i : -1;
    for (const q of slots()) {
      if (q.used || (crane && crane.i === q.i) || (drag && drag.kind === 'piece' && drag.i === q.i && drag.moved)) continue;
      R('#d9c08a', q.x, q.y, 24, 24); drawPiece(q.t, q.x, q.y);
      if (q.i === hintI && blink) { R('#3fbf3f', q.x - 1, q.y - 1, 26, 1); R('#3fbf3f', q.x - 1, q.y + 24, 26, 1); R('#3fbf3f', q.x - 1, q.y, 1, 24); R('#3fbf3f', q.x + 24, q.y, 1, 24); }
    }
    if (drag && drag.kind === 'piece' && drag.moved) { R('rgba(217,192,138,.8)', Math.round(drag.x) - 12, Math.round(drag.y) - 12, 24, 24); drawPiece(st.o[drag.i], Math.round(drag.x) - 12, Math.round(drag.y) - 12); }
    // Fahrhebel: Knauf links = Halt, rechts = fahren; Pfeil, wenn vorfahren dran ist
    const lv = g.lever, kx = Math.round(lv.x + 2 + lever * (lv.w - 8)), need = L.canDrive(st) && !busy();
    R('#3a3f46', kx + 1, lv.y + 1, 2, 5); R(need && blink ? '#ffd23f' : '#d83a3a', kx - 1, lv.y - 3, 6, 6);
    for (let i = 0; i < 4; i++) R(need ? '#3fbf3f' : '#e6e9ec', lv.x + lv.w - 7 + i, lv.y - 7 + i, 1, 7 - 2 * i);   // Pfeil nach rechts
    // Hinweis nach 5 s: Finger-Punkt vom passenden Stück zum Feld bzw. am Hebel
    if (idle > 5 && !busy() && !drag) {
      const b = Math.round(Math.abs(Math.sin(time / 220)) * 3);
      if (need) drawArrow(lv.x + lv.w / 2, lv.y - 12 - b);
      else if (cell) { const hp = L.hint(st), q = hp && slots()[hp.i], p = cellXY(cell[0], cell[1]); if (q) { const u = (time / 1400) % 1, fx = q.x + 12 + (p.x + 12 - q.x - 12) * u, fy = q.y + 12 + (p.y + 12 - q.y - 12) * u; R('#ffd23f', Math.round(fx) - 2, Math.round(fy) - 2, 5, 5); R('#5a3d00', Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); } }
    }
  }
  function resize() { if (!g) return; build(); }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ st, busy: busy(), s, end: path.length && endS(st.n), slots: g && slots(), cell: nextCell(), cellXY: nextCell() && cellXY(nextCell()[0], nextCell()[1]), lever: g && g.lever, crane: !!crane }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Gleis);
