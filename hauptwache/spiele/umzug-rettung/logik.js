/* Regeln für den UMZUG DES RETTUNGSDIENSTES (ohne Grafik; prüfen mit: node pruefen.js)
   RUCKSÄCKE: Bilder-Sudoku. Spalte = Rucksack, Zeile = Fach. In jedem Rucksack und in jeder Reihe gibt es jedes Teil genau einmal (3 Runden: 3 × 3 mit 2 und 4 Lücken, 4 × 4 mit 6 Lücken).
     Jede Lücke ist von Anfang an eindeutig: ein falsches Teil ist immer schon in derselben Reihe oder im selben Rucksack zu sehen (der Grund lässt sich zeigen, keine Sackgasse).
   TRAGE: Kind hinten (links), Kollegin vorne. Der Boden geht rauf und runter; das Kind hebt und senkt sein Ende (u = Höhe der Griffe über seinen Füßen), damit die Trage gerade bleibt. Zu schief = beide bleiben stehen, nichts fällt herunter.
   AUTO: Rettungswagen durch das rechte Tor (ohne Regeln, siehe index.html). */
const RettungsUmzug = (() => {
  const ITEMS = ['plaster', 'coldpack', 'blanket', 'splint'], ROUNDS = [{ n: 3, k: 2 }, { n: 3, k: 4 }, { n: 4, k: 6 }], HINT_AT = 2, rint = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, seq = n => Array.from({ length: n }, (_, i) => i);
  // Rätsel: q = Lösung (n × n Ziffern, zeilenweise), m = Bitmaske der Lücken
  const peers = (n, c) => seq(n * n).filter(i => i !== c && (i % n === c % n || Math.floor(i / n) === Math.floor(c / n)));
  const clear = (n, q, m) => seq(n * n).every(c => !(m >> c & 1) || new Set(peers(n, c).filter(i => !(m >> i & 1)).map(i => q[i])).size === n - 1);   // jede Lücke eindeutig?
  function make(r) {
    const { n, k } = ROUNDS[r], A = mix(seq(n)), B = mix(seq(n)), S = mix(seq(n)), q = seq(n * n).map(i => S[(A[Math.floor(i / n)] + B[i % n]) % n]).join('');
    for (;;) { let m = 0; mix(seq(n * n)).slice(0, k).forEach(c => { m |= 1 << c; }); if (clear(n, q, m) && new Set(seq(n * n).filter(c => m >> c & 1).map(c => q[c])).size > 1) return { q, m }; }
  }
  const N = s => ROUNDS[s.r].n, empty = (s, c) => !!(s.m >> c & 1), at = (s, c) => empty(s, c) ? -1 : +s.q[c];
  function clash(s, c, v) { const n = N(s), p = peers(n, c).filter(i => at(s, i) === v), bag = p.find(i => i % n === c % n); return bag !== undefined ? { c: bag, k: 'rucksack' } : p.length ? { c: p[0], k: 'reihe' } : null; }   // wo liegt das Teil schon?
  function put(s, c, v) { if (s.ph !== 'pack' || !empty(s, c)) return ''; const w = clash(s, c, v); if (w) { s.f++; return w; } s.m &= ~(1 << c); s.f = 0; return 'ok'; }
  const hint = s => { const c = seq(N(s) ** 2).find(c => empty(s, c)); return c === undefined ? null : { c, v: +s.q[c] }; }, bagFull = (s, b) => seq(N(s)).every(r => !empty(s, r * N(s) + b));
  const start = () => Object.assign({ ph: 'pack', r: 0, t: 0, f: 0 }, make(0));

  // Trage: Boden je Weg als Punkte [x, Höhe]; gleiche x = Stufe. LEN = Abstand der beiden Träger, NH = Griffhöhe der Kollegin
  const LEN = 76, NH = 20, UMIN = 3, UMAX = 37, STOP = 8, GO = 4, SPEED = 34, X0 = 50, END = 770;
  const WAYS = [
    [[-500, 28], [200, 28], [200, 21], [224, 21], [224, 14], [350, 14], [350, 7], [374, 7], [374, 0], [480, 0], [550, 13], [610, 13], [680, 0], [1500, 0]],
    [[-500, 12], [190, 12], [270, 0], [350, 0], [350, 7], [374, 7], [374, 14], [470, 14], [470, 7], [494, 7], [494, 0], [590, 0], [650, 11], [700, 0], [1500, 0]]];
  function ground(w, x) { const P = WAYS[w]; for (let i = 1; i < P.length; i++) if (x < P[i][0]) { const [a, h] = P[i - 1], [b, j] = P[i]; return b === a ? j : h + (j - h) * (x - a) / (b - a); } return 0; }
  const carry = w => ({ w, x: X0, kb: ground(w, X0), mb: ground(w, X0 + LEN), u: NH, sl: 0, stop: false, go: false, n: 0 });   // kb/mb = Fußhöhe Kind/Kollegin, sl = Kisten verrutscht
  const tilt = c => (c.kb + c.u) - (c.mb + NH), arrived = c => c.x + LEN >= END;          // > 0: Kind zu hoch
  function step(c, dt, hold) {
    const near = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d), t = tilt(c), a = Math.abs(t); let ev = '';
    if (!c.stop && a > STOP) { c.stop = true; c.n++; ev = t > 0 ? 'hoch' : 'tief'; } else if (c.stop && a <= GO) { c.stop = false; ev = 'gut'; }
    c.go = hold && !c.stop && !arrived(c); if (c.go) c.x = Math.min(END - LEN, c.x + SPEED * dt);
    c.kb = near(c.kb, ground(c.w, c.x), 60 * dt); c.mb = near(c.mb, ground(c.w, c.x + LEN), 60 * dt); c.sl = a <= GO ? near(c.sl, 0, 14 * dt) : near(c.sl, t > 0 ? 9 : -9, a * dt * .9); return ev;
  }
  const lift = (c, u) => { c.u = Math.max(UMIN, Math.min(UMAX, u)); };

  function next(s) {
    if (s.ph === 'pack' && !s.m) { s.f = 0; if (s.r < 2) { s.r++; Object.assign(s, make(s.r)); } else { s.ph = 'trage'; s.t = 0; } return true; } return false;
  }
  function brought(s) { if (s.ph !== 'trage') return; s.t++; s.f = 0; if (s.t > 1) { s.ph = 'auto'; } }
  const pack = s => ({ ph: s.ph, r: s.r, q: s.q, m: s.m, t: s.t, f: s.f });
  function restore(z) {
    if (!z || !['pack', 'trage', 'auto'].includes(z.ph)) return start(); const r = Math.max(0, Math.min(2, z.r | 0)), n = ROUNDS[r].n, s = { ph: z.ph, r, t: Math.max(0, Math.min(1, z.t | 0)), f: Math.max(0, z.f | 0), q: '', m: 0 };
    if (z.ph !== 'pack') { s.r = 2; return s; } const q = String(z.q || ''), m = z.m | 0, ok = q.length === n * n && [...q].every((v, i) => +v < n && peers(n, i).every(j => q[j] !== v)) && m >= 0 && m < 1 << (n * n) && clear(n, q, m); return Object.assign(s, ok ? { q, m } : make(r));
  }
  return { ITEMS, ROUNDS, HINT_AT, LEN, NH, UMIN, UMAX, STOP, GO, X0, END, WAYS, make, clear, N, empty, at, clash, put, hint, bagFull, start, ground, carry, tilt, arrived, step, lift, next, brought, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = RettungsUmzug;
