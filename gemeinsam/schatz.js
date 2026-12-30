/* =====================================================================
   SCHÄTZE und DINOS im Museum (Michael 30.12.) – gemeinsam für das Museum (museum/) und die Schatzsuche in den Bagger-Spielen und beim Grubbern (Schatz, SchatzLogik)
   DINOS: 5 Plätze im Erdgeschoss. Gefunden = Dino geborgen (dino.s 2) ODER Grube der Rettungswache fertig (step ≥ 2): sehr alte Gruben sind älter als der Dino-Fund.
   SCHÄTZE: 12 Vitrinen im Obergeschoss, je 16 × 16 Pixel ('k' = dunkle Linie; damit ist auch der Umriss in der leeren Vitrine gezeichnet, Unterschied immer über die Form).
   art: grube = Baugrube, acker = Grubbern, schutt = Abriss. Ausgestellt: save.museum.fund.vitrine (Liste der Schlüssel; fehlt = alles leer).
   ===================================================================== */
const MUSEUM_DINOS = [{ key: 'trex', city: '' }, { key: 'stego', city: 'A' }, { key: 'ptero', city: 'B' }, { key: 'diplo', city: 'C' }, { key: 'trice', city: 'D' }];
function museumHasDino(save, d) {
  const r = d.city ? save && save.cities && save.cities[d.city] && save.cities[d.city].rescue : save && save.rescue;
  return !!r && ((r.step | 0) >= 2 || ((r.dino && r.dino.s) | 0) >= 2);
}
const museumDinos = save => MUSEUM_DINOS.filter(d => museumHasDino(save, d)).map(d => d.key);

const TREASURES = {
  ei: { art: 'grube', word: 'DINO-EI', say: 'Ein Dino-Ei', pal: { a: '#efe2bd', b: '#b98a55', c: '#cdb98a' }, pic: [
    '......kkkk......', '....kkaaaakk....', '...kaaaabaaak...', '..kaabaaaaaaak..', '..kabbbaaabaak..', '.kaaabaaabbbaak.', '.kaaaaaaaabaaak.', '.kaabaaaaaaaaak.',
    '.kabbbaaaabaaak.', '.kaabaaaabbbaak.', '.kaaaaaaaabaack.', '..kaaabaaaaack..', '..kaabbbaaacck..', '...kaabaaacck...', '....kkaccckk....', '......kkkk......'] },
  ammonit: { art: 'grube', word: 'AMMONIT', say: 'Ein Ammonit, eine Schnecke aus Stein', pal: { a: '#c9a06a', b: '#9a7040' }, pic: [
    '....kkkkkkkk....', '..kkaabaabaakk..', '.kaabaaabaaabak.', '.kbaakkkkkkabaak', 'kaakkaabaabkkabk', 'kabkabaaabaakaak', 'kaakaakkkkabkabk', 'kbakabkabbkakaak',
    'kaakaakakkakkabk', 'kabkabakaaakaaak', 'kaakaabakkkaabkk', '.kbakaabaabaakk.', '.kaabkkkkkkkaabk', '..kaabaabaabaaak', '...kkabaabaabakk', '.....kkkkkkkkk..'] },
  zahn: { art: 'grube', word: 'MAMMUTZAHN', say: 'Ein Zahn von einem Mammut', pal: { a: '#f7efd8', b: '#cdbb8e' }, pic: [
    '................', 'kkkkk...........', 'kaaak.........kk', 'kaaak........kak', 'kaaak........kak', 'kaabk.......kaak', 'kaaabk......kabk', '.kaabk.....kaak.',
    '.kaaabk...kaabk.', '.kkaaabkkkaaak..', '..kaaaabbaabkk..', '..kkaaaaaabbk...', '...kkaaabbbkk...', '....kkkbbkkk....', '......kkkk......', '................'] },
  kristall: { art: 'grube', word: 'KRISTALL', say: 'Ein funkelnder Kristall', pal: { a: '#d7b6f7', b: '#9a5fd0', h: '#ffffff' }, pic: [
    '.......kk.......', '......kabk......', '......kabk......', '.kk..kahabk..kk.', 'kabk.kahabk.kabk', 'kabk.kaaabk.kabk', 'kabbkkaaabkkaabk', 'kaabkkaaabkkabbk',
    '.kabbkaaabkaabk.', '.kaabkaaabkabbk.', '..kabkaaabkabk..', '..kabkaaabkabk..', '.kkkkkkkkkkkkkk.', 'kbbbbbbbbbbbbbbk', '.kbbbbbbbbbbbbk.', '..kkkkkkkkkkkk..'] },
  helm: { art: 'grube', word: 'RITTERHELM', say: 'Ein alter Ritterhelm', pal: { a: '#c3ccd6', b: '#8593a1', r: '#d63a2f' }, pic: [
    '...rrrrrr.......', '..rrrrrrrrr.....', '.rrrkkkkkkkk....', '.rrkaaaaaabbk...', '.rkaaaaaaaabbk..', '.rkaaaaaaaabbk..', '..kaaaaaaaabbk..', '..kkkkkkkkkkkkk.',
    '..kaakkkkkkkkkk.', '..kkkkkkkkkkkkk.', '..kaaaakakakabk.', '..kaaaaakakabk..', '..kaaaakakakbk..', '.kkbbbbbbbbbkkk.', '.kaaaaaaaaaabbk.', '.kkkkkkkkkkkkkk.'] },
  truhe: { art: 'grube', word: 'TRUHE', say: 'Eine Piratentruhe', pal: { a: '#a8652c', b: '#7a4420', g: '#ffd23f' }, pic: [
    '................', '..kkkkkkkkkkkk..', '.kaagaaaaaagaak.', 'kaaagaaaaaagaaak', 'kaaagaaaaaagaaak', 'kbbbgbbbbbbgbbbk', 'kkkkkkkkkkkkkkkk', 'kggggkggggkggggk',
    'kkkkkkgkkgkkkkkk', 'kaaagkgkkgkgaaak', 'kaaagkggggkgaaak', 'kaaagakkkkagaaak', 'kaaagaaaaaagaaak', 'kbbbgbbbbbbgbbbk', 'kkkkkkkkkkkkkkkk', '................'] },
  hufeisen: { art: 'acker', word: 'HUFEISEN', say: 'Ein Hufeisen', pal: { a: '#9aa5b0', h: '#3a444e' }, pic: [
    '..kkkk....kkkk..', '.kaaak....kaaak.', '.kahak....kahak.', '.kaaak....kaaak.', 'kaaak......kaaak', 'kahak......kahak', 'kaaak......kaaak', 'kaaak......kaaak',
    'kahak......kahak', 'kaaakk....kkaaak', '.kaaakk..kkaaak.', '.kkahaakkaahakk.', '..kkaaaaaaaakk..', '...kkaahhaakk...', '.....kkkkkk.....', '................'] },
  muenze: { art: 'acker', word: 'GOLDMÜNZE', say: 'Eine alte Goldmünze', pal: { a: '#fff0a0', g: '#ffd23f', b: '#c98f1a', h: '#fff6c8' }, pic: [
    '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaggggggaak..', '.kaggggkkggggak.', '.kagggkhhkgggak.', 'kaggkkkhhkkkggak', 'kagkhhhhhhhhkgak', 'kaggkhhhhhhkggbk',
    'kagggkhhhhkgggbk', 'kaggkhhhhhhkggbk', 'kaggkhkkkkhkggbk', '.kagkkggggkkgbk.', '.kaggggggggggbk.', '..kaaggggggbbk..', '...kkbbbbbbkk...', '.....kkkkkk.....'] },
  glocke: { art: 'acker', word: 'KUHGLOCKE', say: 'Eine alte Kuhglocke', pal: { a: '#e0a83c', b: '#a8701c', h: '#ffe08a', d: '#5c6b7a' }, pic: [
    '......kkkk......', '.....k....k.....', '.....k....k.....', '....kkkkkkkk....', '...kaaaaaabbk...', '...kahaaaabbk...', '..kaahaaaaabbk..', '..kahaaaaaabbk..',
    '..kahaaaaaabbk..', '.kaahaaaaaaabbk.', '.kahaaaaaaaabbk.', '.kahaaaaaaaabbk.', 'kaaaaaaaaaaabbbk', 'kkkkkkkkkkkkkkkk', '......kddk......', '.......kk.......'] },
  meteorit: { art: 'acker', word: 'METEORIT', say: 'Ein Stein aus dem Weltall', pal: { a: '#7d7488', b: '#4d4558' }, pic: [
    '..........kkk...', '......kkkkaaakk.', '....kkaaaaaaaaak', '...kaaakkaaaabak', '..kaaakbbkaaabbk', '.kaaaakbbkaabbbk', '.kaaaaakkaaakkbk', 'kaakkaaaaaakbbkk',
    'kakbbkaaaaakbbk.', 'kakbbkaaaaaakkk.', 'kaakkaaakkaabbk.', 'kaaaaaakbbkabk..', '.kbaaaaakkabbk..', '.kkbbaaaaabbk...', '...kkbbbbbkk....', '.....kkkkk......'] },
  schluessel: { art: 'schutt', word: 'SCHLÜSSEL', say: 'Ein alter Schlüssel', pal: { a: '#e8b93c', b: '#b07f1c' }, pic: [
    '.....kkkkkk.....', '....kaaaaaak....', '...kaakkkkaak...', '...kak....kak...', '...kak....kak...', '...kaakkkkabk...', '....kaaaabbk....', '.....kkabkk.....',
    '......kabk......', '......kabk......', '......kabkkkk...', '......kaaaaak...', '......kabkkkk...', '......kaaaak....', '......kabkkk....', '......kkkk......'] },
  auto: { art: 'schutt', word: 'BLECHAUTO', say: 'Ein altes Blechauto', pal: { a: '#e0483c', b: '#a02a20', f: '#a8dcf5', g: '#ffe08a', w: '#c3ccd6' }, pic: [
    '................', '................', '...kkkkkkkk.....', '..kffkkffffk....', '..kffkkfffffk...', '.kfffkkffffffk..', 'kkkkkkkkkkkkkkkk', 'kaaaaaaaaaaaaggk',
    'kaaaaaakkaaaaggk', 'kaaaaaaaaaaaaaak', 'kbbkkkbbbbkkkbbk', 'kkkwwwkkkkwwwkkk', '..kwkwk..kwkwk..', '..kwwwk..kwwwk..', '...kkk....kkk...', '................'] },
};
const TREASURE_KEYS = Object.keys(TREASURES);
// Schatz zeichnen, u = Pixelgröße; line = { k: Linie, f: Fläche } zeichnet nur den Umriss (leere Vitrine)
function drawTreasure(F, key, x, y, u = 1, line) {
  const T0 = TREASURES[key]; T0.pic.forEach((row, j) => { for (let i = 0; i < 16; i++) { const c = row[i]; if (c !== '.') F(line ? c === 'k' ? line.k : line.f : c === 'k' ? '#2b1d12' : T0.pal[c], x + i * u, y + j * u, u, u); } });
}
const museumShown = save => { const f = save && save.museum && save.museum.fund, v = f && Array.isArray(f.vitrine) ? f.vitrine : []; return TREASURE_KEYS.filter(k => v.includes(k)); };
// Aufgeschlossene Piratentruhe (Schlüssel und Truhe ausgestellt) und Steine (Nieten)
TREASURES.truhe.open = { pal: { a: '#a8652c', b: '#5a3015', g: '#ffd23f', h: '#fff0a0', r: '#e0483c' }, pic: [
  '..kkkkkkkkkkkk..', '.kaaaaaaaaaaaak.', 'kabbbbbbbbbbbbak', 'kabgbbgbbgbbbbak', 'kabgbgggbgbhgbak', 'kabgggggggbggbak', 'kabgrghgrghgghak', 'khgggggggggghggk',
  'kkkkkkkkkkkkkkkk', 'kaaagkggggkgaaak', 'kaaagkgkkgkgaaak', 'kaaagkggggkgaaak', 'kaaagaaaaaagaaak', 'kaaagaaaaaagaaak', 'kkkkkkkkkkkkkkkk', '................'] };
const STONES = [
  { pal: { a: '#a9b0b7', b: '#7d858d', h: '#cfd5da' }, pic: ['................', '................', '.....kkkkk......', '...kkhhaaakk....', '..khhaaaaaaakk..', '.khaaaaaaaaaaak.', '.khaaaaabaaaabk.', 'khaaaaaabbaaabbk', 'kaaaaaaaabaaabbk', 'kaabaaaaaaaaabbk', 'kaabbaaaaaaabbbk', '.kaaaaaaaaabbbk.', '..kkbbbbbbbbkk..', '....kkkkkkkk....', '................', '................'] },
  { pal: { a: '#b7a58c', b: '#8a7860', h: '#d8c9b2' }, pic: ['................', '......kkkk......', '....kkhhaak.....', '...khhaaaaak....', '..khaaaaaaaak...', '.khaaaabaaaabk..', '.kaaaaabbaaabbk.', 'khaaaaaabaaaabk.', 'kaaaaaaaaaaaabbk', 'kaabaaaaaaaaabbk', 'kabbaaaaabaabbbk', '.kaaaaaabbabbbk.', '.kbaaaaaaabbbk..', '..kkbbbbbbbkk...', '....kkkkkkk.....', '................'] }];
function drawPic(F, T0, x, y, u) { T0.pic.forEach((row, j) => { for (let i = 0; i < 16; i++) { const c = row[i]; if (c !== '.') F(c === 'k' ? '#2b1d12' : T0.pal[c], x + i * u, y + j * u, u, u); } }); }

/* Regeln der Schatzsuche (ohne Grafik). fund = save.museum.fund. Je Grube/Acker/Schutthaufen wird EINMAL ausgelost, was dort liegt ('t' Schatz, 's' Stein),
   und unter seinem Schlüssel gemerkt, bis der Platz fertig ist: Hinausgehen und neu anfangen bringt keine neuen Funde.
   p = Schatz-Chance, max = höchstens so viele Nieten hintereinander. Nie ein Schatz doppelt; sind alle einer Fundart gefunden, liegt dort nur noch ab und zu ein Stein. */
const SchatzLogik = {
  RATE: { grube: { p: .75, max: 1 }, acker: { p: 1 / 3, max: 3 }, schutt: { p: .5, max: 1 } },
  pool: (f, art) => TREASURE_KEYS.filter(k => TREASURES[k].art === art && !f.kiste.includes(k) && !f.vitrine.includes(k)),
  lot(f, key, art, small, rnd = Math.random) {
    if (Array.isArray(f.stelle[key])) return f.stelle[key];
    let l; if (!this.pool(f, art).length) l = rnd() < 1 / 3 ? ['s'] : [];
    else { const R = this.RATE[art], n = f.niete[art] | 0, hit = n >= R.max || rnd() < R.p; f.niete[art] = hit ? 0 : n + 1; l = [hit ? 't' : 's']; if (art === 'grube' && !small) { if (rnd() < .5) l.push('s'); else l.unshift('s'); } }
    return f.stelle[key] = l;
  },
  // nächsten Fund herausholen: Schlüssel des Schatzes (liegt dann in der Kiste) oder 'stein'
  take(f, key, art, rnd = Math.random) { const l = f.stelle[key]; if (!Array.isArray(l) || !l.length) return null; const p = this.pool(f, art); if (l.shift() !== 't' || !p.length) return 'stein'; const k = p[Math.floor(rnd() * p.length)]; f.kiste.push(k); return k; },
  // nach wie vielen bearbeiteten Feldern (von total) die n Funde kommen: nie beim ersten und nie beim letzten Feld
  when(total, n, rnd = Math.random) { const at = n > 1 ? [.18 + rnd() * .22, .58 + rnd() * .22] : [.3 + rnd() * .4], hi = Math.max(1, total - 1); let last = 0; return at.slice(0, n).map(a => last = Math.min(hi, Math.max(last + 1, Math.min(hi, Math.max(Math.min(2, hi), Math.round(total * a)))))); },
};

/* Fund-Fenster über dem laufenden Spiel (overlay in basis.js): Klonk → Erdklumpen mit dem Finger abrubbeln → Schatz oder Stein → das Spiel geht weiter.
   Aufruf im Spiel: Schatz.start(ort, art, felder) am Anfang, Schatz.dig(left) nach jedem bearbeiteten Feld, Schatz.end() wenn der Platz fertig ist.
   Der Fund ist schon beim Klonk gespeichert (App schließen kostet nichts). Vor dem fertigen Museum passiert nichts. Test (githack): ?schatz=ei|stein erzwingt den Fund. */
const Schatz = (() => {
  const N = 20, LAYERS = 3, DONE = .82, EARTH = ['#8a6440', '#6b4a2b', '#4f3520'];
  let run = null, o = null;
  const force = () => typeof location !== 'undefined' && /githack\.com$/.test(location.hostname) ? new URLSearchParams(location.search).get('schatz') : null;
  function start(ort, art, total) {
    run = null; if (typeof Hof === 'undefined' || !Hof.museumFund || total < 1) return;
    const key = ort + (Hof.city ? ':' + Hof.city : ''), z = force(), small = total <= 10;
    const l = Hof.museumFund(f => { if (z) f.stelle[key] = small || art !== 'grube' ? ['t'] : ['t', 's']; return SchatzLogik.lot(f, key, art, small).slice(); });
    if (l) run = { key, art, total, at: SchatzLogik.when(total, l.length) };
  }
  function dig(left) {
    if (!run || overlay || !run.at.length || run.total - left < run.at[0]) return; run.at.shift(); const z = force();
    const k = Hof.museumFund(f => { const r = SchatzLogik.take(f, run.key, run.art); if (!r || !z) return r || 'nix'; f.kiste = f.kiste.filter(q => q !== r); if (z !== 'stein' && TREASURES[z] && r !== 'stein' && !f.vitrine.includes(z)) { f.kiste = f.kiste.filter(q => q !== z).concat(z); return z; } return 'stein'; }); if (k && k !== 'nix') open(k);
  }
  function end() { if (!run) return; const key = run.key; run = null; Hof.museumFund(f => { delete f.stelle[key]; }); }

  function open(k) {
    const cells = [], sd = Math.random() * 9; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - N / 2 + .5, y = j - N / 2 + .5, a = Math.atan2(y, x), r = 9.4 + Math.sin(a * 3 + sd) * .5 + Math.sin(a * 5 + sd * 2) * .4; if (Math.hypot(x, y) < r) cells.push({ i, j, n: LAYERS, c: 0, s: (i * 7 + j * 13 + Math.floor(sd * 5)) % 11 }); }
    o = { k, cells, ph: 'klonk', t: 0, idle: 0, p: null, stone: pick(STONES), gast: Math.random() < .3 ? 'wurm' : Math.random() < .3 ? 'kaefer' : '' }; clearHeld(); setEngine(false, false); sfx.bonk(); setTimeout(() => sfx.bonk(), 180);
    say(pick(['Klonk! Was ist das denn?', 'Klonk! Da steckt etwas in der Erde!', 'Huch! Da liegt etwas!']) + ' Rubbel die Erde ab!'); overlay = self;
  }
  function geo() { const u = Math.max(4, Math.floor(Math.min(W, H) * .7 / N)); return { u, x: Math.round((W - N * u) / 2), y: Math.round((H - N * u) / 2) }; }
  const left = () => o.cells.reduce((a, c) => a + (c.n > 0 ? 1 : 0), 0);
  function rub(x, y) {
    const g = geo(), cx = (x - g.x) / g.u, cy = (y - g.y) / g.u; let hit = 0;
    for (const c of o.cells) if (c.n > 0 && c.c <= 0 && Math.hypot(c.i + .5 - cx, c.j + .5 - cy) < 2.7) { c.n--; c.c = .16; hit++; if (Math.random() < .3) spawn(g.x + (c.i + .5) * g.u, g.y + (c.j + .5) * g.u, rnd(-24, 24), rnd(-24, 6), rnd(.3, .6), pick(EARTH), 90); }
    if (hit) { o.idle = 0; if (Math.random() < .5) noise(300, 900, .04); if (left() <= o.cells.length * (1 - DONE)) reveal(); }
  }
  function reveal() {
    const g = geo(); for (const c of o.cells) if (c.n > 0) { c.n = 0; spawn(g.x + c.i * g.u, g.y + c.j * g.u, rnd(-30, 30), rnd(-40, 0), rnd(.4, .8), pick(EARTH), 90); } o.ph = 'show'; o.t = 0; o.p = null;
    if (o.k === 'stein') { sfx.bonk(); say(o.gast === 'wurm' ? 'Nur ein Stein! Aber schau, ein Regenwurm!' : o.gast ? 'Nur ein Stein! Und ein Käfer wohnt darauf!' : pick(['Ach, nur ein Stein!', 'Nur ein Stein! Weiter geht es!'])); }
    else { sfx.win(); confetti(); say(TREASURES[o.k].say + '! Ein Schatz für unser Museum!'); }
  }
  const self = {
    update(dt) {
      o.t += dt; o.idle += dt; for (const c of o.cells) c.c -= dt;
      if (o.ph === 'klonk' && o.t > .7) { o.ph = 'rub'; o.t = 0; o.idle = 0; }
      if (o.ph === 'rub' && o.idle > 9) { o.idle = 3; say('Rubbel mit dem Finger die Erde ab!'); }
      if (o.ph === 'show' && o.t > (o.k === 'stein' ? 3 : 4.6)) close();
    },
    pointer(type, x, y) {
      if (o.ph === 'show') { if (type === 'down' && o.t > 1.2) close(); return; } if (o.ph !== 'rub') return;
      if (type === 'up') { o.p = null; return; } const q = o.p || { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - q.x, y - q.y) / (geo().u * 1.5))); o.p = { x, y };
      for (let i = 1; i <= n && o.ph === 'rub'; i++) rub(q.x + (x - q.x) * i / n, q.y + (y - q.y) * i / n);
    },
    draw(time) {
      const { u, x, y } = geo(), k = o.ph === 'klonk' ? Math.min(1, o.t / .5) : 1, wob = o.ph === 'klonk' ? Math.round(Math.sin(time / 30) * 3 * (1 - k)) : 0, s = N * u, cx = W / 2, cy = H / 2, px = x + 2 * u, py = y + 2 * u;
      R(`rgba(20,12,6,${(.68 * k).toFixed(2)})`, 0, 0, W, H); if (k < .4) return;
      if (o.ph === 'show' && o.k !== 'stein') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + time / 1600; for (let d = s * .3; d < s * .72; d += 3) R('rgba(255,225,110,.5)', cx + Math.cos(a) * d - 2, cy + Math.sin(a) * d - 2, 4, 4); }
      const hop = o.ph === 'show' ? Math.round(Math.abs(Math.sin(o.t * 5)) * Math.max(0, 1 - o.t / 1.4) * 8) : 0;
      if (o.k === 'stein') drawPic(R, o.stone, px + wob, py - hop, u); else drawPic(R, TREASURES[o.k], px + wob, py - hop, u);
      if (o.ph === 'show' && o.k === 'stein' && o.gast) { const b = Math.round(Math.sin(time / 180) * u * .5); if (o.gast === 'wurm') { for (let i = 0; i < 6; i++) R(i === 5 ? '#f7a8a0' : i % 2 ? '#e58a84' : '#d9756e', px + (9 + i) * u, py + 2 * u + Math.round(Math.sin(time / 200 + i) * u * .6), u, u); R('#1a1a1a', px + 14 * u + u / 2, py + 2 * u + Math.round(Math.sin(time / 200 + 5) * u * .6), 2, 2); } else { const a = px + 5 * u + b * 3, c = py + 4 * u; R('#1a1a1a', a, c, 4 * u, 3 * u); R('#e0483c', a + u / 2, c - u / 2, 3 * u, 3 * u); R('#1a1a1a', a + 2 * u - 1, c - u / 2, 2, 3 * u); R('#1a1a1a', a + u, c + u / 2, u / 2, u / 2); R('#1a1a1a', a + 2.6 * u, c + u, u / 2, u / 2); } }
      for (const c of o.cells) if (c.n > 0) { const a = x + c.i * u + wob, b = y + c.j * u; R(EARTH[LAYERS - c.n], a, b, u, u); if (c.s === 0) R('#a98457', a + 1, b + 1, u >> 1, u >> 1); else if (c.s === 3) R('rgba(0,0,0,.22)', a + (u >> 1), b + (u >> 1), u >> 1, u >> 1); }
      if (o.ph === 'rub' && o.idle > 1.6 && !o.p) { const q = Math.sin(time / 260) * s * .3, b = cy + Math.cos(time / 520) * s * .12; for (let i = 3; i >= 0; i--) { const a = Math.sin((time - i * 45) / 260) * s * .3; R(`rgba(255,255,255,${(.7 - i * .18).toFixed(2)})`, cx + a - 6 + i, b - 6 + i, 12 - 2 * i, 12 - 2 * i); } R('#2b1d12', cx + q - 2, b - 2, 4, 4); }
    },
  };
  function close() { overlay = null; o = null; clearHeld(); }
  return { start, dig, end, _dbg: () => ({ run, o: o && { k: o.k, ph: o.ph, left: left(), n: o.cells.length }, geo: geo() }) };
})();
if (typeof module !== 'undefined') module.exports = { MUSEUM_DINOS, museumHasDino, museumDinos, TREASURES, TREASURE_KEYS, STONES, drawTreasure, museumShown, SchatzLogik };
