/* =====================================================================
   POLIZEI-EINSÄTZE UND DIEBE (#201, Michael 23.12.): gemeinsam für Wache, Einsatz und Wiedergutmachen
   DiebLogik = Regeln ohne Grafik (geprüft mit node polizeiwache/pruefen.js), darunter Figuren und Bilder (brauchen KID aus moebel.js).
   Spielstand save.police.thief (höchstens EIN Dieb): { e: Einsatz, look, st, w: Wünsche, n: so viele erfüllt }
     st: 'bring' (muss in die Zelle) → 'zelle' (sitzt, hat 2 Wünsche) → 'reue' (will es wieder gutmachen) → 'frei' (verabschiedet sich) → weg (null). Er verschwindet nie von allein.
   ===================================================================== */
const DiebLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), ST = ['bring', 'zelle', 'reue', 'frei'], WISH = ['apple', 'water', 'blanket'], N = 2, HINT_AT = 2;
  const HAIR = 5, CAP = 5, SHIRT = 4, SHOE = 3, LOOT = 3;                       // Zahl der Haarfarben, Mützen, Hemdfarben, Sohlenmuster, Keksformen
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Jeder Dieb sieht anders aus; nie dieselbe Mütze und Haarfarbe wie der letzte
  function look(last) { let l; do l = { h: rnd(HAIR), c: rnd(CAP), s: rnd(SHIRT), t: rnd(2), p: rnd(SHOE), k: rnd(LOOT) }; while (last && (l.h === last.h || l.c === last.c)); return l; }
  const okLook = l => !!l && [['h', HAIR], ['c', CAP], ['s', SHIRT], ['t', 2], ['p', SHOE], ['k', LOOT]].every(([k, n]) => Number.isInteger(l[k]) && l[k] >= 0 && l[k] < n);
  const caught = (e, l) => ({ e, look: l, st: 'bring', w: mix(WISH.slice()).slice(0, N), n: 0 });
  const wish = t => t && t.st === 'zelle' && t.n < N ? t.w[t.n] : null;
  function lock(t) { if (!t || t.st !== 'bring') return false; t.st = 'zelle'; return true; }
  function give(t, what) { if (!what || wish(t) !== what) return false; t.n++; return true; }
  function sorry(t) { if (!t || t.st !== 'zelle' || t.n < N) return false; t.st = 'reue'; return true; }
  function restore(z) {
    if (!z || typeof z !== 'object') return null;
    const t = { e: typeof z.e === 'string' ? z.e : 'keksdieb', look: okLook(z.look) ? z.look : look(), st: ST.includes(z.st) ? z.st : 'zelle', w: Array.isArray(z.w) && z.w.length === N && z.w.every(q => WISH.includes(q)) ? z.w.slice() : WISH.slice(0, N), n: Math.max(0, Math.min(N, z.n | 0)) };
    if (t.st === 'bring') t.n = 0; return t;
  }
  // Fußspur: an jeder der 3 Gabelungen führen alle 3 Sohlenmuster weiter (Reihenfolge gemischt), nur das des Diebs ist richtig
  const trail = () => [0, 1, 2].map(() => mix([0, 1, 2]));
  // Backen: Rezept (Zutat, Anzahl); Gurke gehört nie hinein
  const FOOD = ['mehl', 'ei', 'milch', 'gurke'];
  function recipe() { const a = mix([1, 2, 3]); return { mehl: a[0], ei: a[1], milch: a[2], gurke: 0 }; }
  function add(rec, bowl, f) { if (!rec[f]) return 'falsch'; if ((bowl[f] | 0) >= rec[f]) return 'genug'; bowl[f] = (bowl[f] | 0) + 1; return FOOD.every(q => (bowl[q] | 0) === rec[q]) ? 'fertig' : 'gut'; }
  // Nächster Einsatz wie aus einem Kartenstapel: neue zuerst, dann jeder einmal, nie zweimal derselbe hintereinander. Zelle besetzt (busy): nur Einsätze ohne Dieb; null = gerade keiner
  function draw(all, deck, last, done, busy) {
    const keys = Object.keys(all); deck = Array.isArray(deck) ? deck.filter(k => keys.includes(k)) : [];
    const fresh = keys.filter(k => !done.includes(k)), okay = k => k !== last && !(busy && all[k].thief);
    if (!deck.some(okay)) deck = deck.concat(mix(keys.filter(k => !deck.includes(k))));
    const key = fresh.find(okay) || deck.find(okay) || (!busy && keys.length === 1 ? keys[0] : null);
    return { key, deck: deck.filter(k => k !== key) };
  }
  return { draw, ST, WISH, N, HINT_AT, HAIR, CAP, SHIRT, SHOE, LOOT, FOOD, mix, look, okLook, caught, wish, lock, give, sorry, restore, trail, recipe, add };
})();
if (typeof module !== 'undefined') module.exports = DiebLogik;

// thief = endet in der Zelle, kommt nur, wenn sie frei ist; page = Ordner in polizeiwache/spiele/
const POLICE_EINSAETZE = { keksdieb: { word: 'cookiethief', thief: true, page: 'einsatz' }, ampel: { word: 'lightbroken', page: 'ampel' }, papa: { word: 'lostkid', page: 'papa' }, blitzer: { word: 'speedcam', page: 'blitzer' }, raddieb: { word: 'bikethief', thief: true, page: 'fahrrad' }, schmierer: { word: 'sprayer', thief: true, page: 'farbe' }, blumendieb: { word: 'flowerthief', thief: true, page: 'blumen' }, fluegel: { word: 'bladeride', page: 'fluegel' }, lok: { word: 'locoride', page: 'lok' }, kuehe: { word: 'cowsroad', page: 'kuehe' }, pruefung: { word: 'bikeexam', page: 'pruefung' } };
// Wiedergutmachen je Dieb (thief.e): Spiel-Ordner, Raum der Wache, in dem es losgeht, und was der Dieb sagt
const THIEF_DEED = {
  keksdieb: { page: 'backen', room: 'kitchen', out: 'Danke! Komm, wir backen neue Kekse. Auf in die Küche!', wait: 'Der Dieb ist schon draußen. Auf in die Küche!', start: 'Jetzt backen wir!' },
  raddieb: { page: 'werkstatt', room: 'parklot', out: 'Danke! Komm, wir reparieren die Fahrräder. Auf zum Polizeiauto!', wait: 'Der Dieb ist schon draußen. Auf zum Polizeiauto!', start: 'Jetzt reparieren wir!' },
  schmierer: { page: 'wandbild', room: 'parklot', out: 'Danke! Komm, wir machen die Wand wieder sauber. Auf zum Polizeiauto!', wait: 'Der Dieb ist schon draußen. Auf zum Polizeiauto!', start: 'Wir fahren zur Wand!' },
  blumendieb: { page: 'pflanzen', room: 'parklot', out: 'Danke! Komm, wir pflanzen neue Blumen. Auf zum Polizeiauto!', wait: 'Der Dieb ist schon draußen. Auf zum Polizeiauto!', start: 'Wir fahren in den Park!' },
};
const thiefDeed = t => THIEF_DEED[t.e] || THIEF_DEED.keksdieb;
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { alarm: ['ALARM', 'Alarm'], lightbroken: ['AMPEL KAPUTT', 'Ampel kaputt'], lostkid: ['KIND VERLOREN', 'Ein Kind sucht seine Eltern'], speedcam: ['BLITZER', 'Blitzer'], market: ['MARKTPLATZ', 'Marktplatz'], signal: ['AMPEL', 'Ampel'], cookiethief: ['KEKSDIEB', 'Keksdieb'], bikethief: ['FAHRRADDIEB', 'Fahrraddieb'], sprayer: ['FARBSCHMIERER', 'Farbschmierer'], flowerthief: ['BLUMENDIEB', 'Blumendieb'], transport: ['TRANSPORT', 'Schwertransport'], bikeexam: ['FAHRRADPRÜFUNG', 'Fahrradprüfung'], examhelm: ['HELM', 'Helm'], examtrack: ['WEG', 'Weg'], examroad: ['STRASSE', 'Straße'], examstamp: ['STEMPEL', 'Stempel'], cowsroad: ['KÜHE', 'Kühe auf der Straße'], herd: ['KÜHE', 'Kühe'], fence: ['ZAUN', 'Zaun'], bladeride: ['WINDRADFLÜGEL', 'Schwertransport mit einem Windradflügel'], locoride: ['LOKTRANSPORT', 'Schwertransport mit einer Lokomotive'], flowers: ['BLUMEN', 'Blumen'], policedog: ['POLIZEIHUND', 'Polizeihund'], dig: ['GRABEN', 'Graben'], soil: ['ERDE', 'Erde'], bulbs: ['ZWIEBELN', 'Blumenzwiebeln'], pourwater: ['GIESSEN', 'Gießen'], paint: ['FARBE', 'Farbe'], picture: ['BILD', 'Bild'], wall: ['WAND', 'Wand'], bike: ['FAHRRAD', 'Fahrrad'], bikes: ['RÄDER', 'Fahrräder'], barrier: ['SPERRE', 'Sperre'], thief: ['DIEB', 'Dieb'], lens: ['LUPE', 'Lupe'], track: ['FUSSSPUR', 'Fußspur'], hideout: ['VERSTECK', 'Versteck'],
  apple: ['APFEL', 'Apfel'], water: ['WASSER', 'Wasser'], blanket: ['DECKE', 'Decke'], bakery: ['BÄCKEREI', 'Bäckerei'], dough: ['TEIG', 'Teig'], cookies: ['KEKSE', 'Kekse'], oven: ['OFEN', 'Ofen'] });
const POLICE_UNIFORM = { r: '#1f4fa3', w: '#8fb4ee', b: '#12295e', n: '#111' };
const THIEF_HAIR = ['#e0a83c', '#1f1a18', '#b5441f', '#7a4a22', '#b8bcc2'], THIEF_CAP = [null, '#2b3138', '#2f7a35', '#7a3fa0', '#c98a2a'], THIEF_SHIRT = ['#2b3138', '#1f6f6a', '#7a3fa0', '#a8481f'];
// Figur von vorne, Füße bei (x, y): p = { pal, flip, path, t, tail, look (Dieb), sack }, uniform = Polizei; rows < 13: sitzt; walk = Schrittbild erzwingen
function drawFigure(F, p, x, y, uniform = false, rows = 13, walk = false) {
  const K = 2, l = p.look, step = (walk || (p.path && p.path.length)) && Math.floor((p.t || 0) * 8) % 2, X = Math.round(x) - 10, Y = Math.round(y) - 26;
  const pal = Object.assign({}, KID.pal, p.pal || {}, uniform ? POLICE_UNIFORM : {}, l ? { h: THIEF_HAIR[l.h], r: '#f4f1e6', w: '#f4f1e6', b: '#3a3f45', n: '#1a1a1a' } : {}), fx = i => X + (p.flip ? 9 - i : i) * K;
  if (rows >= 13) F('rgba(0,0,0,.25)', X + K, Math.round(y) - 4, 10 * K, 4);
  if (p.tail || (l && l.t)) for (let j = 1; j < 5; j++) F(pal.h, X + (p.flip ? 9 : 0) * K, Y + j * K, K, K);
  (step ? KID.b : KID.a).slice(0, rows).forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') F(l && ch === 'r' && j % 2 ? THIEF_SHIRT[l.s] : pal[ch], fx(i), Y + j * K, K, K); }));
  if (uniform) { F('#ffd23f', X + (p.flip ? 3 : 6) * K, Y + 7 * K, 2, 2); F('#12295e', X + K, Y - K, 8 * K, 2 * K); F('#1f4fa3', X + 2 * K, Y - K, 6 * K, 1); F('#111', X + (p.flip ? 0 : K), Y + K, 9 * K, 1); F('#ffd23f', X + 5 * K - 1, Y - K + 1, 2, 2); }
  if (l) {                                                     // Ringelhemd, Mütze, schmale Augenmaske, Mund
    for (let i = 1; i < 9; i++) if (rows > 7) F(THIEF_SHIRT[l.s], X + i * K, Y + 6 * K, K, 1);
    if (THIEF_CAP[l.c]) { F(THIEF_CAP[l.c], X + K, Y - 1, 8 * K, 2 * K + 1); F('rgba(255,255,255,.3)', X + K, Y + K + 1, 8 * K, 1); F(THIEF_CAP[l.c], X + 4 * K, Y - 3, 4, 2); }
    F('#2b3138', X + 2 * K, Y + 3 * K, 7 * K, K); F('#ffffff', fx(4), Y + 3 * K, K, K); F('#ffffff', fx(7), Y + 3 * K, K, K); F('#222', fx(4) + 1, Y + 3 * K, 1, K); F('#222', fx(7) + 1, Y + 3 * K, 1, K);
  }
  if (p.sack) { const sx = X + (p.flip ? 14 : -5), sy = Y + 12; F('#5a3b1c', sx, sy, 11, 11); F('#b98a55', sx + 1, sy + 1, 9, 9); F('#8a6238', sx + 3, sy - 2, 5, 3); drawCookie(F, sx + 5, sy + 5, 1, l ? l.k : 0); }
}
// Keks: k 0 rund, 1 Stern, 2 Herz; Mitte (x, y), u Pixel je Punkt (7 × 7), raw = roher Teig, line = nur Umriss
const COOKIE = [['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'], ['...#...', '..###..', '#######', '.#####.', '.#####.', '.##.##.', '#.....#'], ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...']];
const COOKIE_NAME = [['runder Keks', 'runde Kekse'], ['Stern', 'Sterne'], ['Herz', 'Herzen']];
function drawCookie(F, x, y, u, k, bake = 1) {
  const m = COOKIE[k], x0 = Math.round(x - 3.5 * u), y0 = Math.round(y - 3.5 * u), c = bake < .5 ? '#f3dfb0' : '#d9973f', d = bake < .5 ? '#c9ab72' : '#8a5218';
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (m[j][i] === '#') F(d, x0 + i * u - 1, y0 + j * u - 1, u + 2, u + 2);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (m[j][i] === '#') F(c, x0 + i * u, y0 + j * u, u, u);
  if (bake >= .5) for (const [i, j] of [[2, 2], [4, 3], [3, 4]]) F('#5a2f12', x0 + i * u, y0 + j * u, u, u);
}
// Schuhabdruck, Mitte (x, y), u Pixel je Punkt (6 × 11): Muster 0 Streifen, 1 Punkte, 2 Kreuz; r = nach rechts gedreht
function drawPrint(F, x, y, u, p, col = '#3a2a1a', r = false) {
  const px = (i, j, w, h, c) => r ? F(c, Math.round(x + (5.5 - j - h) * u), Math.round(y + (i - 3) * u), h * u, w * u) : F(c, Math.round(x + (i - 3) * u), Math.round(y + (j - 5.5) * u), w * u, h * u);
  px(1, 0, 4, 1, col); px(0, 1, 6, 5, col); px(1, 6, 4, 1, col); px(1, 8, 4, 3, col); const L = '#f4e3c0';
  if (p === 0) { px(1, 2, 4, 1, L); px(1, 4, 4, 1, L); } else if (p === 1) { px(1, 2, 1, 1, L); px(4, 2, 1, 1, L); px(1, 4, 1, 1, L); px(4, 4, 1, 1, L); } else { px(1, 2, 1, 1, L); px(4, 2, 1, 1, L); px(2, 3, 2, 1, L); px(1, 4, 1, 1, L); px(4, 4, 1, 1, L); }
}
const PRINT_NAME = ['Streifen', 'Punkten', 'dem Kreuz'];
// Sache in der Hand bzw. in der Sprechblase, 9 × 9 ab (x, y)
function drawWish(F, k, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (k === 'apple') { F('#8e1f1f', x + 1, y + 3, 7, 5); F('#e53935', x + 1, y + 2, 7, 5); F('#e53935', x + 2, y + 7, 5, 1); F('#ff8a7a', x + 2, y + 3, 2, 2); F('#5a3b1c', x + 4, y, 1, 3); F('#7ed957', x + 5, y, 3, 1); }
  else if (k === 'water') { F('#6b7f8f', x + 1, y + 1, 7, 8); F('#ffffff', x + 2, y + 1, 5, 7); F('#4aa8ff', x + 2, y + 3, 5, 5); F('#bfe6ff', x + 3, y + 4, 1, 3); }
  else if (k === 'blanket') { F('#2f5a2f', x, y + 1, 9, 7); F('#7a9c74', x + 1, y + 2, 7, 5); F('#dfe5ea', x + 1, y + 2, 7, 1); F('#2f5a2f', x + 1, y + 5, 7, 1); }
  else if (k === 'heart') { F('#e53935', x + 1, y + 1, 3, 3); F('#e53935', x + 5, y + 1, 3, 3); F('#e53935', x + 1, y + 3, 7, 2); F('#e53935', x + 2, y + 5, 5, 1); F('#e53935', x + 3, y + 6, 3, 1); F('#e53935', x + 4, y + 7, 1, 1); }
}
function drawWishBubble(F, k, x, y) { x = Math.round(x); y = Math.round(y); F('#1a1a1a', x - 9, y - 21, 18, 17); F('#ffffff', x - 8, y - 20, 16, 15); F('#1a1a1a', x - 3, y - 4, 6, 2); F('#ffffff', x - 2, y - 5, 4, 2); F('#ffffff', x - 1, y - 2, 2, 1); drawWish(F, k, x - 4, y - 17); }
// Bild des Einsatzes auf dem Monitor, 28 × 18 ab (x, y): Keks und Fußabdruck bzw. dunkle Ampel mit Blitz
function drawPoliceEinsatzIcon(F, x, y, key) {
  if (key === 'pruefung') { F('#6b6f79', x, y, 28, 18); F('#e8eaec', x, y + 15, 28, 1); drawBike(F, x + 11, y + 15, .62, { c: 1, f: -1 }); F('#1a1a1a', x + 21, y + 13, 7, 3); F('#fb8c00', x + 22, y + 13, 5, 2); F('#fb8c00', x + 23, y + 7, 3, 6); F('#ffffff', x + 23, y + 9, 3, 2); F('#fb8c00', x + 24, y + 5, 1, 2); return; }
  if (key === 'kuehe') { F('#7cbd6b', x, y, 28, 18); F('#5b5f68', x, y + 11, 28, 7); for (const q of [2, 12, 22]) F('#e8eaec', x + q, y + 14, 5, 1); F('#1a1a1a', x + 5, y + 4, 15, 8); F('#ffffff', x + 6, y + 5, 13, 6); F('#2a2a2e', x + 7, y + 5, 4, 3); F('#2a2a2e', x + 14, y + 7, 4, 3); for (const q of [6, 9, 15, 18]) F('#1a1a1a', x + q, y + 11, 2, 4); F('#1a1a1a', x + 18, y + 2, 7, 7); F('#ffffff', x + 19, y + 3, 5, 5); F('#ffb8c8', x + 21, y + 6, 4, 2); F('#1a1a1a', x + 21, y + 4, 1, 1); return; }
  if (key === 'fluegel') { F('#26406a', x, y, 28, 18); F('#4b4f57', x, y + 13, 28, 5); for (let q = 0; q < 24; q++) F(q > 18 && q % 4 < 2 ? '#e53935' : '#ffffff', x + 1 + q, y + 8 - Math.floor(q / 10), 1, 4 - Math.floor(q / 8)); F('#ffd23f', x + 5, y + 12, 17, 1); F('#1a1a1a', x + 7, y + 13, 2, 2); F('#1a1a1a', x + 18, y + 13, 2, 2); F('#43a86a', x + 23, y + 7, 4, 6); F('#1a1a1a', x + 23, y + 13, 3, 2); F('#ffb020', x + 24, y + 5, 2, 2); return; }
  if (key === 'lok') { F('#26406a', x, y, 28, 18); F('#4b4f57', x, y + 14, 28, 4); F('#8e1f1f', x + 2, y + 4, 18, 7); F('#e53935', x + 3, y + 4, 16, 5); F('#9fd6f0', x + 4, y + 5, 4, 3); F('#5c6166', x + 10, y + 2, 3, 2); for (const q of [3, 7, 11, 15]) F('#1a1a1a', x + q, y + 10, 3, 2); F('#ffd23f', x + 1, y + 12, 21, 1); F('#1a1a1a', x + 4, y + 13, 2, 2); F('#1a1a1a', x + 15, y + 13, 2, 2); F('#43a86a', x + 23, y + 7, 4, 6); F('#1a1a1a', x + 23, y + 13, 3, 2); return; }
  if (key === 'blumendieb') { F('#bfe8f8', x, y, 28, 18); F('#7a4a26', x, y + 13, 28, 5); drawFlower(F, x + 6, y + 15, 1, 0); drawFlower(F, x + 22, y + 15, 1, 1); F('#3a2412', x + 11, y + 13, 7, 3); F('#5a3b1c', x + 10, y + 12, 9, 1); return; }
  if (key === 'schmierer') { F('#e9d3a4', x, y, 28, 18); F('#c4beb6', x, y + 15, 28, 3); [[0, 5], [2, 14], [1, 23]].forEach(([c, a]) => { drawPaintSign(F, x + a, y + 7, 1, c); F(PAINT[c].c, x + a, y + 10, 1, 4); }); return; }
  if (key === 'raddieb') { F('#bfe8f8', x, y, 28, 18); F('#5cae55', x, y + 15, 28, 3); drawBike(F, x + 14, y + 17, .8, { c: 0, f: -1 }); return; }
  if (key === 'blitzer') { F('#8fd3ff', x, y, 28, 18); F('#4b4f57', x, y + 13, 28, 5); for (let a = -6; a <= 6; a++) { const w = Math.round(Math.sqrt(41 - a * a)); F('#e02020', x + 8 - w, y + 8 + a, 2 * w, 1); } for (let a = -4; a <= 4; a++) { const w = Math.round(Math.sqrt(19 - a * a)); F('#ffffff', x + 8 - w, y + 8 + a, 2 * w, 1); } DIG[5].forEach((r, j) => [...r].forEach((q, i) => { if (q === '1') F('#1a1a1a', x + 7 + i, y + 6 + j, 1, 1); })); F('#1a1a1a', x + 17, y + 4, 9, 9); F('#5c6b78', x + 18, y + 5, 7, 7); F('#4aa8ff', x + 19, y + 7, 3, 3); F('#ffffff', x + 23, y + 6, 2, 3); F('#3a3f45', x + 21, y + 13, 1, 4); return; }
  if (key === 'papa') { F('#e9d3a4', x, y, 28, 18); F('#5a3b1c', x + 4, y + 3, 9, 4); F('#f1c27d', x + 4, y + 6, 9, 6); F('#222', x + 6, y + 8, 1, 2); F('#222', x + 10, y + 8, 1, 2); F('#4aa8ff', x + 6, y + 10, 1, 3); F('#4aa8ff', x + 10, y + 10, 1, 3); F('#3f9446', x + 3, y + 13, 11, 5); F('#1a1a1a', x + 18, y + 2, 6, 2); F('#1a1a1a', x + 22, y + 4, 2, 3); F('#1a1a1a', x + 20, y + 7, 2, 4); F('#1a1a1a', x + 20, y + 13, 2, 2); return; }
  if (key === 'ampel') { F('#8a9096', x, y, 28, 18); F('#eef0f2', x + 1, y + 13, 5, 2); F('#eef0f2', x + 22, y + 13, 5, 2); F('#1a1a1a', x + 6, y + 1, 8, 16); for (const [i, c] of [[0, '#6b2a24'], [1, '#6b5a1a'], [2, '#24502a']]) F(c, x + 8, y + 2 + i * 5, 4, 4); F('#ffd23f', x + 19, y + 2, 4, 6); F('#ffd23f', x + 17, y + 7, 6, 2); F('#ffd23f', x + 17, y + 9, 4, 6); return; }
 F('#fff8e0', x, y, 28, 18); drawCookie(F, x + 8, y + 9, 1, 0); F('#fff8e0', x + 10, y + 5, 3, 3); drawPrint(F, x + 21, y + 9, 1, 1); }

// ---------- Fahrrad von der Seite: 30 Einheiten breit, Front rechts; cx = Mitte, by = Unterkante der Räder, u Pixel je Einheit ----------
// b = { c Farbe, f Besonderheit 0 Korb, 1 Fahne, 2 Kiste, 3 Windrad, -1 nichts }, o = { flat 0..1 Vorderrad platt, chain false = Kette ab, bell false = Klingel fehlt, spin Winkel der Räder und Pedale }
const BIKE_COL = [['#8e1f1f', '#e53935', '#ff8a7a'], ['#163f86', '#2a7de1', '#8fc4ff'], ['#a87a00', '#ffd23f', '#fff0a0'], ['#4a2070', '#a35fd0', '#d9b8f0']];
const BIKE_FEAT = ['einen Korb', 'eine Fahne', 'eine Kiste', 'ein Windrad'], BIKE_WITH = ['mit dem Korb', 'mit der Fahne', 'mit der Kiste', 'mit dem Windrad'];
const BIKE_MID = [[26.5, -14], [9.5, -15.5], [5, -15], [23, -20]];
function bikeFeat(P, f, turn = 0) {
  if (f === 0) { P('#5a3b1c', 23, -17, 7, 6); P('#c98a4f', 23.5, -16.5, 6, 5); for (let i = 0; i < 3; i++) P('#8a5a2e', 24.5 + i * 2, -16.5, .5, 5); P('#8a5a2e', 23.5, -14.5, 6, .5); P('#5a3b1c', 22.5, -17.5, 8, 1); }
  else if (f === 1) { P('#5c6166', 5, -23, 1, 16); P('#1a1a1a', 6, -24, 8, 6); P('#f08c00', 6, -23.5, 7.5, 5); P('#ffffff', 6, -21.5, 7.5, 1.5); }
  else if (f === 2) { P('#1a1a1a', 0, -19, 10, 7); P('#2f7a35', .5, -18.5, 9, 6); P('#7ed957', .5, -18.5, 9, 1.5); P('#ffffff', 4, -16, 2, 2); P('#5c6166', 1, -12, 9, 1); }
  else if (f === 3) { P('#5c6166', 22.5, -19, 1, 5); const q = turn % 2 ? [[-3.5, -1, 3, 2], [1.5, -1, 3, 2], [-.5, -3.5, 2, 3], [-.5, 1.5, 2, 3]] : [[-3, -3, 2.5, 2.5], [1.5, -3, 2.5, 2.5], [-3, 1.5, 2.5, 2.5], [1.5, 1.5, 2.5, 2.5]]; q.forEach((z, i) => { P('#1a1a1a', 22.5 + z[0], -20 + z[1], z[2] + .5, z[3] + .5); P(i % 3 ? '#ff8ad8' : '#4aa8ff', 22.5 + z[0], -20 + z[1], z[2], z[3]); }); P('#ffd23f', 22.5, -20, 1.5, 1.5); }
}
function drawBike(F, cx, by, u, b, o = {}) {
  const P = (c, a, d, w, h) => { const x0 = Math.round(cx + (a - 15) * u), y0 = Math.round(by + d * u); F(c, x0, y0, Math.max(1, Math.round(cx + (a + w - 15) * u) - x0), Math.max(1, Math.round(by + (d + h) * u) - y0)); };
  const line = (x1, y1, x2, y2, w, c) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2); for (let i = 0; i <= n; i++) P(c, x1 + (x2 - x1) * i / n - w / 2, y1 + (y2 - y1) * i / n - w / 2, w, w); };
  const [d, m, l] = BIKE_COL[b.c], spin = o.spin || 0, flat = o.flat || 0;
  P('rgba(0,0,0,.22)', 1, -.5, 28, 1.5);
  const wheel = (x, fl) => { const y = -6 + fl; for (let k = 0; k < 3; k++) { const a = spin + k * Math.PI / 3; line(x - Math.cos(a) * 5, y - Math.sin(a) * 5, x + Math.cos(a) * 5, y + Math.sin(a) * 5, .5, '#aeb4ba'); }
    for (let a = 0; a < 40; a++) { const q = a / 40 * Math.PI * 2, X = x + Math.cos(q) * 5.3, Y = Math.min(y + Math.sin(q) * 5.3, -.7); P('#1a1a1a', X - .7, Y - .7, 1.4, 1.4); } if (fl > .1) P('#1a1a1a', x - 3 - fl * 1.5, -1.3, 6 + fl * 3, 1.3); P('#5c6166', x - 1, y - 1, 2, 2); };
  wheel(6, 0); wheel(24, flat * 1.6); const fy = -6 + flat * 1.6;
  const chain = (pts) => { for (const [w, c] of [[1.6, '#1a1a1a'], [.8, '#d5dadf']]) for (let i = 0; i < pts.length - 1; i++) line(...pts[i], ...pts[i + 1], w, c); };
  if (o.chain !== false) chain([[6, -7.2], [14, -7.5]]), chain([[6, -4.8], [14, -3.5]]);
  for (const [w, c] of [[2, d], [1, m]]) { line(6, -6, 14, -5.5, w, c); line(6, -6, 11, -14, w, c); line(14, -5.5, 11, -15, w, c); line(11.5, -13.5, 21, -14.5, w, c); line(14, -5.5, 21, -13, w, c); line(20.5, -16, 24, fy, w, c); } P(l, 13, -14.5, 6, .5);
  P('#5c6166', 12, -7.5, 4, 4); P('#aeb4ba', 13, -6.5, 2, 2); line(14, -5.5, 14 + Math.cos(spin) * 3, -5.5 + Math.sin(spin) * 3, 1, '#5c6166'); P('#1a1a1a', 12.5 + Math.cos(spin) * 3, -6 + Math.sin(spin) * 3, 3, 1);
  if (o.chain === false) chain([[13, -4], [10, -1.6], [12, -.8], [16.5, -.8], [18, -2], [15.5, -4]]);   // hängt schlaff herunter
  P('#1a1a1a', 8, -17, 6, 2); P('#4a3018', 8, -17, 6, 1); line(20.5, -16, 20, -18, 1, '#8b949d'); P('#8b949d', 19, -18.5, 4, 1); P('#1a1a1a', 17.5, -18.5, 2.5, 1.2); if (o.bell !== false) { P('#8a6200', 18.6, -21, 3.8, 2.8); P('#ffd23f', 19, -20.6, 3, 2); P('#fff0a0', 19, -20.6, 1.2, .8); }
  if (b.f >= 0) bikeFeat(P, b.f, Math.floor((o.time || 0) / 160));
}
// Nur die Besonderheit, Mitte (x, y), für Sprechblasen
function drawBikeFeat(F, f, x, y, u) { const [a, b] = BIKE_MID[f]; bikeFeat((c, i, j, w, h) => F(c, Math.round(x + (i - a) * u), Math.round(y + (j - b) * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u))), f); }

// ---------- Farben (Farbschmierer): jede Farbe hat ein eigenes Zeichen, damit man sie auch an der Form erkennt ----------
const PAINT = [{ n: 'Rot', d: '#8e1f1f', c: '#e53935', l: '#ff8a7a' }, { n: 'Gelb', d: '#b98a00', c: '#ffd23f', l: '#fff0a0' }, { n: 'Blau', d: '#163f86', c: '#2a7de1', l: '#8fc4ff' }, { n: 'Grün', d: '#1f5a24', c: '#43a047', l: '#9be09f' }, { n: 'Orange', d: '#a34d00', c: '#fb8c00', l: '#ffc27a' }, { n: 'Lila', d: '#4a2070', c: '#8e44ad', l: '#d3a8f0' }, { n: 'Rosa', d: '#a83a7c', c: '#ff8ad8', l: '#ffd0f0' }];
const PAINT_SIGN = [['..###..', '.#...#.', '#..#..#', '#.#.#.#', '#..##.#', '.#....#', '..####.'], ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '.##....'], ['.##...#', '#..#..#', '#...##.', '.......', '.##...#', '#..#..#', '#...##.'], ['##...##', '.##.##.', '..###..', '...#...', '..###..', '.##.##.', '##...##'], ['...#...', '...#...', '.#####.', '...#...', '...#...', '.......', '.......'], ['..##...', '..##...', '.......', '##...##', '##...##', '...##..', '...##..'], ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...', '.......']];
const paintSpot = (k, i, j) => PAINT_SIGN[k][j] && PAINT_SIGN[k][j][i] === '#';
function drawPaintSign(F, x, y, u, k, col) { const x0 = Math.round(x - 3.5 * u), y0 = Math.round(y - 3.5 * u); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (paintSpot(k, i, j)) F(col || PAINT[k].c, x0 + i * u, y0 + j * u, u, u); }
// Farbeimer, (x, y) = Mitte unten, 26 × 28; Zeichen der Farbe auf dem Etikett
function drawPaintPot(F, x, y, k, sign = true) {
  const p = PAINT[k]; x = Math.round(x); y = Math.round(y); F('rgba(0,0,0,.28)', x - 10, y - 2, 26, 4); F('#1a1a1a', x - 12, y - 23, 24, 23); F('#c9ced3', x - 11, y - 22, 22, 21); F('#eef1f4', x - 11, y - 22, 5, 21); F('#8b949d', x + 7, y - 22, 4, 21);
  F('#1a1a1a', x - 13, y - 26, 26, 6); F(p.d, x - 12, y - 25, 24, 4); F(p.c, x - 11, y - 25, 22, 3); F(p.l, x - 8, y - 25, 7, 1); F(p.c, x - 9, y - 21, 4, 7); F(p.c, x + 3, y - 21, 3, 4);
  if (sign) { F('#ffffff', x - 7, y - 16, 14, 14); drawPaintSign(F, x, y - 9, 2, k, p.c); }
}

// ---------- Blumen (Blumendieb): 4 Sorten, jede mit eigener Form, nicht nur eigener Farbe ----------
// (x, y) = Mitte unten am Stiel, u Pixel je Punkt, ausgewachsen 9 × 17 Punkte; grow 0..1: Trieb, Knospe, Blüte
const FLOWER_NAME = ['Tulpe', 'Sonnenblume', 'Glockenblume', 'Margerite'];
const FLOWER = [
  { c: '#e53935', d: '#8e1f1f', l: '#ff8a7a', m: ['c..c..c', 'cc.c.cc', 'ccccccc', 'clccccd', 'clccccd', 'cccccdd', '.ccddd.'] },
  { c: '#ffd23f', d: '#5a2f12', l: '#8a5218', m: ['..c.c.c..', '.ccccccc.', 'cccdddccc', '.cdldldc.', 'ccdddddcc', '.cdldldc.', 'cccdddccc', '.ccccccc.', '..c.c.c..'] },
  { c: '#2a7de1', d: '#163f86', l: '#8fc4ff', m: ['....g....', '..ggggg..', '.cc.g.cc.', '.lc.g.lc.', 'cccc.cccc', 'd.dc.cd.d', '...ccc...', '...lcc...', '..ccccc..', '..d.d.d..'] },
  { c: '#ffffff', d: '#f5a400', l: '#ffd23f', m: ['...ccc...', '.c.ccc.c.', 'ccc.c.ccc', '.cccdccc.', 'cc.dld.cc', '.cccdccc.', 'ccc.c.ccc', '.c.ccc.c.', '...ccc...'] },
];
function drawFlower(F, x, y, u, k, grow = 1, sway = 0) {
  const f = FLOWER[k], G1 = '#2f7a35', G2 = '#55b85f', h = Math.round((grow < .3 ? 4 : 4 + 6 * Math.min(1, (grow - .3) / .7)) * u), top = Math.round(y) - h; x = Math.round(x); y = Math.round(y);
  const sx = q => Math.round(sway * q * u), c = Math.floor(u / 2);
  for (let q = 0; q < h; q++) { const w = sx(q / (10 * u)); F('#1f5a24', x - c - 1 + w, y - 1 - q, u + 2, 1); } for (let q = 0; q < h; q++) { const w = sx(q / (10 * u)); F(G1, x - c + w, y - 1 - q, u, 1); }
  if (grow < .3) { F(G1, x - c - 2 * u, top, 2 * u, u); F(G2, x - c + u, top - u, 2 * u, u); F(G2, x - c - 2 * u, top - u, u, u); return; }
  F(G1, x - c - 3 * u, y - 4 * u, 3 * u, u); F(G2, x - c - 3 * u, y - 5 * u, 2 * u, u); F(G1, x - c + u, y - 3 * u, 3 * u, u); F(G2, x - c + 2 * u, y - 4 * u, 2 * u, u);
  const m = grow < .75 ? ['.c.', 'ccc', 'ccc', 'ggg'] : f.m, w = m[0].length, x0 = x - Math.floor(w * u / 2) + sx(1), y0 = top - (m.length - 1) * u, O = '#3a3f45';
  for (const o of [1, 0]) m.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; if (o) F(O, x0 + i * u - 1, y0 + j * u - 1, u + 2, u + 2); else F(ch === 'g' ? G2 : f[ch], x0 + i * u, y0 + j * u, u, u); }));
}
// Blumenzwiebel, Mitte (x, y), u Pixel je Punkt (7 × 9)
function drawBulb(F, x, y, u) {
  const m = ['...g...', '...g...', '..bbb..', '.blbbb.', 'blbbbbd', 'blbbbbd', 'bbbbbdd', '.bbddd.', '..r.r..'], P = { g: '#7ed957', b: '#c98a4f', l: '#f0c890', d: '#8a5a2e', r: '#f4e3c0' }, x0 = Math.round(x - 3.5 * u), y0 = Math.round(y - 4.5 * u);
  for (const o of [1, 0]) m.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') F(o ? '#1a1a1a' : P[ch], x0 + i * u - o, y0 + j * u - o, u + 2 * o, u + 2 * o); }));
}
// Polizeihund von der Seite, Füße bei (x, y), Front rechts (flip = links), ca. 32 × 26; o = { flip, t, walk, wag 0..1 (Tempo des Schwanzes), nose (schnüffelt am Boden), sit, dig }
function drawDog(F, x, y, o = {}) {
  x = Math.round(x); y = Math.round(y); const t = o.t || 0, B = '#c98a4f', D = '#3a2a1e', K = '#1a1a1a', f = o.flip ? -1 : 1, P = (c, a, b, w, h) => F(c, o.flip ? x - a - w : x + a, y + b, w, h), step = o.walk ? Math.floor(t * 9) % 2 : 0;
  F('rgba(0,0,0,.25)', x - 13, y - 2, 27, 4); const wv = Math.sin(t * (3 + 26 * (o.wag || 0))) * (1 + 4 * (o.wag || 0));
  if (o.sit) { P(K, -9, -12, 16, 13); P(B, -8, -11, 14, 11); P(D, -8, -11, 5, 9); P(K, -15, -5 + Math.round(wv / 2), 8, 4); P(D, -14, -4 + Math.round(wv / 2), 7, 2); P(K, 2, -17, 7, 18); P(B, 3, -16, 5, 16); P('#1f4fa3', 1, -15, 8, 7); P('#ffd23f', 4, -13, 2, 3); }
  else {
    pixLine((c, X, Y, w, h) => F(c, X, Y, w, h), x - f * 11, y - 13, x - f * 17, y - 18 + Math.round(wv), 5, K); pixLine((c, X, Y, w, h) => F(c, X, Y, w, h), x - f * 11, y - 13, x - f * 16, y - 18 + Math.round(wv), 3, D);
    for (const [a, q] of [[-11, step], [-5, 1 - step], [4, step], [9, 1 - step]]) { const l = o.walk && q ? 2 : 0, d = o.dig && a > 0 ? Math.floor(t * 12 + a) % 2 * 4 : 0; P(K, a - 1 + l + d, -8, 5, 9); P(a === -5 || a === 4 ? '#a86f3c' : B, a + l + d, -8, 3, 8); }
    P(K, -13, -16, 26, 10); P(B, -12, -15, 24, 8); P(D, -12, -15, 24, 3); P('#1f4fa3', -5, -16, 12, 9); P('#8fb4ee', -5, -16, 12, 1); P('#ffd23f', 0, -13, 3, 4);
  }
  const hx = o.sit ? 2 : 10, hy = o.nose ? -13 + Math.floor(t * 10) % 2 : o.sit ? -28 : -25; P(K, hx - 1, hy - 1, 12, 12); P(B, hx, hy, 10, 10); P(D, hx, hy, 4, 6); P(K, hx + 8, hy + 3, 8, 7); P('#8a5a2e', hx + 9, hy + 4, 6, 5); P(K, hx + 13, hy + 4, 3, 3); P(K, hx, hy - 5, 4, 6); P(D, hx + 1, hy - 4, 2, 5); P(K, hx + 5, hy - 5, 4, 6); P(B, hx + 6, hy - 4, 2, 5); P('#ffffff', hx + 6, hy + 2, 2, 2); P(K, hx + 7, hy + 2, 1, 2);
}
