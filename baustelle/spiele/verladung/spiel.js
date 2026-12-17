/* =====================================================================
   VERLADESTATION AM BAUERNHOF BAUEN (#175, Michael 17.12.; Teil 2 des Getreide-Kreislaufs)
   Start auf der Hof-Karte (Bauplatz oben rechts am Gleis, 0,8 s stehen) oder über die Kachel GETREIDE im Bahnhof-Menü; frei erst, wenn das Silo am Bahnhof steht.
   Seitenansicht: links das Hof-Silo, in der Mitte das Gleis mit dem Bauplatz, rechts dahinter ein Lkw mit den Teilen, vorne ein Teleskoplader mit Lasthaken.
   Bedienung wie beim Silo-Bau: Haken mit dem Finger ZIEHEN (der Teleskoplader fährt mit), an der Öse eines Teils = einhaken, an der grünen Stelle loslassen = absetzen,
   über dem Lkw an seiner alten Stelle loslassen = zurücklegen, sonst hängt das Teil weiter. Nur antippen = Ansage.
   Lkw 1: zwei Stützen (liegen, hängen am Haken senkrecht) und der Behälter. Denkaufgabe: Behälter zuerst = „Erst die Stützen!“ (Fehler, nach 2 Fehlern blinken die Stützen).
   Lkw 2: das Förderband vom Hof-Silo schräg hoch zum Behälter. Dann Hebel am Schaltkasten des Silos nach oben ziehen: Getreide läuft hoch in den Behälter, voll = 3 Sterne.
   Regeln in logik.js (VerladeLogik, node pruefen.js). Zwischenstand save.farm.load.z (Hof.setLoadStation), fertig = farm.load.done (Hof.finishLoadStation).
   ===================================================================== */
const BACK_URL = '../../../hof.html#verladung';
const goBack = () => { location.href = BACK_URL; };
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
Object.assign(WORDS, { gverlade: ['VERLADESTATION', 'Verladestation'] });
const SW = 212, SH = 126;

function geo() {
  const ox = Math.round((W - SW) / 2), oy = Math.max(16, Math.round((H - SH) / 2)), gy = oy + 84;
  const bx = ox + 96, legTop = gy - 38;
  return { ox, oy, gy, bx, legTop,
    silo: { x: ox + 16, y: gy - 66, w: 22, h: 66 },
    box: { x: ox + 4, y: gy - 12, w: 7, h: 10 },                       // Schaltkasten des Förderbands (links am Silo)
    slots: { s0: bx - 16, s1: bx + 13 },                                // x der beiden Stützen
    bin: { x: bx - 17, y: legTop - 18, w: 34, h: 18 },
    belt: { a: { x: ox + 40, y: gy - 6 }, b: { x: bx - 13, y: legTop - 15 } },
    bed: { x: ox + 122, w: 76, y: gy - 14 },                            // Ladefläche des Lkw (hinter dem Gleis)
    lane: gy + 30 };                                                     // Unterkante der Räder des Teleskopladers (vorne)
}
function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 6, hmin = SH + 18;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}

const Verlade = (() => {
  const L = VerladeLogik, LEG_H = 38, BODY = 34;
  let g, st, paused = false, idle = 0, winTimer = null, anim = null, msgT = 0, wobT = 0;
  let truckView = 0;                                                     // welcher Lkw gerade da ist (beim Wechsel fährt erst der leere weg)
  let hook = { x: 0, y: 0 }, body = 0, carry = null, drag = null, truckX = 0, lv = 0, fill = 0, flow = 0, grains = [];
  const busy = () => !!anim;
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  const once = (txt, t = 2) => { if (msgT <= 0) { say(txt); msgT = t; } };
  const persist = () => Hof.setLoadStation(L.save(st));
  const hud = () => { $('vcount').textContent = [1, 2, 4, 8].filter(b => st.m & b).length + '/4'; };
  const beltLen = () => Math.round(Math.hypot(g.belt.b.x - g.belt.a.x, g.belt.b.y - g.belt.a.y));
  // ---------- Teile auf dem Lkw (Lage relativ zur Ladefläche) ----------
  function onTruck() {                                                   // { k, x, y (Oberkante), w, h, eye: {x,y}, lie }
    const b = g.bed, X = b.x + truckX, list = [];
    if (truckView === 0) {
      const legs = ['l0', 'l1'].filter(k => !L.has(st, k));
      legs.forEach((k, i) => list.push({ k, x: X + 2, y: b.y - 5 - i * 5, w: LEG_H, h: 3, eye: { x: X + 3, y: b.y - 5 - i * 5 }, lie: true }));
      if (!L.has(st, 'bin')) list.push({ k: 'bin', x: X + 41, y: b.y - 6 - 18, w: 34, h: 18, eye: { x: X + 58, y: b.y - 24 } });
    } else if (!L.has(st, 'belt')) {
      const bl = beltLen(); list.push({ k: 'belt', x: X + 4, y: b.y - 6, w: bl, h: 4, eye: { x: X + 4 + Math.round(bl / 2), y: b.y - 6 }, lie: true });
    }
    return list.filter(p => p.k !== carry);                               // was am Haken hängt, liegt nicht mehr auf dem Lkw
  }
  // ---------- Was am Haken hängt: Lage relativ zum Haken ----------
  function loadBox(k) {                                                  // Rechteck relativ zum Haken (dx, dy, w, h)
    if (k === 'l0' || k === 'l1') return { dx: -1, dy: 2, w: 3, h: LEG_H };
    if (k === 'bin') return { dx: -17, dy: 2, w: 34, h: 24 };
    const a = g.belt.a, b = g.belt.b, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 4 };
    return { dx: Math.min(a.x, b.x) - m.x, dy: Math.min(a.y, b.y) - m.y, w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) + 4 };
  }
  // Ziele: Haken-Lage, bei der das Teil genau an seiner Stelle sitzt
  function targets(k) {
    if (!k) return [];
    if (k === 'l0' || k === 'l1') return L.slotsFor(st, k).map(at => ({ at, x: g.slots[at] + 1, y: g.legTop - 2 }));
    if (k === 'bin') return [{ at: 'bin', x: g.bx, y: g.bin.y - 2 }];
    const a = g.belt.a, b = g.belt.b; return [{ at: 'belt', x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) - 6 }];
  }
  const validTargets = k => targets(k).filter(t => k !== 'bin' || (L.has(st, 'l0') && L.has(st, 'l1')));
  // Feste Hindernisse (Oberkanten), durch die Haken und Last nicht fahren
  function solids() {
    const s = [{ x: g.silo.x, y: g.silo.y - 8, w: g.silo.w, h: 80 }, { x: g.box.x, y: g.box.y, w: g.box.w, h: 12 }];
    for (const at of ['s0', 's1']) if (st.s & (at === 's0' ? 1 : 2)) s.push({ x: g.slots[at], y: g.legTop, w: 3, h: LEG_H });
    if (L.has(st, 'bin')) s.push({ x: g.bin.x, y: g.bin.y, w: g.bin.w, h: 26 });
    if (L.has(st, 'belt')) s.push({ x: g.belt.a.x, y: g.belt.b.y, w: g.belt.b.x - g.belt.a.x, h: g.belt.a.y - g.belt.b.y });
    s.push({ x: g.bed.x + truckX - 2, y: g.bed.y, w: g.bed.w + 20, h: 14 });
    for (const p of onTruck()) s.push({ x: p.x, y: p.y, w: p.w, h: p.h });
    return s;
  }
  function maxHookY(x) {
    let lim = g.gy + 20;                                                   // vorne darf der leere Haken bis fast auf den Boden
    if (carry) {
      const lb = loadBox(carry); lim = g.gy - (lb.dy + lb.h);
      const t = validTargets(carry).find(t => Math.abs(t.x - x) <= 1);    // genau über der Stelle: bis zur Stelle hinunter
      for (const s of solids()) if (x + lb.dx < s.x + s.w && x + lb.dx + lb.w > s.x) lim = Math.min(lim, s.y - (lb.dy + lb.h));
      if (t) lim = Math.max(lim, t.y);
      return lim;
    }
    for (const s of solids()) if (x >= s.x - 1 && x <= s.x + s.w) lim = Math.min(lim, s.y - 1);
    return lim;
  }
  // ---------- Teleskoplader ----------
  const pivot = () => ({ x: Math.round(body) + 8, y: g.lane - 16 });
  const tip = () => ({ x: Math.round(hook.x), y: Math.round(hook.y) - 7 });
  function bodyFor(hx) { return clamp(hx - 60, g.ox - 6, g.ox + SW - BODY); }
  function tryAttach() {
    if (carry || busy()) return;
    for (const p of onTruck()) if (Math.abs(hook.x - p.eye.x) <= 4 && Math.abs(hook.y - (p.eye.y - 1)) <= 4) {
      if (!L.canLift(st, p.k)) return;
      carry = p.k; carry0 = { x: p.eye.x, y: p.eye.y }; hook.x = p.eye.x; hook.y = p.eye.y - 2; sfx.click(); idle = 0;
      if (drag) { drag.fx = hook.x - drag.dx; drag.fy = hook.y - drag.dy; }
      once(p.k === 'bin' ? 'Der Behälter hängt am Haken!' : p.k === 'belt' ? 'Das Förderband hängt am Haken!' : 'Eine Stütze hängt am Haken!');
      return;
    }
  }
  let carry0 = null;
  function tryDrop() {
    if (!carry || busy()) return;
    // zurück auf den Lkw
    if (carry0 && carry0.away && Math.abs(hook.x - carry0.x) <= 6 && Math.abs(hook.y - (carry0.y - 2)) <= 6) { carry = null; carry0 = null; sfx.click(); const y0 = hook.y; ani(.4, k => { hook.y = y0 - 10 * k; }); return; }
    if (carry0 && !carry0.away) return;                                  // gerade erst eingehakt: Loslassen lässt das Teil einfach hängen
    const near = targets(carry).find(t => Math.abs(t.x - hook.x) <= 6 && Math.abs(t.y - hook.y) <= 8);
    if (!near) { if (carry) once('Bring es zur grünen Stelle!', 3); return; }
    const r = L.place(st, carry, near.at);
    if (r.why) {
      if (r.fail) { st = L.fail(st); persist(); }
      sfx.beep(); say(L.WHY[r.why]); wobT = .6; return;
    }
    hook.x = near.x; hook.y = near.y; st = r.next; carry = null; carry0 = null; persist(); hud(); sfx.bonk(); idle = 0;
    // Haken etwas hochziehen, damit er nicht im Teil steckt
    const y0 = hook.y; ani(.5, k => { hook.y = y0 - 10 * k; }, () => afterPlace());
  }
  function afterPlace() {
    if (L.built(st)) {                                                    // leerer Lkw fährt weg, dann einschalten
      const far = W - g.bed.x + 10; sfx.honk(); say('Alles eingebaut!');
      ani(1.8, k => { truckX = k * k * far; }, () => { truckView = 2; say('Jetzt das Förderband einschalten! Zieh den Hebel am gelben Kasten nach oben.'); });
      return;
    }
    if (L.truck(st) === 1 && truckView === 0) { swapTruck(); return; }
    const legs = (L.has(st, 'l0') ? 1 : 0) + (L.has(st, 'l1') ? 1 : 0);
    say(legs === 1 ? 'Noch eine Stütze!' : 'Jetzt der Behälter!');
  }
  function swapTruck() {                                                 // Lkw 1 leer: fährt weg, Lkw 2 bringt das Förderband
    sfx.honk(); say('Der Lastwagen ist leer!');
    const far = W - g.bed.x + 10;
    ani(1.8, k => { truckX = k * k * far; }, () => {
      truckView = 1; sfx.honk();
      ani(2, k => { truckX = far * (1 - k) * (1 - k); }, () => { truckX = 0; say('Das Förderband ist da! Es kommt vom Silo hoch zum Behälter.'); });
    });
  }
  // ---------- Hebel am Schaltkasten ----------
  const knob = () => { const b = g.box, px = b.x + 3, py = b.y, a = (1 - lv) * 1.1; return { x: Math.round(px - Math.sin(a) * 8), y: Math.round(py - Math.cos(a) * 8), px, py }; };
  const leverR = () => { const b = g.box; return { x: b.x - 10, y: b.y - 14, w: b.w + 14, h: b.h + 16 }; };
  function leverUp() {
    const r = L.switchOn(st);
    if (r.why) { lv = 0; sfx.beep(); say(L.WHY[r.why]); return; }
    st = r.next; persist(); lv = 1; flow = 1; sfx.pour(); say('Das Förderband läuft!');
    ani(4.5, k => { fill = k; }, () => { flow = 0; setTimeout(finish, 500); });
  }
  function finish() {
    clearTimeout(winTimer);
    Hof.finishLoadStation(BAU_STARS_STEP);
    hide('vhud'); $('wingain').textContent = BAU_STARS_STEP;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(BAU_STARS_STEP); applyIcons(row);
    show('gwin'); sfx.win(); st.end = true;
    setTimeout(() => say('Die Verladestation ist fertig! Jetzt kann ein Zug kommen.'), 900);
    winTimer = setTimeout(goBack, 5000);
  }
  // ---------- Eingabe ----------
  const inR = (x, y, r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  function onPointer(type, x, y) {
    if (paused || !g || st.end) return true;
    if (type === 'down') {
      idle = 0;
      if (L.built(st)) { if (inR(x, y, leverR()) && !st.on) drag = { kind: 'lever', y0: y, moved: false }; else once('Zieh den Hebel am gelben Kasten nach oben!'); return true; }
      if (busy()) return true;
      drag = { kind: 'hook', dx: hook.x - x, dy: hook.y - y, fx: x, fy: y, x0: x, y0: y, moved: false };
      if (Math.hypot(x - hook.x, y - hook.y) > 16) { drag.dx = 0; drag.dy = 0; }   // irgendwo hinlegen: der Haken fährt zum Finger
      return true;
    }
    if (!drag) return true;
    if (type === 'move') {
      idle = 0;
      if (Math.hypot(x - drag.x0, y - drag.y0) > 3) drag.moved = true;
      if (drag.kind === 'lever') { const v = clamp((drag.y0 - y) / 14, 0, 1); lv = v; if (v > .7) { drag = null; leverUp(); } return true; }
      drag.fx = x; drag.fy = y; return true;
    }
    if (type === 'up') {
      const d = drag; drag = null;
      if (d.kind === 'lever') { if (!st.on) lv = 0; if (!d.moved) once('Zieh den Hebel nach oben!'); return true; }
      if (!d.moved) { once(carry ? 'Zieh den Haken zur grünen Stelle!' : 'Zieh den Haken zur Öse am Teil!'); return true; }
      tryDrop();
    }
    return true;
  }
  function enter() {
    Hof.load();
    if (!Hof.loadOpen() || !Hof.farmRail().done) { location.replace(BACK_URL); return; }
    const ls = Hof.loadStation(); if (ls.done) { location.replace(BACK_URL); return; }
    st = L.restore(ls.z) || L.start(); truckView = L.built(st) ? 2 : L.truck(st);
    build(); fill = st.on ? 1 : 0; lv = st.on ? 1 : 0;
    show('vhud'); hud();
    if (st.on) { setTimeout(finish, 600); return; }
    if (L.built(st)) { say('Jetzt das Förderband einschalten!'); return; }
    const far = W - g.bed.x + 10; truckX = far; sfx.honk();
    ani(2, k => { truckX = far * (1 - k) * (1 - k); }, () => { truckX = 0; say(L.truck(st) ? 'Das Förderband ist da! Zieh den Haken zur Öse.' : 'Bau die Verladestation! Zieh den Haken zur Öse an einem Teil.'); });
  }
  function build() { fit(); layout(false); g = geo(); paintBg(); hook = { x: g.bx + 10, y: g.oy + 20 }; body = bodyFor(hook.x); }
  $('pausebtn').addEventListener('click', () => { if (st && st.end) return; paused = true; drag = null; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g || !st) return;
    idle += dt; msgT -= dt; wobT = Math.max(0, wobT - dt);
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
    if (drag && drag.kind === 'hook' && !busy() && !L.built(st)) {
      const sp = 120 * dt, lb = carry ? loadBox(carry) : { dx: 0, w: 0 };
      let tx = clamp(drag.fx + drag.dx, g.ox + 4 - lb.dx, g.ox + SW - 4 - lb.dx - lb.w);
      const near = carry && validTargets(carry).find(t => Math.abs(t.x - tx) <= 4); if (near) tx = near.x;   // über der Stelle einrasten
      hook.x += clamp(tx - hook.x, -sp, sp);
      const ty = clamp(drag.fy + drag.dy, g.oy + 8, maxHookY(hook.x));
      hook.y += clamp(ty - hook.y, -sp, sp);
      tryAttach();
      if (carry0 && Math.hypot(hook.x - carry0.x, hook.y - carry0.y) > 12) carry0.away = true;
    }
    if (!busy() && !L.built(st)) hook.y = Math.max(g.oy + 8, Math.min(hook.y, maxHookY(hook.x)));
    body += clamp(bodyFor(hook.x) - body, -70 * dt, 70 * dt);           // der Teleskoplader fährt mit
    if (flow && Math.random() < .7) grains.push({ u: 0 });
    grains = grains.filter(p => (p.u += dt * 0.9) < 1);
  }
  // ---------- Zeichnen ----------
  function paintBg() {
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    B('#8fd3ff', 0, 0, W, g.gy); B('#b5e3ff', 0, 0, W, Math.round(g.gy * .4));
    for (const [cx, cy] of [[g.ox + 60, g.oy + 8], [g.ox + 170, g.oy + 18]]) { B('#ffffff', cx, cy, 16, 4); B('#ffffff', cx + 4, cy - 3, 8, 3); }
    B('#6fbf4f', 0, g.gy - 10, W, 10); B('#5aa83e', 0, g.gy - 10, W, 1);   // Wiese hinter dem Gleis (dort steht der Lkw)
    B('#7a8f3a', 0, g.gy, W, H - g.gy); for (let i = 0; i < W; i += 4) B(i % 8 ? '#6a7f30' : '#8aa04a', i, g.gy + 8 + (i % 5), 2, 1);
    B('#a98a5c', 0, g.gy + 12, W, H - g.gy - 12);                        // Feldweg vorne (Teleskoplader)
    for (let i = 0; i < W; i += 6) B('#8f7248', i, g.gy + 16 + (i % 7), 3, 1);
    B('#6a655e', 0, g.gy, W, 5); for (let i = 1; i < W; i += 5) B('#6b4423', i, g.gy + 1, 3, 3); B('#3d444b', 0, g.gy, W, 1); B('#3d444b', 0, g.gy + 3, W, 1);   // Gleis
    const s = g.silo;                                                    // Hof-Silo (wie auf der Hof-Karte)
    B('rgba(0,0,0,.2)', s.x + 3, s.y + 3, s.w, s.h - 3);
    B('#8a9aa6', s.x, s.y, s.w, s.h); B('#b8c6d0', s.x + 2, s.y, 6, s.h); B('#6f7d88', s.x + s.w - 4, s.y, 4, s.h);
    for (let y = s.y + 8; y < s.y + s.h - 2; y += 9) B('#6f7d88', s.x, y, s.w, 1);
    for (let i = 0; i < 6; i++) B(i < 2 ? '#6f7d88' : '#9aa8b2', s.x + 1 + i * 2, s.y - 1 - i, s.w - 2 - i * 4, 1);
    B('#5c6166', g.belt.a.x - 4, g.belt.a.y - 3, 6, 8); B('#3a3f46', s.x + s.w, g.belt.a.y, g.belt.a.x - s.x - s.w - 3, 2);   // Auslauf unten rechts
    B('#5c6166', g.bx - 20, g.gy - 1, 6, 2); B('#5c6166', g.bx + 11, g.gy - 1, 6, 2);   // Fundamente der Stützen
  }
  function drawLeg(x, y, vert, col) {                                     // Stütze: senkrecht (x, y = links oben) oder liegend
    if (vert) { R(col || '#7d838a', x, y, 3, LEG_H); if (!col) { R('#a8adb2', x + 1, y, 1, LEG_H); for (let j = y + 4; j < y + LEG_H; j += 6) R('#5c6166', x, j, 3, 1); } }
    else { R(col || '#7d838a', x, y, LEG_H, 3); if (!col) { R('#a8adb2', x, y + 1, LEG_H, 1); for (let i = x + 4; i < x + LEG_H; i += 6) R('#5c6166', i, y, 1, 3); } }
  }
  function drawBin(x, y, col, level) {                                    // Behälter mit Trichter und Schieber, (x, y) = links oben
    R(col || '#d4a017', x, y, 34, 18); if (!col) { R('#f0c030', x + 2, y + 1, 6, 16); R('#a07808', x + 28, y + 1, 4, 16); R('#8a6a08', x, y, 34, 1); }
    for (let i = 0; i < 6; i++) R(col || (i < 1 ? '#a07808' : '#c09010'), x + 3 + i * 2, y + 18 + i, 28 - i * 4, 1);
    if (!col) { R('#3a3f46', x + 13, y + 24, 8, 3); R('#d83a3a', x + 14, y + 25, 6, 1); }
    if (!col && level != null) {                                          // Sichtfenster
      R('#3a3f46', x + 5, y + 3, 3, 12); const h = Math.round(10 * level); if (h > 0) R('#f2c94c', x + 6, y + 4 + 10 - h, 1, h);
    }
  }
  function drawBelt(a, b, col, time, run) {
    pixLine(R, a.x, a.y, b.x, b.y, 4, col || '#3a3f46'); if (!col) pixLine(R, a.x, a.y - 2, b.x, b.y - 2, 1, '#9aa0a6');
    if (!col && run) { const tt = (time / 300) % 1; for (let q = 0; q < 5; q++) { const u = (tt + q / 5) % 1; R('#f2c94c', Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u) - 3, 1, 1); } }
    if (!col) { const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; R('#5c6166', Math.round(m.x), Math.round(m.y), 2, g.gy - Math.round(m.y)); }   // Stütze unter der Mitte
  }
  function drawEye(x, y) { R('#3a3f46', x - 1, y - 2, 3, 1); R('#3a3f46', x - 1, y - 1, 1, 1); R('#3a3f46', x + 1, y - 1, 1, 1); }
  function drawCarried(k, hx, hy) {
    if (k === 'l0' || k === 'l1') { drawLeg(hx - 1, hy + 2, true); drawEye(hx, hy + 2); return; }
    if (k === 'bin') { drawBin(hx - 17, hy + 2); drawEye(hx, hy + 2); return; }
    const a = g.belt.a, b = g.belt.b, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dx = hx - m.x, dy = hy + 6 - m.y;
    pixLine(R, a.x + dx, a.y + dy, b.x + dx, b.y + dy, 4, '#3a3f46'); pixLine(R, a.x + dx, a.y + dy - 2, b.x + dx, b.y + dy - 2, 1, '#9aa0a6');
    pixLine(R, hx, hy + 1, a.x + dx + 6, a.y + dy - 3, 1, '#222'); pixLine(R, hx, hy + 1, b.x + dx - 6, b.y + dy - 3, 1, '#222');   // Anschlagseile
  }
  function drawTruck() {
    const b = g.bed, X = Math.round(b.x + truckX);
    if (X > W || truckView > 1) return;
    R('rgba(0,0,0,.2)', X, b.y + 8, b.w + 16, 2);
    R('#3a3f46', X, b.y, b.w, 3); R('#6b6f75', X, b.y, b.w, 1);
    R('#2a6fdb', X + b.w, b.y - 12, 14, 15); R('#173f80', X + b.w, b.y - 12, 14, 1); R('#9fe3ff', X + b.w + 7, b.y - 10, 6, 5); R('#ffe066', X + b.w + 13, b.y, 1, 2);   // Fahrerhaus (Front rechts)
    for (const wx of [X + 6, X + 20, X + b.w + 4]) { R('#1a1a1a', wx, b.y + 3, 6, 6); R('#888', wx + 2, b.y + 5, 2, 2); }
    for (const p of onTruck()) {
      if (p.lie && p.k !== 'belt') { R('#6b4423', p.x + 6, p.y + 3, 3, 2); R('#6b4423', p.x + LEG_H - 9, p.y + 3, 3, 2); drawLeg(p.x, p.y, false); }
      else if (p.k === 'bin') { R('#6b4423', p.x + 6, b.y - 6, 4, 6); R('#6b4423', p.x + 24, b.y - 6, 4, 6); drawBin(p.x, p.y); }
      else { R('#6b4423', p.x + 8, b.y - 2, 4, 2); R('#6b4423', p.x + p.w - 12, b.y - 2, 4, 2); R('#3a3f46', p.x, p.y, p.w, 4); R('#9aa0a6', p.x, p.y, p.w, 1); }
      drawEye(p.eye.x, p.eye.y);
    }
  }
  function drawLoader() {                                                 // Teleskoplader von der Seite, Front rechts
    const x = Math.round(body), y = g.lane, p = pivot(), t = tip();
    R('rgba(0,0,0,.25)', x, y - 1, BODY, 2);
    R('#2e7d32', x, y - 14, BODY, 8); R('#1b5e20', x, y - 7, BODY, 2);
    R('#2e7d32', x + 18, y - 24, 12, 11); R('#9fe3ff', x + 20, y - 22, 8, 6); R('#1b5e20', x + 18, y - 24, 12, 1);   // Kabine
    for (const wx of [x + 2, x + 24]) { R('#1a1a1a', wx, y - 9, 9, 9); R('#888', wx + 3, y - 6, 3, 3); }
    // Ausleger: äußeres Rohr bis zur Hälfte, Teleskop bis zur Spitze
    const mx = p.x + (t.x - p.x) * .55, my = p.y + (t.y - p.y) * .55;
    pixLine(R, p.x, p.y, t.x, t.y, 2, '#e0b000'); pixLine(R, p.x, p.y, mx, my, 4, '#8a6a00'); pixLine(R, p.x, p.y, mx, my, 2, '#f5c800');
    R('#3a3f46', p.x - 2, p.y - 2, 4, 4); R('#3a3f46', t.x - 2, t.y - 1, 4, 3);
    R('#222', t.x, t.y + 2, 1, Math.round(hook.y) - t.y - 2);           // Seil
    R('#3a3f46', Math.round(hook.x) - 2, Math.round(hook.y) - 2, 5, 2); R('#3a3f46', Math.round(hook.x), Math.round(hook.y), 1, 2); R('#3a3f46', Math.round(hook.x) + 1, Math.round(hook.y) + 1, 1, 1);
  }
  function draw(time) {
    if (!g || !st) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5;
    drawTruck();
    // eingebaute Teile
    for (const at of ['s0', 's1']) if (st.s & (at === 's0' ? 1 : 2)) drawLeg(g.slots[at], g.legTop, true);
    if (L.has(st, 'belt')) drawBelt(g.belt.a, g.belt.b, null, time, flow);
    if (L.has(st, 'bin')) {
      drawBin(g.bin.x, g.bin.y, null, fill);
      const lx = g.slots.s1 + 4; R('#5a3b1c', lx, g.legTop - 18, 1, LEG_H + 18); R('#5a3b1c', lx + 3, g.legTop - 18, 1, LEG_H + 18);   // Leiter an der rechten Stütze
      for (let j = g.legTop - 16; j < g.gy; j += 3) R('#8a5a2b', lx, j, 4, 1);
    }
    // Ziel-Umrisse, solange etwas am Haken hängt
    if (carry && blink) for (const t of validTargets(carry)) {
      if (t.at === 's0' || t.at === 's1') for (let j = g.legTop; j < g.gy; j += 2) { R('#3fbf3f', g.slots[t.at], j, 1, 1); R('#3fbf3f', g.slots[t.at] + 2, j, 1, 1); }
      else if (t.at === 'bin') drawBin(g.bin.x, g.bin.y, 'rgba(63,191,63,.5)');
      else drawBelt(g.belt.a, g.belt.b, 'rgba(63,191,63,.6)');
    }
    // Hinweis nach 2 Fehlern: Stützen-Stellen blinken
    if (st.fails >= 2 && !(L.has(st, 'l0') && L.has(st, 'l1')) && blink) for (const at of ['s0', 's1']) if (!(st.s & (at === 's0' ? 1 : 2))) for (let j = g.legTop; j < g.gy; j += 3) R('#ffd23f', g.slots[at], j, 3, 1);
    if (carry) drawCarried(carry, Math.round(hook.x) + (wobT > 0 ? Math.round(Math.sin(time / 30)) : 0), Math.round(hook.y));
    // Getreide auf dem Weg nach oben und in den Behälter
    for (const p of grains) { const a = g.belt.a, b = g.belt.b; R('#f2c94c', Math.round(a.x + (b.x - a.x) * p.u), Math.round(a.y + (b.y - a.y) * p.u) - 4, 1, 1); }
    // Schaltkasten mit Hebel (nach links oben ziehen = an)
    { const b = g.box, kn = knob(), need = L.built(st) && !st.on && !busy();
      R('rgba(0,0,0,.25)', b.x + 1, b.y + 1, b.w, b.h); R('#d4a017', b.x, b.y, b.w, b.h); R('#8a6a10', b.x, b.y, b.w, 1); R(st.on ? '#3fbf3f' : '#d83a3a', b.x + 2, b.y + 5, 3, 3);
      pixLine(R, kn.px, kn.py, kn.x, kn.y, 1, '#3a3f46'); R(need && blink ? '#ffd23f' : '#3a3f46', kn.x - 1, kn.y - 1, 3, 3);
      if (need) { const bb = Math.round(Math.abs(Math.sin(time / 220)) * 3); for (let i = 0; i < 4; i++) R('#ffffff', b.x + 3 - i, b.y - 16 + i - bb, 1 + 2 * i, 1); } }
    drawLoader();
    // Hinweis nach 4 s: gepunkteter Weg vom Haken zur Öse bzw. zur Stelle
    if (idle > 4 && !busy() && !drag && !L.built(st)) {
      let to = null;
      if (carry) { const t = validTargets(carry)[0]; if (t) to = t; }
      else { const list = onTruck().slice().sort((a, b) => a.y - b.y), want = list.find(p => p.k !== 'bin' || (L.has(st, 'l0') && L.has(st, 'l1'))) || list[0]; if (want) to = { x: want.eye.x, y: want.eye.y - 2 }; }
      if (to) {
        const d = Math.max(1, Math.hypot(to.x - hook.x, to.y - hook.y)), u = (time / 1400) % 1;
        for (let s = 0; s < d; s += 4) R('rgba(255,255,255,.85)', Math.round(hook.x + (to.x - hook.x) * s / d), Math.round(hook.y + (to.y - hook.y) * s / d), 1, 1);
        const fx = Math.round(hook.x + (to.x - hook.x) * u), fy = Math.round(hook.y + (to.y - hook.y) * u); R('#ffd23f', fx - 2, fy - 2, 5, 5); R('#5a3d00', fx - 1, fy - 1, 3, 3);
      }
    }
  }
  function resize() { if (!g) return; const kx = hook.x - g.ox, ky = hook.y - g.oy; build(); hook = { x: g.ox + kx, y: g.oy + ky }; body = bodyFor(hook.x); }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ st, busy: busy(), hook: { ...hook }, carry, truck: g && onTruck(), targets: carry ? validTargets(carry) : [], allTargets: carry ? targets(carry) : [], g, knob: g && knob(), truckX, fill }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Verlade);
