/* =====================================================================
   MINISPIEL: SILO BAUEN (Güterbahnhof, Ausbau; Michael 16.12.: „Dach zuerst, dann von oben nach unten bauen“, wie echte Stahlsilos)
   Seitenansicht. Start über die Bau-Kachel SILO im Bahnhof-Menü (erst wenn alle Bahnhof-Spiele gespielt sind), zurück ins Menü.
   Bedienung (Michael 17.12.: nicht nur tippen): Kranhaken mit dem Finger ZIEHEN, Hebel ZIEHEN, Leiterstück am Ring ZIEHEN; nur die Klappe am Wagen wird angetippt.
   Teil 0 DACH: Der erste Ring steht auf dem Fundament. Die 3 Dachteile liegen auf Kanthölzern rechts. Haken zur Öse des Teils ziehen = einhaken
     (nur in der Reihenfolge groß → mittel → klein, sonst „Erst das große Teil!“), dann über das Silo ziehen und dort loslassen (grüner Umriss zeigt die Stelle).
     Der Haken fährt nicht durch Teile, das Silo oder den Boden. Loslassen woanders = das Teil hängt weiter am Haken.
   Teil 1 RINGE: Hebel an der Pumpe nach OBEN ziehen = Hubzylinder (hinter dem Silo) heben es an, ein Gabelstapler bringt einen Ring und setzt ihn aufs Fundament.
     Das Leiterstück am neuen Ring mit dem Finger zur grünen Stelle unter der Leiter schieben, dann Hebel nach UNTEN = absenken.
     Passt die Leiter nicht, setzt das Silo auf, „Halt! Die Leiter passt noch nicht“, geht wieder hoch, der Hebel springt zurück. 3 Ringe.
   Teil 2 FÜLLEN: Erst das Becherwerk (Förderturm) aus 3 Teilen mit dem Kran aufstellen: unteres Teil genau über der Grube einfädeln und hinunterlassen,
     dann Mitte, dann oben mit Kopf (Michael 17.12.: es stand vorher von Anfang an im Weg). Dann das Rohr wie die Dachteile vom Becherwerk zum Silo hängen. Dann kommt ein Zug (Lok + 3 volle Getreidewagen) und hält mit dem ersten Wagen über der Grube.
     Klappe antippen = Getreide fällt in die Grube, das Becherwerk fördert es NACH OBEN und durch das Rohr ins Silo; der Wagen ist danach leer (kein Getreide, Klappe offen),
     der Zug rückt um einen Wagen vor. Alle leer = Zug fährt weg, Silo voll, 3 Sterne.
   Regeln in logik.js (node pruefen.js). Zwischenstand save.station.ext.sl (Hof.setStationExt), fertig = save.station.ext.silo 1.
   ===================================================================== */
window.HOF_URL = '../../index.html';
if (ORT !== 'bahnhof') location.replace(location.pathname + '?ort=bahnhof');
const goBack = () => goHof('bahnhof');
// Getreidezug vom Bauernhof entladen (#179, ?zug=1): Silo steht schon, Becherwerk einschalten, 3 Wagen der neuen Sorte entladen, 1 Stern (Hof.finishGrainTrain)
const ZUG = /[?&]zug=1/.test(location.search);
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', goBack));
Object.assign(WORDS, { gsilo: ['SILO', 'Silo'] });
const SW = 184, SH = 132, RH = 10, RW = 30, LIFTH = RH + 3;   // angehoben wird etwas mehr als ein Ring, damit der neue Ring darunter passt

function geo() {
  const ox = Math.round((W - SW) / 2), oy = Math.max(18, Math.round((H - SH) / 2)), gy = oy + 86, cx = ox + 50;
  const base = gy - 3, elev = cx + 26, topFinal = base - SiloLogik.RINGS * RH;
  return { ox, oy, gy, cx, base, elev, elevTop: topFinal - 26, jib: oy + 4, mast: ox + SW - 8, rail: gy + 30, ground0: elev + 18,
    pump: { x: ox + 3, y: gy + 2, w: 16, h: 8 }, piv: { x: ox + 11, y: gy + 2 },
    box: { x: elev + 9, y: gy - 9, w: 7, h: 9 } };   // Schaltkasten des Becherwerks (Michael 17.12.)
}
function fit(cap = 6) {
  const iw = innerWidth, ih = innerHeight, a = iw / ih, wmin = SW + 6, hmin = SH + 20;
  let w, h; if (a >= wmin / hmin) { h = hmin; w = h * a; } else { w = wmin; h = w / a; }
  if (Math.min(iw / w, ih / h) > cap) { w = iw / cap; h = ih / cap; }
  W = Math.ceil(w); H = Math.ceil(h); gc = Math.ceil(W / G); gr = Math.ceil(H / G);
  cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
}
function paintBg(g) {
  const B = (c, x, y, w, h) => { bctx.fillStyle = c; bctx.fillRect(x, y, w, h); };
  B('#8fd3ff', 0, 0, W, g.gy); B('#b5e3ff', 0, 0, W, Math.round(g.gy * .4));
  for (const [cx, cy] of [[g.ox + 4, g.oy + 20], [g.ox + 96, g.oy + 32]]) { B('#ffffff', cx, cy, 16, 4); B('#ffffff', cx + 4, cy - 3, 8, 3); }
  B('#b4936d', 0, g.gy, W, H - g.gy); for (let i = 0; i < W; i += 5) B(i % 10 ? '#9a7a56' : '#c8a882', i, g.gy + 2 + (i % 3), 2, 1);
  // Grube unter dem Gleis (Becherwerk steht unten drin), dann das Gleis mit Gitterrost darüber
  B('#3e2a18', g.elev - 5, g.rail + 1, 16, 9); B('#2a1c10', g.elev - 4, g.rail + 7, 14, 3);
  B('#6a655e', 0, g.rail - 1, W, 4); for (let i = 1; i < W; i += 5) B('#6b4423', i, g.rail, 3, 2); B('#3d444b', 0, g.rail - 2, W, 1);
  for (let i = g.elev - 4; i < g.elev + 10; i += 2) B('#9aa0a6', i, g.rail - 1, 1, 3);
  // Fundament
  B('#7d838a', g.cx - 21, g.base, 42, 3); B('#a8adb2', g.cx - 21, g.base, 42, 1);
  // Turmdrehkran rechts: Mast + Ausleger (Katze, Seil und Haken im Spiel)
  for (let y = g.jib; y < g.gy; y++) { B('#d4a017', g.mast, y, 1, 1); B('#d4a017', g.mast + 4, y, 1, 1); if ((y - g.jib) % 6 === 0) B('#d4a017', g.mast, y, 5, 1); else if ((y - g.jib) % 6 === 3) B('#b08510', g.mast + 2, y, 1, 1); }
  B('#7d838a', g.mast - 3, g.gy - 2, 11, 3);
  B('#d4a017', g.ox + 8, g.jib, g.mast - g.ox - 2, 2); B('#b08510', g.ox + 8, g.jib + 2, g.mast - g.ox - 2, 1);
  B('#3a3f46', g.mast - 2, g.jib - 4, 9, 4); B('#9fe3ff', g.mast, g.jib - 3, 3, 2); B('#7d838a', g.mast + 6, g.jib - 2, 6, 4);
  // Pumpe (vorne links), Schlauch zu den Hubzylindern
  const p = g.pump; B('rgba(0,0,0,.25)', p.x + 1, p.y + 1, p.w, p.h); B('#2a6fdb', p.x, p.y, p.w, p.h); B('#173f80', p.x, p.y, p.w, 1); B('#9fe3ff', p.x + 10, p.y + 3, 4, 2);
  B('#222', p.x + p.w, p.y + 4, g.cx - 11 - p.x - p.w, 1); B('#222', g.cx - 11, g.gy - 1, 1, p.y + 5 - g.gy + 1);
}

const Silo = (() => {
  const L = SiloLogik, POSX = [-12, -6, 0, 6, 12], LADX = POSX[L.TARGET];
  const PIECES = [{ w: 34, h: 3, dy: 3 }, { w: 30, h: 7, dy: 10 }, { w: 10, h: 5, dy: 15 }];   // dy = Oberkante über der Oberkante des obersten Rings
  const PIPE = { w: 22, h: 3 };
  const SEGS = ['s0', 's1', 's2'], isSeg = c => typeof c === 'string' && c[0] === 's', segI = c => +c[1];
  const WL = 26, GAP = 2, LOK = 24;
  let g, st, paused = false, idle = 0, winTimer = null, anim = null, msgT = 0;
  let lift = 0, jack = null, lv = 0, lvE = 0, drag = null, hook = { x: 0, y: 0 }, carry = null, fill = 0, grains = [], wob = { k: -1, t: 0 };
  let fork = null, ringIn = 0, train = null, flow = 0, order = [0, 1, 2];
  const persist = () => ZUG ? Hof.setGrainTrain(L.save(st)) : Hof.setStationExt('sl', L.save(st));
  let GC = ['#e8b830', '#f2c94c'];                                          // Körnerfarbe (dunkel, hell); im Zug-Betrieb die Sorte des Auftrags
  const busy = () => !!anim;
  const ani = (dur, step, then) => { anim = { t: 0, dur, step, then }; };
  const once = (txt, t = 2) => { if (msgT <= 0) { say(txt); msgT = t; } };
  const botY = () => Math.round(g.base - lift * LIFTH);
  const SIT = RH / LIFTH;                                                     // so weit angehoben steht das Silo genau auf dem neuen Ring
  const topY = () => botY() - st.n * RH;
  const ringX = () => g.cx - RW / 2;
  const hud = () => {
    $('scount').textContent = st.p === 0 ? st.r + '/3' : st.p === 1 ? (st.n - 1) + '/3' : st.e < L.ELEV ? st.e + '/3' : st.w + '/3';
    $('spill').querySelector('.word').textContent = st.p === 0 ? 'DACH' : st.p === 1 ? 'RINGE' : 'SILO';
  };
  // ---------- Teile am Boden (auf Kanthölzern, feste Plätze) ----------
  const segH = () => Math.ceil((g.rail + 9 - g.elevTop) / SiloLogik.ELEV);
  const stackTop = () => g.rail + 9 - st.e * segH();                              // Oberkante des Becherwerks (e = 0: Grubenboden)
  const segTop = k => k === SiloLogik.ELEV - 1 ? g.elevTop : g.rail + 9 - (k + 1) * segH();
  function phase2All() { return [...SEGS.map(k => ({ k, w: 6, h: segH() })), { k: 'pipe', ...PIPE }]; }   // feste Reihenfolge: unteres Teil am nächsten am Becherwerk
  function slots() {
    const all = st.p === 0 ? order.map(k => ({ k, ...PIECES[k] })) : phase2All();
    let x = g.ground0; return all.map(it => { const o = { ...it, x }; x += it.w + 2; return o; });
  }
  function items() {
    const all = st.p === 0 ? order.map(k => ({ k, ...PIECES[k] })) : phase2All();
    const pos = {}; for (const sl of slots()) pos[sl.k] = sl.x;
    const list = st.p === 0 ? all.filter(it => it.k >= st.r && carry !== it.k)
      : st.p === 2 ? all.filter(it => carry !== it.k && (it.k === 'pipe' ? !st.pipe : segI(it.k) >= st.e)) : [];
    return list.map(it => ({ ...it, x: pos[it.k], top: g.gy - 2 - it.h, eye: pos[it.k] + Math.floor(it.w / 2) }));
  }
  const loadGeo = c => c === 'pipe' ? PIPE : isSeg(c) ? { w: 6, h: segH() } : PIECES[c];
  const pipeA = () => ({ x: g.elev + 3, y: g.elevTop + 1 });
  const pipeB = () => ({ x: g.cx + 5, y: topY() - 12 });
  // Zielstelle des Hakens für die aktuelle Last
  function target() {
    if (carry === 'pipe') { const a = pipeA(), b = pipeB(); return { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) - 5 }; }
    if (isSeg(carry)) return { x: g.elev + 3, y: segTop(segI(carry)) - 3 };
    if (typeof carry === 'number') return { x: g.cx, y: topY() - PIECES[carry].dy - 3 };
    return null;
  }
  // tiefste Hakenstellung bei x (Haken und Last fahren nicht durch Boden, Teile, Becherwerk oder das Silo)
  function maxHookY(x) {
    let m = g.gy - 6;
    if (carry == null) {
      for (const it of items()) if (Math.abs(x - it.eye) <= it.w / 2 + 1) m = Math.min(m, it.top - 3);
      if (Math.abs(x - g.cx) <= 18) m = Math.min(m, topY() - 18);
      if (st.e > 0 && x >= g.elev - 2 && x <= g.elev + 8) m = Math.min(m, stackTop() - 6);
      if (st.p >= 2 && x >= g.box.x - 2 && x <= g.box.x + g.box.w + 2) m = Math.min(m, g.box.y - 13);
      return m;
    }
    const lg = loadGeo(carry), half = lg.w / 2 + 1;
    let surf = g.gy - 2;
    if (isSeg(carry) && Math.abs(x - g.elev - 3) <= 1) surf = stackTop();      // genau über der Grube: das Teil darf hinunter
    for (const it of items()) if (Math.abs(x - it.eye) < half + it.w / 2) surf = Math.min(surf, it.top);
    if (st.p >= 2 && x + half > g.box.x - 1 && x - half < g.box.x + g.box.w + 1) surf = Math.min(surf, g.box.y - 10);   // Schaltkasten mit Hebel
    if (Math.abs(x - g.cx) < 17 + half) surf = Math.min(surf, carry === 'pipe' || isSeg(carry) ? topY() - 15 : topY() - PIECES[carry].dy + PIECES[carry].h);
    if (carry !== 'pipe' && !(isSeg(carry) && Math.abs(x - g.elev - 3) <= 1) && st.e > 0 && x + half > g.elev - 1 && x - half < g.elev + 7) surf = Math.min(surf, stackTop());
    return Math.min(m, surf - lg.h - 3);
  }
  // ---------- Ablauf ----------
  function startPhase() {
    idle = 0; hud();
    if (st.p === 0) say(st.r === 0 ? 'Zuerst bauen wir das Dach! Zieh den Kranhaken zum größten Teil.' : 'Jetzt das nächste Teil!');
    else if (st.p === 1) {
      if (!st.up) { lift = 0; lv = 0; say('Zieh den Hebel nach oben! Dann hebt sich das Silo.'); }
      else { lift = 1; lv = 1; if (st.a < 0) bringRing(); else { ringIn = 1; say('Schieb die Leiter zur grünen Stelle!'); } }
    } else {
      if (st.e < L.ELEV) say(st.e ? 'Jetzt das nächste Teil vom Becherwerk!' : 'Jetzt bauen wir das Becherwerk. Das bringt das Getreide nach oben. Zieh den Kranhaken zum unteren Teil.');
      else if (!st.pipe) say('Jetzt das Rohr! Zieh den Kranhaken zum Rohr.');
      else if (!st.on) { lvE = 0; say(ZUG ? 'Der Getreidezug vom Bauernhof kommt! Schalte zuerst das Becherwerk ein. Zieh den Hebel nach oben.' : 'Jetzt das Becherwerk einschalten! Zieh den Hebel am Schaltkasten nach oben.'); }
      else { lvE = 1; bringTrain(); }
    }
  }
  function bringRing() {
    fork = { x: -60 }; ringIn = 0; sfx.honk();
    const stop = ringX() - 15;
    ani(1.8, k => { fork.x = -60 + (stop + 60) * (1 - (1 - k) * (1 - k)); }, () => {
      sfx.bonk(); ringIn = 1; st = L.bring(st, Math.floor(Math.random() * L.POS)).next; persist();
      ani(1.3, k => { fork.x = stop - k * (stop + 70); }, () => { fork = null; });
      say('Die Leiter passt nicht! Schieb sie zur grünen Stelle.'); idle = 0;
    });
  }
  // Zug: Lok links (fährt nach links), dahinter 3 Wagen
  const wagonX = i => train.x + LOK + GAP + i * (WL + GAP);
  const stopX = i => g.elev + 3 - Math.round(WL / 2) - LOK - GAP - i * (WL + GAP);
  function bringTrain() {
    if (st.w >= L.WAGONS) return;
    const to = stopX(st.w), from = st.w ? to : W + 10;
    train = { x: from, pour: -1, heap: 1 };
    if (from === to) { idle = 0; say('Mach die Klappe am Wagen auf!'); return; }
    sfx.honk();
    ani(2.4, k => { train.x = from + (to - from) * (1 - (1 - k) * (1 - k)); }, () => { idle = 0; say('Der Zug ist da! Mach die Klappe am Wagen über der Grube auf.'); });
  }
  function emptyWagon() {
    const r = L.empty(st); if (r.why) { sfx.beep(); say(L.WHY[r.why] || ''); return; }
    const i = st.w; st = r.next; persist(); hud(); sfx.pour();
    const f0 = fill, f1 = st.w / L.WAGONS;
    train.pour = i;
    ani(4, k => {
      train.heap = 1 - k; flow = k < .92 ? 1 : 0;
      fill = f0 + (f1 - f0) * Math.max(0, Math.min(1, (k - .35) / .6));
      if (k < .8 && Math.random() < .8) grains.push({ x: g.elev - 1 + Math.random() * 8, y: g.rail - 3, vy: 14 });
    }, () => {
      train.pour = -1; flow = 0; sfx.click();
      if (L.done(st)) {
        say('Das Silo ist voll!');
        const x0 = train.x; sfx.honk();
        ani(2.2, k => { train.x = x0 - k * k * (x0 + LOK + 3 * (WL + GAP) + 20); }, () => { train = null; setTimeout(finish, 600); });
        return;
      }
      say(st.w === 1 ? 'Der Wagen ist leer! Jetzt der nächste.' : 'Noch ein voller Wagen!');
      const x0 = train.x, x1 = stopX(st.w);
      ani(1.4, k => { train.x = x0 + (x1 - x0) * k; }, () => { idle = 0; });
    });
  }
  function finish() {
    clearTimeout(winTimer); setEngine(false, false);
    const n = ZUG ? 1 : BAU_STARS_STEP;
    if (ZUG) Hof.finishGrainTrain(n); else Hof.finishStationExt('silo', BAU_STARS_STEP, 'sl');
    hide('shud'); $('wingain').textContent = n;
    const row = $('gwin').querySelector('.stars'); row.innerHTML = '<i class="ico" data-ico="star"></i>'.repeat(n); applyIcons(row);
    show('gwin'); sfx.win(); st.p = 3;
    setTimeout(() => say('Das Silo ist fertig!'), 900);
    winTimer = setTimeout(goBack, 4500);
  }
  // ---------- Kran ----------
  function tryAttach() {
    if (carry != null) return;
    for (const it of items()) {
      if (Math.abs(hook.x - it.eye) > 4 || hook.y < it.top - 5) continue;
      if (it.k === 'pipe' && st.e < L.ELEV) { once(L.WHY.turm); return; }
      if (isSeg(it.k) || it.k !== 'pipe') {
        const r = isSeg(it.k) ? L.elev(st, segI(it.k)) : L.roof(st, it.k);
        if (r.why) { if (msgT <= 0) { st = r.next; persist(); sfx.beep(); wob = { k: it.k, t: .6 }; } once(L.WHY[r.why]); return; }
      }
      carry = it.k; sfx.click(); idle = 0;
      say(it.k === 'pipe' ? 'Eingehakt! Jetzt zieh das Rohr zwischen Becherwerk und Silo.' : isSeg(it.k) ? (it.k === 's0' ? 'Eingehakt! Zieh es genau über die Grube und lass es hinunter.' : 'Eingehakt! Jetzt oben auf das Becherwerk.') : 'Eingehakt! Jetzt zieh es auf das Silo.');
      return;
    }
  }
  function tryDrop() {
    const t = target(); if (!t) return;
    if (Math.abs(hook.x - t.x) <= 6 && Math.abs(hook.y - t.y) <= 6) {
      const c = carry; carry = null; hook = { x: t.x, y: t.y }; sfx.bonk();
      if (isSeg(c)) { st = L.elev(st, segI(c)).next; persist(); hud(); ani(.5, k => { hook.y = t.y - k * 12; }, () => { if (st.e >= L.ELEV) { say('Das Becherwerk steht!'); setTimeout(startPhase, 1500); } else startPhase(); }); return; }
      if (c === 'pipe') { st = L.pipe(st).next; persist(); ani(.5, k => { hook.y = t.y - k * 12; }, () => { say('Das Rohr hängt!'); setTimeout(startPhase, 1200); }); return; }
      st = L.roof(st, c).next; persist(); hud();
      ani(.5, k => { hook.y = t.y - k * 12; }, () => { if (st.p === 1) { say('Das Dach ist fertig!'); setTimeout(startPhase, 1600); } else startPhase(); });
      return;
    }
    once(Math.abs(hook.x - t.x) > 6 ? (carry === 'pipe' ? 'Zieh das Rohr zwischen Becherwerk und Silo!' : isSeg(carry) ? 'Zieh es genau über die Grube!' : 'Zieh es über das Silo!') : 'Weiter runter!');
  }
  // ---------- Hebel ----------
  function leverMoved() {
    if (st.p !== 1 || busy()) return;
    if (!st.up && lv >= .95) {
      st = L.lift(st).next; persist(); sfx.click(); sfx.pour(); drag = null; lv = 1;
      ani(1.4, k => { lift = k; }, bringRing); return;
    }
    if (st.up && lv <= .05) {
      drag = null;
      if (st.a < 0 || !ringIn) { lv = 1; sfx.beep(); return; }
      const r = L.lower(st); sfx.click(); lv = 0;
      if (r.why) {
        st = r.next; persist();
        ani(.5, k => { lift = 1 - k * (1 - SIT); }, () => { sfx.bonk(); say('Halt! Die Leiter passt noch nicht. Schieb sie zur grünen Stelle.'); ani(.6, k => { lift = SIT + k * (1 - SIT); lv = k; }, () => { lv = 1; idle = 0; }); });
        return;
      }
      // Silo setzt sich auf den neuen Ring (nur das kleine Stück Luft), danach fahren die Hubzylinder leer zurück
      ani(.5, k => { lift = 1 - k * (1 - SIT); }, () => {
        sfx.bonk(); st = r.next; persist(); ringIn = 0; lift = 0; hud(); jack = RH;
        ani(.8, k => { jack = RH * (1 - k); }, () => { jack = null; });
        if (st.p === 2) { say('Alle Ringe sind drin!'); setTimeout(startPhase, 1700); }
        else { say(st.n === 2 ? 'Super! Noch zwei Ringe.' : 'Super! Noch ein Ring.'); setTimeout(() => { idle = 0; say('Zieh den Hebel wieder nach oben!'); }, 1700); }
      });
    }
  }
  // ---------- Eingabe ----------
  const inR = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const ringR = () => ({ x: ringX() - 4, y: g.base - RH - 4, w: RW + 8, h: RH + 6 });
  const wagonR = () => train && !busy() && st.w < L.WAGONS && train.pour < 0 ? { x: wagonX(st.w) - 2, y: g.rail - 17, w: WL + 4, h: 18 } : null;
  const craneOn = () => st.p === 0 || (st.p === 2 && !st.pipe);
  function onPointer(type, x, y) {
    if (!g || paused || st.p > 2) return true;
    if (type === 'down') {
      idle = 0;
      if (busy()) return true;
      const lg = carry != null ? loadGeo(carry) : null;
      if (craneOn() && ((Math.abs(x - hook.x) <= 9 && Math.abs(y - hook.y) <= 9) || (lg && Math.abs(x - hook.x) <= lg.w / 2 + 3 && y > hook.y && y < hook.y + 6 + lg.h))) {
        drag = { kind: 'hook', fx: x, fy: y, dx: hook.x - x, dy: hook.y - y }; return true;
      }
      if (st.p === 1) {
        const p = g.pump; if (x > p.x - 4 && x < p.x + p.w + 4 && y > g.piv.y - 14 && y < p.y + p.h + 2) { drag = { kind: 'lever', y0: y, lv0: lv }; return true; }
        if (st.a >= 0 && ringIn && inR(x, y, ringR())) { drag = { kind: 'ring' }; moveRing(x); return true; }
      }
      const bx = g.box; if (st.p === 2 && st.e >= L.ELEV && x > bx.x - 4 && x < bx.x + bx.w + 4 && y > bx.y - 14 && y < bx.y + bx.h + 2) { drag = { kind: 'switch', y0: y, v0: lvE }; return true; }
      const wr = wagonR(); if (st.p === 2 && st.pipe && wr && inR(x, y, wr)) { emptyWagon(); return true; }
      // Antippen ohne Ziehen: sagen, was zu tun ist
      if (craneOn()) once(carry != null ? 'Zieh den Kranhaken mit dem Finger!' : 'Leg den Finger auf den Kranhaken und zieh ihn zum Teil!');
      else if (st.p === 1 && !st.up) once('Zieh den Hebel nach oben!');
      else if (st.p === 1 && st.a >= 0 && st.a !== L.TARGET) once('Schieb die Leiter am Ring zur grünen Stelle!');
      return true;
    }
    if (type === 'move' && drag) {
      if (drag.kind === 'hook') { drag.fx = x; drag.fy = y; }
      else if (drag.kind === 'lever') { lv = clamp(drag.lv0 - (y - drag.y0) / 10, 0, 1); leverMoved(); }
      else if (drag.kind === 'switch') { if (!st.on) { lvE = clamp(drag.v0 - (y - drag.y0) / 10, 0, 1); switchMoved(); } }
      else if (drag.kind === 'ring' && !busy()) moveRing(x);
      return true;
    }
    if (type === 'up' && drag) {
      const d = drag; drag = null;
      if (d.kind === 'hook') { if (carry != null) tryDrop(); }
      else if (d.kind === 'switch') { if (!st.on) { lvE = 0; once(st.pipe ? 'Zieh den Hebel am Schaltkasten ganz nach oben!' : L.WHY.rohr); } }
      else if (d.kind === 'lever') { if (!busy()) { lv = st.up ? 1 : 0; once(st.up ? (st.a === L.TARGET ? 'Zieh den Hebel ganz nach unten!' : 'Erst die Leiter zur grünen Stelle!') : 'Zieh den Hebel ganz nach oben!'); } }
      else if (d.kind === 'ring' && st.a === L.TARGET) { sfx.plink(); say('Passt! Jetzt den Hebel nach unten ziehen.'); }
    }
    return true;
  }
  function switchMoved() {
    if (lvE < .95 || st.on) return;
    const r = L.switchOn(st); drag = null;
    if (r.why) { lvE = 0; sfx.beep(); once(L.WHY[r.why] || ''); return; }
    st = r.next; persist(); lvE = 1; sfx.click(); say('Das Becherwerk läuft!'); idle = 0;
    setTimeout(bringTrain, 1300);
  }
  function moveRing(x) {
    const a = clamp(Math.round((x - g.cx - POSX[0]) / 6), 0, L.POS - 1);
    if (a !== st.a) { st = L.turnTo(st, a).next; persist(); sfx.click(); }
  }
  // ---------- Hauptschleife ----------
  function enter() {
    Hof.load();
    if ((Hof.station().step | 0) < 5) { goBack(); return; }
    if (ZUG) {
      const gr = Hof.grain(); if (!gr || gr.ph !== 'bereit') { location.replace('../container/index.html?ort=bahnhof'); return; }
      const c = (CROPS[gr.crop] || CROPS.wheat).grain; GC = [c[0], c[1]];
      st = L.restore(gr.z) || L.restore({ p: 2, r: L.ROOF, n: L.RINGS, up: 0, a: -1, e: L.ELEV, pipe: 1, on: 0, w: 0, fails: 0 }); lvE = st.on;
    } else {
    if (stationExt().silo) { location.replace('../container/index.html?ort=bahnhof'); return; }
    st = L.restore(Hof.station().ext && Hof.station().ext.sl) || L.start(); lvE = st.on;
    }
    for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order[0] === 0) order.push(order.shift());                                 // das große Teil liegt nie vorne
    build(); fill = st.p === 2 ? st.w / L.WAGONS : 0;
    show('shud'); startPhase();
  }
  function build() { fit(); layout(false); g = geo(); paintBg(g); hook = { x: g.cx + 40, y: g.jib + 14 }; }
  $('pausebtn').addEventListener('click', () => { if (st && st.p > 2) return; paused = true; drag = null; show('gpause'); });
  $('gresume').addEventListener('click', () => { hide('gpause'); paused = false; });
  function update(dt) {
    if (paused || !g) return;
    idle += dt; msgT -= dt; wob.t = Math.max(0, wob.t - dt);
    if (anim) { anim.t += dt; const k = Math.min(1, anim.t / anim.dur); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.then && a.then(); } }
    if (drag && drag.kind === 'hook' && !busy()) {                                  // Haken folgt dem Finger mit Krangeschwindigkeit
      const half = carry != null ? loadGeo(carry).w / 2 : 0, sp = 130 * dt;
      const tx = clamp(drag.fx + drag.dx, g.ox + 10 + half, g.mast - 4 - half);
      hook.x += clamp(tx - hook.x, -sp, sp);
      if (isSeg(carry) && Math.abs(hook.x - g.elev - 3) <= 3 && Math.abs(tx - g.elev - 3) <= 6) hook.x = g.elev + 3;   // in der Grube geführt
      const ty = clamp(drag.fy + drag.dy, g.jib + 8, maxHookY(hook.x));
      hook.y += clamp(ty - hook.y, -sp, sp);
      idle = 0; tryAttach();
    }
    if (!busy() && craneOn()) hook.y = Math.max(g.jib + 8, Math.min(hook.y, maxHookY(hook.x)));
    grains = grains.filter(p => { p.y += p.vy * dt * 3; return p.y < g.rail + 8; });
  }
  // ---------- Zeichnen ----------
  function drawRing(x, y, a, o = {}) {                                           // Ring von der Seite, a = Stelle des Leiterstücks (oder null)
    R('#7d838a', x, y, RW, RH); R('#c9ced3', x + 1, y + 1, RW - 2, RH - 2); R('#e6e9ec', x + 3, y + 1, 5, RH - 2); R('#a8adb2', x + RW - 6, y + 1, 4, RH - 2);
    for (let i = x + 1; i < x + RW - 1; i += 3) R('#b0b6bc', i, y + 3, 1, 1), R('#b0b6bc', i, y + 7, 1, 1);
    R('#5c6166', x - 1, y + RH - 1, RW + 2, 1);                                  // Flansch unten
    if (o.target) { const tx = g.cx + LADX - 2; for (let j = y; j < y + RH; j += 2) { R('#3fbf3f', tx, j, 1, 1); R('#3fbf3f', tx + 4, j, 1, 1); } }
    if (a != null) { const lx = g.cx + POSX[a] - 2; R('#5a3b1c', lx, y, 1, RH); R('#5a3b1c', lx + 4, y, 1, RH); for (let j = y + 1; j < y + RH; j += 3) R('#8a5a2b', lx, j, 5, 1); }
  }
  function drawLadder(x, y1, y2) { R('#5a3b1c', x, y1, 1, y2 - y1); R('#5a3b1c', x + 4, y1, 1, y2 - y1); for (let j = y1 + 1; j < y2; j += 3) R('#8a5a2b', x, j, 5, 1); }
  function drawPiece(k, x, top, col) {                                             // (x, top) = links oben
    if (k === 0) { R(col || '#5c6166', x, top, 34, 3); if (!col) R('#a8adb2', x + 1, top, 32, 1); }
    else if (k === 1) { for (let i = 0; i < 7; i++) { const w = 30 - Math.round(i * 20 / 6); R(col || (i === 0 ? '#7d838a' : i > 4 ? '#9aa0a6' : '#b8bdc2'), x + Math.round((30 - w) / 2), top + 6 - i, w, 1); } }
    else { R(col || '#3a3f46', x + 3, top, 4, 2); R(col || '#5c6166', x, top + 2, 10, 3); if (!col) R('#9aa0a6', x + 1, top + 2, 8, 1); }
  }
  function drawSeg(k, x, top) {                                                  // Becherwerk-Teil (stehend), oberes mit Kopf
    const h = k === L.ELEV - 1 ? g.rail + 9 - 2 * segH() - g.elevTop : segH();
    R('#7d838a', x, top, 6, h); R('#a8adb2', x + 1, top, 4, h); R('#5c6166', x, top + h - 1, 6, 1);
    for (let j = top + 3; j < top + h - 1; j += 4) R('#5c6166', x + 2, j, 2, 1);
    if (k === L.ELEV - 1) R('#5c6166', x - 1, top - 3, 8, 4);
  }
  function drawSegLoose(k, x, top) { const h = segH(); R('#7d838a', x, top, 6, h); R('#a8adb2', x + 1, top, 4, h); for (let j = top + 3; j < top + h - 1; j += 4) R('#5c6166', x + 2, j, 2, 1); if (k === L.ELEV - 1) R('#5c6166', x - 1, top, 8, 3); }
  function drawPipeFlat(x, top, col) { R(col || '#5c6166', x, top, PIPE.w, PIPE.h); if (!col) R('#9aa0a6', x, top, PIPE.w, 1); }
  function drawEye(x, top) { R('#3a3f46', x - 1, top - 2, 3, 1); R('#3a3f46', x - 1, top - 1, 1, 1); R('#3a3f46', x + 1, top - 1, 1, 1); }
  function drawJacks() {                                                            // hinter dem Silo; die Kappe trägt den Flansch des untersten Rings
    const lh = jack != null ? Math.round(jack) : Math.round(lift * LIFTH);
    for (const jx of [g.cx - 12, g.cx + 9]) { R('#3a3f46', jx, g.base - 8, 3, 8); if (lh) R('#d4a017', jx + 1, g.base - 8 - lh, 1, lh); R('#5c6166', jx - 1, g.base - 9 - lh, 5, 1); }
  }
  function drawFork(f) {                                                            // Gabelstapler fährt am Boden, Gabel trägt den Ring auf Fundament-Höhe
    const x = Math.round(f.x), y = g.gy;
    R('#e07a2e', x, y - 11, 12, 8); R('#a0521f', x, y - 4, 12, 2); R('#9fe3ff', x + 6, y - 10, 4, 4);
    R('#3a3f46', x + 2, y - 17, 9, 1); R('#3a3f46', x + 2, y - 17, 1, 6); R('#3a3f46', x + 10, y - 17, 1, 6);
    R('#1a1a1a', x + 1, y - 3, 4, 3); R('#1a1a1a', x + 8, y - 3, 4, 3);
    R('#5c6166', x + 12, y - 22, 2, 22); R('#3a3f46', x + 14, g.base - 1, RW + 1, 1);      // Mast + Gabel
    if (!ringIn) drawRing(x + 15, g.base - RH - 1, 0);
  }
  function drawLoco(x, y) {
    R('#c0392b', x, y - 10, LOK, 8); R('#922b21', x, y - 2, LOK, 2); R('#c0392b', x + 14, y - 16, 9, 6); R('#9fe3ff', x + 16, y - 14, 5, 3); R('#3a3f46', x + 3, y - 13, 3, 3);
    for (const wx of [x + 3, x + 10, x + 17]) { R('#1a1a1a', wx, y, 4, 3); R('#888', wx + 1, y + 1, 1, 1); }
  }
  function drawWagon(x, y, empty, heap, open) {
    R('#1a1a1a', x + 3, y, 4, 3); R('#1a1a1a', x + 19, y, 4, 3); R('#3a3f46', x - 2, y - 4, 2, 1);
    R('#7a5408', x, y - 10, WL, 8); R(empty ? '#b08a3a' : '#e0a91c', x + 1, y - 9, WL - 2, 6);
    for (let i = x + 4; i < x + WL - 2; i += 5) R(empty ? '#8a6a28' : '#a07010', i, y - 9, 1, 6);
    if (heap <= 0) R('#3a2a10', x + 1, y - 10, WL - 2, 1);                         // leer: dunkle Öffnung oben
    const hh = Math.ceil(3 * heap); for (let i = 0; i < hh; i++) R(i ? GC[1] : GC[0], x + 2 + i * 2, y - 11 - i, WL - 4 - i * 4, 1);
    if (open) { R('#3a3f46', x + 10, y - 2, 1, 3); R('#3a3f46', x + 15, y - 2, 1, 3); } else R('#d83a3a', x + 10, y - 2, 6, 2);
  }
  function draw(time) {
    if (!g) return;
    ctx.drawImage(bg, 0, 0);
    const blink = Math.abs(Math.sin(time / 260)) > .5, by = botY(), ty = topY();
    // Becherwerk (steht von Anfang an; Eimer laufen beim Fördern nach OBEN)
    const ex = g.elev, bot = g.rail + 9;
    for (let k = 0; k < st.e; k++) drawSeg(k, ex, segTop(k));
    if (st.e >= L.ELEV) {
      const len = bot - g.elevTop - 4, off = st.on ? Math.floor(time / (flow ? 70 : 140)) : 0;
      for (let j = 0; j < len; j += 4) { const yy = bot - 2 - ((j + off) % len); R(flow ? GC[1] : '#5c6166', ex + 2, yy, 2, 1); }
    }
    drawJacks();
    for (let i = 0; i < st.n; i++) drawRing(ringX(), by - (i + 1) * RH, L.TARGET);
    if (st.r > 0 || st.p > 0) drawPiece(0, g.cx - 17, ty - 3);
    if (st.r > 1 || st.p > 0) drawPiece(1, g.cx - 15, ty - 10);
    if (st.r > 2 || st.p > 0) drawPiece(2, g.cx - 5, ty - 15);
    drawLadder(g.cx + LADX - 2, ty, by);
    if (st.p >= 2) {                                                                     // Füllstand im Sichtfenster + Marken
      const wx = g.cx - 11, h = st.n * RH - 2; R('#3a3f46', wx, ty + 1, 3, h); const fh = Math.round(h * fill); if (fh > 0) R(GC[1], wx + 1, ty + 1 + h - fh, 1, fh);
      for (let m = 1; m <= L.WAGONS; m++) R('#d83a3a', wx - 2, ty + 1 + h - Math.round(h * m / L.WAGONS), 2, 1);
    }
    if (st.p === 1 && ringIn) drawRing(ringX(), g.base - RH, st.a >= 0 ? st.a : null, { target: st.a >= 0 && st.a !== L.TARGET && blink });
    if (fork) drawFork(fork);
    // Rohr (eingehängt) mit Körnern auf dem Weg ins Silo
    if (st.pipe) { const a = pipeA(), b = pipeB(); pixLine(R, a.x, a.y, b.x, b.y, 2, '#5c6166'); if (flow) { const tt = (time / 300) % 1; for (let q = 0; q < 3; q++) { const u = (tt + q / 3) % 1; R(GC[1], Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u), 1, 1); } } }
    // Kanthölzer (bleiben liegen, auch wenn das Teil weg ist) und Teile darauf
    if (st.p === 0 || (st.p === 2 && !st.pipe)) for (const sl of slots()) { if (sl.w < 12) R('#6b4423', sl.x - 1, g.gy - 2, sl.w + 2, 2); else { R('#6b4423', sl.x + 2, g.gy - 2, 4, 2); R('#6b4423', sl.x + sl.w - 6, g.gy - 2, 4, 2); } }
    for (const it of items()) {
      const wx = wob.k === it.k && wob.t > 0 ? Math.round(Math.sin(time / 40)) : 0;
      if (it.k === 'pipe') drawPipeFlat(it.x + wx, it.top); else if (isSeg(it.k)) drawSegLoose(segI(it.k), it.x + wx, it.top); else drawPiece(it.k, it.x + wx, it.top);
      drawEye(it.eye + wx, it.top);
      const want = st.p === 2 ? (st.e < L.ELEV ? it.k === SEGS[st.e] : it.k === 'pipe') : it.k === st.r;
      if (want && (idle > 4 || st.fails >= 2) && blink && carry == null) { R('#7ed957', it.x - 1, it.top - 4, it.w + 2, 1); R('#7ed957', it.x - 1, g.gy, it.w + 2, 1); }
    }
    // Zielumriss, solange etwas am Haken hängt
    const t = target();
    if (t && blink) {
      if (isSeg(carry)) { const k = segI(carry), top = segTop(k), h = (k === L.ELEV - 1 ? g.rail + 9 - 2 * segH() - g.elevTop : segH()); for (let j = top; j < top + h; j += 2) { R('#3fbf3f', g.elev, j, 1, 1); R('#3fbf3f', g.elev + 5, j, 1, 1); } }
      else if (carry === 'pipe') { const a = pipeA(), b = pipeB(); for (let u = 0; u <= 1; u += .1) R('#3fbf3f', Math.round(a.x + (b.x - a.x) * u), Math.round(a.y + (b.y - a.y) * u), 1, 1); }
      else { const P = PIECES[carry]; drawPiece(carry, g.cx - Math.floor(P.w / 2), t.y + 3, 'rgba(63,191,63,.6)'); }
    }
    // Kran: Katze, Seil, Haken, Last
    const hx = Math.round(hook.x), hy = Math.round(hook.y);
    R('#3a3f46', hx - 3, g.jib + 2, 7, 3); R('#222', hx, g.jib + 5, 1, hy - g.jib - 5); R('#3a3f46', hx - 2, hy - 2, 5, 2); R('#3a3f46', hx, hy, 1, 2); R('#3a3f46', hx + 1, hy + 1, 1, 1);
    if (craneOn() && carry == null && !busy() && blink && !(drag && drag.kind === 'hook')) R('rgba(255,210,63,.7)', hx - 4, hy - 4, 9, 1), R('rgba(255,210,63,.7)', hx - 4, hy + 4, 9, 1);
    if (isSeg(carry)) { drawSegLoose(segI(carry), hx - 3, hy + 3); drawEye(hx, hy + 3); }
    else if (carry === 'pipe') { drawPipeFlat(hx - 11, hy + 3); drawEye(hx, hy + 3); }
    else if (typeof carry === 'number') { const P = PIECES[carry]; drawPiece(carry, hx - Math.floor(P.w / 2), hy + 3); drawEye(hx, hy + 3); }
    // Zug
    if (train) {
      drawLoco(Math.round(train.x), g.rail - 3);
      for (let i = 0; i < L.WAGONS; i++) {
        const pouring = train.pour === i, empty = i < st.w && !pouring;
        drawWagon(Math.round(wagonX(i)), g.rail - 3, empty, pouring ? train.heap : empty ? 0 : 1, empty || pouring);
      }
    }
    for (const p of grains) R(GC[1], Math.round(p.x), Math.round(p.y), 1, 1);
    // Schaltkasten mit Hebel (ab Teil 2): Lampe rot = aus, grün = läuft
    const needSw = st.p === 2 && st.pipe && !st.on && !busy();
    if (st.p >= 2) {
      const bx = g.box, px2 = bx.x + 3, py2 = bx.y, ae = (1 - lvE) * 1.1;
      R('rgba(0,0,0,.25)', bx.x + 1, bx.y + 1, bx.w, bx.h); R('#d4a017', bx.x, bx.y, bx.w, bx.h); R('#8a6a10', bx.x, bx.y, bx.w, 1); R('#222', g.elev + 6, bx.y + 3, bx.x - g.elev - 6, 1);
      R(st.on ? '#3fbf3f' : '#d83a3a', bx.x + 2, bx.y + 4, 3, 3);
      const ex2 = Math.round(px2 + Math.sin(ae) * 8), ey2 = Math.round(py2 - Math.cos(ae) * 8);
      pixLine(R, px2, py2, ex2, ey2, 1, '#3a3f46'); R(needSw && blink ? '#ffd23f' : '#3a3f46', ex2 - 1, ey2 - 1, 3, 3);
      if (needSw) { const b2 = Math.round(Math.abs(Math.sin(time / 220)) * 3); for (let i = 0; i < 4; i++) R('#ffffff', bx.x + 3 - i, bx.y - 15 + i - b2, 1 + 2 * i, 1); }
    }
    // Hebel an der Pumpe (lv 0 = unten/schräg, 1 = oben)
    const pv = g.piv, ang = (1 - lv) * 1.1, kx = Math.round(pv.x + Math.sin(ang) * 10), ky = Math.round(pv.y - Math.cos(ang) * 10);
    const needUp = st.p === 1 && !st.up && !busy(), needDown = st.p === 1 && st.up && st.a === L.TARGET && !busy();
    pixLine(R, pv.x, pv.y, kx, ky, 2, '#3a3f46'); R((needUp || needDown) && blink ? '#ffd23f' : '#d83a3a', kx - 2, ky - 2, 4, 4);
    // Hinweise
    if (!busy() && st.p <= 2) {
      const b = Math.round(Math.abs(Math.sin(time / 220)) * 3), ax = g.pump.x + g.pump.w + 3;
      if (needUp) for (let i = 0; i < 4; i++) R('#ffffff', ax + 3 - i, g.piv.y - 13 + i - b, 1 + 2 * i, 1);         // Pfeil nach oben
      if (needDown) for (let i = 0; i < 4; i++) R('#ffffff', ax + 3 - i, g.piv.y - 3 - i + b, 1 + 2 * i, 1);         // Pfeil nach unten
      if (idle > 4) {
        let to = null;
        if (craneOn()) { if (carry != null) to = t; else { const it = items().find(i => st.p === 2 ? (st.e < L.ELEV ? i.k === SEGS[st.e] : i.k === 'pipe') : i.k === st.r); if (it) to = { x: it.eye, y: it.top - 3 }; } }
        if (to) {                                                                    // gepunkteter Weg vom Haken zum Ziel, ein Finger-Punkt läuft mit
          const d = Math.max(1, Math.hypot(to.x - hook.x, to.y - hook.y)), u = (time / 1400) % 1;
          for (let s = 0; s < d; s += 4) R('rgba(255,255,255,.85)', Math.round(hook.x + (to.x - hook.x) * s / d), Math.round(hook.y + (to.y - hook.y) * s / d), 1, 1);
          const fx = Math.round(hook.x + (to.x - hook.x) * u), fy = Math.round(hook.y + (to.y - hook.y) * u); R('#ffd23f', fx - 2, fy - 2, 5, 5); R('#5a3d00', fx - 1, fy - 1, 3, 3);
        } else if (st.p === 1 && st.up && st.a >= 0 && st.a !== L.TARGET && ringIn) {
          const lx = g.cx + POSX[st.a], tx2 = g.cx + LADX, u = (time / 1000) % 1; R('#ffd23f', Math.round(lx + (tx2 - lx) * u) - 2, g.base - 7, 5, 5); R('#5a3d00', Math.round(lx + (tx2 - lx) * u) - 1, g.base - 6, 3, 3);
        } else if (wagonR()) drawArrow(wagonX(st.w) + 10, g.rail - 34 - b);
      }
    }
  }
  function resize() { if (!g) return; const keep = { hx: hook.x - g.ox, hy: hook.y - g.oy, fx: fork && fork.x - g.ox, tx: train && train.x - g.ox }; build(); hook = { x: g.ox + keep.hx, y: g.oy + keep.hy }; if (fork) fork.x = g.ox + keep.fx; if (train) train.x = g.ox + keep.tx; }
  function exit() { clearTimeout(winTimer); }
  return { enter, update, draw, resize, exit, onPointer,
    _dbg: () => ({ st, busy: busy(), lift, lv, ringIn, carry, hook: { ...hook }, target: target(), items: g ? items() : [], g, train: train && { ...train, wx: [0, 1, 2].map(wagonX) }, wagon: wagonR(), drag: !!drag }) };
})();
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
startLoop(Silo);
