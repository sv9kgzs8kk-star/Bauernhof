/* Regeln für den BETRIEB der Autowerkstatt (ohne Grafik; prüfen mit: node autowerkstatt/pruefen.js)
   WerkstattLogik: zwei Plätze (0 = Hebebühne, 1 = Reifen). Auto = { l: Aussehen, t: offene Reparaturen der Reihe nach (1–3) }, 0 = Platz leer.
   Michael 30.12.: Fertiges Auto fährt weg, nach kurzer Zeit kommt ein neues, MINDESTENS EIN AUTO MIT OFFENER AUFGABE IST IMMER DA: Ist der andere Platz leer, wenn das letzte Auto fertig wird, kommt dort sofort ein neues (finish → neu).
   Danach je Reparatur die Regeln (LochLogik …): kein Scheitern, falsch = 'Grund' und s.f + 1, nach HINT_AT Fehlern hilft das Spiel. */
const WS_HINT = 2, wsRi = (rnd, n) => Math.min(n - 1, Math.floor(rnd() * n)), wsMix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = wsRi(rnd, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const WerkstattLogik = (() => {
  const LOOKS = 8, KINDS = ['loch', 'reifen', 'klappern', 'lampen', 'batterie', 'beule'], BAY = [['klappern', 'lampen', 'batterie', 'beule'], ['loch', 'reifen', 'lampen', 'batterie', 'beule']], OWN = [['klappern'], ['loch', 'reifen']];   // OWN = geht nur auf diesem Platz
  function car(s, i, rnd) {                                              // nie dieselbe Reparatur auf beiden Plätzen, möglichst nicht mit der letzten anfangen
    const o = s.c[1 - i], busy = o ? o.t : [], can = BAY[i].filter(k => !busy.includes(k)), looks = [...Array(LOOKS).keys()].filter(l => l !== s.g && !(o && o.l === l));
    let t = wsMix(can, rnd).slice(0, 1 + wsRi(rnd, 3)); if (rnd() < .6 && !t.some(k => OWN[i].includes(k))) t[wsRi(rnd, t.length)] = OWN[i][wsRi(rnd, OWN[i].length)];
    if (t[0] === s.k) { const q = t.findIndex(k => k !== s.k); if (q > 0) [t[0], t[q]] = [t[q], t[0]]; else { const w = can.filter(k => k !== s.k); if (w.length) t = [w[wsRi(rnd, w.length)]]; } }
    return { l: looks[wsRi(rnd, looks.length)], t };
  }
  function start(rnd = Math.random) { const s = { c: [0, 0], d: 0, g: -1, k: '' }; s.c[0] = car(s, 0, rnd); s.c[1] = car(s, 1, rnd); return s; }   // d = geschaffte Reparaturen, g = welches Auto zuletzt wegfuhr, k = letzte Reparatur
  function arrive(s, i, rnd = Math.random) { if (s.c[i]) return false; s.c[i] = car(s, i, rnd); return true; }
  const task = (s, i) => s.c[i] ? s.c[i].t[0] : '';
  function finish(s, i, rnd = Math.random) {                              // Reparatur fertig. weg = Auto ist ganz fertig und fährt weg, neu = Platz, auf den vorher schnell ein neues kommt (−1 = keins nötig)
    const c = s.c[i]; if (!c) return null; s.k = c.t.shift(); s.d++; if (c.t.length) return { weg: false, neu: -1, k: s.k }; let neu = -1; if (!s.c[1 - i]) { arrive(s, 1 - i, rnd); neu = 1 - i; } s.g = c.l; s.c[i] = 0; return { weg: true, neu, k: s.k };
  }
  const pack = s => ({ c: s.c.map(c => c ? { l: c.l, t: c.t.slice() } : 0), d: s.d, g: s.g, k: s.k });
  function restore(z, rnd = Math.random) {
    if (!z || !Array.isArray(z.c) || z.c.length !== 2) return start(rnd); const s = { c: [0, 0], d: Math.max(0, z.d | 0), g: Number.isInteger(z.g) ? z.g : -1, k: KINDS.includes(z.k) ? z.k : '' };
    z.c.forEach((c, i) => { if (!c || !(c.l >= 0 && c.l < LOOKS) || !Array.isArray(c.t)) return; const t = [...new Set(c.t)].filter(k => BAY[i].includes(k)).slice(0, 3); if (t.length) s.c[i] = { l: c.l | 0, t }; }); if (!s.c[0] && !s.c[1]) arrive(s, wsRi(rnd, 2), rnd); return s;
  }
  function force(s, k) { const i = BAY[0].includes(k) ? 0 : 1; if (s.c[1 - i]) s.c[1 - i].t = s.c[1 - i].t.filter(q => q !== k); if (s.c[1 - i] && !s.c[1 - i].t.length) s.c[1 - i] = 0; s.c[i] = { l: s.c[i] ? s.c[i].l : 0, t: [k] }; return i; }   // nur Testlink ?aufgabe=
  return { LOOKS, KINDS, BAY, start, arrive, task, finish, pack, restore, force };
})();

// LOCH IM REIFEN: 3 Dinge stecken im Reifen, nur bei einem ist ein Loch (Blasen unter Wasser). Danach herausziehen, Flicken in der Form der Stelle, Probe im Wasser.
const LochLogik = (() => {
  const N = 3, THINGS = ['nagel', 'stein', 'scherbe', 'kaugummi'], SHAPES = ['rund', 'eckig', 'dreieck'];
  const start = (rnd = Math.random) => ({ p: 'suchen', at: [90, 180, 270].map(a => a - 14 + wsRi(rnd, 29)), th: wsMix(THINGS, rnd).slice(0, N), h: wsRi(rnd, N), seen: 0, sh: wsRi(rnd, 3), f: 0 });   // at = Winkel ab unten in Grad, h = wo das Loch ist, seen = schon unter Wasser gewesen
  const wet = (s, i, rot) => { const a = ((s.at[i] + rot) % 360 + 540) % 360 - 180; return Math.abs(a) < 48; };
  function look(s, rot) { s.at.forEach((_, i) => { if (wet(s, i, rot)) s.seen |= 1 << i; }); }
  function tap(s, i) { if (s.p !== 'suchen') return ''; if (!(s.seen >> i & 1)) return 'trocken'; if (i !== s.h) { s.f++; return 'dicht'; } s.p = 'ziehen'; s.f = 0; return 'ok'; }
  function pull(s) { if (s.p !== 'ziehen') return ''; s.p = 'flicken'; return 'ok'; }
  function patch(s, k) { if (s.p !== 'flicken') return ''; if (k !== s.sh) { s.f++; return 'form'; } s.p = 'probe'; s.f = 0; return 'ok'; }
  function test(s) { if (s.p !== 'probe') return ''; s.p = 'fertig'; return 'ok'; }
  return { N, THINGS, SHAPES, start, wet, look, tap, pull, patch, test, hint: s => s.f >= WS_HINT };
})();

// REIFEN WECHSELN: aus 4 Reifen den mit dem gleichen Profil, dann 5 Schrauben – nie die Nachbarin der letzten (sonst sitzt der Reifen schief)
const ReifenLogik = (() => {
  const N = 4, B = 5, TREADS = 5;
  function start(rnd = Math.random) { const r = wsMix([0, 1, 2, 3, 4], rnd).slice(0, N); return { p: 'holen', r, w: r[wsRi(rnd, N)], b: [], f: 0 }; }   // r = Profile im Regal, w = gesuchtes Profil, b = feste Schrauben der Reihe nach
  function take(s, i) { if (s.p !== 'holen') return ''; if (s.r[i] !== s.w) { s.f++; return 'profil'; } s.p = 'schrauben'; s.f = 0; return 'ok'; }
  const next = (a, b) => { const d = Math.abs(a - b); return d === 1 || d === B - 1; }, can = s => [...Array(B).keys()].filter(i => !s.b.includes(i) && (!s.b.length || !next(i, s.b[s.b.length - 1])));
  function bolt(s, i) { if (s.p !== 'schrauben' || s.b.includes(i)) return ''; if (!can(s).includes(i)) { s.f++; return 'schief'; } s.b.push(i); s.f = 0; if (s.b.length === B) s.p = 'fertig'; return 'ok'; }
  return { N, B, TREADS, start, take, bolt, can, hint: s => s.f >= WS_HINT };
})();

// WAS KLAPPERT? 5 Teile unter dem Auto, 2 sind locker, jedem fehlt ein anderes Befestigungsteil (3 Formen)
const KlapperLogik = (() => {
  const N = 5, FIX = ['ring', 'schraube', 'feder'];
  function start(rnd = Math.random) { const l = wsMix([0, 1, 2, 3, 4], rnd).slice(0, 2).sort((a, b) => a - b), k = wsMix([0, 1, 2], rnd); return { p: 'heben', l, k: [k[0], k[1]], fit: [...Array(N).keys()].map(i => l.includes(i) ? k[l.indexOf(i)] : wsRi(rnd, 3)), open: 0, done: 0, f: 0 }; }   // l = lockere Teile, fit = Befestigung je Teil, open = gefunden, done = fest
  const lift = s => { if (s.p !== 'heben') return ''; s.p = 'suchen'; return 'ok'; }, loose = (s, i) => s.l.includes(i) && !(s.done >> i & 1);
  function shake(s, i) { if (s.p !== 'suchen') return ''; if (!loose(s, i)) { if (!(s.done >> i & 1)) s.f++; return 'fest'; } s.open |= 1 << i; s.f = 0; return 'locker'; }
  function fix(s, i, k) { if (s.p !== 'suchen' || i < 0) return ''; if (!loose(s, i)) return 'fest'; if (!(s.open >> i & 1)) s.open |= 1 << i; if (s.fit[i] !== k) { s.f++; return 'form'; } s.done |= 1 << i; s.f = 0; if (s.l.every(q => s.done >> q & 1)) s.p = 'senken'; return 'ok'; }
  const lower = s => { if (s.p !== 'senken') return ''; s.p = 'fertig'; return 'ok'; };
  return { N, FIX, start, lift, shake, fix, lower, loose, hint: s => s.f >= WS_HINT };
})();

// LAMPEN-TEST: 10 Lampen (vorne 0–3, hinten 4–9), 3 Knöpfe schalten Gruppen, 2 Lampen aus verschiedenen Gruppen bleiben dunkel. Neue Birne muss in die Fassung passen (3 Formen)
const LampenLogik = (() => {
  const LAMPS = ['licht', 'licht', 'blinker', 'blinker', 'licht', 'licht', 'blinker', 'blinker', 'bremse', 'bremse'], BTN = ['licht', 'blinker', 'bremse'];
  function start(rnd = Math.random) { const g = wsMix(BTN, rnd), one = k => { const a = LAMPS.map((q, i) => q === k ? i : -1).filter(i => i >= 0); return a[wsRi(rnd, a.length)]; }, sh = wsMix([0, 1, 2], rnd); return { p: 'suchen', x: [one(g[0]), one(g[1])], sh: [sh[0], sh[1]], seen: 0, ok: 0, cur: -1, f: 0 }; }   // x = kaputte Lampen, sh = Form der Fassung, seen = gedrückte Knöpfe, ok = getauscht, cur = offene Lampe
  const broken = (s, i) => { const j = s.x.indexOf(i); return j >= 0 && !(s.ok >> j & 1); };
  function press(s, k) { if (s.p === 'fertig') return ''; s.seen |= 1 << k; return 'ok'; }
  function tap(s, i) { if (s.p !== 'suchen') return ''; if (!(s.seen >> BTN.indexOf(LAMPS[i]) & 1)) return 'test'; if (!broken(s, i)) { s.f++; return 'heil'; } s.cur = i; s.p = 'birne'; s.f = 0; return 'ok'; }
  function bulb(s, k) { if (s.p !== 'birne') return ''; const j = s.x.indexOf(s.cur); if (s.sh[j] !== k) { s.f++; return 'form'; } s.ok |= 1 << j; s.cur = -1; s.f = 0; s.p = s.ok === 3 ? 'fertig' : 'suchen'; return 'ok'; }
  return { LAMPS, BTN, start, broken, press, tap, bulb, hint: s => s.f >= WS_HINT };
})();

// SPRINGT NICHT AN: vollste von 3 Batterien, 4 Klemmen (Plus an Plus, Minus an Minus), Startknopf. Pole: 0 Auto links, 1 Auto rechts, 2 Helfer links, 3 Helfer rechts
const BatterieLogik = (() => {
  const wsLv = [1, 2, 3, 4, 5];
  function start(rnd = Math.random) { const v = wsMix(wsLv, rnd).slice(0, 2); v.push(5); const m = [...new Set(v)]; while (m.length < 3) m.push(wsLv.find(q => !m.includes(q))); return { p: 'holen', v: wsMix(m, rnd), a: wsRi(rnd, 2), h: wsRi(rnd, 2), c: [-1, -1, -1, -1], f: 0 }; }   // v = Ladung, a/h = Plus liegt rechts (Auto/Helfer), c = Pol je Klemme (0, 1 rotes Kabel Plus; 2, 3 schwarzes Kabel Minus)
  const plus = (s, q) => q < 2 ? (q === 1) === !!s.a : (q === 3) === !!s.h, sign = c => c < 2;
  function take(s, i) { if (s.p !== 'holen') return ''; if (s.v[i] !== Math.max(...s.v)) { s.f++; return 'leer'; } s.p = 'kabel'; s.f = 0; return 'ok'; }
  function clamp(s, c, q) { if (s.p !== 'kabel' || s.c[c] >= 0 || s.c.includes(q)) return ''; if (plus(s, q) !== sign(c)) { s.f++; return 'pol'; } s.c[c] = q; s.f = 0; if (s.c.every(x => x >= 0)) s.p = 'starten'; return 'ok'; }
  const free = (s, c) => [0, 1, 2, 3].filter(q => !s.c.includes(q) && plus(s, q) === sign(c)), go = s => { if (s.p !== 'starten') return ''; s.p = 'fertig'; return 'ok'; };
  return { start, plus, sign, take, clamp, free, go, hint: s => s.f >= WS_HINT };
})();

// BEULE: 3 Beulen (klein, mittel, groß), 3 Saugnäpfe. Größe muss passen, dann langsam ziehen (zu schnell = plopp, kein Fehler)
const BeulenLogik = (() => {
  const N = 3, PULL = 46, SLIP = 24, SPEED = 34;                          // Pixel bis die Beule heraus ist, Vorsprung des Fingers bis zum Plopp, Pixel je Sekunde
  const start = (rnd = Math.random) => ({ p: 'ziehen', z: wsMix([0, 1, 2], rnd), j: [0, 1, 2].map(() => [wsRi(rnd, 13) - 6, wsRi(rnd, 13) - 6]), done: 0, on: -1, f: 0 });   // z = Größe je Beule, j = kleiner Versatz, on = Beule, auf der der Saugnapf sitzt
  function put(s, i, k) { if (s.p !== 'ziehen' || s.on >= 0 || i < 0 || s.done >> i & 1) return ''; if (k !== s.z[i]) { s.f++; return k < s.z[i] ? 'klein' : 'gross'; } s.on = i; s.f = 0; return 'ok'; }
  function pull(v, want, dt, extra = 0) { if (want - v > SLIP + extra) return -1; return Math.max(0, Math.min(want, v + SPEED * dt)); }   // −1 = abgerutscht (danach slip); extra = Nachsicht nach dem Abrutschen
  const slip = s => { s.on = -1; };
  function out(s) { if (s.on < 0) return ''; s.done |= 1 << s.on; s.on = -1; s.f = 0; if (s.done === 7) s.p = 'fertig'; return 'ok'; }
  return { N, PULL, SLIP, SPEED, start, put, pull, slip, out, hint: s => s.f >= WS_HINT };
})();
if (typeof module !== 'undefined') module.exports = { WerkstattLogik, LochLogik, ReifenLogik, KlapperLogik, LampenLogik, BatterieLogik, BeulenLogik, WS_HINT };
