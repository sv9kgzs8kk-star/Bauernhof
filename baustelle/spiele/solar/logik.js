/* =====================================================================
   REGELN: SOLARDACH DER RETTUNGSWACHE (ohne Grafik; geprüft mit node pruefen.js)
   Flachdach von oben, 6 × 4 Felder. 4 Felder sind belegt (Lüfter, Dachluke, Antenne, Blaulicht; je Dach anders, LAYOUTS).
   7 Paneele (2 × groß 2×2, 2 × lang 3×1, 3 × kurz 2×1) füllen die übrigen 20 Felder genau. Lange und kurze lassen sich drehen.
   Keine Sackgasse (wie beim Planieren): ein Paneel wird nur angenommen, wenn die restlichen danach noch hineinpassen.
   ===================================================================== */
const SolarLogik = (() => {
  const W = 6, H = 4, HINT_AT = 2;
  const PIECES = [[2, 2], [2, 2], [3, 1], [3, 1], [2, 1], [2, 1], [2, 1]];   // [Breite, Höhe] ungedreht
  // belegte Felder je Dach: [x, y, Art] (Art: 'fan' Lüfter, 'hatch' Dachluke, 'ant' Antenne, 'light' Blaulicht)
  const LAYOUTS = [
    [[0, 0, 'light'], [5, 0, 'light'], [2, 2, 'fan'], [4, 3, 'hatch']],
    [[0, 3, 'hatch'], [3, 0, 'ant'], [5, 0, 'light'], [2, 2, 'fan']],
    [[1, 1, 'fan'], [5, 3, 'hatch'], [0, 0, 'light'], [4, 1, 'ant']]
  ];
  const size = (i, r) => { const [w, h] = PIECES[i]; return r & 1 ? [h, w] : [w, h]; };
  const square = i => PIECES[i][0] === PIECES[i][1];
  function grid(s, skip = -1) {                         // 0 frei, 1 belegt
    const g = new Array(W * H).fill(0);
    for (const [x, y] of LAYOUTS[s.l]) g[y * W + x] = 1;
    s.p.forEach((q, i) => { if (q && i !== skip) { const [w, h] = size(i, q.r); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) g[(q.y + yy) * W + q.x + xx] = 1; } });
    return g;
  }
  function fits(g, i, x, y, r) {
    const [w, h] = size(i, r);
    if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (g[(y + yy) * W + x + xx]) return false;
    return true;
  }
  const mark = (g, i, x, y, r, v) => { const [w, h] = size(i, r); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) g[(y + yy) * W + x + xx] = v; };
  // Lösung für die restlichen Paneele finden (Feld für Feld von oben links); gibt { i: {x,y,r} } oder null
  function solve(g, rest) {
    const k = g.indexOf(0);
    if (k < 0) return rest.length ? null : {};
    const x = k % W, y = (k / W) | 0, tried = new Set();
    for (const i of rest) {
      const key = PIECES[i].join();
      for (const r of square(i) ? [0] : [0, 1]) {
        if (tried.has(key + r)) continue; tried.add(key + r);
        if (!fits(g, i, x, y, r)) continue;
        mark(g, i, x, y, r, 1);
        const sub = solve(g, rest.filter(j => j !== i));
        mark(g, i, x, y, r, 0);
        if (sub) { sub[i] = { x, y, r }; return sub; }
      }
    }
    return null;
  }
  const rest = s => PIECES.map((_, i) => i).filter(i => !s.p[i]);
  function start(l) { return { l: ((l | 0) % LAYOUTS.length + LAYOUTS.length) % LAYOUTS.length, p: PIECES.map(() => null), rot: PIECES.map(() => 0), fails: 0 }; }
  function rotate(s, i) { if (!s.p[i] && !square(i)) s.rot[i] ^= 1; return s.rot[i]; }
  // Paneel i mit seiner aktuellen Drehung bei (x, y) ablegen: 'ok' | 'turn' (passt nur gedreht) | 'out' (passt nicht) | 'block' (Sackgasse)
  function drop(s, i, x, y) {
    if (s.p[i]) return 'out';
    const g = grid(s), r = s.rot[i];
    if (!fits(g, i, x, y, r)) { s.fails++; return !square(i) && fits(g, i, x, y, r ^ 1) ? 'turn' : 'out'; }
    mark(g, i, x, y, r, 1);
    if (!solve(g, rest(s).filter(j => j !== i))) { s.fails++; return 'block'; }
    s.p[i] = { x, y, r }; s.fails = 0;
    return 'ok';
  }
  // Hinweis: wohin Paneel i passt (mit Drehung), passend zu den schon gelegten
  function hint(s, i) {
    if (s.p[i]) return null;
    const g = grid(s), sol = solve(g, rest(s));
    if (sol && sol[i]) return sol[i];
    // Paneel ist gleich groß wie ein anderes: dessen Platz nehmen
    for (const j in sol || {}) if (PIECES[j].join() === PIECES[i].join()) return sol[j];
    return null;
  }
  const done = s => s.p.every(Boolean);
  const pack = s => ({ l: s.l, p: s.p.map(q => q ? q.x + ',' + q.y + ',' + q.r : '').join(';'), o: s.rot.join(''), f: s.fails });
  function restore(x) {
    const s = start(x && x.l);
    if (!x) return s;
    if (typeof x.p === 'string') x.p.split(';').forEach((t, i) => { if (t && i < PIECES.length) { const [a, b, c] = t.split(',').map(Number); s.p[i] = { x: a, y: b, r: c }; s.rot[i] = c; } });
    if (typeof x.o === 'string') for (let i = 0; i < PIECES.length; i++) if (!s.p[i]) s.rot[i] = (+x.o[i] || 0) & 1;
    s.fails = x.f | 0;
    // kaputter Stand (passt nicht mehr zusammen): neu anfangen
    const g = new Array(W * H).fill(0); for (const [a, b] of LAYOUTS[s.l]) g[b * W + a] = 1;
    for (let i = 0; i < PIECES.length; i++) { const q = s.p[i]; if (!q) continue; if (!fits(g, i, q.x, q.y, q.r)) return start(s.l); mark(g, i, q.x, q.y, q.r, 1); }
    if (!solve(g, rest(s))) return start(s.l);
    return s;
  }
  return { W, H, HINT_AT, PIECES, LAYOUTS, size, square, grid, fits, solve, start, rotate, drop, hint, done, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = SolarLogik;
