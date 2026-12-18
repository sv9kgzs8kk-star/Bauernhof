/* =====================================================================
   STRASSENBAU IN DER EIGENEN STADT (#185, Michael 17.12.: „nur 2 oder maximal 3 Abschnitte“)
   Start im Bauwagen über den Plan an der Wand (zurück nach bauwagen/index.html#strasse). Abschnitt aus ?abschnitt=haupt|quer|kreuzung,
   sonst der nächste offene (Hof.roadNext()). Von oben, die Straße liegt immer waagrecht.
   Hauptstraße und Querstraße: 1 ASPHALT (Straßenfertiger mit Fahrhebel; Kübel leert sich beim Fahren, Lkw davor antippen = kippt nach;
   leer = Fertiger bleibt stehen und hupt, kein Scheitern) → 2 WALZEN (Walze folgt dem Finger, bis alles glatt glänzt) → 3 MITTELSTRICH
   (Markierwagen mit dem Finger nach rechts ziehen) → 4 Hauptstraße: LATERNEN auf die Sockel ziehen, es wird Abend, Schalter = Licht an;
   Querstraße: SCHILDER auf den Pfosten mit derselben Form ziehen (rund, Dreieck, Viereck; falsch = zurück, nach 2 Fehlern blinkt der richtige Pfosten).
   Kreuzung (Haupt- und Querstraße sind schon fertig): 1 Lkw kippt Asphalt in die Mitte → 2 WALZEN → 3 ZEBRASTREIFEN (5 Streifen antippen
   oder drüberwischen, wird gezählt) → 4 AMPEL (Lichter in die Ampel ziehen: Rot oben, Gelb Mitte, Grün unten), dann schaltet sie und ein Auto fährt.
   3 Sterne je Abschnitt (Hof.finishRoad). Zwischenstand nur die Phase (Hof.setRoadWork({ k, p })).
   ===================================================================== */
const BACK_URL = '../../../bauwagen/index.html#strasse';
const goBack = () => { location.href = BACK_URL; };
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
const SW = 208, SH = 136;
const PHASES = { haupt: ['pave', 'roll', 'line', 'lamps'], quer: ['pave', 'roll', 'line', 'signs'], kreuzung: ['dump', 'roll', 'zebra', 'ampel'] };

function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 6, hmin = SH + 20;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}

const Strasse = (() => {
  let g, key, ph, p = 0, paused = false, idle = 0, msgT = 0, winTimer = null, anim = null, drag = null, endT = -1, fails = 0, hintT = 0;
  // Phasen-Zustand
  let paver, truck, lever = 0, rough = [], roller, cart, lamps, sockets, dusk = 0, lit = -1, signs, posts, stripes, lights, holes, ampelT = -1, car = null, heap = 0;
  const once = (txt, t = 2.2) => { if (msgT <= 0) { say(txt); msgT = t; } };
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  const inR = (x, y, r, m = 0) => r && x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
  const CROSS = () => key === 'kreuzung';

  function geo() {
    const ox = Math.round((W - SW) / 2), oy = Math.max(18, Math.round((H - SH) / 2) + 6);
    const ry = oy + 40, rh = 30, by = ry + rh + 12;
    const vx = Math.round(ox + SW / 2 - rh / 2);                        // Querstraße der Kreuzung
    return { ox, oy, rx0: ox, rx1: ox + SW, ry, rh, by, vx,
      lever: { x: ox + 6, y: by + 10, w: 40, h: 14 }, pallet: { x: ox + SW - 86, y: by + 2, w: 82, h: 34 },
      box: { x: ox + 4, y: ry - 30, w: 12, h: 16 } };
  }
  function build() { fit(); layout(false); g = geo(); paintBg(); setupPhase(false); }

  // ---------- Phasen ----------
  function setupPhase(fresh) {
    const P = PHASES[key][p]; fails = 0; idle = 0; drag = null;
    if (P === 'pave') {
      paver = { x: g.rx0 + 24, hop: 0, go: false }; lever = 0;
      truck = { x: g.rx1 + 10, load: 2, tip: 0, st: 'in', n: 0 };
      if (fresh) say('Asphalt für die ' + ROAD_INFO[key].word[1] + '! Tipp auf den Lastwagen, dann kippt er den Asphalt in den Kübel.');
    }
    if (P === 'dump') { heap = 0; truck = { x: g.vx, y: g.oy - 40, load: 1, tip: 0, st: 'in' }; if (fresh) say('Die Kreuzung fehlt noch! Tipp auf den Lastwagen.'); }
    if (P === 'roll') {
      rough = [];
      if (CROSS()) { for (let y = g.ry + 3; y < g.ry + g.rh - 3; y += 6) for (let x = g.vx + 3; x < g.vx + g.rh - 3; x += 6) rough.push({ x, y, ok: false }); roller = { x: g.vx - 30, y: g.ry + g.rh / 2, tx: null, ty: null }; }
      else { for (let x = g.rx0 + 4; x < g.rx1 - 2; x += 8) for (let l = 0; l < 2; l++) rough.push({ x, y: g.ry + 8 + l * 14, ok: false }); roller = { x: g.rx0 + 12, y: g.ry + 8, tx: null, ty: null }; }
      if (fresh) say('Jetzt walzen! Fahr mit der Walze über den frischen Asphalt, bis alles glatt ist.');
    }
    if (P === 'line') { cart = { x: g.rx0 + 2, tx: g.rx0 + 2 }; if (fresh) say('Jetzt kommt der Mittelstrich. Zieh den Markierwagen nach rechts!'); }
    if (P === 'lamps') {
      sockets = [0, 1, 2, 3].map(i => ({ x: Math.round(g.rx0 + 26 + i * (SW - 52) / 3), y: g.ry - 3, lamp: false }));
      lamps = [0, 1, 2, 3].map(i => ({ i, x: g.pallet.x + 6 + i * 19, y: g.pallet.y + 6, used: false }));
      dusk = 0; lit = -1;
      if (fresh) say('Stell die Laternen auf! Zieh jede Laterne auf einen grauen Sockel.');
    }
    if (P === 'signs') {
      const shapes = ['round', 'tri', 'square'], ord = shapes.slice().sort(() => Math.random() - .5);
      posts = ord.map((s, i) => ({ s, x: Math.round(g.rx0 + 40 + i * (SW - 80) / 2), y: g.ry - 3, done: false }));
      signs = shapes.slice().sort(() => Math.random() - .5).map((s, i) => ({ s, x: g.pallet.x + 6 + i * 26, y: g.pallet.y + 6, used: false }));
      if (fresh) say('Schilder aufstellen! Zieh jedes Schild auf den Pfosten mit derselben Form.');
    }
    if (P === 'zebra') {
      stripes = [0, 1, 2, 3, 4].map(i => ({ x: g.vx + 3 + i * 6, y: g.ry + g.rh + 3, w: 4, h: 14, ok: false }));
      if (fresh) say('Jetzt der Zebrastreifen! Mal die fünf Streifen an. Tipp drauf oder wisch drüber.');
    }
    if (P === 'ampel') {
      const px = g.vx + g.rh + 6, py = g.ry - 30;
      holes = ['r', 'y', 'g'].map((c, i) => ({ c, x: px - 3, y: py + 2 + i * 7, w: 7, h: 6, fill: false }));
      lights = ['r', 'y', 'g'].sort(() => Math.random() - .5).map((c, i) => ({ c, x: g.pallet.x + 10 + i * 24, y: g.pallet.y + 10, used: false }));
      ampelT = -1; car = null;
      if (fresh) say('Bau die Ampel! Rot gehört nach oben, Gelb in die Mitte und Grün nach unten.');
    }
    if (fresh) Hof.setRoadWork({ k: key, p });
  }
  function nextPhase() {
    p++; anim = null;
    if (p >= PHASES[key].length) { finish(); return; }
    sfx.unlock(); setupPhase(true);
  }

  // ---------- Asphalt einbauen ----------
  const PAVE_SPEED = 16, PER_FILL = 60;                                   // Pixel je voller Kübel
  const paved = () => paver.x - 24;                                       // bis hier liegt frischer Asphalt (hinter der Bohle)
  function truckSpot() { return paver.x + 2; }
  function tapTruck() {
    if (truck.st !== 'wait') return;
    if (paver.hop > .75) { once('Der Kübel ist noch voll! Zieh den Hebel, dann fährt der Fertiger.'); return; }
    truck.st = 'tip'; truck.t = 0; sfx.pour(); idle = 0;
  }
  function updatePave(dt) {
    // Lkw: kommt rückwärts heran, wartet vor dem Kübel, kippt, fährt leer weg, der nächste kommt
    if (truck.st === 'in') { const tx = truckSpot(); truck.x = Math.max(tx, truck.x - 110 * dt); if (Math.round(truck.t = (truck.t || 0) + dt) % 1 === 0 && Math.random() < dt * 3) sfx.beep(); if (truck.x <= tx + .1) { truck.st = 'wait'; truck.t = 0; } }
    else if (truck.st === 'wait') truck.x = truckSpot();
    else if (truck.st === 'tip') {
      truck.t += dt; truck.tip = Math.min(1, truck.t / .5); truck.x = truckSpot();
      paver.hop = Math.min(1, paver.hop + dt * 1.2);
      if (Math.random() < dt * 30) spawn(truck.x + 1, g.ry + rnd(4, g.rh - 4), rnd(-12, -4), rnd(-4, 4), .4, '#1f2226');
      if (truck.t > 1.2) { truck.tip = 0; truck.load--; paver.hop = 1; truck.st = truck.load > 0 ? 'wait' : 'out'; truck.t = 0;
        if (!paver.go) once(paver.x < g.rx1 - 10 ? 'Zieh den Hebel nach rechts, dann fährt der Fertiger!' : '', 3); }
    } else if (truck.st === 'out') { truck.x += 50 * dt; if (truck.x > g.rx1 + 60) { truck.n++; truck.load = 2; truck.st = 'in'; truck.t = 0; sfx.honk(); } }
    // Fertiger fährt, solange Asphalt im Kübel ist
    if (paver.go && truck.st !== 'tip') {
      const d = Math.min(PAVE_SPEED * dt, Math.max(0, g.rx1 + 24 - paver.x));
      if (paver.hop <= 0) { paver.go = false; lever = 0; sfx.honk(); say('Der Kübel ist leer! Tipp auf den Lastwagen.'); }
      else {
        paver.x += d; paver.hop = Math.max(0, paver.hop - d / PER_FILL);
        if (Math.random() < dt * 14) spawn(paved() - rnd(0, 6), g.ry + rnd(2, g.rh - 2), rnd(-2, 2), rnd(-12, -6), .8, 'rgba(230,230,230,.7)');   // Dampf
        if (paver.x >= g.rx1 + 24) { paver.go = false; lever = 0; truck.st = 'out'; sfx.honk(); say('Super! Die ganze Straße hat Asphalt.'); ani(1.6, k => { paver.x = g.rx1 + 24 + 60 * k; }, nextPhase); }
      }
    }
  }
  // ---------- Kreuzung: Lkw kippt in die Mitte ----------
  function updateDump(dt) {
    const ty = g.ry - 12;
    if (truck.st === 'in') { truck.y = Math.min(ty, truck.y + 90 * dt); if (truck.y >= ty) truck.st = 'wait'; }
    else if (truck.st === 'tip') { truck.t += dt; truck.tip = Math.min(1, truck.t / .5); heap = Math.min(1, truck.t / 1.2);
      if (Math.random() < dt * 30) spawn(g.vx + rnd(6, g.rh - 6), g.ry + rnd(2, 10), rnd(-4, 4), rnd(6, 14), .5, '#1f2226');
      if (truck.t > 1.3) { truck.tip = 0; truck.load = 0; truck.st = 'out'; } }
    else if (truck.st === 'out') { truck.y -= 110 * dt; if (truck.y < g.oy - 60 && !anim) ani(.6, () => {}, nextPhase); }
  }
  // ---------- Walzen ----------
  function updateRoll(dt) {
    if (roller.tx != null) {
      const box = CROSS() ? { x0: g.vx - 40, x1: g.vx + g.rh + 40, y0: g.ry + 6, y1: g.ry + g.rh - 6 } : { x0: g.rx0 + 9, x1: g.rx1 - 9, y0: g.ry + 6, y1: g.ry + g.rh - 6 };
      const tx = clamp(roller.tx, box.x0, box.x1), ty = clamp(roller.ty, box.y0, box.y1), dx = tx - roller.x, dy = ty - roller.y, l = Math.hypot(dx, dy), s = Math.min(l, 55 * dt);
      if (l > .5) { roller.x += dx / l * s; roller.y += dy / l * s; if (Math.random() < dt * 6) tone(70, .05, 'square', .02); }
    }
    let n = 0;
    for (const c of rough) { if (!c.ok && Math.abs(c.x - roller.x) < 9 && Math.abs(c.y - roller.y) < 7) { c.ok = true; if (Math.random() < .3) sfx.click(); } if (c.ok) n++; }
    if (n === rough.length && !anim) { sfx.win(); say('Ganz glatt!'); ani(1, () => {}, nextPhase); }
  }
  // ---------- Mittelstrich ----------
  function updateLine(dt) {
    cart.x = Math.min(cart.tx, cart.x + 60 * dt);
    if (cart.x >= g.rx1 - 6 && !anim) { sfx.win(); say('Der Mittelstrich ist fertig!'); ani(1, k => { cart.x = g.rx1 - 6 + 40 * k; }, nextPhase); }
  }
  const dashes = () => { const out = []; for (let x = g.rx0 + 4 - 16 * Math.ceil((g.rx0 + 4) / 16); x < W; x += 16) out.push(x); return out; };
  // ---------- Laternen ----------
  function updateLamps(dt) {
    if (sockets.every(s => s.lamp)) {
      dusk = Math.min(.55, dusk + dt * .4);
      if (lit >= 0 && lit < 4 && !anim) ani(.35, () => {}, () => { lit++; sfx.plink(); if (lit >= 4) { say('Die Laternen leuchten!'); ani(1.4, () => {}, nextPhase); } });
    }
  }
  function switchOn() { if (lit >= 0 || dusk < .3) return; lit = 0; sfx.click(); idle = 0; }
  // ---------- Ampel ----------
  function updateAmpel(dt) {
    if (ampelT < 0) return;
    ampelT += dt;
    if (car) { if (ampelT > 3.2) car.x += 70 * dt; else car.x = Math.min(car.x + 50 * dt, g.vx - 22); }
    if (ampelT > 6 && !anim) ani(.2, () => {}, nextPhase);
  }
  const ampelCol = () => ampelT < 0 ? null : ampelT < 2.2 ? 'r' : ampelT < 3.2 ? 'y' : 'g';

  function finish() {
    clearTimeout(winTimer); endT = 0;
    Hof.finishRoad(key, BAU_STARS_STEP);
    hide('ghud'); $('wingain').textContent = BAU_STARS_STEP;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(BAU_STARS_STEP); applyIcons(row);
    show('gwin'); sfx.win(); confetti(); say(ROAD_INFO[key].word[1] + ' ist fertig!');
    winTimer = setTimeout(goBack, 4500);
  }

  // ---------- Eingabe ----------
  function onPointer(type, x, y) {
    if (paused || !g || endT >= 0) return true;
    const P = PHASES[key][p];
    if (type === 'down') idle = 0;
    if (anim && P !== 'lamps') return true;
    if (P === 'pave') {
      const lv = g.lever, tr = { x: truck.x, y: g.ry + g.rh / 2 - 8, w: 30, h: 16 };
      if (type === 'down') {
        if (inR(x, y, lv, 6)) { drag = { kind: 'lever', x0: x, l0: lever, moved: false }; return true; }
        if (inR(x, y, tr, 6)) { tapTruck(); return true; }
        if (inR(x, y, { x: paver.x - 24, y: g.ry - 2, w: 24, h: g.rh + 4 })) once(paver.hop > 0 ? 'Zieh den Hebel nach rechts!' : 'Der Kübel ist leer! Tipp auf den Lastwagen.');
      } else if (type === 'move' && drag) {
        drag.moved = true; lever = clamp(drag.l0 + (x - drag.x0) / (lv.w - 10), 0, 1);
        if (lever > .7 && !paver.go) startPave(); if (lever < .3 && paver.go) { paver.go = false; }
      } else if (type === 'up' && drag) {
        if (!drag.moved) { if (paver.go) { paver.go = false; lever = 0; } else { lever = 1; startPave(); } }
        else lever = paver.go ? 1 : 0;
        drag = null;
      }
      return true;
    }
    if (P === 'dump') {
      if (type === 'down' && truck.st === 'wait' && inR(x, y, { x: truck.x, y: truck.y - 15, w: 30, h: 30 }, 6)) { truck.st = 'tip'; truck.t = 0; sfx.pour(); }
      else if (type === 'down') once('Tipp auf den Lastwagen!');
      return true;
    }
    if (P === 'roll') { if (type !== 'up') { roller.tx = x; roller.ty = y; } return true; }
    if (P === 'line') { if (type !== 'up') { if (x > cart.x - 30) cart.tx = Math.max(cart.tx, Math.min(x, g.rx1)); else once('Zieh den Wagen nach rechts!'); } return true; }
    if (P === 'lamps') {
      if (type === 'down') {
        if (sockets.every(s => s.lamp)) { if (inR(x, y, g.box, 8)) switchOn(); else if (lit < 0) once('Tipp auf den grauen Schaltkasten, dann geht das Licht an!'); return true; }
        const l = lamps.find(q => !q.used && inR(x, y, { x: q.x - 2, y: q.y - 2, w: 18, h: 26 }));
        if (l) drag = { kind: 'lamp', o: l, x, y, moved: false }; else once('Zieh eine Laterne auf einen Sockel!');
      } else if (type === 'move' && drag) { drag.x = x; drag.y = y; drag.moved = true; }
      else if (type === 'up' && drag) {
        const s = sockets.find(q => !q.lamp && Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 24);
        if (s && drag.moved) { s.lamp = true; drag.o.used = true; sfx.load(); if (sockets.every(q => q.lamp)) say('Es wird dunkel! Tipp auf den Schaltkasten, dann geht das Licht an.'); }
        else if (drag.moved) sfx.bonk(); else once('Zieh die Laterne auf einen Sockel!');
        drag = null;
      }
      return true;
    }
    if (P === 'signs') {
      if (type === 'down') { const q = signs.find(o => !o.used && inR(x, y, { x: o.x - 2, y: o.y - 2, w: 22, h: 22 })); if (q) drag = { kind: 'sign', o: q, x, y, moved: false }; else once('Zieh ein Schild auf einen Pfosten!'); }
      else if (type === 'move' && drag) { drag.x = x; drag.y = y; drag.moved = true; }
      else if (type === 'up' && drag) {
        const post = posts.find(q => !q.done && Math.abs(q.x - x) < 14 && Math.abs(q.y - 14 - y) < 18);
        if (post && post.s === drag.o.s) { post.done = true; drag.o.used = true; fails = 0; sfx.load(); if (posts.every(q => q.done)) { say('Alle Schilder stehen!'); ani(1.4, () => {}, nextPhase); } }
        else if (post) { fails++; hintT = 0; sfx.bonk(); say('Das Schild passt nicht auf diesen Pfosten! Schau auf die Form.'); }
        else if (!drag.moved) once('Zieh das Schild auf den Pfosten mit derselben Form!');
        drag = null;
      }
      return true;
    }
    if (P === 'zebra') {
      if (type !== 'up') { const s = stripes.find(q => !q.ok && inR(x, y, q, 2)); if (s) { s.ok = true; const n = stripes.filter(q => q.ok).length; say(['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf'][n - 1]); sfx.plink();
        if (n === 5 && !anim) { setTimeout(() => say('Fünf Streifen! Der Zebrastreifen ist fertig.'), 700); ani(2, () => {}, nextPhase); } } }
      return true;
    }
    if (P === 'ampel') {
      if (ampelT >= 0) return true;
      if (type === 'down') { const q = lights.find(o => !o.used && Math.hypot(x - o.x - 4, y - o.y - 4) < 10); if (q) drag = { kind: 'light', o: q, x, y, moved: false }; else once('Zieh die Lichter in die Ampel!'); }
      else if (type === 'move' && drag) { drag.x = x; drag.y = y; drag.moved = true; }
      else if (type === 'up' && drag) {
        const h = holes.filter(q => !q.fill && inR(x, y, q, 6)).sort((a, b) => Math.abs(a.y + 3 - y) - Math.abs(b.y + 3 - y))[0];   // nächstes freies Loch (liegen dicht übereinander)
        if (h && h.c === drag.o.c) { h.fill = true; drag.o.used = true; fails = 0; sfx.load();
          if (holes.every(q => q.fill)) { say('Die Ampel ist fertig! Schau mal, wie sie schaltet.'); ampelT = 0; car = { x: g.rx0 - 30 }; } }
        else if (h) { fails++; hintT = 0; sfx.bonk(); say({ r: 'Rot gehört nach oben!', y: 'Gelb gehört in die Mitte!', g: 'Grün gehört nach unten!' }[drag.o.c]); drag.last = drag.o.c; lastLight = drag.o.c; }
        drag = null;
      }
      return true;
    }
    return true;
  }
  let lastLight = null;
  function startPave() {
    if (paver.hop <= 0) { lever = 0; sfx.honk(); once('Der Kübel ist leer! Tipp erst auf den Lastwagen.'); return; }
    paver.go = true; lever = 1; sfx.enter(); idle = 0;
  }

  // ---------- Ablauf ----------
  function enter() {
    Hof.load();
    const q = new URLSearchParams(location.search).get('abschnitt'), next = Hof.roadNext();
    key = Hof.ROAD_KEYS.includes(q) ? q : next;
    if (!key) { location.replace(BACK_URL); return; }
    const z = Hof.roads().z; p = z && z.k === key && PHASES[key][z.p] ? z.p : 0;
    WORDS.road = ROAD_INFO[key].word; $('gword').textContent = ROAD_INFO[key].word[0]; $('wword').textContent = ROAD_INFO[key].word[0];
    fit(); layout(false); g = geo(); paintBg(); setupPhase(true); show('ghud');
  }
  $('pausebtn').addEventListener('click', () => { if (endT >= 0) return; paused = true; drag = null; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g || !key || endT >= 0) return;
    idle += dt; msgT -= dt; hintT += dt;
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
    const P = PHASES[key][p];
    if (P === 'pave') updatePave(dt);
    if (P === 'dump') updateDump(dt);
    if (P === 'roll' && roller) updateRoll(dt);
    if (P === 'line') updateLine(dt);
    if (P === 'lamps') updateLamps(dt);
    if (P === 'ampel') updateAmpel(dt);
  }

  // ---------- Zeichnen ----------
  function paintBg() {
    const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
    const rr = seeded(55);
    for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) bctx.drawImage(tiles.grass[(rr() * tiles.grass.length) | 0], x, y);
    // Erdweg (wird überasphaltiert) über die ganze Breite
    for (let x = 0; x < W; x += T) for (let y = g.ry; y < g.ry + g.rh; y += T) { const h = Math.min(T, g.ry + g.rh - y); bctx.drawImage(tiles.road[(rr() * tiles.road.length) | 0], 0, 0, T, h, x, y, T, h); }
    if (CROSS()) {                                                       // Kreuzung: waagrecht und senkrecht schon fertig, nur die Mitte fehlt
      drawAsphalt(B, 0, g.ry, W, g.rh, 3); drawAsphalt(B, g.vx, 0, g.rh, H, 5);
      B('#8a9096', 0, g.ry, W, 1); B('#8a9096', 0, g.ry + g.rh - 1, W, 1); B('#8a9096', g.vx, 0, 1, H); B('#8a9096', g.vx + g.rh - 1, 0, 1, H);
      for (let x = (g.vx % 16) - 16; x < W; x += 16) if (x + 8 < g.vx - 2 || x > g.vx + g.rh + 2) B('#eef0f2', x, g.ry + g.rh / 2 - 1, 8, 2);
      for (let y = 2; y < H; y += 16) if (y + 8 < g.ry - 2 || y > g.ry + g.rh + 20) B('#eef0f2', g.vx + g.rh / 2 - 1, y, 2, 8);
      B('#a5814f', g.vx, g.ry, g.rh, g.rh); for (let i = 0; i < 60; i++) B(rr() < .5 ? '#8f6d40' : '#b8946a', g.vx + ((rr() * g.rh) | 0), g.ry + ((rr() * g.rh) | 0), 2, 1);   // Mitte noch Erde
    }
    // Bordstein oben/unten
    if (!CROSS()) { B('#9aa0a6', 0, g.ry - 2, W, 2); B('#9aa0a6', 0, g.ry + g.rh, W, 2); }
    // unten: Hebel-Kasten (nur beim Asphalt) und Palette
    const pl = g.pallet; { B('#5a3b1c', pl.x, pl.y, pl.w, pl.h); B('#a0673a', pl.x + 1, pl.y + 1, pl.w - 2, pl.h - 2); for (let x = pl.x + 1; x < pl.x + pl.w; x += 10) B('#7a4a22', x, pl.y + 1, 1, pl.h - 2); }
  }
  function drawLever(time) {
    const lv = g.lever, blink = Math.abs(Math.sin(time / 260)) > .5, need = !paver.go && paver.hop > 0 && truck.st !== 'tip';
    R('#5a3b1c', lv.x - 3, lv.y - 3, lv.w + 6, lv.h + 6); R('#a0673a', lv.x - 2, lv.y - 2, lv.w + 4, lv.h + 4); R('#3a2410', lv.x + 3, lv.y + 6, lv.w - 6, 2);
    R('#d83a3a', lv.x + 2, lv.y + 3, 4, 8); R('#ffffff', lv.x + 3, lv.y + 6, 2, 2);                       // Halt
    for (let i = 0; i < 4; i++) R(need ? '#3fbf3f' : '#e6e9ec', lv.x + lv.w - 7 + i, lv.y + 3 + i, 1, 8 - 2 * i);   // Pfeil nach rechts
    const kx = Math.round(lv.x + 4 + lever * (lv.w - 12)); R('#3a3f46', kx + 1, lv.y + 2, 2, 8); R(need && blink ? '#ffd23f' : '#d83a3a', kx - 1, lv.y - 3, 6, 6);
  }
  function drawLamp(x, y, on) {                                          // Laterne von der Seite, Fuß bei (x, y)
    R('#5d6267', x - 2, y - 1, 5, 2); R('#3a3f46', x, y - 20, 2, 19); R('#3a3f46', x, y - 21, 6, 2); R(on ? '#fff3a0' : '#c8ccd0', x + 3, y - 20, 4, 3);
    if (on) { R('rgba(255,240,150,.25)', x - 4, y - 18, 16, 16); R('rgba(255,240,150,.35)', x, y - 16, 8, 8); }
  }
  function drawSign(s, x, y) {                                           // Schild 16 × 16, links oben (x, y)
    if (s === 'round') { R('#d83a3a', x + 3, y, 10, 16); R('#d83a3a', x, y + 3, 16, 10); R('#d83a3a', x + 1, y + 1, 14, 14); R('#ffffff', x + 3, y + 3, 10, 10); R('#2b2f34', x + 4, y + 7, 8, 2); }
    if (s === 'tri') { for (let i = 0; i < 8; i++) R('#d83a3a', x + 7 - i, y + 1 + i * 2, 2 + i * 2, 2); for (let i = 2; i < 7; i++) R('#ffffff', x + 7 - i + 2, y + 1 + i * 2, i * 2 - 2, 2); R('#2b2f34', x + 7, y + 6, 2, 5); R('#2b2f34', x + 7, y + 12, 2, 1); }
    if (s === 'square') { R('#173f80', x, y, 16, 16); R('#2a6fdb', x + 1, y + 1, 14, 14); R('#ffffff', x + 5, y + 3, 2, 10); R('#ffffff', x + 5, y + 3, 6, 2); R('#ffffff', x + 9, y + 3, 2, 6); R('#ffffff', x + 5, y + 7, 6, 2); }
  }
  function drawOutline(s, x, y, col) {                                   // blasse Form auf dem Pfosten
    if (s === 'round') { for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; R(col, x + 7 + Math.round(Math.cos(t) * 7), y + 7 + Math.round(Math.sin(t) * 7), 2, 2); } }
    if (s === 'tri') { for (let i = 0; i < 8; i++) { R(col, x + 7 - i, y + 1 + i * 2, 1, 2); R(col, x + 8 + i, y + 1 + i * 2, 1, 2); } R(col, x, y + 15, 16, 1); }
    if (s === 'square') { R(col, x, y, 16, 1); R(col, x, y + 15, 16, 1); R(col, x, y, 1, 16); R(col, x + 15, y, 1, 16); }
  }
  function drawCar(x, y) { R('rgba(0,0,0,.2)', x + 1, y + 9, 20, 2); R('#2a6fdb', x, y, 20, 10); R('#9fe3ff', x + 12, y + 2, 4, 6); R('#173f80', x + 5, y + 2, 6, 6); R('#2b2f34', x + 2, y - 1, 4, 2); R('#2b2f34', x + 14, y - 1, 4, 2); R('#2b2f34', x + 2, y + 9, 4, 2); R('#2b2f34', x + 14, y + 9, 4, 2); }

  function draw(time) {
    if (!g || !key) return;
    ctx.drawImage(bg, 0, 0);
    const P = PHASES[key][p], blink = Math.abs(Math.sin(time / 260)) > .5, done = q => PHASES[key].indexOf(q) < p || (PHASES[key].indexOf(q) === p && false);
    const bob = Math.round(Math.abs(Math.sin(time / 220)) * 3);
    // Asphalt (frisch = dunkler, glatt gewalzt = mit Glanz)
    if (!CROSS()) {
      const pv = P === 'pave' ? (paver.x >= g.rx1 + 20 ? W : clamp(paved(), g.rx0, g.rx1)) : (p > 0 ? W : g.rx0);   // ganze Bildbreite, sobald der Fertiger durch ist
      if (pv > 0) drawAsphalt(R, 0, g.ry, Math.round(pv), g.rh, 9);
      if (P === 'pave' && pv > 0) R('rgba(20,20,24,.25)', 0, g.ry, Math.round(pv), g.rh);
      if (P === 'roll') for (const c of rough) R(c.ok ? 'rgba(255,255,255,.06)' : 'rgba(20,20,24,.35)', c.x - 4, c.y - 7, 8, 14);
      if (P === 'roll') { R('rgba(20,20,24,.35)', 0, g.ry, g.rx0, g.rh); R('rgba(20,20,24,.35)', g.rx1 + 2, g.ry, W, g.rh); }
      if (p >= 2) { const xs = dashes(); for (const x of xs) { const e = P === 'line' ? Math.min(8, cart.x - x) : 8; if (e > 0) R('#eef0f2', x, g.ry + g.rh / 2 - 1, e, 2); else if (P === 'line') R('rgba(255,255,255,.25)', x, g.ry + g.rh / 2 - 1, 8, 1); } }
      R('#9aa0a6', 0, g.ry - 2, W, 2); R('#9aa0a6', 0, g.ry + g.rh, W, 2);
    } else {
      if (p > 0 || heap > 0) { drawAsphalt(R, g.vx, g.ry, g.rh, g.rh, 11); if (p === 0) R('rgba(20,20,24,.3)', g.vx, g.ry, g.rh, g.rh); }
      if (p === 0 && heap > 0 && heap < 1) { const s = Math.round(g.rh * heap); R('#1f2226', g.vx + (g.rh - s) / 2, g.ry + (g.rh - s) / 2, s, s); }
      if (P === 'roll') for (const c of rough) R(c.ok ? 'rgba(255,255,255,.06)' : 'rgba(20,20,24,.35)', c.x - 3, c.y - 3, 6, 6);
      if (P === 'zebra' || p > 2) for (const s of (stripes || [])) R(s.ok || p > 2 ? '#eef0f2' : (blink ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.25)'), s.x, s.y, s.w, s.h);
      if (p > 2 && !stripes) for (let i = 0; i < 5; i++) R('#eef0f2', g.vx + 3 + i * 6, g.ry + g.rh + 3, 4, 14);
    }
    // ----- Figuren je Phase -----
    if (P === 'pave') {
      drawPaver(R, Math.round(paver.x), g.ry - 2, g.rh + 4, paver.hop);
      if (truck.st !== 'out' || truck.x < W + 10) drawAsphaltTruck(R, Math.round(truck.x), Math.round(g.ry + g.rh / 2 - 8), truck.load, truck.tip);
      drawLever(time);
      if (paver.hop <= 0 && truck.st === 'wait' && blink) { R('#ffd23f', truck.x, g.ry + g.rh / 2 - 9, 30, 1); R('#ffd23f', truck.x, g.ry + g.rh / 2 + 8, 30, 1); }
      if (idle > 5) { if (truck.st === 'wait' && paver.hop < .3) drawArrow(truck.x + 12, g.ry - 14 - bob); else if (!paver.go && paver.hop > 0) drawArrow(g.lever.x + g.lever.w / 2 - 3, g.lever.y - 16 - bob); }
    }
    if (P === 'dump') {
      const tx = g.vx, ty = Math.round(truck.y);                        // Lkw von oben kommend, Heck unten: gedreht gezeichnet als einfache Form
      R('rgba(0,0,0,.2)', tx + 2, ty - 12, 28, 32); R('#2b2f34', tx + 2, ty - 6, 30, 3); R('#2b2f34', tx + 2, ty + 10, 30, 3);
      R('#c0392b', tx + 7, ty - 18, 18, 9); R('#9fe3ff', tx + 9, ty - 17, 14, 2);
      const bl = Math.round(20 - truck.tip * 6); R('#7f8388', tx + 6, ty - 9 + (20 - bl), 20, bl); R(truck.tip > 0 ? '#c8ccd0' : '#a2a8ae', tx + 7, ty - 8 + (20 - bl), 18, bl - 2);
      if (truck.load) R('#1f2226', tx + 10, ty - 4, 12, 10);
      if (truck.st === 'wait' && blink) { R('#ffd23f', tx + 5, ty - 19, 22, 1); R('#ffd23f', tx + 5, ty + 12, 22, 1); }
      if (idle > 4 && truck.st === 'wait') drawArrow(tx + 12, ty - 32 - bob);
    }
    if (P === 'roll') { drawRoller(R, Math.round(roller.x), Math.round(roller.y)); if (idle > 4) { const c = rough.find(q => !q.ok); if (c) drawArrow(c.x - 3, c.y - 22 - bob); } }
    if (P === 'line') {
      const cx = Math.round(cart.x), cy = g.ry + g.rh / 2;
      R('#2b2f34', cx - 2, cy - 7, 3, 2); R('#2b2f34', cx - 2, cy + 5, 3, 2); R('#e6e9ec', cx - 10, cy - 5, 10, 10); R('#f2b705', cx - 9, cy - 4, 8, 8); R('#ffffff', cx - 7, cy - 2, 4, 4);
      if (idle > 4) drawArrow(cx + 8, cy - 22 - bob);
    }
    if (P === 'lamps') {
      for (const s of sockets) { R('#7f8388', s.x - 3, s.y - 2, 7, 3); if (!s.lamp && blink && drag) R('#ffd23f', s.x - 3, s.y - 3, 7, 1); if (s.lamp) drawLamp(s.x, s.y, lit > sockets.indexOf(s)); }
      for (const l of lamps) if (!l.used && !(drag && drag.o === l)) { R('#3a3f46', l.x + 2, l.y + 4, 2, 18); R('#3a3f46', l.x + 2, l.y + 3, 6, 2); R('#c8ccd0', l.x + 5, l.y + 4, 4, 3); }
      if (drag && drag.kind === 'lamp') drawLamp(Math.round(drag.x), Math.round(drag.y) + 10, false);
      // Abend + Schaltkasten
      if (dusk > 0) R('rgba(10,15,45,' + dusk + ')', 0, 0, W, H);
      if (lit >= 0) for (let i = 0; i < Math.min(4, lit); i++) { const s = sockets[i]; R('rgba(255,240,150,.25)', s.x - 6, s.y - 18, 18, 22); drawLamp(s.x, s.y, true); }
      if (sockets.every(s => s.lamp)) { const b = g.box; R('#5d6267', b.x, b.y, b.w, b.h); R('#9aa0a6', b.x + 1, b.y + 1, b.w - 2, b.h - 2); R(lit >= 0 ? '#3fbf3f' : (blink ? '#ffd23f' : '#d83a3a'), b.x + 4, b.y + 3, 4, 4); R('#2b2f34', b.x + 5, b.y + 9, 2, 5);
        if (lit < 0 && dusk > .3 && idle > 3) drawArrow(b.x + 3, b.y - 14 - bob); }
      else if (idle > 5) { const l = lamps.find(q => !q.used); if (l) drawArrow(l.x + 2, l.y - 14 - bob); }
    }
    if (P === 'signs') {
      for (const q of posts) {
        R('#6b7075', q.x, q.y - 18, 2, 18); R('#5d6267', q.x - 2, q.y - 1, 6, 2);
        if (q.done) drawSign(q.s, q.x - 7, q.y - 32);
        else { const hint = fails >= 2 && drag && drag.o.s === q.s && blink; drawOutline(q.s, q.x - 7, q.y - 32, hint ? '#3fbf3f' : 'rgba(255,255,255,.8)'); }
      }
      for (const s of signs) if (!s.used && !(drag && drag.o === s)) drawSign(s.s, s.x, s.y);
      if (drag && drag.kind === 'sign') drawSign(drag.o.s, Math.round(drag.x) - 8, Math.round(drag.y) - 8);
      if (idle > 5 && !drag) { const s = signs.find(q => !q.used); if (s) drawArrow(s.x + 5, s.y - 14 - bob); }
    }
    if (P === 'zebra' && idle > 4) { const s = stripes.find(q => !q.ok); if (s) drawArrow(s.x, s.y - 14 - bob); }
    if (P === 'ampel' || (CROSS() && p > 3)) {
      const h0 = holes ? holes[0] : null, px = g.vx + g.rh + 6, py = g.ry - 30;
      R('#3a3f46', px, py + 22, 2, g.ry - 2 - py - 22); R('#5d6267', px - 2, g.ry - 3, 6, 2); R('#2b2f34', px - 4, py, 9, 23);
      const on = ampelCol();
      for (const h of (holes || [])) {
        const col = { r: '#d83a3a', y: '#f2b705', g: '#3fbf3f' }[h.c], dim = { r: '#5a2020', y: '#5a4a10', g: '#1f4a1f' }[h.c];
        if (h.fill) R(on ? (on === h.c ? col : dim) : col, h.x + 1, h.y, 5, 5);
        else { R('#111', h.x + 1, h.y, 5, 5); if (fails >= 2 && lastLight === h.c && blink) { R('#ffd23f', h.x, h.y - 1, 7, 1); R('#ffd23f', h.x, h.y + 5, 7, 1); } }
      }
      for (const l of (lights || [])) if (!l.used && !(drag && drag.o === l)) { const col = { r: '#d83a3a', y: '#f2b705', g: '#3fbf3f' }[l.c]; R('#2b2f34', l.x - 1, l.y - 1, 10, 10); R(col, l.x, l.y, 8, 8); R('rgba(255,255,255,.5)', l.x + 1, l.y + 1, 3, 2); }
      if (drag && drag.kind === 'light') { const col = { r: '#d83a3a', y: '#f2b705', g: '#3fbf3f' }[drag.o.c]; R(col, Math.round(drag.x) - 4, Math.round(drag.y) - 4, 8, 8); }
      if (car) drawCar(Math.round(car.x), g.ry + g.rh / 2 + 2);
      if (P === 'ampel' && idle > 5 && !drag && ampelT < 0) { const l = lights.find(q => !q.used); if (l) drawArrow(l.x + 1, l.y - 14 - bob); }
    }
  }
  function resize() { if (!g) return; const keep = { paverX: paver && paver.x, hop: paver && paver.hop }; build(); if (keep.paverX && PHASES[key][p] === 'pave') { paver.x = Math.max(g.rx0 + 24, Math.min(keep.paverX, g.rx1)); paver.hop = keep.hop; } }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ key, p, phase: PHASES[key][p], g, paver, truck, rough: rough && rough.filter(c => !c.ok).length, cart, sockets, posts, signs, stripes, holes, lights, lamps, lit, anim: !!anim, ampelT }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Strasse);
