/* Regeln des gemeinsamen Einsatzes HOCHWASSER (ohne Grafik). Prüfen mit: node pruefen.js */
const WasserLogik = (() => {
  const HINT_AT = 2, ORDER = ['heli', 'rw'], CAP = 2, ALLE = ['oma', 'bauer', 'kind', 'hund', 'katze', 'ziege', 'huhn'];
  const ZANK = { 'hund-katze': 1, 'huhn-katze': 1, 'huhn-hund': 1, 'bauer-ziege': 1, 'oma-ziege': 1, 'hund-kind': 1 };   // diese beiden dürfen nicht zusammen in den Korb
  const rint = n => Math.floor(Math.random() * n), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const key = (a, b) => [a, b].sort().join('-'), zank = (a, b) => !!ZANK[key(a, b)];
  function pairs(l) { if (!l.length) return []; const [a, ...r] = l; for (const b of r) if (!zank(a, b)) { const p = pairs(r.filter(q => q !== b)); if (p) return [[a, b], ...p]; } return null; }   // geht es genau zu zweit auf?
  // Damm: W Einheiten breit, ROWS Reihen, Säcke 1 bis 3 lang. Fugen dürfen nie übereinander liegen. Eine Reihe = Liste [Anfang, Länge]
  const W = 7, ROWS = 4, BASE = [[2, 3, 2], [3, 2, 2], [2, 2, 3], [3, 1, 3], [1, 3, 3], [3, 3, 1]], lay = q => { let c = 0; return q.map(n => { const b = [c, n]; c += n; return b; }); };
  function start() { const l = mix(ALLE.slice()).slice(0, 6); return pairs(l) ? { ph: 0, f: 0, oben: l, korb: [], unten: [], fluege: 0, rows: [lay(BASE[rint(BASE.length)]), [], [], []] } : start(); }
  const turn = (s, k) => { if (ORDER[s.ph] === k) { s.f = 0; return true; } s.f++; return false; };
  function pick(s, w) { if (!s.oben.includes(w)) return { k: '' }; if (s.korb.length >= CAP) return { k: 'voll' }; const b = s.korb.find(q => zank(q, w)); if (b) { s.f++; return { k: 'zank', b, key: key(b, w) }; } s.oben.splice(s.oben.indexOf(w), 1); s.korb.push(w); s.f = 0; return { k: 'ok' }; }
  function land(s) { const k = s.korb; if (!k.length) return []; s.korb = []; s.unten.push(...k); s.fluege++; s.f = 0; return k; }
  const saved = s => !s.oben.length && !s.korb.length;
  function hintPick(s) { if (!s.korb.length) { const p = pairs(s.oben); return p && p.length ? p[0][0] : s.oben[0] || null; } if (s.korb.length >= CAP) return null; const c = s.oben.filter(w => !zank(w, s.korb[0])); return c.find(w => pairs(s.oben.filter(q => q !== w))) || c[0] || null; }   // null = zur Wiese fliegen
  const sum = r => r.reduce((a, b) => a + b[1], 0), row = s => s.rows.findIndex(r => sum(r) < W), done = s => row(s) < 0, seams = r => { const q = new Set(); for (const [c, n] of r) { q.add(c); q.add(c + n); } q.delete(0); q.delete(W); return q; };
  const free = (r, c, n) => c >= 0 && c + n <= W && r.every(b => c + n <= b[0] || c >= b[0] + b[1]);
  function solve(rows, i = rows.findIndex(r => sum(r) < W)) {            // nächster Sack [Anfang, Länge] einer Lösung, true = schon fertig, null = geht nicht mehr
    if (i < 0) return true; const r = rows[i], q = seams(rows[i - 1]); let c = 0; while (!free(r, c, 1)) c++;
    for (const n of [3, 2, 1]) if (free(r, c, n) && !q.has(c) && !q.has(c + n)) { const z = rows.slice(); z[i] = r.concat([[c, n]]); if (solve(z)) return [c, n]; } return null; }
  function put(s, c, n) {
    const i = row(s); if (i < 0) return { k: '' }; const r = s.rows[i]; if (!free(r, c, n)) return { k: 'belegt' }; const q = seams(s.rows[i - 1]), x = [c, c + n].find(v => q.has(v)); if (x !== undefined) { s.f++; return { k: 'fuge', x, i }; }
    const z = s.rows.slice(); z[i] = r.concat([[c, n]]); if (!solve(z)) { s.f++; return { k: 'rest', i }; } r.push([c, n]); s.f = 0; return { k: done(s) ? 'fertig' : sum(r) === W ? 'reihe' : 'ok', i }; }
  const hintBag = s => { const q = solve(s.rows); return Array.isArray(q) ? q : null; };
  return { HINT_AT, ORDER, CAP, ALLE, ZANK, W, ROWS, BASE, key, zank, pairs, lay, start, turn, pick, land, saved, hintPick, row, done, sum, seams, free, solve, put, hintBag };
})();
if (typeof module !== 'undefined') module.exports = WasserLogik;
