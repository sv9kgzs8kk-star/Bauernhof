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
const POLICE_EINSAETZE = { keksdieb: { word: 'cookiethief', thief: true, page: 'einsatz' }, ampel: { word: 'lightbroken', page: 'ampel' }, papa: { word: 'lostkid', page: 'papa' }, blitzer: { word: 'speedcam', page: 'blitzer' } };
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { alarm: ['ALARM', 'Alarm'], lightbroken: ['AMPEL KAPUTT', 'Ampel kaputt'], lostkid: ['KIND VERLOREN', 'Ein Kind sucht seine Eltern'], speedcam: ['BLITZER', 'Blitzer'], market: ['MARKTPLATZ', 'Marktplatz'], signal: ['AMPEL', 'Ampel'], cookiethief: ['KEKSDIEB', 'Keksdieb'], thief: ['DIEB', 'Dieb'], lens: ['LUPE', 'Lupe'], track: ['FUSSSPUR', 'Fußspur'], hideout: ['VERSTECK', 'Versteck'],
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
  if (key === 'blitzer') { F('#8fd3ff', x, y, 28, 18); F('#4b4f57', x, y + 13, 28, 5); for (let a = -6; a <= 6; a++) { const w = Math.round(Math.sqrt(41 - a * a)); F('#e02020', x + 8 - w, y + 8 + a, 2 * w, 1); } for (let a = -4; a <= 4; a++) { const w = Math.round(Math.sqrt(19 - a * a)); F('#ffffff', x + 8 - w, y + 8 + a, 2 * w, 1); } DIG[5].forEach((r, j) => [...r].forEach((q, i) => { if (q === '1') F('#1a1a1a', x + 7 + i, y + 6 + j, 1, 1); })); F('#1a1a1a', x + 17, y + 4, 9, 9); F('#5c6b78', x + 18, y + 5, 7, 7); F('#4aa8ff', x + 19, y + 7, 3, 3); F('#ffffff', x + 23, y + 6, 2, 3); F('#3a3f45', x + 21, y + 13, 1, 4); return; }
  if (key === 'papa') { F('#e9d3a4', x, y, 28, 18); F('#5a3b1c', x + 4, y + 3, 9, 4); F('#f1c27d', x + 4, y + 6, 9, 6); F('#222', x + 6, y + 8, 1, 2); F('#222', x + 10, y + 8, 1, 2); F('#4aa8ff', x + 6, y + 10, 1, 3); F('#4aa8ff', x + 10, y + 10, 1, 3); F('#3f9446', x + 3, y + 13, 11, 5); F('#1a1a1a', x + 18, y + 2, 6, 2); F('#1a1a1a', x + 22, y + 4, 2, 3); F('#1a1a1a', x + 20, y + 7, 2, 4); F('#1a1a1a', x + 20, y + 13, 2, 2); return; }
  if (key === 'ampel') { F('#8a9096', x, y, 28, 18); F('#eef0f2', x + 1, y + 13, 5, 2); F('#eef0f2', x + 22, y + 13, 5, 2); F('#1a1a1a', x + 6, y + 1, 8, 16); for (const [i, c] of [[0, '#6b2a24'], [1, '#6b5a1a'], [2, '#24502a']]) F(c, x + 8, y + 2 + i * 5, 4, 4); F('#ffd23f', x + 19, y + 2, 4, 6); F('#ffd23f', x + 17, y + 7, 6, 2); F('#ffd23f', x + 17, y + 9, 4, 6); return; }
 F('#fff8e0', x, y, 28, 18); drawCookie(F, x + 8, y + 9, 1, 0); F('#fff8e0', x + 10, y + 5, 3, 3); drawPrint(F, x + 21, y + 9, 1, 1); }
