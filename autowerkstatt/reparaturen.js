/* =====================================================================
   REPARATUREN der Autowerkstatt (Michael 30.12.): Das große Bild über der Halle, alles auf derselben Seite (kein Laden, die Stimme bleibt an).
   Szene 300 × 165 Pixel, Regeln in logik.js. loch, reifen, klappern, lampen, batterie, beule – jede etwa 20–45 Sekunden, falsch = Grund, nach 2 Fehlern oder 14 s leuchtet das Richtige.
   Neue Reparatur: Regeln in logik.js (KINDS, BAY), hier ein Eintrag in JOBS und ein Bild in drawJob. Rep.start(art, auto, fertig), Rep.update/draw/pointer/fit/stop.
   ===================================================================== */
const WS_CARS = [                                                      // Autos: n Name, c Farbe, d dunkel, h hell, b Form, x Besonderheit
  { n: 'Das rote Auto', c: '#d8432f', d: '#8e1f1f', h: '#ff8a78', b: 'klein' }, { n: 'Der blaue Kombi', c: '#2a6fdb', d: '#173f80', h: '#7fb0f5', b: 'kombi' }, { n: 'Das Taxi', c: '#f3e2b0', d: '#a08a4c', h: '#fff8dc', b: 'klein', x: 'taxi' }, { n: 'Der Eiswagen', c: '#ff9ecb', d: '#b8518a', h: '#ffd0e6', b: 'van', x: 'eis' },
  { n: 'Das Postauto', c: '#ffcf2e', d: '#b38600', h: '#fff0a0', b: 'van', x: 'post' }, { n: 'Der grüne Geländewagen', c: '#3f9a4a', d: '#1f5a2a', h: '#8fd68f', b: 'kombi', x: 'koffer' }, { n: 'Das Blumenauto', c: '#9b6bd6', d: '#5a3490', h: '#cdb0f2', b: 'van', x: 'blume' }, { n: 'Das Fahrschulauto', c: '#eef2f5', d: '#8a95a0', h: '#ffffff', b: 'klein', x: 'schule' }];
// Besonderheit des Autos als Bild, 12 × 10 ab (x, y)
function drawCarSign(F, k, x, y) {
  if (k === 'taxi') { F('#1a1a1a', x, y + 2, 12, 6); F('#ffd23f', x + 1, y + 3, 10, 4); for (let i = 0; i < 5; i++) F('#1a1a1a', x + 1 + i * 2, y + 3 + i % 2 * 2, 2, 2); }
  else if (k === 'eis') { F('#c98a4f', x + 4, y + 5, 4, 3); F('#c98a4f', x + 5, y + 8, 2, 2); F('#fff8e8', x + 2, y + 2, 4, 4); F('#7a4a22', x + 6, y + 2, 4, 4); F('#ff5a7a', x + 4, y, 4, 3); }
  else if (k === 'post') { F('#5a3b1c', x, y + 1, 12, 8); F('#ffffff', x + 1, y + 2, 10, 6); for (let i = 0; i < 5; i++) { F('#8a95a0', x + 1 + i, y + 2 + (i >> 1) + (i & 1), 1, 1); F('#8a95a0', x + 10 - i, y + 2 + (i >> 1) + (i & 1), 1, 1); } F('#d63a2f', x + 5, y + 4, 2, 2); }
  else if (k === 'koffer') { F('#5a3b1c', x, y + 2, 12, 7); F('#a0673a', x + 1, y + 3, 10, 5); F('#ffd23f', x + 3, y + 2, 1, 7); F('#ffd23f', x + 8, y + 2, 1, 7); }
  else if (k === 'blume') { for (const [a, b] of [[4, 0], [4, 6], [1, 3], [7, 3]]) F('#ff6b8a', x + a, y + b, 4, 4); F('#ffd23f', x + 4, y + 3, 4, 4); }
  else if (k === 'schule') { F('#1a4fa0', x, y + 1, 12, 8); F('#ffffff', x + 4, y + 2, 1, 6); F('#ffffff', x + 4, y + 2, 4, 1); F('#ffffff', x + 4, y + 4, 3, 1); }   // Buchstabe F
}
// Auto von oben (Grundmaß 10 × 18, k = Vergrößerung), Front unten
function drawCarTop(F, x, y, k, a) {
  drawWorkshopCar(F, x, y, k, a.c, a.d); const f = (c, p, q, w, h) => F(c, x + p * k, y + q * k, w * k, h * k);
  if (a.b === 'van') { f(a.d, 1, 1, 8, 10); f(a.c, 1.5, 1.5, 7, 9); f(a.h, 1.5, 1.5, 7, .5); } else if (a.b === 'kombi') { f(a.d, 1.5, 2, 7, 9); f(a.c, 2, 2.5, 6, 8); f(a.h, 2.5, 3, .5, 7); f(a.h, 7, 3, .5, 7); }
  if (a.x) drawCarSign(F, a.x, Math.round(x + 5 * k - 6), Math.round(y + (a.b === 'klein' ? 8 : 5.5) * k - 5));
}
function wsDisc(F, x, y, r, col) { for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt((r + .4) ** 2 - j * j)); F(col, Math.round(x) - q, Math.round(y) + j, 2 * q + 1, 1); } }
// Rad von der Seite, Mitte (x, y), a = Drehung in Grad
function drawWheel(F, x, y, r, a = 0) {
  for (let i = 0; i < 24; i++) { const w = (a + i * 15) * Math.PI / 180, s = Math.max(2, Math.round(r / 11)); F('#15181b', Math.round(x + Math.sin(w) * r) - (s >> 1), Math.round(y + Math.cos(w) * r) - (s >> 1), s + 1, s + 1); }
  wsDisc(F, x, y, r - 1, '#22272c'); wsDisc(F, x, y, Math.round(r * .84), '#2f353b'); wsDisc(F, x, y, Math.round(r * .64), '#7f8b99'); wsDisc(F, x, y, Math.round(r * .58), '#cfd6dc');
  for (let i = 0; i < 5; i++) { const w = (a + i * 72 + 36) * Math.PI / 180, d = r * .4; wsDisc(F, x + Math.sin(w) * d, y + Math.cos(w) * d, Math.max(1, Math.round(r * .1)), '#8d97a1'); } wsDisc(F, x, y, Math.max(2, Math.round(r * .14)), '#5c6670');
}
// Auto von der Seite, Front rechts: x = Heck, by = Unterkante der Räder, Länge 120, a = Auto
function drawCarSide(F, x, by, a, o = {}) {
  const y = by - 48, van = a.b === 'van', kom = a.b === 'kombi', B = (c, p, q, w, h) => F(c, Math.round(x + p), Math.round(y + q), Math.round(w), Math.round(h));
  if (van) { B(a.d, 2, -6, 88, 34); B(a.c, 4, -4, 84, 30); B(a.h, 4, -4, 84, 2); for (let i = 0; i < 16; i++) B(a.d, 88 + i, -4 + i * 1.6, 3, 26 - i * 1.4); B('#9fe3ff', 68, 2, 18, 15); for (let i = 0; i < 9; i++) B('#9fe3ff', 88 + i, 2 + i * 1.6, 1, 15 - i * 1.5); }
  else { const e = kom ? 8 : 24; B(a.d, e, 0, 84 - e, 22); for (let i = 0; i < 14; i++) { B(a.d, 84 + i, i * 1.5, 2, 24 - i * 1.5); if (!kom) B(a.d, e - i, i * 1.6, 2, 24 - i * 1.6); } B('#9fe3ff', e + 3, 3, 52 - e, 14); B('#9fe3ff', 59, 3, 24, 14); for (let i = 0; i < 8; i++) B('#9fe3ff', 83 + i, 3 + i * 1.6, 1, 14 - i * 1.6); B('#ffffff', e + 5, 4, 8, 2); }
  B(a.d, 0, 19, 120, 22); B(a.c, 1, 20, 118, 19); B(a.h, 1, 20, 118, 2); B(a.d, 56, 20, 1, 19); B(a.d, 1, 35, 118, 1); B(a.d, 62, 25, 7, 2); B('#ffe066', 116, 23, 4, 6); B('#ff6a5a', 0, 23, 3, 6);
  if (a.x) { if (van) drawCarSign((c, p, q, w, h) => F(c, x + 24 + (p - x) * 1.8, y + 2 + (q - y) * 1.8, Math.ceil(w * 1.8), Math.ceil(h * 1.8)), a.x, x, y); else drawCarSign(F, a.x, x + 46, y - (a.x === 'taxi' ? 8 : 9)); }
  for (const p of [24, 96]) { wsDisc(F, x + p, by - 11, 13, '#1a1d21'); if (!o.noWheels) drawWheel(F, x + p, by - 11, 11, o.a || 0); }
}
// Bild der Aufgabe, 10 × 10 ab (x, y)
function drawJob(F, k, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (k === 'loch') { drawTyre(F, x, y + 1, 9); F('#ffffff', x + 7, y, 3, 1); F('#ffffff', x + 8, y, 1, 4); F('#e53935', x + 7, y, 3, 1); }
  else if (k === 'reifen') { drawTyre(F, x, y, 7); F('#2a6fdb', x + 2, y + 8, 7, 1); F('#2a6fdb', x + 7, y + 6, 1, 3); F('#2a6fdb', x + 9, y + 1, 1, 7); F('#2a6fdb', x + 8, y + 2, 1, 1); }
  else if (k === 'klappern') { F('#1a1a1a', x + 1, y + 3, 6, 5); F('#aab4be', x + 2, y + 4, 4, 3); F('#1a1a1a', x + 7, y + 5, 2, 2); for (const [a, b] of [[1, 1], [2, 0], [4, 1], [5, 0], [8, 2], [9, 1], [1, 9], [2, 8], [4, 9], [5, 8], [8, 8], [9, 9]]) F('#e53935', x + a, y + b, 1, 1); }
  else if (k === 'lampen') { F('#5a3d00', x + 2, y, 6, 6); F('#5a3d00', x + 1, y + 1, 8, 4); F('#ffe066', x + 2, y + 1, 6, 4); F('#fff8c0', x + 3, y + 1, 2, 2); F('#5c6670', x + 3, y + 6, 4, 3); F('#aab4be', x + 3, y + 7, 4, 1); }
  else if (k === 'batterie') { F('#1a1a1a', x, y + 2, 10, 7); F('#5c6670', x + 1, y, 2, 2); F('#5c6670', x + 7, y, 2, 2); F('#d63a2f', x + 1, y + 3, 8, 5); F('#ffffff', x + 1, y + 5, 3, 1); F('#ffffff', x + 2, y + 4, 1, 3); F('#ffffff', x + 6, y + 5, 3, 1); }
  else { F('#8e1f1f', x, y, 10, 10); F('#d8432f', x + 1, y + 1, 8, 8); F('#8e1f1f', x + 3, y + 3, 5, 4); F('#5e1010', x + 4, y + 4, 3, 2); F('#ff8a78', x + 4, y + 7, 3, 1); }
}
Object.assign(WORDS, { loch: ['LOCH', 'Loch im Reifen'], reifen: ['REIFEN', 'Reifen wechseln'], klappern: ['KLAPPERN', 'Was klappert?'], lampen: ['LAMPEN', 'Lampen'], batterie: ['BATTERIE', 'Batterie'], beule: ['BEULE', 'Beule'] });
const WS_ASK = { loch: 'hat ein Loch im Reifen!', reifen: 'braucht einen neuen Reifen!', klappern: 'klappert so komisch!', lampen: 'hat kaputte Lampen!', batterie: 'springt nicht an!', beule: 'hat Beulen!' };

const Rep = (() => {
  const SW = 300, SH = 165, UP = 14; let ox = 0, oy = 0, kind = '', J = null, s = null, car = null, cb = null, hold = null, back = null, idle = 0, clock = 0, bl = 0, up = 0, help = false, endT = -1, sayT = null, v = {}, F = R;   // v = Bildzustand der Reparatur
  const later = (t, ms = 250) => { clearTimeout(sayT); sayT = setTimeout(() => say(t), ms); }, near = (x, y, q, d) => Math.hypot(x - q.x, y - q.y) < d, bang = t => { sfx.bonk(); idle = 0; say(t); }, good = (t, d) => { sfx.load(); idle = 0; if (t) later(t, d); };
  const sparks = (x, y, col = '#ffd23f', n = 12, g = 40) => { for (let i = 0; i < n; i++) spawn(ox + x + rnd(-4, 4), oy + y + rnd(-4, 4), rnd(-38, 38), rnd(-40, 14), rnd(.3, .6), col, g); }, home = (h, q) => { back = { ...h, x0: h.x, y0: h.y - UP, x1: q.x, y1: q.y, t: 0 }; };
  const fin = t => { if (endT >= 0) return; endT = 0; sfx.unlock(); later(t, 250); }, closest = (x, y, list, d, ok = () => true) => { let b = -1, bd = d; list.forEach((q, i) => { if (!q || !ok(i)) return; const e = Math.hypot(q.x - x, q.y - y); if (e < bd) { bd = e; b = i; } }); return b; };
  const moving = i => (hold && hold.i === i) || (back && back.i === i);
  function wsRing2(x, y, r, col = '#7ed957') { for (const [q, c, w] of [[r + 1, '#1a1a1a', 3], [r, col, 2]]) for (let i = 0; i < 28; i++) { const a = i / 14 * Math.PI; F(c, Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q), w, w); } }
  function frame(x, y, w, h, col = '#7ed957') { for (const [d, c] of [[2, '#1a1a1a'], [1, col]]) { F(c, x - d, y - d, w + 2 * d, d); F(c, x - d, y + h, w + 2 * d, d); F(c, x - d, y - d, d, h + 2 * d); F(c, x + w, y - d, d, h + 2 * d); } }
  function dash(x, y, w, h, col = '#2a2f36') { for (let a = 0; a < w; a += 6) { F(col, x + a, y, 3, 1); F(col, x + a, y + h - 1, 3, 1); } for (let b = 0; b < h; b += 6) { F(col, x, y + b, 1, 3); F(col, x + w - 1, y + b, 1, 3); } }
  function tray(x, y, w, h) { F('rgba(0,0,0,.25)', x + 2, y + 2, w, h); F('#3a2a18', x, y, w, h); F('#c98a4f', x + 1, y + 1, w - 2, h - 2); F('#e0a868', x + 1, y + 1, w - 2, 2); }
  const drawBack = f => { if (back) { const t = Math.min(1, back.t); f(back.i, back.x0 + (back.x1 - back.x0) * t, back.y0 + (back.y1 - back.y0) * t); } if (hold && hold.i !== undefined) f(hold.i, hold.x, hold.y - UP); };
  function shape(k, x, y, r, col) {                                    // Form: 0 rund, 1 eckig, 2 dreieck
    x = Math.round(x); y = Math.round(y); if (k === 0) wsDisc(F, x, y, r, col); else if (k === 1) F(col, x - r + 1, y - r + 1, 2 * r - 1, 2 * r - 1); else for (let j = 0; j <= 2 * r; j++) { const q = Math.round(j * .58); F(col, x - q, y - r + j, 2 * q + 1, 1); }
  }

  const JOBS = {
    // ---------- Loch im Reifen ----------
    loch: (() => {
      const C = { x: 112, y: 78 }, RR = 44, WY = 98, NAME = { nagel: 'Ein Nagel', stein: 'Ein Stein', scherbe: 'Eine Scherbe', kaugummi: 'Ein Kaugummi' }, spot = i => { const a = (s.at[i] + v.rot) * Math.PI / 180; return { x: C.x + Math.sin(a) * RR, y: C.y + Math.cos(a) * RR }; }, patchH = i => ({ x: 215 + i * 33, y: 132 }), ang = (x, y) => Math.atan2(x - C.x, y - C.y) * 180 / Math.PI, turn = () => s.p === 'suchen' || s.p === 'probe';
      function thing(k, x, y) { x = Math.round(x); y = Math.round(y); if (k === 'nagel') { F('#1a1a1a', x - 5, y - 5, 10, 5); F('#d5dce2', x - 4, y - 4, 8, 3); F('#1a1a1a', x - 2, y, 4, 6); F('#aab4be', x - 1, y, 2, 5); } else if (k === 'stein') { F('#2a2622', x - 5, y - 4, 10, 8); F('#a89e90', x - 4, y - 3, 8, 6); F('#d0c8bc', x - 3, y - 3, 4, 2); } else if (k === 'scherbe') { for (let j = 0; j < 10; j++) F(j ? '#4fbf8a' : '#1f5a3e', x - (j >> 1), y - 6 + j, 1 + j, 1); F('#c8f5df', x - 1, y - 1, 2, 4); } else { F('#a8316a', x - 6, y - 4, 12, 8); F('#ff8ac0', x - 5, y - 3, 10, 6); F('#ffd0e6', x - 3, y - 3, 4, 2); } }
      return {
        L: LochLogik, intro: 'Dreh den Reifen im Wasser! Wo kommen Blasen heraus?', init() { v = { rot: 0, air: 0, wetT: 0, out: 0, bub: [] }; },
        update(dt) {
          for (const q of v.bub) q.y -= 26 * dt; v.bub = v.bub.filter(q => q.y > WY - 1);
          if (turn()) { LochLogik.look(s, v.rot); if (s.p === 'suchen' && LochLogik.wet(s, s.h, v.rot) && (v.air -= dt) <= 0) { v.air = .14; const q = spot(s.h); v.bub.push({ x: q.x + rnd(-4, 4), y: q.y - 3, r: 1 + Math.floor(rnd(0, 3)), w: rnd(0, 6) }); if (Math.random() < .35) tone(rnd(500, 900), .05, 'sine', .03); } }
          if (s.p === 'ziehen' || s.p === 'flicken') { const d = ((180 - s.at[s.h] - v.rot) % 360 + 540) % 360 - 180; v.rot += clamp(d, -220 * dt, 220 * dt); }
          if (s.p === 'probe') { if (LochLogik.wet(s, s.h, v.rot)) { v.wetT += dt; if (v.wetT > 1) { LochLogik.test(s); fin('Keine Blasen mehr! Der Reifen ist dicht!'); } } else v.wetT = 0; }
        },
        down(x, y) {
          if (turn()) { hold = { t: 'rot', a: ang(x, y), x, y, x0: x, y0: y, go: false }; return; }
          if (s.p === 'ziehen') { const q = spot(s.h); if (near(x, y, q, 26)) { hold = { t: 'zieh', y0: y, x, y }; sfx.click(); } else say('Zieh es nach oben heraus!'); return; }
          if (s.p === 'flicken') { const i = closest(x, y, [0, 1, 2].map(patchH), 20); if (i >= 0) { hold = { t: 'fl', i, x, y }; sfx.click(); } else say('Welcher Flicken passt auf die Stelle?'); }
        },
        move(x, y) {
          if (hold.t === 'rot') { if (!hold.go && Math.hypot(x - hold.x0, y - hold.y0) < 5) return; hold.go = true; const a = ang(x, y), d = ((a - hold.a) % 360 + 540) % 360 - 180; hold.a = a; if (Math.hypot(x - C.x, y - C.y) > 8) { v.rot += d; if (Math.abs(d) > 2 && Math.random() < .25) noise(500, 1300, .02, 1); } return; }
          hold.x = x; hold.y = y; if (hold.t === 'zieh') { v.out = clamp(hold.y0 - y, 0, 30); if (v.out >= 24) { hold = null; LochLogik.pull(s); tone(300, .12, 'square', .1, 0, 900); sparks(C.x, C.y - RR - 6, '#d5dce2'); later('Plopp, draußen! Jetzt ein Flicken. Welcher hat die gleiche Form?'); } }
        },
        up(x, y) {
          const h = hold; if (h.t === 'rot') { if (h.go || s.p !== 'suchen') return; const i = closest(x, y, [0, 1, 2].map(spot), 17); if (i < 0) { say('Dreh den Reifen mit dem Finger!'); return; } const r = LochLogik.tap(s, i), n = NAME[s.th[i]]; if (r === 'ok') good('Gefunden! ' + n + '! Zieh ihn nach oben heraus!'.replace('ihn', s.th[i] === 'scherbe' ? 'sie' : 'ihn')); else if (r === 'trocken') { sfx.click(); say(n + '! Dreh das mal ins Wasser. Kommen da Blasen?'); } else bang(n + '. Aber da kommen keine Blasen!'); return; }
          if (h.t === 'zieh') { v.out = 0; return; }
          if (near(h.x, h.y - UP, { x: 245, y: 58 }, 42) || near(h.x, h.y - UP, { x: C.x, y: C.y - RR }, 30)) { const r = LochLogik.patch(s, h.i); if (r === 'ok') { sfx.clod(); good('Der klebt fest! Dreh ihn nochmal ins Wasser. Ist er dicht?'); v.wetT = 0; } else { home(h, patchH(h.i)); bang('Der hat eine andere Form!'); } } else home(h, patchH(h.i));
        },
        draw(t) {
          F('#22272c', 20, 92, 174, 58); F('#7f8b99', 21, 93, 172, 56); F('#5c6670', 21, 143, 172, 6); F('#3f8fd0', 25, 97, 164, 44);
          drawWheel(F, C.x, C.y, RR, v.rot); F('#5c6670', C.x - 3, 14, 6, C.y - 14); F('#aab4be', C.x - 2, 14, 2, C.y - 14); wsDisc(F, C.x, C.y, 6, '#f5b700'); F('#5c6670', C.x - 24, 10, 48, 5);
          s.at.forEach((_, i) => { const q = spot(i); if (i === s.h && s.p !== 'suchen') { if (s.p === 'ziehen') thing(s.th[i], q.x, q.y - v.out); else if (s.p === 'flicken') shape(s.sh, q.x, q.y + 2, 4, '#e8a0a0'); else shape(s.sh, q.x, q.y + (q.y > C.y ? -2 : 2), 5, '#e0662f'); } else thing(s.th[i], q.x, q.y); });
          ctx.globalAlpha = .45; F('#5cb8f0', 25, WY, 164, 43); ctx.globalAlpha = 1; for (let i = 0; i < 10; i++) F('#c8ecff', 27 + i * 16 + Math.round(Math.sin(t / 400 + i) * 2), WY - 1, 9, 1); F('#7f8b99', 21, 141, 172, 2); for (const q of v.bub) { const x = q.x + Math.sin(clock * 6 + q.w) * 2; wsDisc(F, x, q.y, q.r + 1, '#1f6fae'); wsDisc(F, x, q.y, q.r, '#ffffff'); }
          if (s.p === 'suchen') { if (help && bl) { if (LochLogik.wet(s, s.h, v.rot)) { const q = spot(s.h); wsRing2(q.x, q.y, 12); } } if (idle > 2.5 && !hold) turnHint(t); }
          if (s.p === 'probe' && idle > 2.5 && !hold) turnHint(t);
          if (s.p === 'ziehen') { const q = spot(s.h); if (!hold && idle > 1.2) wsUp(q.x + 20, q.y - 14 - up); }
          if (s.p === 'flicken') { F('#1a1a1a', 211, 24, 68, 68); F('#3a4046', 213, 26, 64, 64); for (let i = 0; i < 5; i++) F('#2a2f35', 213, 32 + i * 12, 64, 4); shape(s.sh, 245, 58, 20, '#e8a0a0'); shape(s.sh, 245, 58, 17, '#c97a7a'); wsDisc(F, 245, 60, 3, '#15181b'); pixLine(F, 211, 60, C.x + 8, C.y - RR + 2, 1, '#1a1a1a');
            tray(197, 112, 103, 42); [0, 1, 2].forEach(i => { if (!moving(i)) patchAt(i, patchH(i).x, patchH(i).y); }); if (help && bl) { const q = patchH(s.sh); wsRing2(q.x, q.y, 19); } if (idle > 4 && !help && !hold) drawArr(245, 6 + up); }
          drawBack(patchAt);
        }
      };
      function patchAt(i, x, y) { shape(i, x, y, 15, '#7a2a10'); shape(i, x, y + (i === 2 ? 1 : 0), 13, '#e0662f'); F('#ffb08a', Math.round(x) - 3, Math.round(y) - (i === 2 ? 0 : 7), 6, 1); }
      function turnHint(t) { const a = Math.sin(t / 700) * 50 + 90; for (let i = 0; i < 4; i++) { const w = (a + i * 9) * Math.PI / 180; wsDisc(F, C.x + Math.sin(w) * 56, C.y - 10 + Math.cos(w) * 56, 1 + i, '#ffd23f'); } }
    })(),
    // ---------- Reifen wechseln ----------
    reifen: (() => {
      const HUB = { x: 84, y: 84 }, RR = 46, BR = 23, bolt = i => { const a = i * 72 * Math.PI / 180; return { x: HUB.x + Math.sin(a) * BR + (v.wob > 0 ? Math.sin(clock * 40) * 2 : 0), y: HUB.y - Math.cos(a) * BR }; }, homeT = i => ({ x: 182 + i * 33, y: 112 });
      function tread(k, x, y, old) {                                     // Reifen von vorne, Mitte (x, y), 26 × 46: 5 Profile
        x = Math.round(x) - 13; y = Math.round(y) - 23; const g = old ? '#4a5057' : '#0b0d0f', b = old ? '#6b727a' : '#3a4148'; F('#15181b', x + 2, y, 22, 46); F('#15181b', x, y + 3, 26, 40); F(b, x + 2, y + 2, 22, 42); F(old ? '#7f868e' : '#525a62', x + 2, y + 2, 22, 2);
        if (k === 0) for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) F(g, x + 2 + i * 2, y + 5 + j * 7 + (i % 6 < 3 ? i % 6 : 6 - i % 6) * 1.5, 2, 2); else if (k === 1) for (const i of [6, 12, 18]) F(g, x + i, y + 2, 2, 42); else if (k === 2) { for (let j = 0; j < 5; j++) F(g, x + 2, y + 9 + j * 8, 22, 2); F(g, x + 12, y + 2, 2, 42); F(g, x + 6, y + 2, 1, 42); F(g, x + 19, y + 2, 1, 42); }
        else if (k === 3) for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) { const q = y + 1 + j * 8 - i; if (q > y + 1 && q < y + 43) F(g, x + 2 + i * 2, q, 2, 2); } else for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { F(g, x + 5 + i * 10, y + 5 + j * 8, 6, 4); }
      }
      return {
        L: ReifenLogik, intro: 'Das ist der alte Reifen. Such einen neuen mit dem gleichen Muster!', init() { v = { sel: -1, a: -50, wob: 0 }; },
        update(dt) { v.wob = Math.max(0, v.wob - dt); },
        down(x, y) {
          if (s.p === 'holen') { const i = closest(x, y, [0, 1, 2, 3].map(homeT), 30); if (i >= 0) { hold = { t: 'r', i, x, y }; sfx.click(); } else say('Zieh den richtigen Reifen ans Auto!'); return; }
          if (s.p !== 'schrauben') return; if (v.sel >= 0) { hold = { t: 'w', x, y, y0: y, a0: v.a }; return; }
          const i = closest(x, y, [0, 1, 2, 3, 4].map(bolt), 16); if (i < 0) { say('Tipp auf eine Schraube!'); return; } if (s.b.includes(i)) { sfx.click(); say('Die ist schon fest.'); return; }
          if (!ReifenLogik.can(s).includes(i)) { ReifenLogik.bolt(s, i); v.wob = .7; bang('Halt, der Reifen wird schief! Nimm nicht die Schraube gleich daneben, sondern eine gegenüber!'); return; } v.sel = i; v.a = -50; sfx.click(); if (!s.b.length) later('Jetzt den Schlüssel nach unten ziehen!', 100);
        },
        move(x, y) { hold.x = x; hold.y = y; if (hold.t !== 'w') return; const a = clamp(hold.a0 + (y - hold.y0) * 1.7, v.a, 40); if (Math.floor(a / 12) > Math.floor(v.a / 12)) tone(1200, .03, 'square', .05); v.a = a; if (a >= 38) { hold = null; const i = v.sel; v.sel = -1; ReifenLogik.bolt(s, i); sfx.clod(); idle = 0; const q = bolt(i); sparks(q.x, q.y); if (s.p === 'fertig') fin('Alle fünf sind fest! Der neue Reifen sitzt gerade!'); else later(s.b.length === 1 ? 'Fest! Die nächste muss gegenüber sein, nicht gleich daneben!' : pick(['Fest!', 'Und die nächste!', 'Sitzt!'])); } },
        up() { const h = hold; if (h.t !== 'r') return; if (near(h.x, h.y - UP, HUB, 54)) { const r = ReifenLogik.take(s, h.i); if (r === 'ok') { sfx.clod(); good('Der passt! Jetzt die Schrauben. Fang mit irgendeiner an!'); return; } home(h, homeT(h.i)); bang('Der hat ein anderes Muster!'); } else home(h, homeT(h.i)); },
        draw() {
          const c = car; for (const a of [0, 132]) { F('#8a939b', a, 106, 26, 6); F('#5c6670', a + 8, 112, 10, 40); F('#3a4046', a, 150, 26, 5); } F(c.d, -8, 26, 166, 82); F(c.c, -8, 28, 164, 78); F(c.h, -8, 28, 164, 3); F(c.d, -8, 96, 164, 2); F(c.d, 143, 28, 2, 68); F(c.d, 8, 42, 14, 4); wsDisc(F, HUB.x, HUB.y, RR + 8, c.d); wsDisc(F, HUB.x, HUB.y, RR + 5, '#1d2126');
          if (s.p === 'holen') { wsDisc(F, HUB.x, HUB.y, 28, '#5c6670'); wsDisc(F, HUB.x, HUB.y, 26, '#8d97a1'); wsDisc(F, HUB.x, HUB.y, 7, '#5c6670'); for (let i = 0; i < 5; i++) { const q = bolt(i); wsDisc(F, HUB.x + (q.x - HUB.x) * .75, HUB.y + (q.y - HUB.y) * .75, 2, '#d5dce2'); }
            F('#5a3b1c', 192, 2, 72, 66); F('#fff3b0', 194, 4, 68, 62); tread(s.w, 228, 35, true); F('#e53935', 201, 12, 4, 4); F('#e53935', 251, 52, 4, 4);
            F('#4a2f14', 164, 136, 136, 6); F('#8a5a2b', 164, 136, 136, 2); s.r.forEach((k, i) => { if (!moving(i)) tread(k, homeT(i).x, homeT(i).y); }); if (help && bl) { const q = homeT(s.r.indexOf(s.w)); frame(q.x - 14, q.y - 24, 28, 48); } drawBack((i, x, y) => tread(s.r[i], x, y)); if (hold && !help) dash(HUB.x - 52, HUB.y - 52, 104, 104, '#ffd23f'); return; }
          const wx = v.wob > 0 ? Math.round(Math.sin(clock * 40) * 2) : 0; drawWheel(F, HUB.x + wx, HUB.y, RR, 180); wsDisc(F, HUB.x + wx, HUB.y, 31, '#cfd6dc'); wsDisc(F, HUB.x + wx, HUB.y, 7, '#5c6670'); wsDisc(F, HUB.x + wx, HUB.y, 5, car.c);
          for (let i = 0; i < 5; i++) { const q = bolt(i), on = s.b.includes(i); wsDisc(F, q.x, q.y, 7, '#2a2f36'); wsDisc(F, q.x, q.y, 5, on ? '#7ed957' : '#aab4be'); if (on) { F('#1f5a2a', q.x - 2, q.y, 2, 2); F('#1f5a2a', q.x, q.y - 2, 3, 2); } else { F('#5c6670', q.x - 2, q.y - 2, 5, 5); if (v.sel < 0 && s.b.length && help && bl && ReifenLogik.can(s).includes(i)) wsRing2(q.x, q.y, 10); } }
          if (s.b.length && v.sel < 0 && s.p === 'schrauben') { const q = bolt(s.b[s.b.length - 1]); if (bl) wsRing2(q.x, q.y, 8, '#ffd23f'); }
          if (v.sel >= 0) { const q = bolt(v.sel), a = v.a * Math.PI / 180, ex = q.x + Math.cos(a) * 74, ey = q.y + Math.sin(a) * 74; pixLine(F, q.x, q.y, ex, ey, 7, '#1a1a1a'); pixLine(F, q.x, q.y, ex, ey, 5, '#5c8fd8'); pixLine(F, q.x + Math.cos(a) * 46, q.y + Math.sin(a) * 46, ex, ey, 7, '#c0392b'); wsDisc(F, q.x, q.y, 9, '#1a1a1a'); wsDisc(F, q.x, q.y, 7, '#5c8fd8'); if (!hold) drawArr(ex, ey + 6 + up); }
          F('#fff8e0', 206, 40, 70, 62); dash(206, 40, 70, 62); for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180, x = 241 + Math.sin(a) * 22, y = 71 - Math.cos(a) * 22, k = s.b.indexOf(i); wsDisc(F, x, y, 5, '#5a3b1c'); wsDisc(F, x, y, 4, k >= 0 ? '#7ed957' : '#e3dcc8'); if (k > 0) { const b = s.b[k - 1] * 72 * Math.PI / 180; pixLine(F, 241 + Math.sin(b) * 22, 71 - Math.cos(b) * 22, x, y, 1, '#2a6fdb'); } }   // Merkzettel: Weg von Schraube zu Schraube (Stern)
        }
      };
    })(),
    // ---------- Was klappert? ----------
    klappern: (() => {
      const PART = [{ x: 36, y: 12, w: 62, h: 30, n: 'Der Auspufftopf' }, { x: 112, y: 14, w: 70, h: 20, n: 'Das Auspuffrohr' }, { x: 40, y: 62, w: 56, h: 40, n: 'Der Tank' }, { x: 190, y: 32, w: 56, h: 52, n: 'Der Motor' }, { x: 112, y: 54, w: 62, h: 44, n: 'Das Schutzblech' }], LV = { x: 262, y0: 118, y1: 34 }, toolH = i => ({ x: 84 + i * 56, y: 141 }), side = () => s.p === 'heben' || s.p === 'senken' || s.p === 'fertig', mid = i => ({ x: PART[i].x + PART[i].w / 2, y: PART[i].y + PART[i].h / 2 }), fitAt = i => ({ x: PART[i].x + PART[i].w - 11, y: PART[i].y + PART[i].h / 2 });
      function fast(k, x, y, u, col = '#d5dce2', line = '#1a1a1a') {     // Ring, Schraube, Feder (Zickzack); etwa 11 × 11 Einheiten
        const q = (c, a, b, w, h) => F(c, Math.round(x + a * u), Math.round(y + b * u), Math.ceil(w * u), Math.ceil(h * u));
        if (k === 0) { wsDisc(F, x, y, Math.round(5.4 * u), line); wsDisc(F, x, y, Math.round(4.3 * u), col); wsDisc(F, x, y, Math.round(2.6 * u), line); }
        else if (k === 1) { q(line, -6, -5, 4, 10); q(line, -3, -3, 9, 6); q(col, -5, -4, 2, 8); q(col, -3, -2, 8, 4); for (let i = 0; i < 3; i++) q(line, -1 + i * 2, -2, .8, 4); }
        else for (let j = 0; j < 5; j++) { const a = j % 2 ? 0 : -5; q(line, a, -5.5 + j * 2.2, 5.5, 2.4); q(col, a + .8, -4.8 + j * 2.2, 3.9, 1); }
      }
      function part(i, sh) {
        const p = PART[i], x = p.x + (sh ? Math.round(Math.sin(clock * 46) * 3) : 0), y = p.y + (sh ? Math.round(Math.cos(clock * 39) * 2) : 0), box = (a, b, c, d, col, hi, dk) => { F('#1a1d21', x + a, y + b, c, d); F(col, x + a + 1, y + b + 1, c - 2, d - 2); F(hi, x + a + 1, y + b + 1, c - 2, 3); F(dk, x + a + 1, y + b + d - 4, c - 2, 3); };
        if (i === 0) { box(0, 0, p.w, p.h, '#9aa5af', '#ccd4db', '#717c86'); for (const a of [14, 26, 38]) F('#717c86', x + a, y + 4, 2, p.h - 8); } else if (i === 1) { box(0, 3, p.w, p.h - 6, '#b08a5a', '#d8b888', '#82633c'); F('#82633c', x + 20, y + 4, 2, p.h - 8); } else if (i === 2) { box(0, 0, p.w, p.h, '#4a5560', '#6f7c88', '#343d46'); F('#6f7c88', x + 8, y + 10, 24, 2); F('#6f7c88', x + 8, y + 26, 24, 2); }
        else if (i === 3) { box(0, 0, p.w, p.h, '#6f7a85', '#a3aeb8', '#4c555e'); for (let k = 0; k < 4; k++) F('#4c555e', x + 6 + k * 8, y + 8, 4, p.h - 16); } else { box(0, 0, p.w, p.h, '#c3ccd6', '#eef2f5', '#97a2ae'); F('#97a2ae', x + 8, y + 9, 28, 1); F('#97a2ae', x + 8, y + p.h - 11, 28, 1); }
        fast(s.fit[i], x + 9, y + p.h / 2, .9, '#8d97a1'); const q = x + p.w - 11, z = y + p.h / 2; if (KlapperLogik.loose(s, i)) fast(s.fit[i], q, z, 1.3, '#15181b', '#e8a33c'); else fast(s.fit[i], q, z, .9, s.done >> i & 1 ? '#7ed957' : '#8d97a1');
      }
      const rattle = n => { for (let i = 0; i < n; i++) tone(rnd(700, 1500), .03, 'square', .05, i * .07); };
      return {
        L: KlapperLogik, intro: 'Erst das Auto hochheben. Zieh den Hebel nach oben!', init() { v = { lv: 0, z: 0, sh: -1, shT: 0, fest: 0, amb: 2 }; },
        update(dt) { v.shT = Math.max(0, v.shT - dt); v.z = approach(v.z, v.lv, dt * .9); if (hold && hold.t === 'lv' && Math.abs(v.z - v.lv) > .02 && Math.random() < .3) tone(90, .06, 'sawtooth', .04);
          if (s.p === 'heben' && v.z > .97) { hold = null; KlapperLogik.lift(s); good('Jetzt sind wir unter dem Auto. Zwei Teile sind locker! Tipp sie an und rüttle!'); } if (s.p === 'senken' && v.z < .03) { hold = null; KlapperLogik.lower(s); fin('Ganz leise! Nichts klappert mehr!'); }
          if (s.p === 'suchen' && (v.amb -= dt) <= 0) { v.amb = 4.5; rattle(3); } },
        down(x, y) {
          if (side()) { const hy = LV.y0 + (LV.y1 - LV.y0) * v.lv; if (Math.abs(x - LV.x) < 28 && Math.abs(y - hy) < 30) { hold = { t: 'lv', dy: y - hy }; sfx.click(); } else if (s.p !== 'fertig') say(s.p === 'heben' ? 'Zieh den Hebel nach oben!' : 'Zieh den Hebel nach unten!'); return; }
          const i = closest(x, y, [0, 1, 2].map(toolH), 24); if (i >= 0) { hold = { t: 'f', i, x, y }; sfx.click(); return; } const p = PART.findIndex(q => x > q.x - 3 && x < q.x + q.w + 3 && y > q.y - 4 && y < q.y + q.h + 4); if (p < 0) return; const r = KlapperLogik.shake(s, p); v.sh = p; if (r === 'locker') { v.shT = .8; rattle(8); idle = 0; say('Klapper, klapper! ' + PART[p].n + ' ist locker! Was fehlt da?'); } else { v.shT = 0; sfx.clod(); idle = 0; say(PART[p].n + ' ist fest.'); }
        },
        move(x, y) { if (hold.t === 'lv') { v.lv = clamp((y - hold.dy - LV.y0) / (LV.y1 - LV.y0), 0, 1); return; } hold.x = x; hold.y = y; },
        up() { const h = hold; if (h.t !== 'f') return; const X = h.x, Y = h.y - UP, p = PART.findIndex(q => X > q.x - 6 && X < q.x + q.w + 6 && Y > q.y - 8 && Y < q.y + q.h + 8), r = KlapperLogik.fix(s, p, h.i); if (r === 'ok') { const q = fitAt(p); sfx.clod(); sparks(q.x, q.y); idle = 0; if (s.p === 'senken') { v.lv = 1; v.z = 1; good('Beide Teile sind fest! Lass das Auto wieder herunter!'); } else good('Fest! Jetzt fehlt noch ein Teil.'); return; } home(h, toolH(h.i)); if (r === 'form') bang('Hier passt etwas anderes. Schau dir die Form an!'); else if (r === 'fest') bang(PART[p].n + ' ist doch fest!'); },
        draw() {
          if (side()) { const z = Math.round(v.z * 46), by = 142 - z, sh = s.p === 'heben' && v.z < .05 && clock % 3 < .5 ? Math.round(Math.sin(clock * 45)) : 0; F('#8a6200', 34, 32, 14, 122); F('#f5b700', 35, 33, 12, 120); F('#fff0a0', 35, 33, 3, 120); F('#8a6200', 194, 32, 14, 122); F('#f5b700', 195, 33, 12, 120); F('#fff0a0', 195, 33, 3, 120); F('#3a4046', 26, 150, 30, 5); F('#3a4046', 186, 150, 30, 5); drawCarSide(F, 61 + sh, by, car); F('#22282e', 40, by - 12, 34, 5); F('#22282e', 168, by - 12, 34, 5);
            F('#3a4046', LV.x - 12, 22, 24, 112); F('#7f8b99', LV.x - 10, 24, 20, 108); F('#22282e', LV.x - 3, 30, 6, 96); if (s.p === 'heben') wsUp(LV.x, 6); const hy = LV.y0 + (LV.y1 - LV.y0) * v.lv; wsDisc(F, LV.x, hy, 12, '#1a1a1a'); wsDisc(F, LV.x, hy, 10, '#e53935'); F('#ff9a8a', LV.x - 5, hy - 6, 6, 3); if (!hold && s.p !== 'fertig' && idle > 1) { if (s.p === 'heben') wsUp(LV.x - 24, hy - 16 - up); else drawArr(LV.x - 24, hy + 4 + up); } return; }
          F('#1a1d21', 14, 2, 248, 112); F(car.d, 16, 4, 244, 108); F('#565f68', 22, 8, 232, 100); F('#444c54', 22, 46, 232, 6); for (const [a, b] of [[24, 0], [24, 102], [208, 0], [208, 102]]) { F('#15181b', a, b, 36, 13); F('#343a40', a + 2, b + 2, 32, 2); }
          PART.forEach((_, i) => part(i, v.sh === i && v.shT > 0)); if (help && bl && !hold) { const i = s.l.find(q => KlapperLogik.loose(s, q)), p = PART[i]; frame(p.x - 1, p.y - 1, p.w + 2, p.h + 2); }
          if (help && bl) { const i = s.l.find(q => KlapperLogik.loose(s, q) && s.open >> q & 1); if (i !== undefined) { const q = toolH(s.fit[i]); wsRing2(q.x, q.y, 17); } }
          tray(50, 122, 180, 38); [0, 1, 2].forEach(i => fast(i, toolH(i).x, toolH(i).y, 2.4)); if (hold && !help && bl) { const o = s.l.filter(q => KlapperLogik.loose(s, q) && s.open >> q & 1); o.forEach(i => { const p = PART[i]; frame(p.x - 1, p.y - 1, p.w + 2, p.h + 2, '#ffd23f'); }); } drawBack((i, x, y) => fast(i, x, y, 2.4));
        }
      };
    })(),
    // ---------- Lampen-Test ----------
    lampen: (() => {
      const LP = [[20, 58, 24, 18], [108, 58, 24, 18], [20, 78, 24, 13], [108, 78, 24, 13], [168, 32, 22, 17], [256, 32, 22, 17], [168, 51, 22, 17], [256, 51, 22, 17], [168, 70, 22, 17], [256, 70, 22, 17]], mid = i => ({ x: LP[i][0] + LP[i][2] / 2, y: LP[i][1] + LP[i][3] / 2 }), btn = i => ({ x: 76 + i * 74, y: 138 }), bulbH = i => ({ x: 90 + i * 60, y: 137 }), BN = ['Licht!', 'Blinker!', 'Bremse!'], ON = ['#fff6b0', '#ffa21a', '#ff3b2f'], OFF = ['#cfd6dc', '#b5722a', '#8e2a24'];
      const lit = i => { const g = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[i]); if (LampenLogik.broken(s, i)) return false; return v.on === g && v.onT > 0 && (g !== 1 || Math.floor(clock * 3) % 2 === 0); };
      function bulb(k, x, y, sil) {                                      // Birnen: 0 Kugel, 1 lange Röhre, 2 Kerze mit zwei Stiften
        const c = a => sil || a, q = (col, a, b, w, h) => F(c(col), Math.round(x) + a, Math.round(y) + b, w, h);
        if (k === 0) { wsDisc(F, x, y - 5, 11, c('#8a6200')); wsDisc(F, x, y - 5, 9, c('#fff0a0')); q('#ffffff', -5, -11, 4, 4); q('#5c6670', -5, 5, 10, 9); q('#aab4be', -4, 7, 8, 2); q('#aab4be', -4, 10, 8, 2); }
        else if (k === 1) { q('#8a6200', -13, -6, 26, 12); q('#fff0a0', -11, -4, 22, 8); q('#ffffff', -9, -3, 10, 2); q('#5c6670', -18, -4, 6, 8); q('#5c6670', 12, -4, 6, 8); }
        else { for (let j = 0; j < 14; j++) { const w = j < 10 ? 1 + Math.round(j * .7) : 8 - (j - 10); q('#8a6200', -w - 1, -14 + j, 2 * w + 2, 1); if (j > 1 && j < 13) q('#fff0a0', -w + 1, -14 + j, Math.max(1, 2 * w - 2), 1); } q('#5c6670', -6, 0, 12, 7); q('#aab4be', -5, 7, 3, 8); q('#aab4be', 2, 7, 3, 8); }
      }
      return {
        L: LampenLogik, intro: 'Drück die Knöpfe! Welche Lampen bleiben dunkel?', init() { v = { on: -1, onT: 0, pr: 0 }; },
        update(dt) { const a = Math.floor(clock * 3), b = Math.floor((clock - dt) * 3); v.onT = Math.max(0, v.onT - dt); v.pr = Math.max(0, v.pr - dt); if (v.on === 1 && v.onT > 0 && a !== b) tone(a % 2 ? 900 : 1200, .03, 'square', .05); },
        down(x, y) {
          if (s.p === 'birne') { const i = closest(x, y, [0, 1, 2].map(bulbH), 26); if (i >= 0) { hold = { t: 'b', i, x, y }; sfx.click(); } else say('Welche Birne passt in das Loch?'); return; }
          const k = closest(x, y, [0, 1, 2].map(btn), 28); if (k >= 0 && LampenLogik.press(s, k)) { v.on = k; v.onT = 4; v.pr = .25; sfx.click(); say(BN[k]); return; }
          const i = closest(x, y, LP.map((_, j) => mid(j)), 16); if (i < 0) return; const r = LampenLogik.tap(s, i); if (r === 'ok') { v.onT = 0; good('Die ist kaputt! Welche Birne passt in das Loch?', 100); } else if (r === 'heil') { v.on = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[i]); v.onT = 3; bang('Die leuchtet doch! Such eine, die dunkel bleibt.'); } else if (r === 'test') { sfx.click(); say('Drück erst die Knöpfe unten. Dann siehst du, ob sie leuchtet.'); }
        },
        move(x, y) { hold.x = x; hold.y = y; },
        up() { const h = hold; if (Math.abs(h.x - 150) < 62 && h.y - UP < 112) { const g = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[s.cur]), r = LampenLogik.bulb(s, h.i); if (r === 'ok') { sfx.clod(); v.on = g; v.onT = 4; if (s.p === 'fertig') fin('Es leuchtet! Alle Lampen gehen wieder!'); else good('Es leuchtet wieder! Eine Lampe ist noch kaputt.'); return; } home(h, bulbH(h.i)); bang('Die passt nicht in das Loch!'); } else home(h, bulbH(h.i)); },
        draw() {
          for (const [x, back] of [[12, 0], [160, 1]]) { const w = 128, c = car; F('rgba(0,0,0,.25)', x + 4, 104, w - 4, 6); for (const a of [10, w - 28]) F('#15181b', x + a, 90, 18, 18); F(c.d, x + 18, 2, w - 36, 28); F(c.c, x + 20, 4, w - 40, 26); F('#9fe3ff', x + 24, 8, w - 48, 20); F('#ffffff', x + 28, 10, 18, 3); F(c.d, x + 2, 28, w - 4, 66); F(c.c, x + 4, 30, w - 8, 62); F(c.h, x + 4, 30, w - 8, 2); F('#3a4046', x + 2, 92, w - 4, 6); if (back) { F(c.d, x + 34, 40, w - 68, 1); F('#ffffff', x + 44, 72, 40, 12); F('#1a1a1a', x + 48, 76, 32, 4); F(c.d, x + 56, 48, 16, 3); } else { F('#22282e', x + 40, 58, 48, 20); for (let i = 0; i < 4; i++) F('#7f8b99', x + 42, 61 + i * 4, 44, 1); F('#ffffff', x + 46, 82, 36, 9); F('#1a1a1a', x + 50, 85, 28, 3); } if (c.x && c.b === 'klein') drawCarSign(F, c.x, x + 58, -6); }
          LP.forEach(([x, y, w, h], i) => { const g = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[i]), on = lit(i), red = g === 0 && i > 3; F('#1a1a1a', x - 1, y - 1, w + 2, h + 2); F(on ? red ? '#ff7a6a' : ON[g] : red ? '#a8504a' : OFF[g], x, y, w, h); F(on ? '#ffffff' : 'rgba(255,255,255,.35)', x + 2, y + 2, Math.round(w / 2), 2); if (on) { ctx.globalAlpha = .3; F(red ? '#ff7a6a' : ON[g], x - 5, y - 4, w + 10, h + 8); ctx.globalAlpha = 1; } });
          if (s.p === 'suchen' && help) { const i = s.x.find(q => LampenLogik.broken(s, q)), g = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[i]); if (bl) { if (s.seen >> g & 1) { const [x, y, w, h] = LP[i]; frame(x, y, w, h); } else wsRing2(btn(g).x, btn(g).y, 22); } }
          if (s.p !== 'birne') { F('#22282e', 28, 116, 244, 46); F('#3f4850', 30, 118, 240, 42); [0, 1, 2].forEach(i => { const q = btn(i), d = v.pr > 0 && v.on === i ? 2 : 0, on = v.on === i && v.onT > 0, X = q.x, Y = q.y + d; F('#15181b', X - 27, q.y - 15, 54, 32); F(on ? '#fff3b0' : '#e8edf1', X - 25, Y - 14, 50, 26); if (i === 0) { wsDisc(F, X - 5, Y - 1, 7, '#1a1a1a'); wsDisc(F, X - 5, Y - 1, 5, '#ffe066'); F(on ? '#fff3b0' : '#e8edf1', X - 13, Y - 9, 8, 17); F('#1a1a1a', X - 6, Y - 8, 2, 15); for (let j = 0; j < 3; j++) F('#c48a00', X + 6, Y - 6 + j * 5, 9, 2); } else if (i === 1) { for (let j = 0; j < 9; j++) { F('#ff8a00', X - 16 + j, Y - 1 - j, 1, 2 * j + 1); F('#ff8a00', X + 16 - j, Y - 1 - j, 1, 2 * j + 1); } F('#ff8a00', X - 7, Y - 4, 4, 7); F('#ff8a00', X + 4, Y - 4, 4, 7); } else { wsDisc(F, X, Y - 1, 10, '#e53935'); wsDisc(F, X, Y - 1, 8, '#ffffff'); F('#e53935', X - 1, Y - 7, 3, 7); F('#e53935', X - 1, Y + 2, 3, 3); } if (!(s.seen >> i & 1) && !help && idle > 2 && s.p === 'suchen') drawArr(X, q.y - 30 - up); }); return; }
          F('rgba(0,0,0,.35)', -300, -300, 900, 412); F('#1a1a1a', 96, 4, 108, 104); const g = LampenLogik.BTN.indexOf(LampenLogik.LAMPS[s.cur]); F(s.cur > 3 && g === 0 ? '#a8504a' : OFF[g], 98, 6, 104, 100); F('rgba(255,255,255,.3)', 102, 10, 60, 4); F('#e8edf1', 114, 24, 72, 68); bulb(s.sh[s.x.indexOf(s.cur)], 150, 58, '#22282e'); dash(114, 24, 72, 68);
          tray(56, 114, 188, 48); [0, 1, 2].forEach(i => { if (!moving(i)) bulb(i, bulbH(i).x, bulbH(i).y + 1); }); if (help && bl) { const q = bulbH(s.sh[s.x.indexOf(s.cur)]); wsRing2(q.x, q.y, 20); } drawBack((i, x, y) => bulb(i, x, y));
        }
      };
    })(),
    // ---------- Springt nicht an ----------
    batterie: (() => {
      const shelf = i => ({ x: 184 + i * 44, y: 34 }), CART = { x: 228, y: 112 }, pol = q => ({ x: [38, 98, 202, 262][q], y: 46 }), CH = [{ x: 58, y: 128 }, { x: 242, y: 128 }, { x: 116, y: 128 }, { x: 184, y: 128 }], KEY = { x: 150, y: 84 }, at = c => hold && hold.t === 'c' && hold.i === c ? { x: hold.x, y: hold.y - UP } : back && back.i === c && s.p === 'kabel' ? { x: back.x0 + (back.x1 - back.x0) * Math.min(1, back.t), y: back.y0 + (back.y1 - back.y0) * Math.min(1, back.t) } : s.c[c] >= 0 ? { x: pol(s.c[c]).x, y: pol(s.c[c]).y - 6 } : CH[c];
      const sign = (p, x, y, c, r = 5) => { x = Math.round(x); y = Math.round(y); F(c, x - r, y - 1, 2 * r + 1, 3); if (p) F(c, x - 1, y - r, 3, 2 * r + 1); };
      const bars = (n, x, y, w, col) => { for (let i = 0; i < 5; i++) { F('#1a1a1a', x + i * w, y, w - 1, 10); F(i < n ? col || '#7ed957' : '#4a5057', x + i * w + 1, y + 1, w - 3, 8); } };
      function small(i, x, y) { x = Math.round(x) - 19; y = Math.round(y) - 16; F('#1a1a1a', x, y + 4, 38, 28); F('#2f6fd0', x + 1, y + 5, 36, 26); F('#7fb0f5', x + 1, y + 5, 36, 2); F('#8d97a1', x + 5, y, 7, 5); F('#8d97a1', x + 26, y, 7, 5); bars(s.v[i], x + 2, y + 14, 7); }
      function big(x, col, hi, right, n) { F('#1a1a1a', x, 50, 96, 58); F(col, x + 2, 52, 92, 54); F(hi, x + 2, 52, 92, 3); for (const [a, p] of [[18, !right], [78, right]]) { F('#5c6670', x + a - 7, 40, 14, 12); F('#d5dce2', x + a - 5, 41, 10, 9); wsDisc(F, x + a, 68, 10, '#ffffff'); sign(p, x + a, 68, '#1a1a1a', 6); } bars(n, x + 18, 88, 12, n < 2 ? '#e53935' : ''); }
      const clampAt = (c, x, y) => { const p = c < 2, col = p ? '#d63a2f' : '#2b3138'; x = Math.round(x); y = Math.round(y); F('#1a1a1a', x - 8, y - 9, 16, 19); F(col, x - 7, y - 8, 14, 13); F('#c3ccd6', x - 6, y + 5, 4, 6); F('#c3ccd6', x + 2, y + 5, 4, 6); F('#ffffff', x - 6, y - 7, 12, 11); sign(p, x, y - 2, col, 4); };
      const cable = (a, b, col) => { const n = 26; let px = 0, py = 0; const m = Math.max(a.y, b.y) + 26; for (let i = 0; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * Math.min(m, 158) + t * t * b.y; if (i) pixLine(F, px, py, x, y, 3, col); px = x; py = y; } };
      return {
        L: BatterieLogik, intro: 'Die Batterie ist leer! Hol die Batterie, die am vollsten ist!', init() { v = { ch: 0, on: false, t: 0 }; },
        update(dt) { if (v.on) { v.t += dt; if (v.t < 1.4 && Math.floor(v.t * 9) !== Math.floor((v.t - dt) * 9)) tone(95 + v.t * 40, .07, 'sawtooth', .09); v.ch = Math.min(1, v.t / 1.4); if (v.t > 1.5 && !v.run) { v.run = true; for (let i = 0; i < 10; i++) tone(70 + i * 6, .16, 'sawtooth', .07, i * .1); BatterieLogik.go(s); fin('Brumm, brumm! Der Motor läuft wieder!'); } } },
        down(x, y) {
          if (s.p === 'holen') { const i = closest(x, y, [0, 1, 2].map(shelf), 26); if (i >= 0) { hold = { t: 's', i, x, y }; sfx.click(); } else say('Zieh die vollste Batterie auf den Wagen!'); return; }
          if (s.p === 'kabel') { const c = closest(x, y, CH, 26, i => s.c[i] < 0); if (c >= 0) { hold = { t: 'c', i: c, x, y }; sfx.click(); say(c < 2 ? 'Plus!' : 'Minus!'); } else say('Zieh die Klemmen an die Batterien! Plus an Plus, Minus an Minus.'); return; }
          if (s.p === 'starten' && !v.on) { if (near(x, y, KEY, 30)) { v.on = true; v.t = 0; sfx.click(); idle = 0; } else say('Drück auf den Startknopf!'); }
        },
        move(x, y) { hold.x = x; hold.y = y; },
        up() {
          const h = hold, X = h.x, Y = h.y - UP; if (h.t === 's') { if (Math.abs(X - CART.x) < 46 && Math.abs(Y - CART.y) < 34) { const r = BatterieLogik.take(s, h.i); if (r === 'ok') { sfx.clod(); good('Die ist ganz voll! Jetzt die Kabel: Plus an Plus und Minus an Minus!'); return; } home(h, shelf(h.i)); bang('Die ist nicht voll genug. Such die mit den meisten grünen Kästchen!'); } else home(h, shelf(h.i)); return; }
          const q = closest(X, Y, [0, 1, 2, 3].map(pol), 30, i => !s.c.includes(i)); if (q < 0) { home(h, CH[h.i]); return; } const r = BatterieLogik.clamp(s, h.i, q); if (r === 'ok') { sfx.load(); idle = 0; sparks(pol(q).x, pol(q).y - 6); if (s.p === 'starten') good('Alles richtig angeschlossen! Drück auf Start!'); } else { sparks(pol(q).x, pol(q).y - 6, '#ffffff', 16); noise(2000, 5000, .08, 2); home(h, CH[h.i]); bang(h.i < 2 ? 'Bzzt! Das ist Minus. Plus gehört an Plus!' : 'Bzzt! Das ist Plus. Minus gehört an Minus!'); }
        },
        draw() {
          if (s.p === 'holen') { drawCarSide(F, 12, 140, car); F('#1a1a1a', 111, 110, 18, 3); pixLine(F, 110, 109, 121, 88, 4, car.d); if (bl) { F('#e53935', 60, 66, 8, 2); F('#e53935', 60, 72, 8, 2); }
            F('#4a2f14', 158, 52, 138, 6); F('#8a5a2b', 158, 52, 138, 2); [0, 1, 2].forEach(i => { if (!moving(i)) small(i, shelf(i).x, shelf(i).y); }); F('#3a4046', 188, 130, 80, 7); F('#f5b700', 189, 131, 78, 4); for (const a of [198, 250]) { wsDisc(F, a, 142, 6, '#15181b'); wsDisc(F, a, 142, 2, '#aab4be'); } dash(204, 96, 48, 34); if (help && bl) { const q = shelf(s.v.indexOf(Math.max(...s.v))); frame(q.x - 20, q.y - 17, 40, 34); } drawBack(small); return; }
          big(20, car.c === '#d8432f' ? '#8a4a1f' : car.d, car.h, !!s.a, v.on ? Math.max(1, Math.round(v.ch * 5)) : 1); big(184, '#2f6fd0', '#7fb0f5', !!s.h, 5);
          F('#5a3b1c', 48, 6, 40, 22); F('#fff8e0', 49, 7, 38, 20); drawWorkshopIconCar(56, 9); if (v.run) for (let i = 0; i < 3; i++) F('rgba(120,130,140,.5)', 40 - i * 8, 10 + (Math.floor(clock * 8) + i) % 3 * 2, 6, 6);
          cable(at(2), at(3), '#1a1d21'); cable(at(0), at(1), '#d63a2f'); for (const c of [0, 1, 2, 3]) clampAt(c, at(c).x, at(c).y);
          if (s.p === 'kabel' && help && bl && !(back)) { const c = hold ? hold.i : [0, 1, 2, 3].find(i => s.c[i] < 0), q = BatterieLogik.free(s, c)[0]; if (!hold) wsRing2(CH[c].x, CH[c].y, 14); wsRing2(pol(q).x, pol(q).y, 13); }
          if (s.p === 'starten' || s.p === 'fertig') { wsDisc(F, KEY.x, KEY.y, 19, '#1a1a1a'); wsDisc(F, KEY.x, KEY.y, 17, v.on ? '#7ed957' : bl ? '#5cc04a' : '#3f9a35'); for (let j = -8; j <= 8; j++) F('#ffffff', KEY.x - 5, KEY.y + j, Math.round((9 - Math.abs(j)) * 1.5), 1); if (!v.on && idle > 1) drawArr(KEY.x, KEY.y - 36 - up); }
        }
      };
      function drawWorkshopIconCar(x, y) { F(car.d, x + 6, y + 1, 12, 7); F('#9fe3ff', x + 8, y + 2, 8, 4); F(car.c, x, y + 7, 25, 7); F(car.h, x, y + 7, 25, 1); wsDisc(F, x + 6, y + 14, 3, '#1a1a1a'); wsDisc(F, x + 19, y + 14, 3, '#1a1a1a'); }
    })(),
    // ---------- Beule herausziehen ----------
    beule: (() => {
      const RAD = [10, 15, 21], POS = [[42, 70], [84, 98], [172, 84]], dent = i => ({ x: POS[i][0] + s.j[i][0], y: POS[i][1] + s.j[i][1] }), cupH = i => ({ x: 262, y: [22, 66, 122][i] });
      function cup(k, x, y, st = 0) { const r = RAD[k]; x = Math.round(x); y = Math.round(y); wsDisc(F, x, y, r + 1, '#1a1a1a'); wsDisc(F, x, y, r, '#c0392b'); wsDisc(F, x - 1, y - 1, Math.round(r * .75), '#e8604f'); wsDisc(F, x, y, Math.max(4, Math.round(r * .42)), '#1a1a1a'); wsDisc(F, x, y, Math.max(3, Math.round(r * .42) - 1), '#f5b700'); }
      return {
        L: BeulenLogik, intro: 'Zieh den passenden Saugnapf auf eine Beule! Kleine Beule, kleiner Saugnapf.', init() { v = { p: 0, slips: 0, fx: 0, fy: 0, pop: 0 }; },
        update(dt) {
          v.pop = Math.max(0, v.pop - dt); if (s.on < 0) return; if (!hold || hold.t !== 'z') { v.p = Math.max(0, v.p - 60 * dt); return; } const q = dent(s.on), dx = hold.x - hold.x0, dy = hold.y - hold.y0, d = Math.hypot(dx, dy), w = Math.min(d, BeulenLogik.PULL + 8), n = BeulenLogik.pull(v.p, w, dt, v.slips * 10); if (d > 2) { v.fx = dx / d; v.fy = dy / d; }
          if (n < 0) { const k = s.z[s.on]; hold = null; BeulenLogik.slip(s); v.p = 0; v.slips++; tone(500, .12, 'sine', .15, 0, 120); idle = 0; back = { i: k, x0: q.x, y0: q.y, x1: cupH(k).x, y1: cupH(k).y, t: 0 }; say('Plopp, abgerutscht! Zieh ganz langsam!'); return; }
          if (n > v.p && Math.random() < .2) tone(120 + n * 4, .04, 'triangle', .05); v.p = n; if (v.p >= BeulenLogik.PULL - 1) { const i = s.on; hold = null; BeulenLogik.out(s); v.p = 0; v.pop = .5; tone(260, .16, 'sine', .2, 0, 900); sparks(q.x, q.y, '#ffffff', 18, 0); idle = 0; if (s.p === 'fertig') fin('Plong! Alle Beulen sind weg! Wie neu!'); else later(pick(['Plong! Die ist weg!', 'Plong! Ganz glatt!'])); }
        },
        down(x, y) {
          if (s.on >= 0) { if (near(x, y, dent(s.on), 34)) { hold = { t: 'z', x, y, x0: x, y0: y }; sfx.click(); } else say('Fass den Saugnapf an und zieh ganz langsam!'); return; }
          const i = closest(x, y, [0, 1, 2].map(cupH), 30); if (i >= 0) { hold = { t: 'n', i, x, y }; sfx.click(); } else if (s.p !== 'fertig') { const d = closest(x, y, [0, 1, 2].map(dent), 26, j => !(s.done >> j & 1)); say(d >= 0 ? 'Eine Beule! Welcher Saugnapf passt darauf?' : 'Zieh einen Saugnapf auf eine Beule!'); }
        },
        move(x, y) { hold.x = x; hold.y = y; },
        up() { const h = hold; if (h.t === 'z') return; const i = closest(h.x, h.y - UP, [0, 1, 2].map(dent), 30, j => !(s.done >> j & 1)); if (i < 0) { home(h, cupH(h.i)); return; } const r = BeulenLogik.put(s, i, h.i); if (r === 'ok') { tone(200, .08, 'sine', .2, 0, 90); v.p = 0; good('Der sitzt! Jetzt ganz langsam ziehen!', 100); return; } home(h, cupH(h.i)); bang(r === 'klein' ? 'Der ist zu klein für die große Beule!' : 'Der ist zu groß, da kommt Luft darunter!'); },
        draw() {
          const c = car; F(c.d, 4, 0, 222, 128); F(c.c, 6, 2, 218, 124); F('#5c6670', 14, 6, 202, 30); F('#9fe3ff', 16, 8, 96, 26); F('#9fe3ff', 118, 8, 96, 26); F('#ffffff', 22, 11, 34, 3); F('#ffffff', 124, 11, 34, 3); F(c.h, 6, 42, 218, 2); F(c.d, 114, 36, 2, 90); F(c.d, 92, 50, 16, 5); F(c.h, 93, 51, 14, 1); F(c.d, 196, 50, 16, 5); F(c.h, 197, 51, 14, 1); F('#3a4046', 4, 126, 222, 6); if (c.x && c.b === 'van') drawCarSign((k, a, b, w, h) => F(k, 12 + a * 2, 98 + b * 2, w * 2, h * 2), c.x, 0, 0);
          [0, 1, 2].forEach(i => { if (s.done >> i & 1) return; const q = dent(i), r = RAD[s.z[i]], k = s.on === i ? 1 - v.p / BeulenLogik.PULL : 1; ctx.globalAlpha = .75 * k; wsDisc(F, q.x, q.y + 2, r, c.h); ctx.globalAlpha = 1; wsDisc(F, q.x, q.y, r, c.c); ctx.globalAlpha = .16 * k; for (let j = 0; j < 5; j++) wsDisc(F, q.x, q.y - j * .4, Math.round(r * (1 - j * .17)), '#000000'); ctx.globalAlpha = 1; if (help && bl && s.on < 0 && i === [0, 1, 2].find(j => !(s.done >> j & 1))) { wsRing2(q.x, q.y, r + 3); const h = cupH(s.z[i]); wsRing2(h.x, h.y, r + 3); } });
          tray(232, 0, 62, 156); [0, 1, 2].forEach(i => { if (!moving(i) && !(s.on >= 0 && s.z[s.on] === i)) cup(i, cupH(i).x, cupH(i).y); });
          if (s.on >= 0) { const q = dent(s.on), x = q.x + v.fx * v.p * .5, y = q.y + v.fy * v.p * .5, hx = hold ? hold.x : x, hy = hold ? hold.y : y; if (hold && v.p > 1) { pixLine(F, q.x, q.y, hx, hy, 5, '#1a1a1a'); pixLine(F, q.x, q.y, hx, hy, 3, '#e8604f'); } cup(s.z[s.on], q.x + v.fx * v.p * .15, q.y + v.fy * v.p * .15); if (hold && v.p > 1) { wsDisc(F, hx, hy, 7, '#1a1a1a'); wsDisc(F, hx, hy, 5, '#f5b700'); }
            const by = q.y - RAD[s.z[s.on]] - 13; F('#1a1a1a', q.x - 26, by, 52, 9); F('#ffffff', q.x - 25, by + 1, 50, 7); F(hold && Math.hypot(hold.x - hold.x0, hold.y - hold.y0) - v.p > BeulenLogik.SLIP * .6 ? '#e53935' : '#7ed957', q.x - 25, by + 1, Math.round(50 * v.p / BeulenLogik.PULL), 7); if (!hold && idle > .8) drawArr(q.x, q.y + RAD[s.z[s.on]] + 2 + up); }
          drawBack((i, x, y) => { if (!hold || hold.t === 'n') cup(i, x, y); });
        }
      };
    })()
  };
  const drawArr = (x, y) => { ctx.save(); drawArrow(Math.round(x - 3), Math.round(y)); ctx.restore(); }, wsUp = (x, y) => { x = Math.round(x); y = Math.round(y); for (const [e, c] of [[1, '#5a3d00'], [0, '#ffd23f']]) { for (let j = 0; j < 6; j++) F(c, x - j - e, y + j - e, 2 * j + 1 + 2 * e, 1 + 2 * e); F(c, x - 1 - e, y + 6 - e, 3 + 2 * e, 6 + 2 * e); } };

  function fit() { const top = 62 / Math.max(1.2, Math.min(innerWidth / (SW + 8), innerHeight / (SH + 32))); wsFit(SW + 8, SH + 32); const t = Math.min(H - SH - 2, Math.max(24, Math.ceil(top))); ox = Math.round((W - SW) / 2); oy = Math.round(t + Math.max(0, H - SH - 4 - t) / 2); hold = null; back = null; }
  function start(k, a, done, st) { kind = k; car = a; cb = done; J = JOBS[k]; s = st || J.L.start(); idle = 0; clock = 0; endT = -1; J.init(); fit(); clearTimeout(sayT); later(J.intro, 350); }
  function stop() { clearTimeout(sayT); J = null; hold = null; back = null; }
  function update(dt) {
    if (!J) return; clock += dt; idle += dt; bl = Math.floor(clock * 3.6) % 2; up = Math.round(Math.abs(Math.sin(clock * 4.5)) * 4); help = endT < 0 && (J.L.hint(s) || idle > 14); if (back && (back.t += dt * 3.6) >= 1) back = null; J.update(dt); if (!J) return; if (endT >= 0 && (endT += dt) > 2.4) { const f = cb; stop(); f(); }
  }
  function pointer(type, x, y) {
    if (!J || endT >= 0) return true; x -= ox; y -= oy; if (type === 'down') { if (back) back = null; if (idle < 14) idle = 0; J.down(x, y); if (hold) idle = 0; } else if (hold) { if (type === 'move') { J.move(x, y); if (hold) idle = Math.min(idle, 3); } else { const h = hold; J.up(x, y); if (hold === h) hold = null; } } return true;
  }
  function draw(t) {
    if (!J) return; F = R; const fl = oy + 118; R('#e6ebef', 0, 0, W, H); for (let y = fl - 22; y > -12; y -= 12) R('#d8dfe5', 0, y, W, 1); for (let x = ox % 18; x < W; x += 18) R('#d8dfe5', x, 0, 1, fl); R('#2a6fdb', 0, fl - 12, W, 5); R('#8a939b', 0, fl, W, 3); R('#a3a8ad', 0, fl + 3, W, H); for (let x = 0; x < W; x += 20) R('#969ba0', x + (ox % 20), fl + 3, 1, H); for (let y = fl + 18; y < H; y += 16) R('#969ba0', 0, y, W, 1);
    ctx.save(); ctx.translate(ox, oy); J.draw(t); ctx.restore();
  }
  return { start, stop, update, draw, pointer, fit, get on() { return !!J; }, get kind() { return kind; }, hush() { clearTimeout(sayT); }, _dbg: () => ({ kind, s: s && JSON.parse(JSON.stringify(s)), v, ox, oy, endT, hold: !!hold, back: !!back, help }), _idle: () => { idle = 20; } };
})();
