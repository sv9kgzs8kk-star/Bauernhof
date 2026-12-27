/* Regeln vom Einsatz FAHRRADPRÜFUNG ohne Grafik, geprüft mit node pruefen.js.
   Übungsplatz: Tore { x, y, a } (a 0 = Hütchen links und rechts, man fährt senkrecht durch; 1 = Hütchen oben und unten, man fährt waagerecht durch) in fester Reihenfolge, Pfützen { x, y }.
   Der gemalte Weg ist eine Liste von Punkten. ride() fährt ihn ab und nennt den ersten Fehler: 'huetchen' (umgefahren), 'pfuetze', 'reihe' (falsches Tor zuerst), 'fehlt' (am Ziel, aber ein Tor ausgelassen).
   Straße: 3 Stücke mit Ampel, Zebrastreifen und Stoppschild, jedes endet mit einer Abzweigung (-1 links, 1 rechts). */
const PruefLogik = (() => {
  const HINT_AT = 2, GAP = 17, TOUCH = 7, WET = 14, START = [20, 96], GOAL = [244, 96], REACH = 18, BOX = [38, 38, 226, 154], NUM = [3, 4, 5], PUD = [0, 1, 2], KIDS = 3;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), D = Math.hypot;
  const cones = t => t.a ? [[t.x, t.y - GAP], [t.x, t.y + GAP]] : [[t.x - GAP, t.y], [t.x + GAP, t.y]];
  // Fährt man zwischen p und q durch die Mitte des Tors?
  const through = (t, p, q) => { const u = t.a ? 0 : 1, v = 1 - u, c = [t.x, t.y], A = p[u] - c[u], B = q[u] - c[u]; if (A === B || A * B > 0 || B === 0) return false; const k = A / (A - B), s = p[v] + (q[v] - p[v]) * k; return Math.abs(s - c[v]) < GAP; };
  const fine = z => { const o = [z[0]]; for (let i = 1; i < z.length; i++) { const [a, b] = z[i - 1], [c, d] = z[i], n = Math.max(1, Math.ceil(D(c - a, d - b) / 2)); for (let k = 1; k <= n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]); } return o; };
  // pts muss fein sein (fine). Ergebnis { n: Tore geschafft, err, at: Stelle in pts, i: Hütchen/Pfütze/Tor, keep: bis hierhin war alles richtig, home: am Ziel }
  function ride(m, pts) {
    let n = 0, keep = 0; const all = m.gates.flatMap((t, g) => cones(t).map((c, k) => [c[0], c[1], g * 2 + k]));
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], c = all.find(z => D(z[0] - q[0], z[1] - q[1]) < TOUCH); if (c) return { n, err: 'huetchen', at: i, i: c[2], keep, home: false };
      const w = m.pud.findIndex(z => D(z.x - q[0], z.y - q[1]) < WET); if (w >= 0) return { n, err: 'pfuetze', at: i, i: w, keep, home: false };
      const g = m.gates.findIndex(t => through(t, p, q)); if (g === n) { n++; keep = i; } else if (g > n) return { n, err: 'reihe', at: i, i: g, keep, home: false };
    }
    const e = pts[pts.length - 1], home = D(e[0] - GOAL[0], e[1] - GOAL[1]) < REACH; if (home && n < m.gates.length) return { n, err: 'fehlt', at: pts.length - 1, i: n, keep, home }; return { n, err: null, at: pts.length - 1, i: -1, keep, home };
  }
  // Kürzester Weg gerade durch alle Tore; bei Umwegen über freie Punkte
  function hint(m) {
    const E = 13; let best = null; const go = (k, z, l) => { if (best && l >= best.l) return; const a = z[z.length - 1]; if (k === m.gates.length) { l += D(GOAL[0] - a[0], GOAL[1] - a[1]); if (best && l >= best.l) return; const p = fine(z.concat([GOAL])), r = ride(m, p); if (!r.err && r.home) best = { l, p }; return; }
      const t = m.gates[k]; for (const s of [1, -1]) { const d = t.a ? [E * s, 0] : [0, E * s], b = [t.x - d[0], t.y - d[1]]; go(k + 1, z.concat([b, [t.x + d[0], t.y + d[1]]]), l + D(b[0] - a[0], b[1] - a[1]) + 2 * E); } };
    go(0, [START], 0); return best && best.p;
  }
  function make(r) {
    for (;;) {
      const gates = [], pud = []; let tries = 0; while (gates.length < NUM[r] && tries++ < 200) { const t = { x: rnd(BOX[0] + 18, BOX[2] - 18), y: rnd(BOX[1] + 18, BOX[3] - 18), a: rnd(0, 1) }; if (gates.every(g => D(g.x - t.x, g.y - t.y) > 47)) gates.push(t); } if (gates.length < NUM[r]) continue;
      while (pud.length < PUD[r] && tries++ < 400) { const t = { x: rnd(BOX[0] + 14, BOX[2] - 14), y: rnd(BOX[1] + 10, BOX[3] - 10) }; if (gates.every(g => D(g.x - t.x, g.y - t.y) > 34) && pud.every(g => D(g.x - t.x, g.y - t.y) > 40)) pud.push(t); } if (pud.length < PUD[r]) continue;
      if (new Set(gates.map(g => g.a)).size < 2) continue; const m = { gates, pud }, h = hint(m); if (!h) continue; const l = (h.length - 1) * 2; if (l > [380, 460, 560][r]) continue; m.way = h; return m;
    }
  }
  const street = () => { const k = mix(['ampel', 'zebra', 'stopp']), t = mix([-1, 1, Math.random() < .5 ? -1 : 1]); return k.map((q, i) => ({ k: q, turn: t[i] })); };
  const heads = () => mix([0, 1, 2]);
  return { HINT_AT, GAP, TOUCH, WET, START, GOAL, REACH, BOX, NUM, KIDS, mix, cones, through, fine, ride, hint, make, street, heads };
})();
if (typeof module !== 'undefined') module.exports = PruefLogik;
