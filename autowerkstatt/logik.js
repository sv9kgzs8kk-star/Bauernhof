/* Regeln für den BETRIEB der Autowerkstatt (ohne Grafik; prüfen mit: node autowerkstatt/pruefen.js)
   WerkstattLogik: zwei Plätze (0 = Hebebühne, 1 = Reifen). Auto = { l: Aussehen, t: offene Reparaturen der Reihe nach (1–3) }, 0 = Platz leer.
   Michael 30.12.: Fertiges Auto fährt weg, nach kurzer Zeit kommt ein neues, MINDESTENS EIN AUTO MIT OFFENER AUFGABE IST IMMER DA: Ist der andere Platz leer, wenn das letzte Auto fertig wird, kommt dort sofort ein neues (finish → neu).
   Michael 30.12. (abends): mehr Abwechslung und ein Langzeit-Ziel: eigenes Auto aus geschenkten Teilen (EigenLogik), Schwierigkeit wächst mit (Stufen), besondere Kunden mit Foto.
   Danach je Reparatur die Regeln (LochLogik …): kein Scheitern, falsch = 'Grund' und s.f + 1, nach HINT_AT Fehlern hilft das Spiel. */
const WS_HINT = 2, wsRi = (rnd, n) => Math.min(n - 1, Math.floor(rnd() * n)), wsMix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = wsRi(rnd, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// EIGENES AUTO: Jeder fertige Kunde schenkt ein Paket mit dem nächsten Teil, das Kind baut es selbst ein. Zuletzt Lack und Zeichen, dann steht das Auto in der Stadt.
const EigenLogik = (() => {
  const CARS = [{ k: 'oldtimer', t: ['motor', 'rad', 'tuer', 'lampe', 'lack'] }, { k: 'pickup', t: ['motor', 'rad', 'sitz', 'scheibe', 'tuer', 'lade', 'lampe', 'dach', 'lack'] },
    { k: 'rennwagen', t: ['motor', 'auspuff', 'sitz', 'nase', 'rad', 'fluegel', 'lack'] }, { k: 'monster', t: ['feder', 'motor', 'rohr', 'tuer', 'lampe', 'rad', 'dach', 'lack'] }, { k: 'dino', t: ['motor', 'schwanz', 'kopf', 'zahn', 'auge', 'arm', 'rad', 'ruecken', 'lack'] }], RADS = 3, DACHS = 3, COLS = 6, SIGNS = 4, BOLTS = { motor: 4, rad: 2, tuer: 2, lampe: 1, sitz: 2, scheibe: 2, lade: 4, dach: 2, auspuff: 2, nase: 2, fluegel: 2, feder: 4, rohr: 2, schwanz: 3, kopf: 4, zahn: 3, auge: 1, arm: 2, ruecken: 3 }, PICK = { rad: 'w', dach: 'r', fluegel: 'r', ruecken: 'r' };   // BOLTS = Schrauben je Teil, PICK = Teile zum Aussuchen (w = Räder, r = Dach, Flügel oder Rücken)
  const start = () => ({ n: 0, p: 0, b: 0, w: 0, r: 0, done: [] });            // n = Auto, p = eingebaute Teile, b = Pakete, die bereitliegen, w = Räder, r = Dach, done = fertige Autos { k, w, r, c: Farbe, s: Zeichen }
  const all = o => o.n >= CARS.length, parts = o => all(o) ? [] : CARS[o.n].t, next = o => parts(o)[o.p] || '';
  function gift(o) { if (all(o) || o.p + o.b >= parts(o).length) return false; o.b++; return true; }
  function mount(o, x = {}) {                                              // Teil fertig eingebaut: 'teil' oder 'auto' (Auto ist fertig)
    const k = next(o); if (!k || o.b < 1) return ''; o.b--; o.p++; if (PICK[k]) o[PICK[k]] = x[PICK[k]] | 0; if (o.p < parts(o).length) return 'teil';
    o.done.push({ k: CARS[o.n].k, w: o.w, r: o.r, c: x.c | 0, s: x.s | 0 }); o.n++; o.p = 0; o.b = 0; o.w = 0; o.r = 0; return 'auto';
  }
  function repaint(o, i, x) { const a = o.done[i]; if (!a) return ''; a.c = x.c | 0; a.s = x.s | 0; return 'ok'; }
  const cl = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
  function restore(z) { const o = start(); if (!z || typeof z !== 'object') return o; o.done = (Array.isArray(z.done) ? z.done : []).filter(a => a && CARS.some(c => c.k === a.k)).slice(0, CARS.length).map(a => ({ k: a.k, w: cl(a.w, RADS), r: cl(a.r, DACHS), c: cl(a.c, COLS), s: cl(a.s, SIGNS) })); o.n = o.done.length; if (all(o)) return o; o.p = cl(z.p, parts(o).length); o.b = Math.max(0, Math.min(parts(o).length - o.p, z.b | 0)); o.w = cl(z.w, RADS); o.r = cl(z.r, DACHS); return o; }
  // Ablauf eines Teils im großen Bild: paket → (waehlen) → legen → schrauben → fertig; Lack: paket → farbe → malen → zeichen → fertig
  function begin(o, i = -1) { const k = i >= 0 ? 'lack' : next(o); return { p: i >= 0 ? 'farbe' : 'paket', k, car: i >= 0 ? o.done[i].k : parts(o).length ? CARS[o.n].k : '', re: i, x: { w: o.w, r: o.r, c: -1, s: -1 }, left: k === 'rad' ? 2 : 1, on: 0, bolts: 0, f: 0 }; }
  function open(s) { if (s.p !== 'paket') return ''; s.p = s.k === 'lack' ? 'farbe' : PICK[s.k] ? 'waehlen' : 'legen'; return 'ok'; }
  function choose(s, i) { if (s.p !== 'waehlen') return ''; s.x[PICK[s.k]] = i; s.p = 'legen'; return 'ok'; }
  function lay(s, spot, at = 0) { if (s.p !== 'legen') return ''; if (spot !== s.k) { s.f++; return 'platz'; } if (s.on >> at & 1) return ''; s.on |= 1 << at; s.f = 0; if (--s.left <= 0) s.p = 'schrauben'; return 'ok'; }
  function bolt(s, i) { if (s.p !== 'schrauben' || s.bolts >> i & 1) return ''; s.bolts |= 1 << i; if (s.bolts === (1 << BOLTS[s.k]) - 1) s.p = 'fertig'; return 'ok'; }
  function color(s, c) { if (s.p !== 'farbe' && s.p !== 'malen') return ''; s.x.c = c; s.p = 'malen'; return 'ok'; }
  function painted(s) { if (s.p !== 'malen') return ''; s.p = 'zeichen'; return 'ok'; }
  function sign(s, i) { if (s.p !== 'zeichen') return ''; s.x.s = i; s.p = 'fertig'; return 'ok'; }
  return { CARS, RADS, DACHS, COLS, SIGNS, BOLTS, PICK, start, all, parts, next, gift, mount, repaint, restore, begin, open, choose, lay, bolt, color, painted, sign, hint: s => s.f >= WS_HINT };
})();

const WerkstattLogik = (() => {
  const LOOKS = 8, SPECIAL = 12, BASE = ['loch', 'reifen', 'klappern', 'lampen', 'batterie', 'beule'], NEW = ['hupe', 'wischer', 'kabel', 'schild', 'schluessel', 'spiegel'], EVERY = 4, KINDS = BASE.concat(NEW), BAY = [['klappern', 'lampen', 'batterie', 'beule'].concat(NEW), ['loch', 'reifen', 'lampen', 'batterie', 'beule'].concat(NEW)], OWN = [['klappern'], ['loch', 'reifen']];   // OWN = geht nur auf diesem Platz; Aussehen 0–7 normale Autos, 8–19 besondere Kunden (Foto). NEW = kommen nacheinander dazu, alle EVERY Kunden ein neues Werkzeug (s.nw = so viele sind da)
  const NOT = { 8: ['beule', 'lampen', 'schild', 'wischer', 'spiegel'] }, isSpecial = l => l >= LOOKS;      // Traktor: ohne Türen und mit anderen Lampen
  function pickLook(s, i, rnd) {                                          // ungefähr jeder 4. Kunde ist besonders, zuerst die, von denen noch das Foto fehlt; nie zwei besondere zugleich
    const o = s.c[1 - i], used = l => l === s.g || (o && o.l === l); if (s.z <= 0 && !(o && isSpecial(o.l))) { let a = [...Array(SPECIAL).keys()].map(q => q + LOOKS); const miss = a.filter(l => !s.fo.includes(l)); a = (miss.length ? miss : a).filter(l => !used(l)); if (a.length) { s.z = 3 + wsRi(rnd, 2); return a[wsRi(rnd, a.length)]; } } s.z--;
    const a = [...Array(LOOKS).keys()].filter(l => !used(l)); return a[wsRi(rnd, a.length)];
  }
  const has = (s, k) => { const j = NEW.indexOf(k); return j < 0 || j < s.nw; }, left = s => s.nw >= NEW.length ? 0 : s.nt;   // left = Kunden bis zum nächsten Werkzeug
  function car(s, i, rnd) {                                              // nie dieselbe Reparatur auf beiden Plätzen, möglichst nicht mit der letzten anfangen
    const o = s.c[1 - i], busy = o ? o.t : [], l = pickLook(s, i, rnd), can = BAY[i].filter(k => !busy.includes(k) && !(NOT[l] || []).includes(k) && has(s, k));
    let t = wsMix(can, rnd).slice(0, 1 + wsRi(rnd, 3)); if (rnd() < .6 - s.nw * .06 && !t.some(k => OWN[i].includes(k))) t[wsRi(rnd, t.length)] = OWN[i][wsRi(rnd, OWN[i].length)];
    if (t[0] === s.k) { const q = t.findIndex(k => k !== s.k); if (q > 0) [t[0], t[q]] = [t[q], t[0]]; else { const w = can.filter(k => k !== s.k); if (w.length) t = [w[wsRi(rnd, w.length)]]; } }
    if (s.nx && can.includes(s.nx)) { t = [s.nx].concat(t.filter(k => k !== s.nx)).slice(0, 2); s.nx = ''; }   // das neue Werkzeug wird beim nächsten Auto gleich gebraucht
    return { l, t };
  }
  const blank = () => ({ c: [0, 0], d: 0, g: -1, k: '', z: 2, nw: 0, nt: 3, nx: '', fo: [], lv: Object.fromEntries(KINDS.map(k => [k, [0, 0]])), own: EigenLogik.start() });   // d = geschaffte Reparaturen, g = welches Auto zuletzt wegfuhr, k = letzte Reparatur, z = normale Kunden bis zum nächsten besonderen, fo = Fotos, nw = neue Werkzeuge, nt = Kunden bis zum nächsten, nx = noch nie gebrauchtes neues Werkzeug, lv = Stufe je Reparatur [Stufe 0–2, gute Runden], own = eigenes Auto
  function start(rnd = Math.random) { const s = blank(); s.c[0] = car(s, 0, rnd); s.c[1] = car(s, 1, rnd); s.z = 1; return s; }
  function arrive(s, i, rnd = Math.random) { if (s.c[i]) return false; s.c[i] = car(s, i, rnd); return true; }
  const task = (s, i) => s.c[i] ? s.c[i].t[0] : '', level = (s, k) => (s.lv[k] || [0, 0])[0];
  function rate(s, k, miss) {                                             // nach jeder Reparatur: 2 gute Runden (höchstens 1 Fehler) = schwerer, ab 5 Fehlern = leichter. Gibt 1, 0 oder −1 zurück
    const q = s.lv[k] = (s.lv[k] || [0, 0]).slice(); if (miss >= 5) { q[1] = 0; if (q[0] > 0) { q[0]--; return -1; } return 0; } if (miss > 1) { q[1] = 0; return 0; } if (q[0] >= 2) return 0; if (++q[1] >= 2) { q[0]++; q[1] = 0; return 1; } return 0;
  }
  function finish(s, i, rnd = Math.random, miss = 0) {                     // Reparatur fertig. weg = Auto ist ganz fertig und fährt weg, neu = Platz, auf den vorher schnell ein neues kommt (−1 = keins nötig), up = Stufe geändert, foto = neues Foto (Aussehen, −1 = keins), paket = Geschenk fürs eigene Auto, tool = neues Werkzeug ('' = keins)
    const c = s.c[i]; if (!c) return null; s.k = c.t.shift(); s.d++; const up = rate(s, s.k, miss); if (c.t.length) return { weg: false, neu: -1, k: s.k, up, foto: -1, paket: false, tool: '' };
    let neu = -1, foto = -1; if (isSpecial(c.l) && !s.fo.includes(c.l)) { s.fo.push(c.l); foto = c.l; } const paket = EigenLogik.gift(s.own); let tool = ''; if (s.nw < NEW.length && --s.nt <= 0) { tool = s.nx = NEW[s.nw++]; s.nt = EVERY; } if (!s.c[1 - i]) { arrive(s, 1 - i, rnd); neu = 1 - i; } s.g = c.l; s.c[i] = 0; return { weg: true, neu, k: s.k, up, foto, paket, tool };
  }
  const pack = s => JSON.parse(JSON.stringify({ c: s.c, d: s.d, g: s.g, k: s.k, z: s.z, nw: s.nw, nt: s.nt, nx: s.nx, fo: s.fo, lv: s.lv, own: s.own }));
  function restore(z, rnd = Math.random) {
    if (!z || typeof z !== 'object') return start(rnd); const s = blank(); s.d = Math.max(0, z.d | 0); s.g = Number.isInteger(z.g) ? z.g : -1; s.k = KINDS.includes(z.k) ? z.k : ''; s.z = Number.isInteger(z.z) ? Math.min(4, z.z) : 1; s.own = EigenLogik.restore(z.own); s.nw = Math.max(0, Math.min(NEW.length, z.nw | 0)); s.nt = Number.isInteger(z.nt) ? Math.max(1, Math.min(EVERY, z.nt)) : z.d > 0 ? 1 : 3; s.nx = NEW.slice(0, s.nw).includes(z.nx) ? z.nx : '';   // wer schon gespielt hat, bekommt das erste neue Werkzeug gleich nach dem nächsten Kunden
   
    s.fo = [...new Set(Array.isArray(z.fo) ? z.fo : [])].filter(l => Number.isInteger(l) && l >= LOOKS && l < LOOKS + SPECIAL); for (const k of KINDS) { const q = z.lv && z.lv[k]; if (Array.isArray(q)) s.lv[k] = [Math.max(0, Math.min(2, q[0] | 0)), Math.max(0, Math.min(1, q[1] | 0))]; }
    (Array.isArray(z.c) ? z.c : []).slice(0, 2).forEach((c, i) => { if (!c || !(c.l >= 0 && c.l < LOOKS + SPECIAL) || !Array.isArray(c.t)) return; const t = [...new Set(c.t)].filter(k => BAY[i].includes(k)).slice(0, 3); if (t.length) s.c[i] = { l: c.l | 0, t }; }); if (!s.c[0] && !s.c[1]) arrive(s, wsRi(rnd, 2), rnd); return s;
  }
  function force(s, k) { s.nw = Math.max(s.nw, NEW.indexOf(k) + 1); if (s.nx === k) s.nx = ''; const i = BAY[0].includes(k) ? 0 : 1; if (s.c[1 - i]) s.c[1 - i].t = s.c[1 - i].t.filter(q => q !== k); if (s.c[1 - i] && !s.c[1 - i].t.length) s.c[1 - i] = 0; s.c[i] = { l: s.c[i] && !(NOT[s.c[i].l] || []).includes(k) ? s.c[i].l : 0, t: [k] }; return i; }   // nur Testlink ?aufgabe=
  return { LOOKS, SPECIAL, KINDS, BASE, NEW, EVERY, has, left, BAY, NOT, isSpecial, start, arrive, task, level, rate, finish, pack, restore, force };
})();

// Jede Reparatur gibt es in 3 Stufen (lv 0–2)
// LOCH IM REIFEN: 3 (ab Stufe 1: 4) Dinge stecken im Reifen, nur bei einem (Stufe 2: zwei) ist ein Loch (Blasen unter Wasser). Danach herausziehen, Flicken in der Form der Stelle, Probe im Wasser.
const LochLogik = (() => {
  const THINGS = ['nagel', 'stein', 'scherbe', 'kaugummi'], SHAPES = ['rund', 'eckig', 'dreieck'];
  function start(rnd = Math.random, lv = 0) { const n = lv ? 4 : 3, at = (lv ? [80, 147, 213, 280] : [90, 180, 270]).map(a => lv ? a - 6 + wsRi(rnd, 13) : a - 14 + wsRi(rnd, 29)), hs = wsMix([...Array(n).keys()], rnd).slice(0, lv === 2 ? 2 : 1); return { p: 'suchen', at, th: wsMix(THINGS, rnd).slice(0, n), hs, sh: hs.map(() => wsRi(rnd, 3)), cur: -1, ok: 0, seen: 0, f: 0 }; }   // at = Winkel ab unten in Grad, hs = wo Löcher sind, sh = Form der Stelle, cur = Loch in Arbeit (Stelle in hs), ok = geflickt, seen = schon unter Wasser gewesen
  const wet = (s, i, rot) => { const a = ((s.at[i] + rot) % 360 + 540) % 360 - 180; return Math.abs(a) < 48; }, leak = (s, i) => { const j = s.hs.indexOf(i); return j >= 0 && !(s.ok >> j & 1); };
  function look(s, rot) { s.at.forEach((_, i) => { if (wet(s, i, rot)) s.seen |= 1 << i; }); }
  function tap(s, i) { if (s.p !== 'suchen') return ''; const j = s.hs.indexOf(i); if (j >= 0 && s.ok >> j & 1) return ''; if (!(s.seen >> i & 1)) return 'trocken'; if (j < 0) { s.f++; return 'dicht'; } s.cur = j; s.p = 'ziehen'; s.f = 0; return 'ok'; }
  function pull(s) { if (s.p !== 'ziehen') return ''; s.p = 'flicken'; return 'ok'; }
  function patch(s, k) { if (s.p !== 'flicken') return ''; if (k !== s.sh[s.cur]) { s.f++; return 'form'; } s.ok |= 1 << s.cur; s.f = 0; if (s.ok === (1 << s.hs.length) - 1) s.p = 'probe'; else { s.p = 'suchen'; } return 'ok'; }
  function test(s) { if (s.p !== 'probe') return ''; s.p = 'fertig'; return 'ok'; }
  return { THINGS, SHAPES, start, wet, leak, look, tap, pull, patch, test, hint: s => s.f >= WS_HINT };
})();

// REIFEN WECHSELN: aus 4 Reifen den mit dem gleichen Profil (ab Stufe 1 sehen sich je zwei ähnlich), dann 5 Schrauben – nie die Nachbarin der letzten (sonst sitzt der Reifen schief). Stufe 2: ohne Merkzettel
const ReifenLogik = (() => {
  const N = 4, B = 5, TREADS = 8, PAIRS = [[1, 6], [2, 7], [3, 5]];
  function start(rnd = Math.random, lv = 0) { const r = lv ? wsMix([].concat(...wsMix(PAIRS, rnd).slice(0, 2)), rnd) : wsMix([0, 1, 2, 3, 4], rnd).slice(0, N); return { p: 'holen', r, w: r[wsRi(rnd, N)], b: [], blind: lv === 2 ? 1 : 0, f: 0 }; }   // r = Profile im Regal, w = gesuchtes Profil, b = feste Schrauben der Reihe nach
  function take(s, i) { if (s.p !== 'holen') return ''; if (s.r[i] !== s.w) { s.f++; return 'profil'; } s.p = 'schrauben'; s.f = 0; return 'ok'; }
  const next = (a, b) => { const d = Math.abs(a - b); return d === 1 || d === B - 1; }, can = s => [...Array(B).keys()].filter(i => !s.b.includes(i) && (!s.b.length || !next(i, s.b[s.b.length - 1])));
  function bolt(s, i) { if (s.p !== 'schrauben' || s.b.includes(i)) return ''; if (!can(s).includes(i)) { s.f++; return 'schief'; } s.b.push(i); s.f = 0; if (s.b.length === B) s.p = 'fertig'; return 'ok'; }
  return { N, B, TREADS, PAIRS, start, take, bolt, can, hint: s => s.f >= WS_HINT };
})();

// WAS KLAPPERT? 5 Teile unter dem Auto, 2 (ab Stufe 1: 3) sind locker, jedem fehlt ein anderes Befestigungsteil (3 Formen). Stufe 2: alles ist schmutzig, die Lücke sieht man erst nach dem Rütteln
const KlapperLogik = (() => {
  const N = 5, FIX = ['ring', 'schraube', 'feder'];
  function start(rnd = Math.random, lv = 0) { const n = lv ? 3 : 2, l = wsMix([0, 1, 2, 3, 4], rnd).slice(0, n).sort((a, b) => a - b), k = wsMix([0, 1, 2], rnd); return { p: 'heben', l, k: k.slice(0, n), dirt: lv === 2 ? 1 : 0, fit: [...Array(N).keys()].map(i => l.includes(i) ? k[l.indexOf(i)] : wsRi(rnd, 3)), open: 0, done: 0, f: 0 }; }   // l = lockere Teile, fit = Befestigung je Teil, open = gefunden, done = fest
  const lift = s => { if (s.p !== 'heben') return ''; s.p = 'suchen'; return 'ok'; }, loose = (s, i) => s.l.includes(i) && !(s.done >> i & 1);
  function shake(s, i) { if (s.p !== 'suchen') return ''; if (!loose(s, i)) { if (!(s.done >> i & 1)) s.f++; return 'fest'; } s.open |= 1 << i; s.f = 0; return 'locker'; }
  function fix(s, i, k) { if (s.p !== 'suchen' || i < 0) return ''; if (!loose(s, i)) return 'fest'; if (!(s.open >> i & 1)) s.open |= 1 << i; if (s.fit[i] !== k) { s.f++; return 'form'; } s.done |= 1 << i; s.f = 0; if (s.l.every(q => s.done >> q & 1)) s.p = 'senken'; return 'ok'; }
  const lower = s => { if (s.p !== 'senken') return ''; s.p = 'fertig'; return 'ok'; };
  return { N, FIX, start, lift, shake, fix, lower, loose, hint: s => s.f >= WS_HINT };
})();

// LAMPEN-TEST: 10 Lampen (vorne 0–3, hinten 4–9), 3 Knöpfe schalten Gruppen, 2 Lampen aus verschiedenen Gruppen (Stufe 1: 3, Stufe 2: 4) bleiben dunkel. Neue Birne muss in die Fassung passen (3 Formen)
const LampenLogik = (() => {
  const LAMPS = ['licht', 'licht', 'blinker', 'blinker', 'licht', 'licht', 'blinker', 'blinker', 'bremse', 'bremse'], BTN = ['licht', 'blinker', 'bremse'];
  function start(rnd = Math.random, lv = 0) { const g = wsMix(BTN, rnd), x = []; if (g[0] === 'bremse') [g[0], g[1]] = [g[1], g[0]]; for (let j = 0; j < 2 + lv; j++) { const a = LAMPS.map((q, i) => q === g[j % 3] && !x.includes(i) ? i : -1).filter(i => i >= 0); x.push(a[wsRi(rnd, a.length)]); } const sh = wsMix([0, 1, 2], rnd); return { p: 'suchen', x, sh: x.map((_, j) => sh[j % 3]), seen: 0, ok: 0, cur: -1, f: 0 }; }   // x = kaputte Lampen, sh = Form der Fassung, seen = gedrückte Knöpfe, ok = getauscht, cur = offene Lampe
  const broken = (s, i) => { const j = s.x.indexOf(i); return j >= 0 && !(s.ok >> j & 1); };
  function press(s, k) { if (s.p === 'fertig') return ''; s.seen |= 1 << k; return 'ok'; }
  function tap(s, i) { if (s.p !== 'suchen') return ''; if (!(s.seen >> BTN.indexOf(LAMPS[i]) & 1)) return 'test'; if (!broken(s, i)) { s.f++; return 'heil'; } s.cur = i; s.p = 'birne'; s.f = 0; return 'ok'; }
  function bulb(s, k) { if (s.p !== 'birne') return ''; const j = s.x.indexOf(s.cur); if (s.sh[j] !== k) { s.f++; return 'form'; } s.ok |= 1 << j; s.cur = -1; s.f = 0; s.p = s.ok === (1 << s.x.length) - 1 ? 'fertig' : 'suchen'; return 'ok'; }
  return { LAMPS, BTN, start, broken, press, tap, bulb, hint: s => s.f >= WS_HINT };
})();

// SPRINGT NICHT AN: vollste von 3 Batterien, 4 Klemmen (Plus an Plus, Minus an Minus), Startknopf. Ab Stufe 1 stehen Zahlen statt Kästchen darauf, in Stufe 2 sind die Zeichen der alten Batterie schmutzig und müssen erst freigewischt werden. Pole: 0 Auto links, 1 Auto rechts, 2 Helfer links, 3 Helfer rechts
const BatterieLogik = (() => {
  function start(rnd = Math.random, lv = 0) { const v = lv ? wsMix([...Array(11).keys()], rnd).slice(0, 3).map(q => q + 2 + 7 * (lv - 1)) : wsMix([1, 2, 3, 4], rnd).slice(0, 2).concat(5); return { p: 'holen', v: wsMix(v, rnd), num: lv ? 1 : 0, dirt: lv === 2 ? [1, 1] : [0, 0], a: wsRi(rnd, 2), h: wsRi(rnd, 2), c: [-1, -1, -1, -1], f: 0 }; }   // v = Ladung, a/h = Plus liegt rechts (Auto/Helfer), c = Pol je Klemme (0, 1 rotes Kabel Plus; 2, 3 schwarzes Kabel Minus)
  const plus = (s, q) => q < 2 ? (q === 1) === !!s.a : (q === 3) === !!s.h, sign = c => c < 2;
  function take(s, i) { if (s.p !== 'holen') return ''; if (s.v[i] !== Math.max(...s.v)) { s.f++; return 'leer'; } s.p = 'kabel'; s.f = 0; return 'ok'; }
  function clamp(s, c, q) { if (s.p !== 'kabel' || s.c[c] >= 0 || s.c.includes(q)) return ''; if (q < 2 && s.dirt[q]) return 'dreck'; if (plus(s, q) !== sign(c)) { s.f++; return 'pol'; } s.c[c] = q; s.f = 0; if (s.c.every(x => x >= 0)) s.p = 'starten'; return 'ok'; }
  function wipe(s, q) { if (s.p !== 'kabel' || !s.dirt[q]) return ''; s.dirt[q] = 0; return 'ok'; }
  const free = (s, c) => [0, 1, 2, 3].filter(q => !s.c.includes(q) && plus(s, q) === sign(c)), go = s => { if (s.p !== 'starten') return ''; s.p = 'fertig'; return 'ok'; };
  return { start, plus, sign, take, clamp, wipe, free, go, hint: s => s.f >= WS_HINT };
})();

// BEULE: 3 (Stufe 1: 4, Stufe 2: 5) Beulen, 3 (Stufe 2: 4) Größen und Saugnäpfe. Größe muss passen, dann langsam ziehen (zu schnell = plopp, kein Fehler)
const BeulenLogik = (() => {
  const PULL = 46, SLIP = 24, SPEED = 34;                          // Pixel bis die Beule heraus ist, Vorsprung des Fingers bis zum Plopp, Pixel je Sekunde
  const start = (rnd = Math.random, lv = 0) => ({ p: 'ziehen', n: lv === 2 ? 4 : 3, z: lv ? wsMix((lv === 2 ? [0, 1, 2, 3] : [0, 1, 2]).concat(wsRi(rnd, lv + 2)), rnd) : wsMix([0, 1, 2], rnd), j: [0, 1, 2, 3, 4].slice(0, 3 + lv).map(() => [wsRi(rnd, 7) - 3, wsRi(rnd, 7) - 3]), done: 0, on: -1, f: 0 });   // z = Größe je Beule, j = kleiner Versatz, on = Beule, auf der der Saugnapf sitzt
  function put(s, i, k) { if (s.p !== 'ziehen' || s.on >= 0 || i < 0 || s.done >> i & 1) return ''; if (k !== s.z[i]) { s.f++; return k < s.z[i] ? 'klein' : 'gross'; } s.on = i; s.f = 0; return 'ok'; }
  function pull(v, want, dt, extra = 0) { if (want - v > SLIP + extra) return -1; return Math.max(0, Math.min(want, v + SPEED * dt)); }   // −1 = abgerutscht (danach slip); extra = Nachsicht nach dem Abrutschen
  const slip = s => { s.on = -1; };
  function out(s) { if (s.on < 0) return ''; s.done |= 1 << s.on; s.on = -1; s.f = 0; if (s.done === (1 << s.z.length) - 1) s.p = 'fertig'; return 'ok'; }
  return { PULL, SLIP, SPEED, start, put, pull, slip, out, hint: s => s.f >= WS_HINT };
})();
// ---------- Neue Werkzeuge (Michael 30.12.: deutlich mehr, nacheinander freischalten) ----------
// HUPE: Melodie nachspielen auf 4 Hupen (0 klein = hoher Ton … 3 groß = tiefer Ton). Sie wird Runde für Runde einen Ton länger; falsch = die Runde fängt neu an, die Melodie bleibt gleich
const HupenLogik = (() => {
  const N = 4;
  function start(rnd = Math.random, lv = 0) { const n = 3 + lv, q = []; while (q.length < n) { const k = wsRi(rnd, N); if (k !== q[q.length - 1]) q.push(k); } return { p: 'spielen', q, n: 2, at: 0, f: 0 }; }   // q = Melodie, n = so viele Töne sind dran, at = schon richtig gespielt
  function press(s, k) { if (s.p !== 'spielen') return ''; if (k !== s.q[s.at]) { s.f++; s.at = 0; return 'falsch'; } if (++s.at < s.n) return 'ok'; s.at = 0; s.f = 0; if (s.n >= s.q.length) { s.p = 'fertig'; return 'fertig'; } s.n++; return 'runde'; }
  return { N, start, press, hint: s => s.f >= WS_HINT };
})();

// KABELSALAT: oben Geräte, unten Stecker, dazwischen verschlungene Kabel. Zu jedem dunklen Gerät (d) den Stecker finden, indem man das Kabel mit dem Finger verfolgt
const KabelLogik = (() => {
  const DEV = ['radio', 'licht', 'wind', 'heizung', 'hupe'];
  function start(rnd = Math.random, lv = 0) {                              // rows[r][c] = Spalte von Kabel c in Zeile r (Zeile 0 = am Gerät c), je Zeile eine andere Reihenfolge, höchstens 2 Spalten weiter
    const n = 3 + lv, id = [...Array(n).keys()], rows = [id]; while (rows.length < 3 + (lv ? 1 : 0)) { const a = wsMix(id, rnd), b = rows[rows.length - 1]; if (id.filter(c => a[c] !== b[c]).length >= n - 1 && id.every(c => Math.abs(a[c] - b[c]) <= 2)) rows.push(a); }
    if (id.every(c => rows[rows.length - 1][c] === c)) return start(rnd, lv); return { p: 'suchen', n, dev: wsMix(DEV, rnd).slice(0, n), rows, d: wsMix(id, rnd).slice(0, lv === 2 ? 3 : 2), i: 0, ok: 0, f: 0 };
  }
  const end = (s, c) => s.rows[s.rows.length - 1][c], cableAt = (s, q) => [...Array(s.n).keys()].find(c => end(s, c) === q), cur = s => s.d[s.i];
  function plug(s, q) { if (s.p !== 'suchen') return ''; const c = cableAt(s, q); if (c === undefined || s.ok >> c & 1) return ''; if (c !== cur(s)) { s.f++; return 'falsch'; } s.ok |= 1 << c; s.f = 0; if (++s.i >= s.d.length) s.p = 'fertig'; return 'ok'; }
  // Mitte des Kabels c bei u = 0 (oben) … 1 (unten), Ergebnis in Spalten (weicher Übergang von Zeile zu Zeile)
  function x(s, c, u) { const m = s.rows.length - 1, k = Math.min(m - 1, Math.floor(u * m)), f = u * m - k, e = f * f * (3 - 2 * f); return s.rows[k][c] + (s.rows[k + 1][c] - s.rows[k][c]) * e; }
  return { DEV, start, end, cableAt, cur, plug, x, hint: s => s.f >= WS_HINT };
})();

// SCHEIBENWISCHER: der Wischer muss genau so lang sein wie der Bogen (4 Längen), dann Wasser an und hin und her wischen (2 Schichten). Stufe 2: zwei Wischer mit verschiedener Länge
const WischerLogik = (() => {
  const LEN = [30, 40, 50, 60], SEC = 12;
  const start = (rnd = Math.random, lv = 0) => { const w = wsMix([1, 2, 3], rnd).slice(0, lv === 2 ? 2 : 1), rest = wsMix([0, 1, 2, 3].filter(k => !w.includes(k)), rnd); return { p: 'holen', w, rack: wsMix(lv ? [0, 1, 2, 3] : w.concat(rest.slice(0, 2)), rnd), i: 0, mud: [...Array(SEC)].map(() => 2), f: 0 }; };   // w = nötige Länge je Wischer, rack = Längen in der Kiste, i = Wischer in Arbeit, mud = Schmutz je Winkelstück
  function put(s, k) { if (s.p !== 'holen') return ''; if (k !== s.w[s.i]) { s.f++; return k < s.w[s.i] ? 'kurz' : 'lang'; } s.p = 'wasser'; s.f = 0; return 'ok'; }
  function water(s) { if (s.p !== 'wasser') return ''; s.p = 'wischen'; return 'ok'; }
  function wipe(s, a, b) { if (s.p !== 'wischen') return 0; let n = 0; for (let j = Math.min(a, b); j <= Math.max(a, b); j++) if (s.mud[j] > 0) { s.mud[j]--; n++; } if (s.mud.every(m => !m)) { if (++s.i >= s.w.length) s.p = 'fertig'; else { s.p = 'holen'; s.mud = s.mud.map(() => 2); } } return n; }   // a, b = Winkelstücke, über die der Wischer gerade gefahren ist
  return { LEN, SEC, start, put, water, wipe, hint: s => s.f >= WS_HINT };
})();

// SCHLÜSSEL FEILEN: neuer Schlüssel, je Zacke genau so tief feilen wie beim Muster (0–3). Zu tief = neues Stück an dieser Stelle. Stufe 2: das Muster liegt daneben statt genau darüber
const SchluesselLogik = (() => {
  const MAX = 3;
  function start(rnd = Math.random, lv = 0) { const n = 4 + lv, t = []; while (t.length < n) { const k = wsRi(rnd, 4); if (k !== t[t.length - 1]) t.push(k); } if (t.filter(k => k).length < n - 1) return start(rnd, lv); return { p: 'feilen', t, c: t.map(() => 0), side: lv === 2 ? 1 : 0, f: 0 }; }
  const ok = (s, i) => s.c[i] === s.t[i], check = s => { if (s.t.every((_, i) => ok(s, i))) s.p = 'drehen'; };
  function file(s, i, d) { if (s.p !== 'feilen' || i < 0 || i >= s.t.length || ok(s, i) || d <= s.c[i]) return ''; if (d > s.t[i]) { s.f++; s.c[i] = 0; return 'tief'; } s.c[i] = d; if (d < s.t[i]) return 'flach'; s.f = 0; check(s); return 'ok'; }   // d = Tiefe, bei der man die Feile weggenommen hat
  function turn(s) { if (s.p !== 'drehen') return ''; s.p = 'fertig'; return 'ok'; }
  return { MAX, start, ok, file, turn, hint: s => s.f >= WS_HINT };
})();

// LACKBILD: Bild aus Schablonen, die einander überdecken. Was ganz unten liegt, muss zuerst gesprüht werden. Stufe 0: drei ineinander, Stufe 1: drei versetzt, Stufe 2: vier versetzt und eine Schablone, die nicht dazugehört
const SchildLogik = (() => {
  const FORM = ['kreis', 'eckig', 'dreieck', 'raute', 'stern', 'herz'];
  const inside = (k, x, y) => { if (k === 'kreis') return x * x + y * y <= 1; if (k === 'eckig') return Math.abs(x) <= .86 && Math.abs(y) <= .86; if (k === 'raute') return Math.abs(x) + Math.abs(y) <= 1.12; if (k === 'dreieck') return y <= .82 && Math.abs(x) <= (y + 1.05) * .56; if (k === 'herz') { const X = x * 1.12, Y = -y * 1.15 + .12; return (X * X + Y * Y - .82) ** 3 - 1.35 * X * X * Y ** 3 <= 0; } const a = Math.atan2(x, -y), w = ((a / (2 * Math.PI) * 5) % 1 + 1.5) % 1 - .5, r = Math.hypot(x, y); return r <= .5 / (.42 + Math.abs(w) * 1.55); };
  const cover = l => { const n = l.length, own = Array(n).fill(0), on = Array(n).fill(0); for (let y = -38; y <= 38; y += 2) for (let x = -38; x <= 38; x += 2) { const h = l.map(q => inside(q.k, (x - q.x) / q.r, (y - q.y) / q.r)), t = h.lastIndexOf(true); if (t >= 0) { own[t]++; if (t && h[t - 1]) on[t]++; } } return { own, on }; };   // je Schicht: sichtbare Punkte (2 × 2 Pixel) und Punkte, an denen man sieht, dass sie die Schicht darunter verdeckt
  function start(rnd = Math.random, lv = 0) {                              // l = Schichten von unten nach oben { k: Form, c: Farbe, x, y, r }, tray = Reihenfolge in der Kiste (Nummer der Schicht, −1 = gehört nicht dazu), no = deren Form und Farbe
    const n = lv === 2 ? 4 : 3, ks = lv ? wsMix(FORM, rnd) : wsMix(['kreis', 'eckig', 'raute'], rnd).slice(0, 2).concat(wsMix(['stern', 'herz', 'dreieck'], rnd)[0]), cs = wsMix([0, 1, 2, 3, 4, 5], rnd), a0 = rnd() * 6.283, l = [...Array(n).keys()].map(i => lv ? { k: ks[i], c: cs[i], x: Math.round(Math.cos(a0 + i * 6.283 / n) * 13), y: Math.round(Math.sin(a0 + i * 6.283 / n) * 11), r: 19 } : { k: ks[i], c: cs[i], x: 0, y: 0, r: [34, 23, 12][i] });
    { const c = cover(l); if (c.own.some(v => v < 22) || c.on.some((v, i) => i && v < 14)) return start(rnd, lv); }   // jede Form muss zu sehen und die Reihenfolge eindeutig sein
    return { p: 'legen', l, tray: wsMix([...Array(n).keys()].concat(lv === 2 ? [-1] : []), rnd), no: { k: ks[n % ks.length], c: cs[n], r: 19 }, at: 0, f: 0 };
  }
  function put(s, i) { if (s.p !== 'legen') return ''; if (i < 0) { s.f++; return 'fremd'; } if (i < s.at) return ''; if (i > s.at) { s.f++; return 'spaeter'; } s.p = 'spruehen'; s.f = 0; return 'ok'; }
  function spray(s) { if (s.p !== 'spruehen') return ''; s.p = ++s.at >= s.l.length ? 'fertig' : 'legen'; return 'ok'; }
  return { FORM, inside, cover, start, put, spray, hint: s => s.f >= WS_HINT };
})();

// SPIEGEL: von oben, der Blick geht vom Auge zum Spiegel und wird zurückgeworfen. Spiegel drehen, bis der Fahrer das Gesuchte sieht. Stufe 0: 2 Spiegel, je 2 Dinge dahinter; Stufe 1: je 3; Stufe 2: dazu der Innenspiegel
const SpiegelLogik = (() => {
  const EYE = { x: 206, y: 68 }, MIR = [{ x: 226, y: 34 }, { x: 226, y: 122 }, { x: 222, y: 78 }], THING = ['rad', 'katze', 'kegel', 'ball', 'igel'], SPOT = [[[104, 10], [58, 32], [130, 60]], [[104, 146], [58, 124], [130, 96]], [[56, 62], [56, 96]]], TOL = 5, HOLD = .7;   // SPOT = Plätze hinter dem Auto je Spiegel, TOL = Grad zwischen Blick und Ding
  const deg = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, diff = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
  const ray = (m, a) => { const e = deg(MIR[m], EYE); return e + 2 * diff(a, e); }, want = (m, q) => { const e = deg(MIR[m], EYE); return e + diff(deg(MIR[m], q), e) / 2; };   // a = Richtung, in die der Spiegel schaut (Grad); ray = Richtung des Blicks danach; want = dafür nötige Spiegelstellung
  function start(rnd = Math.random, lv = 0) {
    const ms = wsMix([0, 1], rnd).concat(lv === 2 ? [2] : []), m = ms.map(i => { const sp = wsMix(SPOT[i], rnd).slice(0, i === 2 ? 2 : lv ? 3 : 2), th = wsMix(THING, rnd); return { m: i, o: sp.map(([x, y], j) => ({ x, y, k: th[j] })), t: 0, a: 0 }; });
    for (const q of m) { const e = deg(MIR[q.m], EYE), w = q.o.map(o => want(q.m, o)), side = diff(w[0], e) > 0 ? 1 : -1; q.a = side > 0 ? Math.max(...w.map(v => e + diff(v, e))) + 9 : Math.min(...w.map(v => e + diff(v, e))) - 9; if (rnd() < .5) q.a = side > 0 ? Math.min(...w.map(v => e + diff(v, e))) - 9 : Math.max(...w.map(v => e + diff(v, e))) + 9; q.lo = Math.min(...w.map(v => e + diff(v, e))) - 14; q.hi = Math.max(...w.map(v => e + diff(v, e))) + 14; }
    return { p: 'drehen', m, i: 0, t: 0, f: 0 };                           // m = Spiegel der Reihe nach { m, o: Dinge, t: gesuchtes Ding, a: Stellung, lo/hi: Anschlag }, t = so lange schon richtig
  }
  const cur = s => s.m[s.i], sees = q => { let b = -1, bd = TOL; q.o.forEach((o, j) => { const d = Math.abs(diff(ray(q.m, q.a), deg(MIR[q.m], o))); if (d < bd) { bd = d; b = j; } }); return b; };
  function turn(s, a) { const q = cur(s); if (s.p !== 'drehen' || !q) return; q.a = Math.max(q.lo, Math.min(q.hi, a)); }
  function tick(s, dt) { const q = cur(s); if (s.p !== 'drehen') return ''; if (sees(q) !== q.t) { s.t = 0; return ''; } if ((s.t += dt) < HOLD) return ''; s.t = 0; s.f = 0; if (++s.i >= s.m.length) s.p = 'fertig'; return 'ok'; }
  function drop(s) { const q = cur(s); if (s.p !== 'drehen') return ''; const j = sees(q); if (j < 0 || j === q.t) return ''; s.f++; return 'anderes'; }
  return { EYE, MIR, THING, TOL, HOLD, deg, diff, ray, want, start, cur, sees, turn, tick, drop, hint: s => s.f >= WS_HINT };
})();
if (typeof module !== 'undefined') module.exports = { WerkstattLogik, EigenLogik, LochLogik, ReifenLogik, KlapperLogik, LampenLogik, BatterieLogik, BeulenLogik, HupenLogik, KabelLogik, WischerLogik, SchluesselLogik, SchildLogik, SpiegelLogik, WS_HINT };
