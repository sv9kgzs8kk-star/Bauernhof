/* =====================================================================
   GÜTERBAHNHOF BETRIEB – VARIANTE RANGIEREN (Michael 09.12.; Regeln in glogik.js, node gpruefen.js)
   Von oben: Gleis 2 in der Mitte mit der Lok (links, Front links), Gleis 1 oben und Gleis 3 unten sind Abstellgleise (links Prellbock, rechts Weiche zu Gleis 2).
   Auf den Abstellgleisen stehen Wagen mit Zahlen. Adrian hängt sie der Reihe nach an die Lok (kleinste zuerst); hinter dem Zug zeigt ein gelber Umriss die gesuchte Zahl.
   Nur der vorderste (rechte) Wagen eines Abstellgleises kann fahren. Bedienung wie die Kran-Spiele: Wagen antippen (leuchtet, Zahl wird vorgelesen), dann Ziel antippen
   (Gleis 2/Zug oder das andere Abstellgleis); oder den Wagen mit dem Finger hinziehen. Der Wagen fährt über die Weiche: zum Zug, oder über die Weiche zurück aufs andere Gleis.
   Falsche Zahl: „Erst die 4!“; hinterer Wagen: „Der kommt nicht raus!“. Nach 2 Fehlern leuchten Wagen und Ziel (glogik hint), nach 5 s Stillstand Pfeil.
   3 Züge (4 Wagen ohne Umstellen, 5 mit 1, 5 mit 2) = 1 Stern. Zwischenstand ops.run { v: 'g', seed, w, a, b, k }.
   ===================================================================== */
const Rangieren = (() => {
  const L = RangierLogik, SWr = 150, SHr = 70, SL = 16, SPD = 70;
  const COLS = ['#c0392b', '#2e86c1', '#27ae60', '#d68910', '#8e44ad', '#16a085', '#a04000'];
  let g, s, phase = 'in', idle = 0, paused = false, startedAs = null, winTimer = null, fails = 0, wob = 0, wobCar = null;
  let sel = 0, down = null, drag = null, anim = null, enter = [], trainX = 0;
  const persist = () => Hof.setStationOps(L.save(s));
  const hud = () => { $('kcount').textContent = Math.min(s.w + 1, L.ROUNDS) + '/' + L.ROUNDS; };
  const DIGS = { 0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111'] };
  // ---------- Bild ----------
  function fit(cap = 7) {
    const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SWr + 6, hmin = SHr + 26;
    let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
    if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
    W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
    cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
  }
  function geo() {
    const ox = Math.round((W - SWr) / 2), oy = Math.max(24, Math.round((H - SHr) / 2) + 6);
    return { ox, oy, y1: oy + 10, y2: oy + 33, y3: oy + 56, d0: ox + 110, d1: ox + 130, jx: ox + 138 };
  }
  const ty = t => t === 1 ? g.y1 : t === 3 ? g.y3 : g.y2;
  const slotX = i => g.ox + 14 + i * SL;                                         // Mitte des Wagens auf dem Abstellgleis
  const trainSlotX = j => g.ox + 30 + j * SL;                                   // Mitte des j-ten Wagens hinter der Lok
  const pile = t => t === 1 ? s.a : s.b;
  function paint() {
    for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) bctx.drawImage(pick(bauTiles.gravel), c * G + i * T, r * G + j * T);
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    const straight = (x0, x1, y) => { B('#6a655e', x0, y - 6, x1 - x0, 13); B('#c4beb6', x0, y - 5, x1 - x0, 11); for (let x = x0 + 1; x < x1 - 2; x += 5) B('#6b4423', x, y - 5, 3, 11); B('#3d444b', x0, y - 4, x1 - x0, 2); B('#3d444b', x0, y + 3, x1 - x0, 2); };
    for (const t of [1, 3]) { drawTrackDiag(B, g.d0, ty(t), g.d1, g.y2, 11); }
    straight(0, W, g.y2);
    for (const t of [1, 3]) {
      straight(g.ox + 2, g.d0 + 1, ty(t)); drawTrackDiagRails(B, g.d0, ty(t), g.d1, g.y2, 11);
      B('#7a1f1f', g.ox, ty(t) - 6, 4, 13); for (let j = 0; j < 13; j += 4) B('#ffffff', g.ox + 1, ty(t) - 6 + j, 2, 2);   // Prellbock
      drawSwitchStand(B, g.d1 - 6, t === 1 ? g.y2 - 13 : g.y2 + 9);
    }
  }
  // ---------- Ablauf ----------
  function begin() {
    Hof.load();
    if (site().step < 5) { goHof(); return; }
    s = L.restore(Hof.save.station.ops && Hof.save.station.ops.run);
    if (!s) { s = L.start(1 + Math.floor(Math.random() * 900000)); persist(); }
    build(); show('khud'); hud();
    if (L.done(s)) { finishRound(); return; }
    arrive(true);
  }
  function build() { fit(); layout(false); g = geo(); paint(); anim = null; drag = null; down = null; if (phase !== 'out') trainX = g.ox + 4; }
  // neuer Zug: Lok kommt von links, die Wagen rollen von rechts über die Weichen auf ihre Gleise
  function arrive(first) {
    phase = 'in'; sel = 0; fails = 0; idle = 0; trainX = -40 - s.k * SL;
    enter = [];
    let d = 0;
    for (const t of [1, 3]) pile(t).forEach((n, i) => { enter.push({ n, t, i, d }); d += .35; });
    enter.forEach(e => { e.pts = [{ x: W + 12, y: g.y2 }, { x: g.d1, y: g.y2 }, { x: g.d0, y: ty(e.t) }, { x: slotX(e.i), y: ty(e.t) }]; e.p = 0; });
    sfx.honk(); setTimeout(() => say(first && s.w === 0 && s.k === 0 ? 'Häng die Wagen der Reihe nach an die Lok!' : 'Der nächste Zug!'), 500);
  }
  function region(x, y) {
    for (const t of [1, 3]) if (Math.abs(y - ty(t)) <= 8 && x < g.d0 + 6) return t;
    if (Math.abs(y - g.y2) <= 9) return 'zug';
    return null;
  }
  function carAt(t, x) { const p = pile(t); for (let i = 0; i < p.length; i++) if (Math.abs(x - slotX(i)) <= 8) return i; return -1; }
  function onPointer(type, x, y) {
    if (paused || startedAs !== 'g' || phase !== 'play' || anim) return true;
    idle = 0;
    if (type === 'down') {
      const r = region(x, y);
      if (sel && (r === 'zug' || (r && r !== sel))) { go(sel, r); return true; }
      if (r === 1 || r === 3) {
        const p = pile(r); if (!p.length) return true;
        const i = carAt(r, x);
        if (i >= 0 && i < p.length - 1) { sfx.beep(); wob = .5; wobCar = p[i]; say('Der kommt nicht raus! Fahr erst den vorderen Wagen weg.'); return true; }
        const was = sel === r; sel = r; down = { x, y, t: r, was }; sfx.click(); if (!was) say(String(p[p.length - 1]));
      }
      return true;
    }
    if (type === 'move' && down) { if (!drag && Math.hypot(x - down.x, y - down.y) > 6) drag = { x, y }; if (drag) { drag.x = x; drag.y = y; } return true; }
    if (type === 'up' && down) {
      const d = down; down = null;
      if (drag) { const r = region(drag.x, drag.y); drag = null; if (r === 'zug' || (r && r !== d.t)) go(d.t, r); }
      else if (d.was) sel = 0;                                                    // nochmal antippen = loslassen
    }
    return true;
  }
  function go(from, to) {
    const p = pile(from), i = p.length - 1, n = p[i], k = s.k, res = L.move(s, from, to);
    if (res.why) {
      fails++; sfx.beep(); wob = .5; wobCar = n; sel = 0;
      if (res.why === 'falsch') say('Erst die ' + L.next(s) + '!');
      return;
    }
    const y = ty(from), pts = [{ x: slotX(i), y }, { x: g.d0, y }, { x: g.d1, y: g.y2 }, { x: g.jx, y: g.y2 }];
    if (to === 'zug') pts.push({ x: trainSlotX(k), y: g.y2 });
    else { const j = pile(to).length; pts.push({ x: g.d1, y: g.y2 }, { x: g.d0, y: ty(to) }, { x: slotX(j), y: ty(to) }); }
    s = res.next; persist(); sel = 0; fails = 0; sfx.click();
    anim = { n, pts, t: 0, then: () => {
      sfx.bonk();
      if (res.full) { phase = 'out'; sfx.honk(); setTimeout(() => say('Der Zug ist fertig!'), 300); }
      else if (res.coupled) setTimeout(() => say(String(L.next(s))), 250);
    } };
  }
  const pathLen = P => P.slice(1).reduce((a, q, k) => a + Math.hypot(q.x - P[k].x, q.y - P[k].y), 0) || 1;
  function at(P, t) {
    const lens = P.slice(1).map((q, k) => Math.hypot(q.x - P[k].x, q.y - P[k].y)); let d = t * lens.reduce((a, b) => a + b, 0), k = 0;
    while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
    const a = P[k], b = P[k + 1], f = lens[k] ? Math.min(1, d / lens[k]) : 1; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  function update(dt) {
    if (paused || !g || startedAs !== 'g') return;
    idle += dt; wob = Math.max(0, wob - dt);
    if (anim) { anim.t += dt * SPD / pathLen(anim.pts); if (anim.t >= 1) { const a = anim; anim = null; a.then(); } }
    if (phase === 'in') {
      trainX = Math.min(g.ox + 4, trainX + 60 * dt);
      let all = trainX >= g.ox + 4;
      enter.forEach(e => { if (e.d > 0) { e.d -= dt; all = false; return; } if (e.p < 1) { e.p = Math.min(1, e.p + dt * SPD * 1.3 / pathLen(e.pts)); all = false; } });
      if (all) { phase = 'play'; enter = []; idle = 0; setTimeout(() => say(String(L.next(s))), 1600); }
    }
    if (phase === 'out' && !anim) {
      trainX -= 55 * dt;
      if (trainX < -40 - L.nums(s).length * SL) { s = L.nextTrain(s); persist(); hud(); if (L.done(s)) finishRound(); else arrive(false); }
    }
    setEngine(phase === 'in' || phase === 'out' || !!anim, true, 40);
  }
  function finishRound() {
    phase = 'done'; setEngine(false, false); hide('khud'); Hof.finishStationRound(); confetti(); sfx.win();
    $('wingain').textContent = 1;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'; applyIcons(row);
    show('gwin'); setTimeout(() => sayWord('star'), 900); winTimer = setTimeout(goBack, 4200);
  }
  // ---------- Zeichnen ----------
  function num(n, cx, cy, col) { if (n === null || n === undefined) return; const t = String(n), w = t.length * 4 - 1; let x = Math.round(cx - w / 2); for (const ch of t) { DIGS[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(col, x + i, Math.round(cy) - 2 + j, 1, 1); }); x += 4; } }
  function wagon(cx, cy, n, mark) {
    const x = Math.round(cx) - 7, y = Math.round(cy) - 5, dx = wob && wobCar === n ? Math.round(Math.sin(wob * 40)) : 0;
    R('rgba(0,0,0,.25)', x + 1 + dx, y + 2, 15, 11); R('#2b2b2b', x + dx, y, 15, 11); R(COLS[n % COLS.length], x + 1 + dx, y + 1, 13, 9);
    R('#ffffff', x + 2 + dx, y + 2, 11, 7); num(n, cx + dx, cy, '#1a1a1a');
    if (mark) { R(mark, x - 1 + dx, y - 1, 17, 1); R(mark, x - 1 + dx, y + 11, 17, 1); R(mark, x - 1 + dx, y - 1, 1, 13); R(mark, x + 15 + dx, y - 1, 1, 13); }
  }
  function loco(x) {                                                              // Lok, Front links
    const y = g.y2 - 5; R('rgba(0,0,0,.25)', x + 1, y + 2, 18, 11); R('#173f80', x, y, 18, 11); R('#2a6fdb', x + 1, y + 1, 16, 9); R('#9fe3ff', x + 2, y + 2, 4, 7); R('#333', x + 12, y + 2, 4, 7); R('#ffe066', x, y + 1, 1, 2); R('#ffe066', x, y + 8, 1, 2);
  }
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5, h = phase === 'play' && !anim ? L.hint(s) : null, showHint = h && fails >= 2 && blink;
    // Zug: Lok + angehängte Wagen + gelber Umriss mit der gesuchten Zahl
    const tx = Math.round(trainX), N = L.nums(s), shift = tx - (g.ox + 4);
    if (phase !== 'done') {
      loco(tx);
      for (let j = 0; j < s.k; j++) if (!(anim && anim.n === N[j])) { R('#555a60', trainSlotX(j) - 9 + shift, g.y2 - 1, 2, 2); wagon(trainSlotX(j) + shift, g.y2, N[j]); }
      if ((phase === 'play' || phase === 'in') && s.k < N.length) {
        const cx = trainSlotX(s.k) + shift, col = showHint && h.to === 'zug' ? '#7ed957' : '#ffd23f', x = Math.round(cx) - 7, y = g.y2 - 5;
        for (let i = 0; i < 15; i += 2) { R(col, x + i, y, 1, 1); R(col, x + i, y + 10, 1, 1); } for (let j = 0; j < 11; j += 2) { R(col, x, y + j, 1, 1); R(col, x + 14, y + j, 1, 1); }
        num(N[s.k], cx, g.y2, col);
      }
    }
    // Abstellgleise
    for (const t of [1, 3]) {
      if (showHint && h.to === t) { const p = pile(t), cx = slotX(p.length); R('rgba(126,217,87,.55)', cx - 7, ty(t) - 5, 15, 11); }
      pile(t).forEach((n, i) => {
        if (anim && anim.n === n) return;
        if (phase === 'in') { const e = enter.find(e => e.n === n); if (e) { if (e.d > 0) return; const q = at(e.pts, e.p); wagon(q.x, q.y, n); return; } }
        const top = i === pile(t).length - 1, lifted = sel === t && top;
        if (lifted && drag) return;
        wagon(slotX(i), ty(t) - (lifted ? 1 : 0), n, lifted ? '#ffd23f' : showHint && top && h.from === t ? '#7ed957' : null);
      });
    }
    if (anim) { const q = at(anim.pts, anim.t); wagon(q.x, q.y, anim.n); }
    if (drag && sel) { const p = pile(sel); wagon(drag.x, drag.y, p[p.length - 1], '#ffd23f'); }
    if (phase === 'play' && !anim && idle > 5 && h) { const p = pile(h.from), bb = Math.abs(Math.sin(time / 220)) * 4; drawArrow(slotX(p.length - 1) - 3, Math.round(ty(h.from) - 22 - bb)); }
  }
  function resize() { if (!g || phase === 'done') { layout(false); return; } const off = trainX - (g.ox + 4); build(); if (phase === 'out') trainX = g.ox + 4 + off; if (phase === 'in') { phase = 'play'; enter = []; trainX = g.ox + 4; } }
  function exit() { setEngine(false, false); clearTimeout(winTimer); }
  $('pausebtn').addEventListener('click', () => { if (startedAs !== 'g' || phase === 'done' || !s) return; paused = true; show('gpause'); });
  $('gresume').addEventListener('click', () => { if (startedAs !== 'g') return; hide('gpause'); paused = false; });
  return { enter: () => { startedAs = 'g'; begin(); }, update, draw, resize, exit, onPointer,
    _dbg: () => ({ s, phase, fails, sel, anim: !!anim, next: s && L.next(s), hint: s && phase === 'play' ? L.hint(s) : null,
      pos: g && { t1: s.a.map((n, i) => ({ n, x: slotX(i), y: g.y1 })), t3: s.b.map((n, i) => ({ n, x: slotX(i), y: g.y3 })), zug: { x: trainSlotX(s.k), y: g.y2 }, free1: { x: slotX(s.a.length), y: g.y1 }, free3: { x: slotX(s.b.length), y: g.y3 } } }) };
})();
