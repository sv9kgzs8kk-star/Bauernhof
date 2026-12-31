/* Regeln des gemeinsamen Einsatzes DINO-BALLON (ohne Grafik). Prüfen mit: node pruefen.js */
const DinoLogik = (() => {
  const HINT_AT = 2, ORDER = ['heli', 'rw'], RAD = 15, RING = 38, REACH = 78, PLUGS = 4, CELL = { w: 8, h: 4 }, BOXES = [{ w: 2, h: 2 }, { w: 4, h: 1 }, { w: 1, h: 4 }], FOLDS = 3, B0 = { x0: 40, x1: 224, y0: 40, y1: 164 };
  // Drei Strecken: start, goal, way = Hilfsweg, box = Hindernisse (x, y, w, h), rad = Windrad, wind = Seitenwind (nach oben)
  const STAGES = [
    { start: [56, 108], goal: [212, 104], way: [[212, 104]], box: [], wind: 0 },
    { start: [58, 50], goal: [218, 112], way: [[72, 111], [172, 111], [218, 112]], box: [[108, -60, 38, 142], [108, 142, 44, 130]], wind: 0 },
    { start: [56, 150], goal: [214, 52], way: [[90, 160], [176, 160], [212, 124], [214, 52]], box: [], rad: [132, 92, 34], wind: -5 }];
  const start = () => ({ ph: 0, box: BOXES[Math.floor(Math.random() * BOXES.length)], f: 0, st: 0, w: 0, x: STAGES[0].start[0], y: STAGES[0].start[1], vx: 0, vy: 0, cool: 0, plugs: Array(PLUGS).fill(false), cloth: { w: CELL.w, h: CELL.h, hist: [] } });
  const turn = (s, k) => { if (ORDER[s.ph] === k) { s.f = 0; return true; } s.f++; return false; };
  // Ein Zeitschritt: a = Winkel, unter dem der Hubschrauber neben dem Ballon steht und pustet (null = pustet nicht). Rückgabe 'boing', 'ziel' oder ''
  function step(s, a, dt) {
    const S = STAGES[s.st], D = 1.7, P = 62; let r = ''; s.cool = Math.max(0, s.cool - dt);
    if (a !== null) { s.vx -= Math.cos(a) * P * dt; s.vy -= Math.sin(a) * P * dt; } s.vy += S.wind * dt; s.vx -= s.vx * D * dt; s.vy -= s.vy * D * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const bounce = (nx, ny, hard) => { const v = s.vx * nx + s.vy * ny; if (v < 0) { s.vx -= 1.8 * v * nx; s.vy -= 1.8 * v * ny; } if (hard && s.cool <= 0 && v < -4) { s.cool = 1.6; s.f++; r = 'boing'; } };
    if (s.x < B0.x0) { s.x = B0.x0; bounce(1, 0); } if (s.x > B0.x1) { s.x = B0.x1; bounce(-1, 0); } if (s.y < B0.y0) { s.y = B0.y0; bounce(0, 1); } if (s.y > B0.y1) { s.y = B0.y1; bounce(0, -1); }   // so weit vom Rand, dass der Hubschrauber immer dahinter passt
    for (const [x, y, w, h] of S.box) { const qx = Math.max(x, Math.min(x + w, s.x)), qy = Math.max(y, Math.min(y + h, s.y)), d = Math.hypot(s.x - qx, s.y - qy); if (d < RAD) { let nx, ny; if (d > .01) { nx = (s.x - qx) / d; ny = (s.y - qy) / d; } else { nx = s.x < x + w / 2 ? -1 : 1; ny = 0; } s.x = qx + nx * RAD; s.y = qy + ny * RAD; bounce(nx, ny, true); } }
    if (S.rad) { const [x, y, q] = S.rad, d = Math.hypot(s.x - x, s.y - y) || 1; if (d < q + RAD) { const nx = (s.x - x) / d, ny = (s.y - y) / d; s.x = x + nx * (q + RAD); s.y = y + ny * (q + RAD); bounce(nx, ny, true); } }
    while (s.w < S.way.length - 1 && (Math.hypot(S.way[s.w][0] - s.x, S.way[s.w][1] - s.y) < 20)) s.w++;
    if (Math.hypot(S.goal[0] - s.x, S.goal[1] - s.y) < 15) return 'ziel'; return r;
  }
  function next(s) { if (s.st >= STAGES.length - 1) return false; s.st++; s.w = 0; s.f = 0; const p = STAGES[s.st].start; s.x = p[0]; s.y = p[1]; s.vx = s.vy = 0; return true; }
  function hint(s) { const S = STAGES[s.st], q = S.way[s.w], dx = q[0] - s.x, dy = q[1] - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(30, d * 1.4), ax = dx / d * k - s.vx, ay = dy / d * k - s.vy - S.wind * .6; return Math.atan2(-ay, -ax); }   // Winkel, unter dem der Hubschrauber stehen soll
  // Falten: jedes Mal in einer Richtung halb so groß, höchstens FOLDS Mal (sonst zu dick). Es gibt genau eine passende Mischung aus 'w' und 'h', die Reihenfolge ist egal; Aufklappen geht immer
  const lg = (a, b) => Math.round(Math.log2(a / b)), soll = s => ({ w: lg(CELL.w, s.box.w), h: lg(CELL.h, s.box.h) }), ist = (s, d) => s.cloth.hist.filter(q => q === d).length;
  function fold(s, dir) { const c = s.cloth; if (c.hist.length >= FOLDS) return 'dick'; if (c[dir] < 2) return 'klein'; c[dir] /= 2; c.hist.push(dir); return 'ok'; }
  function unfold(s) { const d = s.cloth.hist.pop(); if (!d) return false; s.cloth[d] *= 2; return true; }
  const fits = s => s.cloth.w <= s.box.w && s.cloth.h <= s.box.h, need = s => { const q = soll(s); return ist(s, 'w') > q.w || ist(s, 'h') > q.h ? 'auf' : ist(s, 'w') < q.w ? 'w' : ist(s, 'h') < q.h ? 'h' : ''; };   // nächster richtiger Handgriff
  return { HINT_AT, ORDER, RAD, RING, REACH, PLUGS, CELL, BOXES, FOLDS, STAGES, start, turn, step, next, hint, fold, unfold, fits, need };
})();
if (typeof module !== 'undefined') module.exports = DinoLogik;
