/* Spielautomat (Michael 17.12., #181): steht in Feuerwache und Rettungswache, um die Zeit bis zum Alarm zu überbrücken.
   Wie beim Fernseher: hinlaufen, der Bildschirm wird groß. Die Seite darunter läuft weiter (Alarm-Zeit läuft im Hintergrund);
   kommt der Alarm, ruft die Wache Arcade.alarm() und der Automat geht zu. Keine Sterne.
   Zuerst das Auswahlfenster mit einer Bildkachel je Spiel (#209, Michael 23.12.; vorher zufällige Reihenfolge).
   Spiele: FEUER (Flammen in Fenstern antippen), KATZEN (mit dem Sprungtuch fangen), DINO (T-Rex springt), MEMORY, RENNEN (Autorennen), MAHJONG.
   Jede Runde eine andere Variante (`arcade.v.<spiel>`). Oben links blauer Kachel-Knopf = zurück zur Auswahl, oben rechts rotes X = Automat zu.
   Alarm: Die Wache fragt Arcade.hold(), ob ein Spiel läuft; dann kommt der Alarm erst zurück in der Auswahl (oder nach dem X).
   Kein Verlieren: Fehler kosten nichts, eine Runde endet nach der Zeit (`timed: false`: das Spiel ruft selbst finish()).
   Einbinden: <script src="../gemeinsam/arcade.js?v=…"> nach basis.js; Wache zeichnet den Kasten mit Arcade.drawCabinet(R, x, y, time)
   (Größe Arcade.CW × Arcade.CH), öffnet mit Arcade.open() und ruft beim Alarm Arcade.alarm(). */
const Arcade = (() => {
  const SW = 192, SH = 128;                       // Bildschirm in Logik-Pixeln
  const BZ = 8, TOP = 16;                        // Rahmen um den Bildschirm, oben Schild
  const ROUND = 32;                               // Sekunden je Runde
  const GAMES = ['rennen', 'mahjong', 'dino', 'feuer', 'katzen', 'memory'];   // Reihenfolge der Kacheln
  const NAME = { feuer: ['FEUER LÖSCHEN', 'Feuer löschen'], katzen: ['KATZEN FANGEN', 'Katzen fangen'], dino: ['DINO-LAUF', 'Dino-Lauf'], memory: ['MEMORY', 'Memory'],
    rennen: ['AUTORENNEN', 'Autorennen! Lenk mit dem Finger!'], mahjong: ['MAHJONG', 'Mahjong. Finde zwei gleiche Steine!'] };
  const VARIANTS = { feuer: 4, katzen: 4, dino: 4, memory: 3, rennen: 4, mahjong: 4 };
  if (typeof WORDS !== 'undefined') Object.assign(WORDS, { arcade: ['SPIELAUTOMAT', 'Spielautomat'] });

  let el = null, c = null, sc = 1, ox = 0, oy = 0, open = false, raf = 0, last = 0, onClose = null, waiting = false;   // waiting: Alarm ist fällig, wartet aber auf das Spielende
  let st = null;                                  // { ph: 'menu'|'intro'|'play'|'end'|'alarm'|'bye', t, key, v, g, score }
  let fx = [];                                    // Teilchen im Bildschirm { x, y, vx, vy, life, col, grav }

  // ---------- kleine Pixelschrift 3 × 5 ----------
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101',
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
    // ab hier nur Mahjong (Memory nimmt die ersten 6)
    { pal: { p: '#ff6fb0', k: '#a02a66', y: '#ffd23f', g: '#3f9a3f' }, rows: ['..kk.kk..', '.kppkppk.', '.kppyppk.', '..kyyyk..', '.kppyppk.', '.kppkppk.', '..kkgkk..', '..g.g.g..', '...ggg...'] },
    { pal: { y: '#ffe58a', k: '#3a3f7a' }, rows: ['..kkkk...', '.kyyk....', 'kyyk.....', 'kyyk.....', 'kyyk.....', 'kyyyk...k', '.kyyykkyk', '..kyyyyk.', '...kkkk..'] },
    { pal: { r: '#d8342c', k: '#5a1a14', w: '#ffffff', b: '#f2d6a8' }, rows: ['..kkkkk..', '.krrwrrk.', 'krwrrrwrk', 'krrrwrrrk', 'kkkkkkkkk', '..kbbbk..', '..kbbbk..', '..kbbbk..', '..kkkkk..'] },
    { pal: { r: '#c0392b', k: '#4a2a1a', w: '#f2d6a8', b: '#6cc4f0' }, rows: ['....k....', '...krk...', '..krrrk..', '.krrrrrk.', 'kkkkkkkkk', '.kwwwwwk.', '.kbbwkkk.', '.kbbwkkk.', '.kkkkkkk.'] },
    { pal: { w: '#ffffff', k: '#23406a', b: '#8a4a24' }, rows: ['....k....', '...kkw...', '..kwkww..', '.kwwkwww.', 'kkkkkkkkk', '....k....', 'kkkkkkkkk', '.kbbbbbk.', '..kkkkk..'] },
    { pal: { o: '#ff9f3c', k: '#4a2a1a', w: '#ffffff', p: '#ff8ad8' }, rows: ['kk.....kk', 'kok...kok', 'kookkkook', 'koooooook', 'kowkokwok', 'kooopoook', 'koooooook', '.kooooook', '..kkkkkk.'] },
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
    if (type === 'down') { const b = closeBtn(); if (x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4) { close(); return; }
      const m = menuBtn(); if (st && st.ph !== 'menu' && st.ph !== 'alarm' && x > m.x - 4 && x < m.x + m.w + 4 && y > m.y - 4 && y < m.y + m.h + 4) { menu(); return; } }
    const sx = x - ox, sy = y - oy;
    if (!st) return;
    const inB = (p, m) => sx > p.x - m && sx < p.x + p.w + m && sy > p.y - m && sy < p.y + p.h + m;
    if (st.ph === 'menu') { if (type === 'down' && st.t > 0.3 && !waiting) { const i = GAMES.findIndex((_, i) => inB(tile(i), 2)); if (i >= 0) start(GAMES[i]); } return; }
    if (st.ph === 'end' && type === 'down' && st.t > 1.6) { if (!st.last && inB(playBtn(), 3)) start(st.key); else if (inB(gridBtn(), 3)) menu(); return; }
    if (st.ph === 'intro' && type === 'down' && st.t > 0.4) { st.ph = 'play'; st.t = 0; return; }
    if (st.ph !== 'play' || !st.g) return;
    if (type === 'down' && st.g.down) st.g.down(sx, sy);
    if (type === 'move' && st.g.move) st.g.move(sx, sy);
    if (type === 'up' && st.g.up) st.g.up(sx, sy);
  }
  const playBtn = () => ({ x: SW / 2 + 6, y: SH - 40, w: 36, h: 26 });       // nochmal
  const gridBtn = () => ({ x: st && st.last ? SW / 2 - 18 : SW / 2 - 42, y: SH - 40, w: 36, h: 26 });      // zurück zur Auswahl
  const menuBtn = () => ({ x: ox - BZ + 3, y: oy - TOP + 1, w: 17, h: 14 });
  const tile = i => ({ x: 6 + (i % 3) * 61, y: 5 + Math.floor(i / 3) * 60, w: 58, h: 57 });   // 3 × 2 Kacheln

  // ---------- Ablauf ----------
  function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  function pickVariant(k) {
    const n = VARIANTS[k], lastV = lsGet('arcade.v.' + k, -1); let v;
    if (k === 'mahjong') { const o = lsGet('arcade.mahjong', null); return o && MJ.LAYOUTS[o.v] ? o.v : (lastV + 1) % n; }   // angefangenes Spiel weiter, sonst das nächstgrößere
    do v = Math.floor(Math.random() * n); while (v === lastV && n > 1);
    lsSet('arcade.v.' + k, v); return v;
  }
  function menu() {
    fx = []; st = { ph: 'menu', t: 0, key: null, v: 0, score: 0, g: null };
    if (typeof say === 'function' && !waiting) say('Such dir ein Spiel aus!');
    if (typeof tone === 'function') { tone(523, .1, 'square', .05); tone(784, .15, 'square', .05, .1); }
  }
  function start(key, v = pickVariant(key)) {
    fx = []; st = { ph: 'intro', t: 0, key, v, score: 0, g: null };
    st.g = MAKE[key](v);
    if (typeof say === 'function') say(NAME[key][1]);
    if (typeof tone === 'function') { tone(523, .1, 'square', .05); tone(784, .15, 'square', .05, .1); }
  }
  function finish() {
    if (st.ph !== 'play') return;
    st.ph = 'end'; st.t = 0; st.last = waiting;   // Alarm wartet: nur noch der Knopf zur Auswahl, kein „nochmal“
    if (typeof sfx !== 'undefined') sfx.win();
    if (typeof say === 'function') setTimeout(() => open && st && say(st.score > 0 ? 'Super! ' + st.score : 'Super!'), 400);
    for (let i = 0; i < 50; i++) fx.push({ x: Math.random() * SW, y: -Math.random() * 30, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 40, life: 3, col: ['#ffd23f', '#e74c3c', '#3fa9f5', '#7ed957', '#ff8ad8'][i % 5], grav: 20 });
  }
  const point = () => { st.score++; if (typeof tone === 'function') tone(880 + Math.min(10, st.score) * 40, .08, 'square', .05); };

  function openArcade(opts = {}) {
    ensure(); onClose = opts.onClose || null;
    if (open) return; open = true; waiting = false; el.style.display = 'block'; size(); menu();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function close() {
    if (!open) return; open = false; waiting = false; el.style.display = 'none'; cancelAnimationFrame(raf); st = null; fx = [];
    if (typeof tone === 'function') tone(440, .08, 'square', .05, 0, 220);
    const cb = onClose; onClose = null; if (cb) cb();
  }
  // Alarm fällig: Läuft gerade ein Spiel (bis man wieder in der Auswahl ist)? Dann wartet die Wache, ohne dass man etwas merkt (Michael 23.12.)
  function hold() {
    waiting = open && !!st && (st.ph === 'intro' || st.ph === 'play' || st.ph === 'end' || (st.ph === 'menu' && st.t < 0.8));   // Auswahl erst kurz zeigen
    return waiting;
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
    for (let i = 0; i < 14; i++) PA(Math.floor(time / 180 + i) % 3 ? '#ffd23f' : '#fff4b0', x0 + 24 + i * ((w0 - 50) / 13), y0 + 2, 2, 2);   // Lämpchen oben
    PA('#0a0a14', ox - 2, oy - 2, SW + 4, SH + 4);
    // Schließen-Knopf (rot, weißes X)
    const b = closeBtn(); PA('#7a1010', b.x, b.y + 1, b.w, b.h); PA('#e03b3b', b.x, b.y, b.w, b.h - 1);
    for (let i = 0; i < 7; i++) { PA('#ffffff', b.x + 5 + i, b.y + 3 + i, 2, 1); PA('#ffffff', b.x + 11 - i, b.y + 3 + i, 2, 1); }
    if (st && st.ph !== 'menu' && st.ph !== 'alarm') {   // Knopf zurück zur Auswahl (blau, 6 Kacheln)
      const m = menuBtn(); PA('#0f3a7a', m.x, m.y + 1, m.w, m.h); PA('#2f7fe0', m.x, m.y, m.w, m.h - 1);
      for (let i = 0; i < 6; i++) PA('#ffffff', m.x + 3 + (i % 3) * 4, m.y + 3 + Math.floor(i / 3) * 4, 3, 3); }
    c.save(); c.beginPath(); c.rect(ox, oy, SW, SH); c.clip();
    if (st) drawScreen(time);
    for (const p of fx) P(p.col, p.x, p.y, 2, 2);
    for (let y = 0; y < SH; y += 2) P('rgba(0,0,0,.08)', 0, y, SW, 1);   // Bildschirm-Linien
    c.restore();
    if (st && st.ph !== 'alarm') {                // Name des Spiels oben im Schild
      const n = st.key ? NAME[st.key][0] : 'SPIELE', tw = textW(n, 2); text((col, x, y, w, h) => PA(col, x, y, w, h), n, Math.round(ox + (SW - tw) / 2), y0 + 5, '#ffffff', 2, '#1b1040');
    }
  }
  function drawScreen(time) {
    const ph = st.ph;
    if (ph === 'alarm') {
      const on = Math.floor(st.t * 6) % 2; P(on ? '#e03b3b' : '#1c5eff', 0, 0, SW, SH);
      const s = 'ALARM!', tw = textW(s, 5); text(P, s, (SW - tw) / 2, SH / 2 - 12, '#ffffff', 5, '#000000'); return;
    }
    if (ph === 'menu') { drawMenu(time); return; }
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
      pix(P, ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], (SW - w2) / 2 + (st.g.place ? 34 : 0), 50, { y: '#ffd23f' }, 2); text(P, sc2, (SW - w2) / 2 + 14 + (st.g.place ? 34 : 0), 50, '#ffffff', 3, '#000');
      if (st.g.place) { const cx = SW / 2 - 42, gc = ['#ffd23f', '#d8dde4', '#d8904a', '#8ac8ff'][st.g.place - 1];   // Pokal mit Platz
        P(gc, cx, 46, 22, 14); P(gc, cx + 3, 60, 16, 4); P(gc, cx + 9, 64, 4, 5); P(gc, cx + 4, 69, 14, 3); P(gc, cx - 4, 48, 4, 2); P(gc, cx - 4, 48, 2, 8); P(gc, cx - 4, 55, 4, 2); P(gc, cx + 22, 48, 4, 2); P(gc, cx + 24, 48, 2, 8); P(gc, cx + 22, 55, 4, 2);
        text(P, st.g.place, cx + 8, 49, '#1b1040', 2); }
      if (st.t > 1.6) { const q = gridBtn(); P('#0f3a7a', q.x, q.y + 2, q.w, q.h); P('#2f7fe0', q.x, q.y, q.w, q.h - 2);
        for (let i = 0; i < 6; i++) P('#ffffff', q.x + 8 + (i % 3) * 7, q.y + 6 + Math.floor(i / 3) * 7, 5, 5);
        if (st.last) return;
        const p = playBtn(), j = Math.abs(Math.sin(time / 200)) * 2;
        P('#1f7a2a', p.x, p.y + 2 - j, p.w, p.h); P('#3fbf4f', p.x, p.y - j, p.w, p.h - 2);
        for (let i = 0; i < 8; i++) P('#ffffff', p.x + 14 + i, p.y + 5 + i * 0.5 - j, 1, 14 - i * 1.6 + 0.5); }
    }
  }

  // ---------- Auswahlfenster: eine Bildkachel je Spiel ----------
  function drawMenu(time) {
    P('#14204a', 0, 0, SW, SH); for (let i = 0; i < 40; i++) { const a = (i * 9301 + 49297) % 233280; P('#3a4a8a', a % SW, (a >> 6) % SH, 1, 1); }
    GAMES.forEach((k, i) => {
      const p = tile(i), x = p.x, y = p.y, w = p.w, n = NAME[k][0], t = time / 1000;
      P('#0a1030', x, y + 2, w, p.h); P('#ffffff', x, y, w, p.h - 1); P('#5a35c0', x + 1, y + 1, w - 2, p.h - 3);
      c.save(); c.beginPath(); c.rect(Math.round(ox + x + 2), Math.round(oy + y + 2), w - 4, 43); c.clip();
      PIC[k](x + 2, y + 2, w - 4, 43, t); c.restore();
      text(P, n, x + Math.round((w - textW(n)) / 2), y + 48, '#ffffff');
    });
  }
  const PIC = {
    rennen(x, y, w, h, t) { P('#5cb64f', x, y, w, h); P('#6a6f78', x, y + 6, w, h - 12); const o = (t * 30) % 14;
      for (let i = -1; i < 5; i++) { P('#e03b3b', x + i * 14 - o, y + 4, 7, 3); P('#ffffff', x + i * 14 + 7 - o, y + 4, 7, 3); P('#e03b3b', x + i * 14 - o, y + h - 7, 7, 3); P('#ffffff', x + i * 14 + 7 - o, y + h - 7, 7, 3); P('rgba(255,255,255,.6)', x + i * 14 - o, y + h / 2, 8, 1); }
      drawCar(P, x + 34 + Math.sin(t * 2) * 5, y + 15, ['#3f7fe0', '#1c4a9a'], 0); drawCar(P, x + 24 + Math.sin(t * 2.7) * 7, y + 30, ['#e03b3b', '#8e1f1f'], 0); },
    mahjong(x, y, w, h) { P('#1f5f6a', x, y, w, h);
      for (const [a, b, s] of [[4, 14, 6], [27, 14, 8], [15, 4, 0]]) { P('rgba(0,0,0,.35)', x + a + 2, y + b + 2, 23, 25); P('#2f8a5a', x + a, y + b + 1, 23, 25); P('#d8c89a', x + a, y + b, 23, 24); P('#fffaf0', x + a + 1, y + b + 1, 21, 21); pix(P, SYMS[s].rows, x + a + 2, y + b + 2, SYMS[s].pal, 2); } },
    dino(x, y, w, h, t) { P('#9fd8ff', x, y, w, h); P('#ffd23f', x + 40, y + 4, 8, 8); P('#e8c45a', x, y + 34, w, h - 34); pix(P, TREX[Math.floor(t * 5) % 2], x + 2, y + 6, { k: '#1f4a1a', g: '#4fa83f', w: '#ffffff' }, 2); P('#2e8a3a', x + 43, y + 20, 4, 14); P('#2e8a3a', x + 39, y + 23, 2, 5); P('#2e8a3a', x + 41, y + 27, 2, 2); P('#2e8a3a', x + 49, y + 21, 2, 5); P('#2e8a3a', x + 47, y + 25, 2, 2); },
    feuer(x, y, w, h, t) { P('#b5442e', x, y, w, h); for (let j = 0; j < h; j += 6) for (let i = (j / 6) % 2 ? 0 : 6; i < w; i += 12) P('#8e2f1f', x + i, y + j, 1, 5); P('#ffffff', x + 11, y + 6, 32, 32); P('#ffcf7a', x + 13, y + 8, 28, 28);
      const f = Math.floor(t * 8) % 2; for (let i = 0; i < 4; i++) { const a = 14 + ((i + f) % 2) * 7; P('#ff6b1a', x + 13 + i * 7, y + 36 - a, 7, a); P('#ffd23f', x + 15 + i * 7, y + 36 - a * 0.6, 3, a * 0.6); } },
    katzen(x, y, w, h, t) { P('#9fd8ff', x, y, w, h); P('#5cb64f', x, y + 37, w, h - 37); pix(P, CAT, x + 15, y + 2 + Math.abs(Math.sin(t * 2.5)) * 8, { k: '#222', o: '#ff9f3c', w: '#ffffff' }, 3); P('#8e1f1f', x + 8, y + 33, 38, 4); P('#e03b3b', x + 9, y + 32, 36, 3); P('#ffffff', x + 15, y + 33, 24, 2);
      for (const a of [2, 46]) { P('#c8ccd0', x + a, y + 24, 6, 3); P('#f1c27d', x + a + 1, y + 27, 4, 3); P('#1c3e8e', x + a, y + 30, 6, 9); } },
    memory(x, y, w, h) { P('#2a6f4a', x, y, w, h); P('#c0392b', x + 4, y + 7, 21, 29); P('#e74c3c', x + 6, y + 9, 17, 25); P('#ffd23f', x + 11, y + 18, 7, 7); P('#c8ccd0', x + 29, y + 7, 21, 29); P('#ffffff', x + 29, y + 7, 21, 27); pix(P, SYMS[1].rows, x + 31, y + 12, SYMS[1].pal, 2); },
  };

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
  // ---------- Spiel RENNEN: Autorennen von oben (#209, Michael 23.12.) ----------
  // Auto fährt von selbst nach rechts, der Finger lenkt nur hoch und runter. Ende = Ziellinie, nicht die Zeit.
  // Varianten: 0 Wiese, 1 Wüste, 2 Schnee, 3 Nacht. Pfeile auf der Straße = schneller, Pfütze = Dreher, Hütchen = langsamer.
  function makeRennen(v) {
    const TH = [{ g: '#5cb64f', g2: '#4a9f40', road: '#6a6f78', deco: 'tree', pud: '#3fa9f5', pud2: '#9fe3ff' }, { g: '#e8c45a', g2: '#cfa840', road: '#8a7a68', deco: 'cactus', pud: '#7a4a24', pud2: '#a06a3a' },
      { g: '#f4f8ff', g2: '#cfdcf0', road: '#8f9aa8', deco: 'fir', pud: '#bfeaff', pud2: '#ffffff' }, { g: '#1f4a3a', g2: '#183c30', road: '#363a48', deco: 'lamp', pud: '#2a6fb0', pud2: '#6cc4f0' }][v];
    const RT = 28, LH = 22, LANES = 4, RB = RT + LH * LANES, LEN = 1700, PX = 46, CLW = 24;
    const laneY = l => RT + LH * (l + 0.5), laneOf = y => Math.max(0, Math.min(LANES - 1, Math.floor((y - RT) / LH)));
    const COLS = [['#e03b3b', '#8e1f1f'], ['#3f7fe0', '#1c4a9a'], ['#ffd23f', '#a8740a'], ['#ffffff', '#8a8f98']];
    const me = { d: 0, y: laneY(3), sp: 0, boost: 0, slow: 0, spin: 0, place: 0 };
    let goal = me.y, t0 = 0, lights = -1, doneT = -1, skid = 0, honkT = 0, endP = 0;
    const cars = [0, 1, 2].map(i => ({ d: 34 + i * 34, y: laneY(i), lane: i, sp: 0, base: [66, 69, 72][i], col: i + 1, thinkT: Math.random() }));
    const things = [];                              // { d, l, k: 'star'|'boost'|'pud'|'cone', off }
    for (let d = 260, n = 0; d < LEN - 120; d += 74 + Math.random() * 22, n++) {
      const ls = [0, 1, 2, 3].sort(() => Math.random() - 0.5), bad = n < 2 ? 1 : n % 3 === 2 ? 2 : 1;   // höchstens 2 von 4 Spuren zu: es gibt immer einen Weg
      for (let i = 0; i < bad; i++) things.push({ d, l: ls[i], k: Math.random() < 0.5 ? 'pud' : 'cone' });
      things.push({ d, l: ls[bad], k: n % 3 === 1 ? 'boost' : 'star' });
      if (Math.random() < 0.5) things.push({ d: d + 34, l: ls[bad], k: 'star' });
    }
    const blockedAt = (l, d) => things.some(o => o.l === l && !o.off && (o.k === 'pud' || o.k === 'cone') && o.d > d && o.d < d + 60);
    const g = {
      timed: false, _me: me, _cars: cars, _things: things, _len: LEN, _goal: y => { goal = y; }, _laneY: laneY,
      get place() { return endP; },
      update(dt) {
        t0 += dt;
        if (t0 < 3) { const n = Math.floor(t0); if (n !== lights) { lights = n; if (typeof tone === 'function') tone(440, .15, 'square', .06); } }
        else if (lights !== 9) { lights = 9; if (typeof tone === 'function') tone(880, .4, 'square', .07); if (typeof say === 'function') say('Los!'); }
        const go = t0 >= 3;
        // eigenes Auto
        me.boost = Math.max(0, me.boost - dt); me.slow = Math.max(0, me.slow - dt); me.spin = Math.max(0, me.spin - dt); honkT = Math.max(0, honkT - dt);
        let want = !go ? 0 : me.spin > 0 ? 26 : me.slow > 0 ? 38 : me.boost > 0 ? 122 : 78;
        if (doneT >= 0) want = 60;
        const front = cars.find(q => Math.abs(q.y - me.y) < 13 && q.d - me.d > 0 && q.d - me.d < CLW + 3);   // hinter einem anderen Auto: hupen und warten, kein Unfall
        if (front && doneT < 0 && go) { want = Math.min(want, front.sp - 4); me.sp = Math.min(me.sp, Math.max(20, front.sp)); if (honkT <= 0) { honkT = 1.4; if (typeof tone === 'function') tone(392, .12, 'square', .05); } }
        me.sp += Math.max(-220 * dt, Math.min(120 * dt, want - me.sp)); me.d += me.sp * dt;
        if (go && me.spin <= 0) {                    // nicht seitlich in ein anderes Auto hinein
          const ny = me.y + Math.max(-120 * dt, Math.min(120 * dt, goal - me.y));
          if (!cars.some(q => Math.abs(q.d - me.d) < CLW && Math.abs(q.y - ny) < 13 && Math.abs(q.y - ny) < Math.abs(q.y - me.y))) me.y = ny;
        }
        // Sachen auf der Straße
        for (const o of things) if (!o.off && doneT < 0 && Math.abs(o.d - me.d - 4) < 13 && Math.abs(laneY(o.l) - me.y) < 12) {
          o.off = true; const sx = PX + o.d - me.d, sy = laneY(o.l);
          if (o.k === 'star') { point(); for (let i = 0; i < 6; i++) fx.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.5, col: '#ffd23f' }); }
          if (o.k === 'boost') { me.boost = 1.5; o.off = false; o.used = true; if (typeof tone === 'function') tone(300, .4, 'sawtooth', .05, 0, 1100); }
          if (o.k === 'pud' && !o.used) { me.spin = 0.8; o.off = false; o.used = true; if (typeof tone === 'function') tone(700, .5, 'triangle', .06, 0, 250);
            for (let i = 0; i < 10; i++) fx.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 70, vy: -Math.random() * 50, life: 0.5, col: TH.pud2, grav: 120 }); }
          if (o.k === 'cone') { me.slow = 0.6; o.fly = 0.001; if (typeof sfx !== 'undefined') sfx.bonk(); }
        }
        for (const o of things) if (o.fly) o.fly += dt;
        // andere Autos: weichen Hindernissen aus, warten ein bisschen auf Nachzügler
        for (const q of cars) {
          const lead = q.d - me.d; let w = !go ? 0 : q.base + (lead > 90 ? -16 : lead < -110 ? 12 : 0);
          const fr = cars.find(o => o !== q && o.lane === q.lane && o.d - q.d > 0 && o.d - q.d < CLW + 10);
          if (fr) w = Math.min(w, fr.sp - 3);
          if (lead < 0 && -lead < CLW + 8 && Math.abs(me.y - q.y) < 14) w = Math.min(w, me.sp - 3);
          q.sp += Math.max(-200 * dt, Math.min(90 * dt, w - q.sp)); q.d += q.sp * dt;
          q.thinkT -= dt;
          if (go && q.thinkT <= 0 && (blockedAt(q.lane, q.d) || fr)) { q.thinkT = 0.5;
            const free = [q.lane - 1, q.lane + 1].filter(l => l >= 0 && l < LANES && !blockedAt(l, q.d) && !cars.some(o => o !== q && o.lane === l && Math.abs(o.d - q.d) < CLW + 12) && !(Math.abs(me.d - q.d) < CLW + 12 && Math.abs(me.y - laneY(l)) < 18));
            if (free.length) q.lane = free[Math.floor(Math.random() * free.length)]; }
          q.y += Math.max(-60 * dt, Math.min(60 * dt, laneY(q.lane) - q.y));
        }
        if (doneT < 0 && me.d >= LEN) { doneT = 0; endP = 1 + cars.filter(q => q.d > me.d).length;
          if (typeof sfx !== 'undefined') sfx.unlock(); if (typeof say === 'function') say(['Erster Platz!', 'Zweiter Platz!', 'Dritter Platz!', 'Vierter Platz!'][endP - 1]); }
        if (doneT >= 0) { doneT += dt; if (doneT > 2) finish(); }
      },
      down(x, y) { goal = Math.max(RT + 9, Math.min(RB - 9, y)); },
      move(x, y) { goal = Math.max(RT + 9, Math.min(RB - 9, y)); },
      draw(time) {
        const sx = d => PX + d - me.d;
        P(TH.g, 0, 0, SW, SH);
        const s0 = Math.floor((me.d - PX) / 32) * 32;
        for (let d = s0; d < me.d + SW; d += 32) { const x = sx(d); P(TH.g2, x, 12, 16, RT - 12); P(TH.g2, x + 16, RB, 16, SH - RB); }
        for (let d = Math.floor((me.d - PX) / 46) * 46; d < me.d + SW + 20; d += 46) { const x = sx(d), top = Math.floor(d / 46) % 2; if (top || RB + 4 < SH) decoAt(x, top ? RT - 5 : SH - 1, top); }
        P(TH.road, 0, RT, SW, RB - RT);
        for (let d = Math.floor((me.d - PX) / 16) * 16; d < me.d + SW; d += 16) { const r = Math.floor(d / 16) % 2; P(r ? '#e03b3b' : '#ffffff', sx(d), RT - 2, 16, 3); P(r ? '#e03b3b' : '#ffffff', sx(d), RB - 1, 16, 3); }   // rot-weißer Rand
        for (let l = 1; l < LANES; l++) for (let d = Math.floor((me.d - PX) / 24) * 24; d < me.d + SW; d += 24) P('rgba(255,255,255,.45)', sx(d), RT + l * LH, 10, 1);
        for (const L of [PX / 2 + 116, LEN]) { const x = sx(L); if (x > -12 && x < SW) for (let j = 0; j < (RB - RT) / 4; j++) for (let i = 0; i < (L === LEN ? 3 : 1); i++) P((i + j) % 2 ? '#ffffff' : '#111111', x + i * 4, RT + j * 4, 4, 4); }
        for (const o of things) { const x = sx(o.d), y = laneY(o.l); if (x < -20 || x > SW + 20) continue;
          if (o.k === 'star' && !o.off) { const j = Math.sin(time / 180 + o.d) * 1; pix(P, SYMS[0].rows, x - 7, y - 7 + j, SYMS[0].pal, 1.5); }
          if (o.k === 'boost') { const b = Math.floor(time / 120) % 3; P('#1b1040', x - 13, y - 7, 26, 14); for (let a = 0; a < 3; a++) for (let i = 0; i < 5; i++) { const c1 = a === b ? '#ffffff' : '#7ed957'; P(c1, x - 11 + a * 8 + i, y - 5 + i, 2, 1); P(c1, x - 11 + a * 8 + i, y + 4 - i, 2, 1); } }
          if (o.k === 'pud') { P(TH.pud, x - 10, y - 4, 20, 9); P(TH.pud, x - 7, y - 6, 14, 13); P(TH.pud2, x - 6, y - 3, 7, 2); P(TH.pud2, x + 2, y + 2, 4, 1); }
          if (o.k === 'cone') { const f = o.fly || 0; if (f < 0.7) { const cy = y - f * 60 + f * f * 90, cx = x + f * 60; P('#a04a10', cx - 6, cy + 4, 12, 3); P('#ff7a1c', cx - 4, cy - 1, 8, 5); P('#ffffff', cx - 3, cy - 3, 6, 3); P('#ff7a1c', cx - 2, cy - 7, 4, 4); } } }
        const all = cars.map(q => ({ x: sx(q.d), y: q.y, c: COLS[q.col], sp: q.sp })).concat({ x: PX, y: me.y, c: COLS[0], me: true, sp: me.sp }).sort((a, b) => a.y - b.y);
        for (const q of all) { if (q.x < -30 || q.x > SW + 30) continue;
          const wob = q.me && me.spin > 0 ? Math.sin(me.spin * 24) * 3 : 0;
          if (q.me && me.boost > 0) for (let i = 0; i < 3; i++) P(['#ffd23f', '#ff8a3c', '#ff6b1a'][i], q.x - 16 - i * 4 - Math.floor(time / 60) % 2 * 2, q.y - 3 + i, 5, 6 - i * 2);
          if (v === 3) for (const s of [-1, 1]) { P('rgba(255,244,176,.18)', q.x + 12, q.y + s * 4 - 3, 26, 6); P('rgba(255,244,176,.18)', q.x + 12, q.y + s * 4 - 2, 14, 4); }
          drawCar(P, q.x, q.y + wob, q.c, q.sp > 5 ? Math.floor(time / 60) % 2 : 0);
          if (q.me && t0 < 4.5) { const j = Math.abs(Math.sin(time / 180)) * 3; for (let i = 0; i < 5; i++) P('#ffd23f', q.x - 5 + i, q.y - 18 - j + i, 10 - i * 2, 1); } }
        // Strecke oben: Punkte = Autos, Fahne = Ziel
        const W0 = SW - 50; P('rgba(0,0,0,.45)', 4, 3, W0 + 8, 6); P('#ffffff', 7, 5, W0, 2);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P((i + j) % 2 ? '#ffffff' : '#111111', 6 + W0 + i * 2, 3 + j * 2, 2, 2);
        for (const q of cars) P(COLS[q.col][0], 6 + W0 * Math.min(1, q.d / LEN), 4, 3, 4); P('#1b1040', 5 + W0 * Math.min(1, me.d / LEN), 2, 6, 8); P(COLS[0][0], 6 + W0 * Math.min(1, me.d / LEN), 3, 4, 6);
        if (t0 < 3.8 && st && st.ph === 'play') {    // Ampel
          const x = SW / 2 - 25, y = 11; P('#111122', x, y, 50, 18); P('#3a3a50', x, y, 50, 1);
          for (let i = 0; i < 3; i++) { const on = t0 >= 3 ? '#4fe04f' : t0 >= i ? '#ff3b3b' : '#33334a'; P(on, x + 4 + i * 16, y + 4, 10, 10); if (on !== '#33334a') P('rgba(255,255,255,.6)', x + 6 + i * 16, y + 5, 3, 2); } }
        if (doneT >= 0) for (let i = 0; i < 2; i++) if (Math.random() < 0.5) fx.push({ x: Math.random() * SW, y: 0, vx: 0, vy: 40, life: 2, col: ['#ffd23f', '#e74c3c', '#3fa9f5', '#7ed957'][Math.floor(Math.random() * 4)], grav: 20 });
      } };
    function decoAt(x, y, top) {                    // y = Boden
      if (TH.deco === 'tree') { P('#7a4a24', x + 5, y - 4, 3, 4); P('#2e7a2a', x, y - 13, 13, 9); P('#3f9a3f', x + 2, y - 14, 8, 6); }
      else if (TH.deco === 'cactus') { P('#2e8a3a', x + 4, y - 13, 4, 13); P('#2e8a3a', x, y - 9, 2, 5); P('#2e8a3a', x + 2, y - 6, 2, 2); P('#2e8a3a', x + 10, y - 11, 2, 5); P('#2e8a3a', x + 8, y - 8, 2, 2); }
      else if (TH.deco === 'fir') { P('#7a4a24', x + 5, y - 3, 3, 3); for (let i = 0; i < 4; i++) P(i % 2 ? '#2e6b4a' : '#ffffff', x + 5 - i * 1.5, y - 14 + i * 3, 3 + i * 3, 3); }
      else { P('#8a8f98', x + 5, y - 13, 2, 13); P('#ffe98a', x + 2, y - 15, 8, 3); if (top) P('rgba(255,233,138,.15)', x - 5, y - 12, 22, 14); }
    }
    return g;
  }
  function drawCar(P, x, y, col, w = 0) {           // Auto von oben, fährt nach rechts; x/y = Mitte, 24 × 13
    P('rgba(0,0,0,.3)', x - 11, y - 4, 24, 12);
    for (const s of [-1, 1]) for (const a of [-8, 5]) { P('#151515', x + a, y + (s < 0 ? -8 : 5), 6, 3); P('#555555', x + a + w * 3, y + (s < 0 ? -8 : 7), 2, 1); }
    P(col[1], x - 12, y - 6, 24, 12); P(col[0], x - 12, y - 6, 23, 11); P(col[0], x + 11, y - 4, 2, 8);
    P('#1c2a44', x - 6, y - 4, 11, 8); P('#9fe3ff', x + 2, y - 4, 3, 8); P(col[0], x - 5, y - 3, 6, 6);
    P(col[1], x - 13, y - 7, 2, 14); P('#fff4b0', x + 11, y - 5, 2, 2); P('#fff4b0', x + 11, y + 3, 2, 2);
  }

  // ---------- Spiel MAHJONG: zwei gleiche freie Steine finden (#209, Michael 23.12.) ----------
  // Bilder statt Schriftzeichen. Frei = nichts liegt darauf und links ODER rechts ist Platz; freie Steine sind hell, die anderen grau.
  // Varianten der Reihe nach (12, 18, 24, 28 Steine). Kein Verlieren: passt nichts mehr, wird neu gemischt. Ohne Zeit;
  // ein angefangenes Spiel bleibt gespeichert (`arcade.mahjong`, auch nach dem X).
  const rect = (w, h, z = 0, c0 = 0, r0 = 0) => { const o = []; for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) o.push([c0 + q, r0 + r, z]); return o; };
  const MJ = {
    LAYOUTS: [
      [...rect(5, 2), ...rect(2, 1, 1, 1.5, 0.5)],
      [...rect(5, 3), ...rect(3, 1, 1, 1, 1)],
      [...rect(6, 3), ...rect(4, 1, 1, 1, 1), ...rect(2, 1, 2, 2, 1)],
      [...rect(4, 1, 0, 1, 0), ...rect(6, 2, 0, 0, 1), ...rect(4, 1, 0, 1, 3), ...rect(3, 2, 1, 1.5, 1), ...rect(2, 1, 2, 2, 1.5)] ],
    covered: (t, all) => all.some(o => o[2] > t[2] && Math.abs(o[0] - t[0]) < 1 && Math.abs(o[1] - t[1]) < 1),
    side: (t, all, s) => all.some(o => o[2] === t[2] && Math.abs(o[0] - t[0] - s) < 0.01 && Math.abs(o[1] - t[1]) < 1),
    free: (t, all) => !MJ.covered(t, all) && !(MJ.side(t, all, -1) && MJ.side(t, all, 1)),
    pair(all) { const f = all.filter(t => MJ.free(t, all)); for (const a of f) for (const b of f) if (a !== b && a[3] === b[3]) return [a, b]; return null; },
    // Rückwärts austeilen: immer zwei freie Plätze bekommen das gleiche Bild, dadurch ist das Spiel lösbar
    deal(pos, ids) {
      for (let tryN = 0; tryN < 80; tryN++) {
        const out = [], pool = ids.slice().sort(() => Math.random() - 0.5); let rest = pos.map(p => p.slice(0, 3)), ok = true;
        while (rest.length) { const f = rest.filter(t => MJ.free(t, rest)); if (f.length < 2) { ok = false; break; }
          const a = f.splice(Math.floor(Math.random() * f.length), 1)[0], b = f[Math.floor(Math.random() * f.length)], id = pool.pop();
          out.push([...a, id], [...b, id]); rest = rest.filter(t => t !== a && t !== b); }
        if (ok) return out;
      }
      return null;
    },
    start(v) { const pos = MJ.LAYOUTS[v], n = pos.length / 2, all = [...Array(SYMS.length).keys()].sort(() => Math.random() - 0.5); return MJ.deal(pos, [...Array(n).keys()].map(i => all[i % all.length])); },
    shuffle(tiles) {                                // gleiche Plätze; geht das nicht (z. B. zwei Steine übereinander), flach nebeneinander legen
      const ids = tiles.map(t => t[3]).sort((a, b) => a - b).filter((_, i) => i % 2 === 0), n = tiles.length, w = Math.min(6, Math.max(2, Math.ceil(n / 2)));
      return MJ.deal(tiles, ids) || MJ.deal(tiles.map((_, i) => [i % w, Math.floor(i / w), 0]), ids);
    } };
  function makeMahjong(v) {
    const TW = 22, TH = 25, saved = lsGet('arcade.mahjong', null);
    let tiles = null, sel = null, idle = 0, bad = 0, wob = null, wobT = 0, mix = 0, doneT = -1, hint = null;
    if (saved && saved.v === v && Array.isArray(saved.t) && saved.t.length && saved.t.every(t => Array.isArray(t) && SYMS[t[3]])) { tiles = saved.t; st.score = saved.s | 0; }
    else tiles = MJ.start(v);
    let x0, y0;
    const fit = () => { const xs = tiles.map(t => t[0]), ys = tiles.map(t => t[1]); x0 = Math.round((SW - (Math.max(...xs) + 1 + Math.min(...xs)) * TW) / 2); y0 = Math.round(16 + (SH - 18 - (Math.max(...ys) + 1 + Math.min(...ys)) * TH) / 2); };
    fit();
    const pos = t => ({ x: x0 + t[0] * TW - t[2] * 2, y: y0 + t[1] * TH - t[2] * 3 });
    const order = () => tiles.slice().sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    const store = () => lsSet('arcade.mahjong', { v, t: tiles, s: st.score });
    if (!saved) store();
    const g = {
      timed: false, _tiles: () => tiles, _pos: pos, _pair: () => MJ.pair(tiles),
      update(dt) {
        idle += dt; wobT = Math.max(0, wobT - dt); mix = Math.max(0, mix - dt);
        if (!hint && tiles.length && (idle > 9 || bad >= 3)) hint = MJ.pair(tiles);
        if (doneT >= 0) { doneT += dt; if (doneT > 0.8) finish(); }
      },
      down(x, y) {
        if (doneT >= 0 || mix > 0) return;
        const hit = (t, m) => { const p = pos(t); return x >= p.x - m && x < p.x + TW + m && y >= p.y - m && y < p.y + TH + m; };
        const rev = order().reverse(), t = rev.find(t => hit(t, 0)) || rev.find(t => hit(t, 5) && MJ.free(t, tiles));
        if (!t) return;
        if (!MJ.free(t, tiles)) { wob = t; wobT = 0.5; bad++; if (typeof tone === 'function') tone(180, .12, 'triangle', .08); if (typeof say === 'function') say(MJ.covered(t, tiles) ? 'Da liegt noch ein Stein drauf!' : 'Der ist noch eingeklemmt!'); return; }
        idle = 0;
        if (t === sel) { sel = null; return; }
        if (!sel || sel[3] !== t[3]) { sel = t; if (typeof tone === 'function') tone(600, .05, 'square', .04); return; }
        const two = [sel, t]; sel = null; bad = 0; hint = null;
        for (const q of two) { const p = pos(q); for (let i = 0; i < 9; i++) fx.push({ x: p.x + TW / 2, y: p.y + TH / 2, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.6, col: i % 2 ? '#ffd23f' : '#ffffff' }); }
        tiles = tiles.filter(q => !two.includes(q)); point(); if (typeof sfx !== 'undefined') sfx.plink();
        if (!tiles.length) { doneT = 0; lsSet('arcade.mahjong', null); lsSet('arcade.v.mahjong', v); return; }
        if (!MJ.pair(tiles)) { tiles = MJ.shuffle(tiles); fit(); mix = 1; if (typeof say === 'function') say('Ich mische neu!'); if (typeof noise === 'function') noise(800, 2400, .08, 4); }
        store();
      },
      draw(time) {
        P('#1f5f6a', 0, 0, SW, SH); for (let y = 0; y < SH; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < SW; x += 8) P('#246c78', x, y, 4, 4);
        for (const t of order()) {
          const p = pos(t), fr = MJ.free(t, tiles), on = t === sel, hi = hint && hint.includes(t) && !sel || hint && sel && hint.includes(sel) && hint.includes(t);
          const x = p.x + (wob === t && wobT > 0 ? Math.sin(wobT * 40) * 1.5 : 0) + (mix > 0 ? Math.sin(time / 30 + t[0] * 3) * 3 : 0), y = p.y - (on ? 3 : 0) - (hi ? Math.abs(Math.sin(time / 200)) * 3 : 0);
          P('rgba(0,0,0,.35)', x + 1, y + 2, TW + 1, TH);
          P(on ? '#c98a00' : '#2f8a5a', x, y + 1, TW - 1, TH - 1); P(fr ? '#d8c89a' : '#8f897a', x, y, TW - 1, TH - 2);   // grüner Rücken, Kante, Fläche
          P(on ? '#ffe37a' : hi ? '#fff3b8' : fr ? '#fffaf0' : '#aaa598', x + 1, y + 1, TW - 3, TH - 5);
          if (on || hi) { const c1 = '#ff9f1c'; P(c1, x, y, TW - 1, 1); P(c1, x, y, 1, TH - 3); P(c1, x + TW - 2, y, 1, TH - 3); P(c1, x, y + TH - 4, TW - 1, 1); }
          const s = SYMS[t[3]]; pix(P, s.rows, x + 1.5, y + 2, s.pal, 2);
          if (!fr) P('rgba(70,68,80,.42)', x + 1, y + 1, TW - 3, TH - 5);
        }
      } };
    return g;
  }

  const MAKE = { feuer: makeFeuer, katzen: makeKatzen, dino: makeDino, memory: makeMemory, rennen: makeRennen, mahjong: makeMahjong };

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
  return { open: openArcade, close, alarm, hold, isOpen: () => open, drawCabinet, place, CW, CH, _st: () => st && { ph: st.ph, key: st.key, v: st.v, score: st.score, t: st.t }, _menu: menu, _start: start, _mj: MJ,
    _g: () => st && st.g, _geo: () => ({ sc, ox, oy }) };
})();
