/* Regeln für WASSER UND STROM im Krankenhaus (ohne Grafik; prüfen mit: node pruefen.js)
   Teil 'rohre': 3 Runden. Das Wasser kommt links in Reihe src herein und muss rechts in den Reihen goals ankommen. Antippen dreht ein Rohr um eine Vierteldrehung nach rechts.
   Rohr = Maske seiner Öffnungen (1 oben, 2 rechts, 4 unten, 8 links). Hahn auf (test): Das Wasser läuft bis zur ersten undichten Stelle. Dicht und alle Ziele nass = Runde geschafft.
   Teil 'licht': Hauptschalter. Keine Sackgasse: jedes Rohr lässt sich immer weiterdrehen. */
const RohrLogik = (() => {
  const HINT_AT = 2, CH = { '│': 5, '─': 10, '┌': 6, '┐': 12, '┘': 9, '└': 3, '├': 7, '┤': 13, '┬': 14, '┴': 11 }, ROUNDS = 3;
  // map = Lösung ('·' = leer), more = Rohre, die nicht gebraucht werden [Reihe, Spalte, Form], fix = so viele Spalten rechts sind waagrechte Rohre schon festgeschraubt
  const R1 = [
    { src: 2, goals: [0], map: ['··┌─', '┌─┘·', '┘···'] }, { src: 0, goals: [2], map: ['┐···', '└─┐·', '··└─'] }, { src: 1, goals: [1], map: ['·┌┐·', '─┘└─', '····'] }];
  const R2 = [
    { src: 1, goals: [0, 2], fix: 1, map: ['··┌──', '┐┌┤··', '└┘└──'] }, { src: 2, goals: [0, 1], fix: 1, map: ['┌─┬──', '│·└──', '┘····'] }, { src: 0, goals: [1, 2], fix: 1, map: ['─┐···', '·├───', '·└───'] }];
  const R3 = [
    { src: 1, goals: [0, 1, 3], fix: 2, map: ['··┌───', '┐·├───', '└─┤···', '··└───'], more: [[1, 1, '└'], [2, 3, '│'], [3, 1, '┌']] },
    { src: 3, goals: [0, 2, 3], fix: 2, map: ['┌─┐┌──', '│·└┤··', '│··├──', '┘··└──'], more: [[1, 1, '┬'], [2, 1, '│'], [3, 2, '┐']] },
    { src: 0, goals: [1, 2, 3], fix: 2, map: ['┐┌─┐··', '││·├──', '└┘·├──', '···└──'], more: [[1, 2, '┘'], [2, 2, '─'], [3, 1, '├']] }];
  const SETS = [R1, R2, R3], mod = (o, n) => ((o | 0) % n + n) % n, turnMask = m => ((m << 1) | (m >> 3)) & 15, DIR = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];
  const lay = (o, i) => SETS[i][mod(o + i, 3)], dims = (o, i) => { const q = lay(o, i); return { rows: q.map.length, cols: q.map[0].length }; };
  function sol(o, i) { const q = lay(o, i), m = q.map.map(r => [...r].map(c => CH[c] || 0)); return m.flat(); }                          // richtige Lage (nur Rohre, die gebraucht werden)
  function shape(o, i) { const q = lay(o, i), a = sol(o, i), w = q.map[0].length; for (const [r, c, k] of q.more || []) a[r * w + c] = CH[k]; return a; }
  const fixed = (o, i, k) => { const q = lay(o, i), w = q.map[0].length; return sol(o, i)[k] === 10 && k % w >= w - (q.fix || 0); };
  const spin = (m, n) => { while (n-- > 0) m = turnMask(m); return m; };
  function mix(o, i, rnd) { const a = sol(o, i); return shape(o, i).map((m, k) => !m || fixed(o, i, k) ? m : a[k] ? spin(m, m === 5 || m === 10 ? 1 : 1 + Math.floor(rnd() * 3)) : spin(m, Math.floor(rnd() * 4))); }   // am Anfang liegt jedes gebrauchte Rohr falsch
  const start = (o, rnd = Math.random) => ({ o: mod(o, 3), i: 0, g: mix(mod(o, 3), 0, rnd), f: 0, d: 0 });      // i = Runde, g = Lage der Rohre, f = Fehler, d = Licht an
  const part = s => s.i < ROUNDS ? 'rohre' : s.d ? 'done' : 'licht';
  function turn(s, k) { if (part(s) !== 'rohre' || !s.g[k]) return ''; if (fixed(s.o, s.i, k)) return 'fest'; const h = hint(s); s.g[k] = turnMask(s.g[k]); if (h === k && s.g[k] === sol(s.o, s.i)[k]) s.f = HINT_AT - 1; return 'ok'; }
  // Wasserweg: dist je Feld (−1 = trocken), leak = erste undichte Stelle { k, dir, d } (k = −1: gleich am Anfang), wet = nasse Ziele
  function flow(s) {
    const q = lay(s.o, s.i), { rows, cols } = dims(s.o, s.i), dist = new Array(rows * cols).fill(-1), k0 = q.src * cols, wet = []; let leak = null;
    if (!(s.g[k0] & 8)) return { dist, wet, leak: { k: -1, dir: 2, d: 0 } };
    dist[k0] = 0; const Q = [k0];
    for (let n = 0; n < Q.length; n++) {
      const k = Q[n], r = Math.floor(k / cols), c = k % cols;
      for (const [bit, dr, dc, opp] of DIR) {
        if (!(s.g[k] & bit) || (k === k0 && bit === 8)) continue; const R = r + dr, C = c + dc;
        if (bit === 2 && C === cols && q.goals.includes(r)) { wet.push(r); continue; }
        const nk = R * cols + C; if (R < 0 || C < 0 || R >= rows || C >= cols || !(s.g[nk] & opp)) { if (!leak) leak = { k, dir: bit, d: dist[k] }; continue; }
        if (dist[nk] < 0) { dist[nk] = dist[k] + 1; Q.push(nk); }
      }
    }
    return { dist, wet, leak };
  }
  function test(s) { if (part(s) !== 'rohre') return ''; const w = flow(s); if (w.leak) { s.f++; return 'tropft'; } if (w.wet.length < lay(s.o, s.i).goals.length) { s.f++; return 'trocken'; } return 'ok'; }
  function next(s, rnd = Math.random) { if (test(Object.assign({}, s)) !== 'ok') return false; s.i++; s.f = 0; s.g = s.i < ROUNDS ? mix(s.o, s.i, rnd) : []; return true; }
  function light(s) { if (part(s) !== 'licht') return false; s.d = 1; return true; }
  function wrong(s) {                                                                // erstes falsches Rohr vom Hahn aus
    if (part(s) !== 'rohre') return -1; const a = sol(s.o, s.i), w = flow({ o: s.o, i: s.i, g: a }); let best = -1; a.forEach((m, k) => { if (m && s.g[k] !== m && (best < 0 || w.dist[k] < w.dist[best])) best = k; }); return best;
  }
  const hint = s => s.f >= HINT_AT ? wrong(s) : -1, count = s => s.i + s.d, TOTAL = ROUNDS + 1;
  const pack = s => ({ o: s.o, i: s.i, g: s.g.map(m => m.toString(16)).join(''), f: s.f, d: s.d });
  function restore(z, rnd = Math.random) {
    const s = start(z && z.o, rnd); if (!z) return s; s.i = Math.max(0, Math.min(ROUNDS, z.i | 0)); s.f = Math.max(0, z.f | 0); if (s.i === ROUNDS) { s.g = []; s.d = z.d ? 1 : 0; return s; }
    const a = shape(s.o, s.i), g = [...String(z.g || '')].map(c => parseInt(c, 16)); s.g = g.length === a.length && a.every((m, k) => m ? [0, 1, 2, 3].some(n => spin(m, n) === g[k]) && (!fixed(s.o, s.i, k) || g[k] === m) : g[k] === 0) ? g : mix(s.o, s.i, rnd); return s;
  }
  return { ROUNDS, TOTAL, SETS, lay, dims, sol, shape, fixed, start, part, turn, flow, test, next, light, wrong, hint, count, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = RohrLogik;
