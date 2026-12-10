/* =====================================================================
   REGELN: STROM ANSCHLIESSEN (Rettungswache, ohne Grafik; geprüft mit node pruefen.js)
   Grundriss der Wache von oben, 7 × 5 Felder (y = 4 vorne mit den Toren). Links der Stromkasten mit 3 Steckdosen (rot, gelb, blau,
   Spalte 0), im Raum 3 Geräte in denselben Farben (Licht, Tor, Funk) und ein paar Dinge im Weg (Spind, Tisch, Regal).
   Jedes Kabel verbindet Steckdose und Gerät seiner Farbe über Nachbarfelder (nicht schräg), Kabel kreuzen sich nicht.
   Keine Sackgasse (wie Planieren/Solar): ein fertiges Kabel wird nur angenommen, wenn die anderen danach noch Platz haben.
   ===================================================================== */
const StromLogik = (() => {
  const W = 7, H = 5, HINT_AT = 2, COLS = ['R', 'Y', 'B'];
  // je Grundriss: Geräte { Farbe: [x, y, Art] }, Hindernisse [x, y, Art]; Steckdosen immer bei (0, 1) rot, (0, 2) gelb, (0, 3) blau
  const SOCK = { R: [0, 1], Y: [0, 2], B: [0, 3] };
  const LAYOUTS = [                                    // ausgesucht mit einem Suchlauf: lösbar, aber kürzeste Wege nacheinander klappen nur in 1–2 von 6 Reihenfolgen
    { dev: { R: [4, 4, 'gate'], Y: [2, 1, 'lamp'], B: [3, 2, 'radio'] }, blk: [[6, 3, 'locker'], [5, 0, 'table']] },
    { dev: { Y: [3, 4, 'gate'], R: [3, 1, 'lamp'], B: [3, 3, 'radio'] }, blk: [[1, 3, 'locker'], [2, 1, 'table']] },
    { dev: { B: [2, 4, 'gate'], Y: [6, 1, 'lamp'], R: [3, 0, 'radio'] }, blk: [[2, 2, 'locker'], [1, 0, 'table']] }
  ];
  const key = (x, y) => y * W + x;
  // Feldbelegung: '#' Hindernis, 'r'/'y'/'b' Steckdose oder Gerät (Kleinbuchstabe = Endpunkt der Farbe), Kabelfelder = Farbe groß
  function board(s, skip) {
    const g = new Array(W * H).fill('.'), L = LAYOUTS[s.l];
    for (const [x, y] of L.blk) g[key(x, y)] = '#';
    for (const c of COLS) { g[key(...SOCK[c])] = c.toLowerCase(); g[key(L.dev[c][0], L.dev[c][1])] = c.toLowerCase(); }
    for (const c of COLS) if (c !== skip && s.cab[c]) for (const k of s.cab[c]) if (g[k] === '.') g[k] = c;
    return g;
  }
  const ends = (s, c) => [key(...SOCK[c]), key(LAYOUTS[s.l].dev[c][0], LAYOUTS[s.l].dev[c][1])];
  const near = (a, b) => Math.abs(a % W - b % W) + Math.abs(((a / W) | 0) - ((b / W) | 0)) === 1;
  // kürzeste Wege-Suche für eine Farbe auf dem Brett (BFS); gibt Liste der Felder oder null
  function route(g, c) {
    const lc = c.toLowerCase(), [a, b] = g.reduce((r, v, i) => (v === lc ? r.concat(i) : r), []);
    const prev = new Map([[a, -1]]), q = [a];
    while (q.length) {
      const k = q.shift(); if (k === b) break;
      const x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(n)) continue;
        if (g[n] !== '.' && n !== b) continue;
        prev.set(n, k); q.push(n);
      }
    }
    if (!prev.has(b)) return null;
    const p = []; for (let k = b; k !== -1; k = prev.get(k)) p.unshift(k); return p;
  }
  // kommt man von Feld k über freie Felder zu Feld b?
  function reach(g, k, b) {
    const seen = new Set([k]), q = [k];
    while (q.length) {
      const m = q.shift(); if (m === b) return true;
      const x = m % W, y = (m / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = key(nx, ny); if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(n)) continue; if (g[n] !== '.' && n !== b) continue; seen.add(n); q.push(n); }
    }
    return false;
  }
  // alle Kabel der Farben cs verlegen (Tiefensuche über alle einfachen Wege, mit Grenze); gibt { Farbe: Weg } oder null
  function solve(g, cs, budget = { n: 400000 }) {
    if (!cs.length) return {};
    const c = cs[0], lc = c.toLowerCase(), [a, b] = g.reduce((r, v, i) => (v === lc ? r.concat(i) : r), []);
    const path = [a], seen = new Set([a]);
    let out = null;
    (function dfs(k) {
      if (out || --budget.n < 0) return;
      if (k === b) {
        for (const p of path) if (g[p] === '.') g[p] = c;
        const rest = cs.slice(1), ok = rest.every(d => route(g, d)) ? solve(g, rest, budget) : null;
        for (const p of path) if (g[p] === c) g[p] = '.';
        if (ok) { ok[c] = path.slice(); out = ok; }
        return;
      }
      // Abkürzung: kommen von hier aus diese Farbe und alle anderen noch durch? Sonst nicht weitersuchen
      for (const p of path) if (g[p] === '.') g[p] = c;
      g[k] = lc;
      const alive = reach(g, k, b) && cs.slice(1).every(d => route(g, d));
      g[k] = k === a ? lc : c;
      for (const p of path) if (g[p] === c) g[p] = '.';
      if (k !== a) g[k] = '.';
      if (!alive) return;
      const x = k % W, y = (k / W) | 0, bx = b % W, by = (b / W) | 0;
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]].sort((p, q) => (Math.abs(x + p[0] - bx) + Math.abs(y + p[1] - by)) - (Math.abs(x + q[0] - bx) + Math.abs(y + q[1] - by)));
      for (const [dx, dy] of dirs) {                    // zuerst in Richtung Ziel: Lösungen ohne Umwege
        const nx = x + dx, ny = y + dy, n = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(n)) continue;
        if (g[n] !== '.' && n !== b) continue;
        seen.add(n); path.push(n); dfs(n); path.pop(); seen.delete(n);
      }
    })(a);
    return out;
  }
  const open = s => COLS.filter(c => !s.done[c]);
  function start(l) { return { l: ((l | 0) % LAYOUTS.length + LAYOUTS.length) % LAYOUTS.length, cab: {}, done: {}, fails: 0 }; }
  // Kabel c mit Feldern path (Liste von Feld-Nummern, von einem Ende zum anderen) einstecken:
  // 'ok' | 'short' (kommt nicht am Gerät an) | 'bad' (ungültiger Weg) | 'block' (die anderen kämen nicht mehr durch)
  function lay(s, c, path) {
    const [a, b] = ends(s, c), g = board(s, c);
    if (!path.length || !((path[0] === a && path[path.length - 1] === b) || (path[0] === b && path[path.length - 1] === a))) return path.length && (path[0] === a || path[0] === b) ? 'short' : 'bad';
    const seen = new Set();
    for (let i = 0; i < path.length; i++) {
      const k = path[i]; if (seen.has(k)) return 'bad'; seen.add(k);
      if (i && !near(path[i - 1], k)) return 'bad';
      if (i > 0 && i < path.length - 1 && g[k] !== '.') return 'bad';
    }
    for (const k of path) if (g[k] === '.') g[k] = c;
    for (const d of open(s)) if (d !== c && s.cab[d]) delete s.cab[d];     // halbe Kabel anderer Farben bleiben nicht liegen
    const rest = open(s).filter(d => d !== c);
    const g2 = board(Object.assign({}, s, { cab: Object.fromEntries(Object.entries(s.cab).filter(([d]) => s.done[d] && d !== c)) }));
    for (const k of path) if (g2[k] === '.') g2[k] = c;
    if (!solve(g2, rest)) { s.fails++; return 'block'; }
    s.cab[c] = path.slice(); s.done[c] = true; s.fails = 0;
    return 'ok';
  }
  function unlay(s, c) { delete s.cab[c]; delete s.done[c]; }
  // Hinweis: Weg für Farbe c, passend zu den fertigen Kabeln (oder, wenn es damit nicht geht, eine Lösung von vorne)
  function hint(s, c) {
    const fixed = Object.assign({}, s, { cab: Object.fromEntries(Object.entries(s.cab).filter(([d]) => s.done[d] && d !== c)) });
    const sol = solve(board(fixed), [c].concat(open(s).filter(d => d !== c)));
    if (sol) return { path: sol[c], blocked: null };
    const all = solve(board(start(s.l)), COLS);
    const blocked = COLS.find(d => d !== c && s.done[d] && JSON.stringify(s.cab[d]) !== JSON.stringify(all[d])) || null;
    return { path: all[c], blocked };
  }
  const done = s => COLS.every(c => s.done[c]);
  const pack = s => ({ l: s.l, c: COLS.map(c => s.done[c] ? s.cab[c].join('.') : '').join(';'), f: s.fails });
  function restore(x) {
    const s = start(x && x.l);
    if (!x || typeof x.c !== 'string') return s;
    const parts = x.c.split(';');
    for (let i = 0; i < COLS.length; i++) {
      if (!parts[i]) continue;
      const p = parts[i].split('.').map(Number);
      if (lay(s, COLS[i], p) !== 'ok') return start(s.l);      // kaputter Stand: neu anfangen
    }
    s.fails = x.f | 0;
    return s;
  }
  return { W, H, HINT_AT, COLS, SOCK, LAYOUTS, key, near, ends, board, route, solve, start, lay, unlay, hint, done, open, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = StromLogik;
