/* Regeln vom Schwertransport WINDRADFLÜGEL ohne Grafik, geprüft mit node pruefen.js. Szene 264 × 204, Straße von links nach rechts, dann nach oben (Kurve 2 ist gespiegelt, das macht nur die Grafik).
   Lkw = Zugmaschine (f vorne, a Achse) und Anhänger (r Hinterachse), wie echt: Hinten fährt er enger als vorne, also außen um die Kurve fahren. Die Laterne an der Innenseite darf er nicht berühren (dann rollt er von selbst zurück).
   Nach HELP Fehlern lenkt der Kollege hinten mit (Hinterachse folgt genau der Spur), also nie eine Sackgasse. */
const FluegelLogik = (() => {
  const Y0 = 108, Y1 = 160, X0 = 164, X1 = 216, M = 10, LA = 15, LR = 62, LAMP = [156, 100], HIT = 10, HELP = 3, START = 62, HINT_AT = 2;
  // Was im Weg steht: Art und Ziel; Kurve 1: Auto, Schild, Absperrung; Kurve 2: 2 Autos, Schild, Absperrung
  const ITEMS = [[{ k: 'auto', c: 0, x: 96, y: 146 }, { k: 'schild', x: 178, y: 126 }, { k: 'sperre', x: 0, y: 0 }], [{ k: 'auto', c: 1, x: 118, y: 124 }, { k: 'auto', c: 2, x: 60, y: 148 }, { k: 'schild', x: 190, y: 70 }, { k: 'sperre', x: 0, y: 0 }]];
  const GOAL = { auto: 'park', schild: 'kiste', sperre: 'seite' };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const ok = (x, y, help) => (!help || x < 145 || y > Y1 - 26 || x >= X0 + 24) && (y >= Y0 + M && y <= Y1 - M && x <= X1 - M || x >= X0 + M && x <= X1 - M && y <= Y1 - M);
  function truck() { return { f: [START, 134], a: [START - LA, 134], r: [START - LA - LR, 134], h: 0, hist: [], bad: 0, help: false }; }
  // Abstand der Laterne zum Anhänger (Strecke a–r)
  function gap(t) { const [ax, ay] = t.a, dx = t.r[0] - ax, dy = t.r[1] - ay, q = Math.max(0, Math.min(1, ((LAMP[0] - ax) * dx + (LAMP[1] - ay) * dy) / (dx * dx + dy * dy))); return dist(LAMP, [ax + dx * q, ay + dy * q]); }
  const pull = (p, to, l) => { const d = dist(p, to) || 1; return [to[0] + (p[0] - to[0]) * l / d, to[1] + (p[1] - to[1]) * l / d]; };
  // Ein kleiner Schritt (höchstens 1 Pixel) Richtung Finger z; false = steht (am Rand, Finger dahinter), 'bumm' = Laterne berührt
  function step(t, z, s = 1, free = false) {
    if (t.help && t.f[0] < X0 + 24) z = [t.f[1] < 140 ? t.f[0] + 12 : Math.max(z[0], t.f[0] + 12), Math.max(z[1], 146)];   // der Kollege hält ihn außen
    let dx = z[0] - t.f[0], dy = z[1] - t.f[1]; const d = Math.hypot(dx, dy); if (d < 3) return false;
    // Straßenrichtung D: nur Ziele davor zählen; am Rand dreht er zur Straßenrichtung hin und klemmt deshalb nie
    const [x, y] = t.f, D = y < Y0 + M ? -Math.PI / 2 : x >= X0 + M ? -Math.PI / 4 : 0, n0 = q => Math.atan2(Math.sin(q), Math.cos(q)), to = n0(Math.atan2(dy, dx) - D); if (!free && Math.abs(to) > 1.9) return false;
    let n = null; for (let i = 0; i <= 12 && !n; i++) { const q = n0(D + Math.max(-1.1, Math.min(1.1, to)) * (1 - i / 12) - t.h), w = t.h + Math.max(-2.6, Math.min(2.6, q)), c = [x + Math.cos(w) * s, y + Math.sin(w) * s]; if (free || ok(c[0], c[1], t.help)) n = c; } if (!n) return false;
    t.hist.push([t.f, t.a, t.r, t.h]); t.f = n; t.a = pull(t.a, n, LA); if (t.help) { let l = 0, p = t.a, i = t.hist.length - 1; for (; i >= 0 && l < LR; i--) { l += dist(p, t.hist[i][1]); p = t.hist[i][1]; } t.r = l >= LR ? pull(p, t.a, LR) : pull(t.r, t.a, LR); } else t.r = pull(t.r, t.a, LR); t.h = Math.atan2(t.f[1] - t.a[1], t.f[0] - t.a[0]);
    if (!t.help && gap(t) < HIT) { t.bad++; return 'bumm'; } return true;
  }
  // Zurückrollen bis vor die Kurve; true = angekommen. Danach hilft ab HELP Fehlern der Kollege
  function back(t) { const q = t.hist.pop(); if (q) [t.f, t.a, t.r, t.h] = q; if (!t.hist.length || t.f[0] < 100 && t.f[1] > 100) { t.hist.length = 0; if (t.bad >= HELP) t.help = true; return true; } return false; }
  const through = t => t.f[1] < 40;
  return { Y0, Y1, X0, X1, M, LA, LR, LAMP, HIT, HELP, HINT_AT, START, ITEMS, GOAL, dist, ok, truck, gap, step, back, through };
})();
if (typeof module !== 'undefined') module.exports = FluegelLogik;
