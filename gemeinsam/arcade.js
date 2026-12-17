/* Spielautomat (Michael 17.12., #181): steht in Feuerwache und Rettungswache, um die Zeit bis zum Alarm zu überbrücken.
   Wie beim Fernseher: hinlaufen, der Bildschirm wird groß. Die Seite darunter läuft weiter (Alarm-Zeit läuft im Hintergrund);
   kommt der Alarm, ruft die Wache Arcade.alarm() und der Automat geht zu. Keine Sterne.
   Spiele: FEUER (Flammen in Fenstern antippen), KATZEN (mit dem Sprungtuch fangen), DINO (T-Rex springt), MEMORY.
   Jede Runde ein anderes Spiel (Kartenstapel in localStorage `arcade.stapel`) und eine andere Variante (`arcade.v.<spiel>`).
   Kein Verlieren: Fehler kosten nichts, eine Runde endet nach der Zeit (Memory: wenn alle Paare gefunden sind).
   Einbinden: <script src="../gemeinsam/arcade.js?v=…"> nach basis.js; Wache zeichnet den Kasten mit Arcade.drawCabinet(R, x, y, time)
   (Größe Arcade.CW × Arcade.CH), öffnet mit Arcade.open() und ruft beim Alarm Arcade.alarm(). */
const Arcade = (() => {
  const SW = 192, SH = 128;                       // Bildschirm in Logik-Pixeln
  const BZ = 8, TOP = 16;                        // Rahmen um den Bildschirm, oben Schild
  const ROUND = 32;                               // Sekunden je Runde
  const GAMES = ['feuer', 'katzen', 'dino', 'memory'];
  const NAME = { feuer: ['FEUER LÖSCHEN', 'Feuer löschen'], katzen: ['KATZEN FANGEN', 'Katzen fangen'], dino: ['DINO-LAUF', 'Dino-Lauf'], memory: ['MEMORY', 'Memory'] };
  const VARIANTS = { feuer: 4, katzen: 4, dino: 4, memory: 3 };
  if (typeof WORDS !== 'undefined') Object.assign(WORDS, { arcade: ['SPIELAUTOMAT', 'Spielautomat'] });

  let el = null, c = null, sc = 1, ox = 0, oy = 0, open = false, raf = 0, last = 0, onClose = null;
  let st = null;                                  // { ph: 'intro'|'play'|'end'|'alarm'|'bye', t, key, v, g, score }
  let fx = [];                                    // Teilchen im Bildschirm { x, y, vx, vy, life, col, grav }

  // ---------- kleine Pixelschrift 3 × 5 ----------
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101',
    N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', Y: '101101010010010', Z: '111001010100111', 'Ö': '101000111101111',
    'Ä': '101000010111101', 'Ü': '101000101101111', '-': '000000111000000', '!': '010010010000010', ' ': '000000000000000',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111',
    6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
  function text(P, s, x, y, col, u = 1, shadow = null) {
    s = String(s);
    const pass = (c2, d) => { let cx = x; for (const ch of s) { const g = FONT[ch] || FONT[' '];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') P(c2, cx + i * u + d, y + j * u + d, u, u);
      cx += 4 * u; } };
    if (shadow) pass(shadow, Math.max(1, Math.round(u / 2)));   // erst der Schatten, dann die Schrift (sonst überdeckt der Schatten die Buchstaben)
    pass(col, 0);
  }
  const textW = (s, u = 1) => String(s).length * 4 * u - u;

  // ---------- Bildchen ----------
  const pix = (P, rows, x, y, pal, u = 1, flip = false) => rows.forEach((row, j) => { const n = row.length;
    for (let i = 0; i < n; i++) { const ch = row[i]; if (ch !== '.' && pal[ch]) P(pal[ch], x + (flip ? n - 1 - i : i) * u, y + j * u, u, u); } });
  const TREX = [[
    '.........kkkkkk.', '........kgggggkk', '........kgwkgggk', '........kgggggggk', '........kggggkkk.', '.k......kggggkkk.', '.kk....kggggggk..', '.kgk..kgggggg.k..',
    '.kggkkgggggggk...', '..kgggggggggk....', '...kggggggggk....', '....kggggggk.....', '.....kgk.kgk.....', '.....kk...kgk....' ], [
    '.........kkkkkk.', '........kgggggkk', '........kgwkgggk', '........kgggggggk', '........kggggkkk.', '.k......kggggkkk.', '.kk....kggggggk..', '.kgk..kgggggg.k..',
    '.kggkkgggggggk...', '..kgggggggggk....', '...kggggggggk....', '....kggggggk.....', '.....kgk.kgk.....', '....kgk...kk.....' ]];
  const CAT = ['k......k', 'kok..kok', 'kookkook', 'kowoowok', 'kooookok', '.kooook.', '..kkkk..'];
  const SYMS = [                                  // Memory: 9 × 9
    { pal: { y: '#ffd23f', k: '#a8740a' }, rows: ['....k....', '...kyk...', '...kyk...', 'kkkyyykkk', 'kyyyyyyyk', '.kyyyyyk.', '.kyykyyk.', 'kyk...kyk', 'kk.....kk'] },
    { pal: { r: '#e74c3c', k: '#8e1f1f', w: '#ffb3a8' }, rows: ['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'] },
    { pal: { b: '#3fa9f5', k: '#1c5e9e', w: '#ffffff' }, rows: ['.........', '...kkkk..', 'k.kbbbbk.', 'kkbbbwbbk', 'kbbbbbbbk', 'kkbbbbbbk', 'k.kbbbbk.', '...kkkk..', '.........'] },
    { pal: { g: '#5cb64f', k: '#2e6b2a', b: '#7a4a24' }, rows: ['...kkk...', '..kgggk..', '.kgggggk.', 'kgggggggk', 'kgggggggk', '.kkgggkk.', '...kbk...', '...kbk...', '..kkkkk..'] },
    { pal: { r: '#e03b3b', k: '#222222', w: '#9fe3ff', y: '#ffd23f' }, rows: ['.........', '..kkkkk..', '.krwwwrk.', 'krrrrrrrk', 'yrrrrrrry', 'krrrrrrrk', '.kk...kk.', '.kk...kk.', '.........'] },
    { pal: { o: '#ff8a3c', k: '#a04a10', y: '#ffd23f' }, rows: ['y...y...y', '.y.....y.', '..kkkkk..', '.koooook.', 'ykoooooky', '.koooook.', '..kkkkk..', '.y.....y.', 'y...y...y'] },
  ];

  // ---------- Bildschirm-Fenster ----------
  function ensure() {
    if (el) return;
    el = document.createElement('canvas'); el.id = 'arcade';
    Object.assign(el.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', zIndex: 60, imageRendering: 'pixelated', touchAction: 'none', display: 'none' });
    document.body.appendChild(el); c = el.getContext('2d');
    el.addEventListener('pointerdown', e => { e.preventDefault(); if (typeof initAudio === 'function') initAudio(); if (typeof sayUnlock === 'function') try { sayUnlock(); } catch (_) {}
      try { el.setPointerCapture(e.pointerId); } catch (_) {} pointer('down', e); });
    el.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') pointer('move', e); });
    ['pointerup', 'pointercancel'].forEach(ev => el.addEventListener(ev, e => pointer('up', e)));
    addEventListener('resize', () => open && size());
  }
  function size() {
    const vw = innerWidth, vh = innerHeight, needW = SW + 2 * BZ, needH = SH + BZ + TOP;
    const k = Math.min(vw * 0.98 / needW, vh * 0.98 / needH); sc = Math.max(1, k >= 4 ? Math.floor(k) : k);   // große Bildschirme ganzzahlig, Handy quer so groß wie möglich
    el.width = Math.ceil(vw / sc); el.height = Math.ceil(vh / sc);
    ox = Math.round((el.width - SW) / 2); oy = Math.round((el.height - SH + TOP - BZ) / 2);
  }
  const P = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(ox + x), Math.round(oy + y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const PA = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };   // ohne Bildschirm-Versatz
  const closeBtn = () => ({ x: ox + SW + BZ - 20, y: oy - TOP + 1, w: 17, h: 14 });
  function pointer(type, e) {
    if (!open) return;
    const x = e.clientX / innerWidth * el.width, y = e.clientY / innerHeight * el.height;
    if (type === 'down') { const b = closeBtn(); if (x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4) { close(); return; } }
    const sx = x - ox, sy = y - oy;
    if (!st) return;
    if (st.ph === 'end' && type === 'down' && st.t > 1.6) { const p = playBtn(); if (sx > p.x - 6 && sx < p.x + p.w + 6 && sy > p.y - 6 && sy < p.y + p.h + 6) { next(); return; } }
    if (st.ph === 'intro' && type === 'down' && st.t > 0.4) { st.ph = 'play'; st.t = 0; return; }
    if (st.ph !== 'play' || !st.g) return;
    if (type === 'down' && st.g.down) st.g.down(sx, sy);
    if (type === 'move' && st.g.move) st.g.move(sx, sy);
    if (type === 'up' && st.g.up) st.g.up(sx, sy);
  }
  const playBtn = () => ({ x: SW / 2 - 18, y: SH - 40, w: 36, h: 26 });

  // ---------- Ablauf ----------
  function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  function pickGame() {                           // Kartenstapel: jedes Spiel einmal, dann neu gemischt, nie zweimal dasselbe hintereinander
    let stack = lsGet('arcade.stapel', []).filter(k => GAMES.includes(k)); const lastK = lsGet('arcade.letztes', null);
    if (!stack.length) { stack = GAMES.slice().sort(() => Math.random() - 0.5); if (stack[0] === lastK && stack.length > 1) stack.push(stack.shift()); }
    const k = stack.shift(); lsSet('arcade.stapel', stack); lsSet('arcade.letztes', k); return k;
  }
  function pickVariant(k) {
    const n = VARIANTS[k], lastV = lsGet('arcade.v.' + k, -1); let v;
    do v = Math.floor(Math.random() * n); while (v === lastV && n > 1);
    lsSet('arcade.v.' + k, v); return v;
  }
  function next() {
    const key = pickGame(), v = pickVariant(key);
    fx = []; st = { ph: 'intro', t: 0, key, v, score: 0, g: null };
    st.g = MAKE[key](v);
    if (typeof say === 'function') say(NAME[key][1]);
    if (typeof tone === 'function') { tone(523, .1, 'square', .05); tone(784, .15, 'square', .05, .1); }
  }
  function finish() {
    if (st.ph !== 'play') return;
    st.ph = 'end'; st.t = 0;
    if (typeof sfx !== 'undefined') sfx.win();
    if (typeof say === 'function') setTimeout(() => open && say(st.score > 0 ? 'Super! ' + st.score : 'Super!'), 400);
    for (let i = 0; i < 50; i++) fx.push({ x: Math.random() * SW, y: -Math.random() * 30, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 40, life: 3, col: ['#ffd23f', '#e74c3c', '#3fa9f5', '#7ed957', '#ff8ad8'][i % 5], grav: 20 });
  }
  const point = () => { st.score++; if (typeof tone === 'function') tone(880 + Math.min(10, st.score) * 40, .08, 'square', .05); };

  function openArcade(opts = {}) {
    ensure(); onClose = opts.onClose || null;
    if (open) return; open = true; el.style.display = 'block'; size(); next();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function close() {
    if (!open) return; open = false; el.style.display = 'none'; cancelAnimationFrame(raf); st = null; fx = [];
    if (typeof tone === 'function') tone(440, .08, 'square', .05, 0, 220);
    const cb = onClose; onClose = null; if (cb) cb();
  }
  function alarm() { if (!open || !st || st.ph === 'alarm') return; st.ph = 'alarm'; st.t = 0; }
  function loop(now) {
    if (!open) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st) { st.t += dt;
      if (st.ph === 'play' && st.g) { st.g.update(dt); if (st.g.timed !== false && st.t >= ROUND) finish(); }
      if (st.ph === 'intro' && st.t > 2.2) { st.ph = 'play'; st.t = 0; }
      if (st.ph === 'alarm' && st.t > 1.6) { close(); return; } }
    for (const p of fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; }
    fx = fx.filter(p => p.life > 0);
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  // ---------- Zeichnen: Gehäuse um den Bildschirm ----------
  function draw(time) {
    c.fillStyle = 'rgba(10,12,30,.82)'; c.fillRect(0, 0, el.width, el.height);
    const x0 = ox - BZ, y0 = oy - TOP, w0 = SW + 2 * BZ, h0 = SH + BZ + TOP;
    PA('#1b1040', x0 - 2, y0 - 2, w0 + 4, h0 + 4); PA('#3a1f8a', x0, y0, w0, h0); PA('#5a35c0', x0, y0, w0, 2);
    for (let i = 0; i < 2; i++) PA(i ? '#ff4fa8' : '#3fd0ff', x0 + 2 + i * 3, y0 + TOP, 2, h0 - TOP - 3);   // Leuchtstreifen links/rechts
    for (let i = 0; i < 2; i++) PA(i ? '#ff4fa8' : '#3fd0ff', x0 + w0 - 4 - i * 3, y0 + TOP, 2, h0 - TOP - 3);
    for (let i = 0; i < 14; i++) PA(Math.floor(time / 180 + i) % 3 ? '#ffd23f' : '#fff4b0', x0 + 10 + i * ((w0 - 46) / 13), y0 + 2, 2, 2);   // Lämpchen oben
    PA('#0a0a14', ox - 2, oy - 2, SW + 4, SH + 4);
    // Schließen-Knopf (rot, weißes X)
    const b = closeBtn(); PA('#7a1010', b.x, b.y + 1, b.w, b.h); PA('#e03b3b', b.x, b.y, b.w, b.h - 1);
    for (let i = 0; i < 7; i++) { PA('#ffffff', b.x + 5 + i, b.y + 3 + i, 2, 1); PA('#ffffff', b.x + 11 - i, b.y + 3 + i, 2, 1); }
    c.save(); c.beginPath(); c.rect(ox, oy, SW, SH); c.clip();
    if (st) drawScreen(time);
    for (const p of fx) P(p.col, p.x, p.y, 2, 2);
    for (let y = 0; y < SH; y += 2) P('rgba(0,0,0,.08)', 0, y, SW, 1);   // Bildschirm-Linien
    c.restore();
    if (st && st.ph !== 'alarm') {                // Name des Spiels oben im Schild
      const n = NAME[st.key][0], tw = textW(n, 2); text((col, x, y, w, h) => PA(col, x, y, w, h), n, Math.round(ox + (SW - tw) / 2), y0 + 5, '#ffffff', 2, '#1b1040');
    }
  }
  function drawScreen(time) {
    const ph = st.ph;
    if (ph === 'alarm') {
      const on = Math.floor(st.t * 6) % 2; P(on ? '#e03b3b' : '#1c5eff', 0, 0, SW, SH);
      const s = 'ALARM!', tw = textW(s, 5); text(P, s, (SW - tw) / 2, SH / 2 - 12, '#ffffff', 5, '#000000'); return;
    }
    st.g.draw(time);
    if (st.g.timed !== false && ph === 'play') {  // Zeitbalken oben
      const k = Math.max(0, 1 - st.t / ROUND); P('rgba(0,0,0,.45)', 4, 3, SW - 40, 5); P(k < 0.2 ? '#ff6b4a' : '#7ed957', 5, 4, (SW - 42) * k, 3);
    }
    if (ph === 'play' || ph === 'end') {          // Punkte oben rechts mit Stern-Pokal
      P('rgba(0,0,0,.45)', SW - 33, 2, 30, 9); pix(P, ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], SW - 31, 4, { y: '#ffd23f' });
      text(P, st.score, SW - 24, 4, '#ffffff');
    }
    if (ph === 'intro') {
      P('rgba(0,0,0,.55)', 0, 0, SW, SH);
      const n = NAME[st.key][0], u = textW(n, 3) > SW - 10 ? 2 : 3, tw = textW(n, u);
      text(P, n, (SW - tw) / 2, SH / 2 - 14, '#ffd23f', u, '#000');
      const k = Math.floor(st.t * 3) % 2; if (k) for (let i = 0; i < 3; i++) P('#ffffff', SW / 2 - 8 + i * 7, SH / 2 + 12, 3, 3);
    }
    if (ph === 'end') {
      P('rgba(0,0,0,.45)', 0, 0, SW, SH);
      const s = 'SUPER!', tw = textW(s, 4); text(P, s, (SW - tw) / 2, 22, '#ffd23f', 4, '#000');
      const sc2 = String(st.score), w2 = textW(sc2, 3) + 14;
      pix(P, ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], (SW - w2) / 2, 50, { y: '#ffd23f' }, 2); text(P, sc2, (SW - w2) / 2 + 14, 50, '#ffffff', 3, '#000');
      if (st.t > 1.6) { const p = playBtn(), j = Math.abs(Math.sin(time / 200)) * 2;
        P('#1f7a2a', p.x, p.y + 2 - j, p.w, p.h); P('#3fbf4f', p.x, p.y - j, p.w, p.h - 2);
        for (let i = 0; i < 8; i++) P('#ffffff', p.x + 14 + i, p.y + 5 + i * 0.5 - j, 1, 14 - i * 1.6 + 0.5); }
    }
  }

  // ---------- Spiel FEUER: Flammen in den Fenstern antippen ----------
  // Varianten: 0 rotes Haus 3 × 2, 1 gelbes Haus 4 × 2 mit Katze, 2 blaues Hochhaus 4 × 3 schneller, 3 Holzhaus 3 × 2 mit Katze
  function makeFeuer(v) {
    const cfg = [{ c: 3, r: 2, wall: '#b5442e', dark: '#8e2f1f', cat: false, gap: 1.5, max: 2 }, { c: 4, r: 2, wall: '#e8c45a', dark: '#b8942a', cat: true, gap: 1.3, max: 2 },
      { c: 4, r: 3, wall: '#5a7fc0', dark: '#3a5a90', cat: false, gap: 1.0, max: 3 }, { c: 3, r: 2, wall: '#a06a3a', dark: '#7a4a24', cat: true, gap: 1.2, max: 2 }][v];
    const rowH = cfg.r > 2 ? 24 : 30, wh = rowH - 9;   // Hochhaus: Reihen etwas enger, damit es unter den Zeitbalken passt
    const hw = Math.min(150, cfg.c * 34 + 10), hh = cfg.r * rowH + 24, hx = (SW - hw) / 2, hy = SH - 14 - hh, wins = [];   // unten 18 Pixel frei für die Tür
    for (let r = 0; r < cfg.r; r++) for (let q = 0; q < cfg.c; q++) wins.push({ x: hx + 8 + q * ((hw - 16) / cfg.c) + 3, y: hy + 7 + r * rowH, w: (hw - 16) / cfg.c - 6, h: wh, f: 0, kind: null, t: 0 });
    let spawnT = 0.6, splash = [];
    const g = {
      update(dt) {
        spawnT -= dt;
        if (spawnT <= 0) { spawnT = cfg.gap * (0.7 + Math.random() * 0.6);
          const free = wins.filter(w => !w.kind), busy = wins.filter(w => w.kind === 'fire').length;
          if (free.length && busy < cfg.max) { const w = free[Math.floor(Math.random() * free.length)];
            w.kind = cfg.cat && Math.random() < 0.22 ? 'cat' : 'fire'; w.t = 0; } }
        for (const w of wins) if (w.kind) { w.t += dt; if (w.t > (w.kind === 'cat' ? 2.4 : 4.5)) { if (w.kind === 'fire') for (let i = 0; i < 6; i++) fx.push({ x: w.x + w.w / 2, y: w.y, vx: (Math.random() - 0.5) * 10, vy: -15 - Math.random() * 10, life: 1, col: '#9a9a9a' }); w.kind = null; } }
        splash = splash.filter(s => (s.t += dt) < 0.4);
      },
      down(x, y) {
        const w = wins.find(w => x > w.x - 4 && x < w.x + w.w + 4 && y > w.y - 6 && y < w.y + w.h + 4);
        if (!w || !w.kind) return;
        if (w.kind === 'cat') { if (typeof tone === 'function') { tone(700, .15, 'triangle', .06, 0, 500); tone(800, .2, 'triangle', .05, .15, 600); } w.t = Math.max(w.t, 1.8); return; }
        w.kind = null; point(); splash.push({ x: w.x + w.w / 2, y: w.y + w.h / 2, t: 0 });
        if (typeof noise === 'function') noise(2500, 4000, .06, 2);
        for (let i = 0; i < 10; i++) fx.push({ x: w.x + w.w / 2, y: w.y + w.h / 2, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 50, life: 0.6, col: i % 2 ? '#9fe3ff' : '#ffffff', grav: 120 });
      },
      draw(time) {
        P('#8fd3ff', 0, 0, SW, SH); P('#ffffff', 20, 16, 24, 6); P('#ffffff', 26, 12, 12, 4); P('#ffffff', 140, 22, 20, 5);
        P('#5cb64f', 0, SH - 14, SW, 14); P('#777', 0, SH - 6, SW, 6);
        P(cfg.dark, hx - 2, hy - 2, hw + 4, hh + 2); P(cfg.wall, hx, hy, hw, hh);
        if (v === 3) for (let y = hy + 4; y < hy + hh; y += 5) P(cfg.dark, hx, y, hw, 1);
        else for (let y = hy + 4; y < hy + hh; y += 6) for (let x = hx + ((y / 6) % 2 ? 0 : 6); x < hx + hw; x += 12) P(cfg.dark, x, y, 1, Math.min(5, hy + hh - y));
        P('#5a2b14', hx - 6, hy - 8, hw + 12, 8); P('#7a3b1c', hx - 4, hy - 6, hw + 8, 4);     // Dachkante
        P('#5a3b1c', hx + hw / 2 - 6, SH - 14 - 16, 12, 16);                                    // Tür
        for (const w of wins) {
          P('#ffffff', w.x - 1, w.y - 1, w.w + 2, w.h + 2); P(w.kind === 'fire' ? '#ffcf7a' : '#6cc4f0', w.x, w.y, w.w, w.h); P('#ffffff', w.x + w.w / 2, w.y, 1, w.h);
          if (w.kind === 'fire') { const fl = Math.floor(time / 90 + w.x) % 2, gr = Math.min(1, w.t / 0.5);
            for (let i = 0; i < 4; i++) { const fh = (8 + ((i + fl) % 2) * 4) * gr; P('#ff6b1a', w.x + 2 + i * (w.w - 4) / 4, w.y + w.h - fh, (w.w - 4) / 4, fh); P('#ffd23f', w.x + 3 + i * (w.w - 4) / 4, w.y + w.h - fh * 0.6, (w.w - 4) / 4 - 2, fh * 0.6); } }
          if (w.kind === 'cat') pix(P, CAT, w.x + w.w / 2 - 8, w.y + w.h - 14, { k: '#222', o: '#ff9f3c', w: '#ffffff' }, 2);
        }
        for (const s of splash) { const r = 4 + s.t * 30; P('rgba(159,227,255,.7)', s.x - r, s.y - 1, 2 * r, 2); P('rgba(159,227,255,.7)', s.x - 1, s.y - r, 2, 2 * r); }
      } };
    return g;
  }

  // ---------- Spiel KATZEN: mit dem Sprungtuch auffangen ----------
  // Varianten: 0 Katzen langsam, 1 Katzen und Teddys, 2 schneller, 3 zwei auf einmal
  function makeKatzen(v) {
    const cfg = [{ sp: 34, gap: 2.0, two: false, teddy: false }, { sp: 38, gap: 1.8, two: false, teddy: true }, { sp: 50, gap: 1.5, two: false, teddy: false }, { sp: 36, gap: 1.6, two: true, teddy: true }][v];
    const NW = 40, GY = SH - 22; let nx = SW / 2, goal = SW / 2, fall = [], spawnT = 0.8, wob = 0;
    const branchY = 22;
    function spawn() { const x = 20 + Math.random() * (SW - 40);
      fall.push({ x, y: branchY, vy: 0, wait: 0.7, k: cfg.teddy && Math.random() < 0.4 ? 'teddy' : 'cat', st: 'sit', rot: 0 }); }
    const g = {
      update(dt) {
        spawnT -= dt; if (spawnT <= 0) { spawnT = cfg.gap * (0.8 + Math.random() * 0.4); spawn(); if (cfg.two && Math.random() < 0.4) spawn(); }
        nx += (goal - nx) * Math.min(1, dt * 10); wob = Math.max(0, wob - dt * 3);
        for (const f of fall) {
          if (f.st === 'sit') { f.wait -= dt; if (f.wait <= 0) { f.st = 'fall'; f.vy = 4; } continue; }
          if (f.st === 'fall') { f.vy = Math.min(cfg.sp, f.vy + 60 * dt); f.y += f.vy * dt;
            if (f.y > GY - 10 && f.y < GY && Math.abs(f.x - nx) < NW / 2 + 3) { f.st = 'bounce'; f.vy = -60; f.vx = (f.x < SW / 2 ? 1 : -1) * 40; wob = 1; point(); if (typeof tone === 'function') tone(300, .15, 'triangle', .07, 0, 600); }
            else if (f.y >= GY + 4) { f.st = 'land'; f.y = SH - 10; f.vx = f.x < SW / 2 ? -25 : 25; if (typeof tone === 'function') tone(200, .1, 'triangle', .05); } continue; }
          if (f.st === 'bounce') { f.vy += 120 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.rot += dt * 8; if (f.y > SH - 10) { f.y = SH - 10; f.st = 'land'; } continue; }
          f.x += f.vx * dt;
        }
        fall = fall.filter(f => f.x > -20 && f.x < SW + 20);
      },
      _fall: () => fall, _goal: x => { goal = x; },
      down(x) { goal = Math.max(NW / 2, Math.min(SW - NW / 2, x)); },
      move(x) { goal = Math.max(NW / 2, Math.min(SW - NW / 2, x)); },
      draw(time) {
        P('#9fd8ff', 0, 0, SW, SH);
        P('#5cb64f', 0, SH - 12, SW, 12); for (let x = 0; x < SW; x += 24) P('#e8c45a', x + 2, SH - 10, 14, 6);   // Wiese mit Heuballen (weiche Landung)
        P('#7a4a24', 0, branchY + 6, SW, 5); P('#5a3b1c', 0, branchY + 10, SW, 1);                                 // Ast quer
        for (let x = -6; x < SW; x += 22) { P('#3f9a3f', x, branchY - 4, 16, 10); P('#5cb64f', x + 3, branchY - 6, 10, 6); }
        for (const f of fall) {
          const pal = f.k === 'cat' ? { k: '#222', o: '#ff9f3c', w: '#ffffff' } : { k: '#5a3b1c', o: '#c58a4f', w: '#f2d6a8' };
          pix(P, CAT, f.x - 8, f.y - 14, pal, 2);
          if (f.st === 'fall') P('rgba(0,0,0,.15)', f.x - 6, GY + 4, 12, 2);
        }
        // Sprungtuch mit zwei Feuerwehrleuten
        const sag = wob * 4 * Math.sin(time / 40), y = GY;
        for (const s of [-1, 1]) { const px = nx + s * (NW / 2 + 5);
          P('#1c3e8e', px - 3, y - 4, 6, 10); P('#f1c27d', px - 2, y - 9, 4, 4); P('#c8ccd0', px - 3, y - 11, 6, 3); P('#222', px - 3, y + 6, 2, 4); P('#222', px + 1, y + 6, 2, 4); }
        P('#8e1f1f', nx - NW / 2, y + sag, NW, 4); P('#e03b3b', nx - NW / 2 + 1, y - 1 + sag, NW - 2, 3);
        P('#ffffff', nx - NW / 2 + 6, y + sag, NW - 12, 2); P('#e03b3b', nx - 3, y + sag, 6, 2);
      } };
    return g;
  }

  // ---------- Spiel DINO: T-Rex springt über Hindernisse ----------
  // Varianten: 0 Wüste am Tag (Kakteen), 1 Wald (Steine und Baumstämme), 2 Schnee (Schneemänner), 3 Wüste bei Nacht
  function makeDino(v) {
    const TH = [{ sky: '#9fd8ff', gnd: '#e8c45a', dk: '#b8942a', hill: '#f2d68a', ob: 'cactus', sp: 58 }, { sky: '#a8e0ff', gnd: '#5cb64f', dk: '#3f8a3a', hill: '#3f9a3f', ob: 'rock', sp: 62 },
      { sky: '#cfe8ff', gnd: '#f4f8ff', dk: '#b8c8e0', hill: '#e0ecff', ob: 'snow', sp: 56 }, { sky: '#14204a', gnd: '#c8a448', dk: '#8a6e2a', hill: '#24305a', ob: 'cactus', sp: 60 }][v];
    const GY = SH - 24, dx = 28; let dy = 0, vy = 0, obs = [], spawnT = 1.4, scroll = 0, ouch = 0, run = 0;
    const g = {
      update(dt) {
        scroll += TH.sp * dt; run += dt;
        if (dy < 0 || vy < 0) { vy += 260 * dt; dy += vy * dt; if (dy >= 0) { dy = 0; vy = 0; } }
        ouch = Math.max(0, ouch - dt);
        spawnT -= dt; if (spawnT <= 0) { spawnT = 1.3 + Math.random() * 1.3; const tall = Math.random() < 0.4; obs.push({ x: SW + 10, w: TH.ob === 'rock' && !tall ? 14 : 9, h: tall ? 15 : 10, hit: false, pass: false, fall: 0 }); }
        for (const o of obs) { o.x -= TH.sp * dt; if (o.hit) o.fall = Math.min(1, o.fall + dt * 3);
          const dl = dx + 3, dr = dx + 14, db = GY + dy;
          if (!o.hit && !o.pass && o.x < dr && o.x + o.w > dl && db > GY - o.h + 2) { o.hit = true; ouch = 0.8; if (typeof tone === 'function') tone(160, .2, 'triangle', .08, 0, 90); }
          if (!o.hit && !o.pass && o.x + o.w < dl) { o.pass = true; point(); } }
        obs = obs.filter(o => o.x > -20);
      },
      _obs: () => obs,
      down() { if (dy === 0 && vy === 0) { vy = -128; dy = -0.01; if (typeof tone === 'function') tone(500, .12, 'square', .04, 0, 900); } },
      draw(time) {
        P(TH.sky, 0, 0, SW, SH);
        if (v === 3) { for (let i = 0; i < 30; i++) { const a = (i * 9301 + 49297) % 233280; P('#ffffff', a % SW, (a >> 7) % (SH - 50), 1, 1); } P('#f2eecb', 150, 14, 12, 12); P(TH.sky, 154, 12, 10, 10); }
        else { P('#ffd23f', 118, 14, 12, 12); P('#ffffff', (40 - scroll * 0.1) % (SW + 40) + SW - 40, 20, 22, 5); }
        for (let i = -1; i < 6; i++) { const hx = i * 50 - (scroll * 0.3) % 50; P(TH.hill, hx, GY - 18, 40, 18); P(TH.hill, hx + 8, GY - 26, 24, 8); }
        P(TH.gnd, 0, GY, SW, SH - GY); for (let x = -(scroll % 16); x < SW; x += 16) P(TH.dk, x, GY + 6, 4, 1);
        for (const o of obs) {
          const y = GY - o.h, k = o.fall;
          if (TH.ob === 'cactus') { const ht = o.h * (1 - k * 0.6); P('#2e8a3a', o.x + 3, GY - ht, 4, ht); P('#2e8a3a', o.x, GY - ht + 3, 2, 5); P('#2e8a3a', o.x + 7, GY - ht + 5, 2, 4); P('#5cb64f', o.x + 4, GY - ht + 1, 1, ht - 2); }
          else if (TH.ob === 'rock') { if (o.w > 10) { P('#7a4a24', o.x, GY - 6, o.w, 6); P('#c58a4f', o.x + o.w - 3, GY - 5, 2, 4); } else { P('#7f8388', o.x, y + o.h * k, o.w, o.h * (1 - k)); P('#a2a8ae', o.x + 1, y + 1 + o.h * k, o.w - 3, 2); } }
          else { P('#ffffff', o.x, GY - 6, 9, 6); P('#ffffff', o.x + 1, GY - o.h * (1 - k * 0.5), 7, o.h - 6); P('#222', o.x + 3, GY - o.h + 2, 1, 1); P('#222', o.x + 5, GY - o.h + 2, 1, 1); P('#ff8a3c', o.x + 4, GY - o.h + 4, 2, 1); }
        }
        const fr = dy < 0 ? 0 : Math.floor(run * 8) % 2, blink = ouch > 0 && Math.floor(ouch * 10) % 2;
        if (!blink) pix(P, TREX[fr], dx, GY + dy - 14, { k: '#1f4a1a', g: '#4fa83f', w: '#ffffff' });
        if (ouch > 0.3) { P('#ffd23f', dx + 10, GY + dy - 22, 2, 2); P('#ffd23f', dx + 15, GY + dy - 20, 2, 2); }
      } };
    return g;
  }

  // ---------- Spiel MEMORY: Paare finden (ohne Zeit) ----------
  // Varianten: 0 3 Paare, 1 4 Paare, 2 6 Paare
  function makeMemory(v) {
    const pairs = [3, 4, 6][v], cols = pairs === 6 ? 4 : pairs, rows = pairs === 6 ? 3 : 2, CWd = 30, CHt = pairs === 6 ? 32 : 38, gap = 6;
    const ids = [...Array(pairs).keys()].flatMap(i => [i, i]).sort(() => Math.random() - 0.5);
    const x0 = (SW - cols * CWd - (cols - 1) * gap) / 2, y0 = 14 + (SH - 14 - rows * CHt - (rows - 1) * gap) / 2;
    const cards = ids.map((id, i) => ({ id, x: x0 + (i % cols) * (CWd + gap), y: y0 + Math.floor(i / cols) * (CHt + gap), up: false, done: false, flip: 0 }));
    let sel = [], wait = 0, doneT = -1;
    const g = {
      timed: false, _cards: cards,
      update(dt) {
        for (const k of cards) k.flip = Math.max(0, k.flip - dt * 5);
        if (wait > 0) { wait -= dt; if (wait <= 0) { for (const k of sel) { k.up = false; k.flip = 1; } sel = []; } }
        if (doneT >= 0) { doneT += dt; if (doneT > 0.8) finish(); }
      },
      down(x, y) {
        if (wait > 0 || doneT >= 0) return;
        const k = cards.find(k => x > k.x && x < k.x + CWd && y > k.y && y < k.y + CHt);
        if (!k || k.up || k.done) return;
        k.up = true; k.flip = 1; sel.push(k); if (typeof tone === 'function') tone(600, .05, 'square', .04);
        if (sel.length === 2) {
          if (sel[0].id === sel[1].id) { for (const s of sel) s.done = true; sel = []; point(); if (typeof sfx !== 'undefined') sfx.plink();
            for (let i = 0; i < 12; i++) fx.push({ x: k.x + CWd / 2, y: k.y + CHt / 2, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, life: 0.6, col: '#ffd23f' });
            if (cards.every(k => k.done)) doneT = 0; }
          else wait = 1.0;
        }
      },
      draw(time) {
        P('#2a6f4a', 0, 0, SW, SH); for (let y = 0; y < SH; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < SW; x += 8) P('#2f7a52', x, y, 4, 4);
        for (const k of cards) {
          const sq = Math.abs(1 - k.flip * 2), w = Math.max(2, CWd * sq), x = k.x + (CWd - w) / 2;
          P('rgba(0,0,0,.25)', x + 2, k.y + 2, w, CHt);
          const show = k.flip > 0.5 ? !k.up : k.up;
          if (show || k.done) { P(k.done ? '#fff7c2' : '#ffffff', x, k.y, w, CHt); P('#c8ccd0', x, k.y + CHt - 2, w, 2);
            if (sq > 0.6) { const s = SYMS[k.id]; pix(P, s.rows, k.x + (CWd - 18) / 2, k.y + (CHt - 18) / 2, s.pal, 2); } }
          else { P('#c0392b', x, k.y, w, CHt); P('#e74c3c', x + 2, k.y + 2, Math.max(1, w - 4), CHt - 4);
            if (sq > 0.6) { P('#ffd23f', k.x + CWd / 2 - 3, k.y + CHt / 2 - 3, 6, 6); P('#c0392b', k.x + CWd / 2 - 1, k.y + CHt / 2 - 1, 2, 2); } }
        }
      } };
    return g;
  }
  const MAKE = { feuer: makeFeuer, katzen: makeKatzen, dino: makeDino, memory: makeMemory };

  // ---------- Automat im Raum (von vorne, wie die anderen Möbel) ----------
  const CW = 16, CH = 26;
  function drawCabinet(Rf, x, y, time) {
    Rf('rgba(0,0,0,.25)', x + 2, y + CH - 2, CW, 4);
    Rf('#1b1040', x, y, CW, CH); Rf('#3a1f8a', x + 1, y + 1, CW - 2, CH - 2);
    Rf(Math.floor(time / 300) % 2 ? '#ffd23f' : '#ff8ad8', x + 2, y + 1, CW - 4, 3);                 // Schild oben
    Rf('#0a0a14', x + 2, y + 5, CW - 4, 9);                                                          // Bildschirm
    const k = Math.floor(time / 250) % 4; Rf(['#3fa9f5', '#e03b3b', '#7ed957', '#ffd23f'][k], x + 3 + (k * 3) % 8, y + 7 + (k % 2) * 3, 3, 3);
    Rf('#ffffff', x + 3 + ((k + 2) * 3) % 8, y + 11, 2, 1);
    Rf('#5a35c0', x + 1, y + 15, CW - 2, 4);                                                         // Bedienfeld
    Rf('#222', x + 4, y + 15, 1, 2); Rf('#e03b3b', x + 3, y + 14, 3, 2);                              // Joystick
    Rf('#3fd0ff', x + 9, y + 16, 2, 2); Rf('#ff4fa8', x + 12, y + 16, 2, 2);                          // Knöpfe
    Rf('#2a1666', x + 2, y + 20, CW - 4, 5); Rf('#ffd23f', x + 7, y + 21, 2, 2);                       // Münzschlitz
    Rf('#3fd0ff', x, y + 5, 1, 14); Rf('#ff4fa8', x + CW - 1, y + 5, 1, 14);                         // Leuchtstreifen
  }
  // Platz suchen: erste Kandidatenstelle, die keinen Block berührt (mit Rand für den Weg davor)
  function place(cands, blocks) {
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    for (const p of cands) { const r = { x: p.x, y: p.y, w: CW, h: CH }, front = { x: p.x - 2, y: p.y + CH, w: CW + 4, h: 12 };
      if (!blocks.some(b => hit(r, b) || hit(front, b))) return { x: p.x, y: p.y, w: CW, h: CH }; }
    return null;
  }
  return { open: openArcade, close, alarm, isOpen: () => open, drawCabinet, place, CW, CH, _st: () => st && { ph: st.ph, key: st.key, v: st.v, score: st.score, t: st.t }, _next: next, _start: (k, v) => { next(); st.key = k; st.v = v; st.g = MAKE[k](v); },
    _g: () => st && st.g, _geo: () => ({ sc, ox, oy }) };
})();
