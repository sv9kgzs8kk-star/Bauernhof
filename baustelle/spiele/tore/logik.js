/* Regeln für die ROLLTORE der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Fünf Fahrzeuge kommen nacheinander: Höhe messen (Kästchen), Rolltor mit gleich vielen Lamellen (Punkten) über die Einfahrt hängen, Wagen fährt rückwärts hinein, Tor mit der Kette zuziehen. */
const TorLogik = (() => {
  const CARS = [{ k: 'pol', h: 2 }, { k: 'lf', h: 5 }, { k: 'dlk', h: 6 }, { k: 'rw', h: 4 }, { k: 'rtw', h: 3 }];   // Reihenfolge = Einfahrten von links, wie HQ_PLAN.gates
  const N = CARS.length, HINT_AT = 2, PULL = 2;                                     // ein Zug an der Kette = 2 Lamellen
  const ORDERS = [[4, 1, 0, 2, 3], [3, 0, 2, 4, 1], [0, 3, 1, 4, 2], [4, 2, 3, 0, 1]];
  const start = l => ({ l: ((l | 0) % ORDERS.length + ORDERS.length) % ORDERS.length, i: 0, m: 0, d: 0, p: 0, f: 0 });   // i = fertige Tore, m = gemessen, d = Wagen steht drin, p = Lamellen unten
  const car = s => s.i < N ? ORDERS[s.l][s.i] : -1, need = s => CARS[car(s)].h, done = (s, c) => ORDERS[s.l].indexOf(c) < s.i;
  const free = s => CARS.map((c, i) => i).filter(i => !done(s, i) && !(s.d && i === car(s))).map(i => CARS[i].h).sort((a, b) => a - b);   // Rollen, die noch im Lager stehen
  const part = s => s.i >= N ? 'done' : !s.m ? 'messen' : !s.d ? 'rolle' : 'kette';
  function measure(s) { if (part(s) !== 'messen') return false; s.m = 1; return true; }
  function hang(s, n) { const p = part(s); if (p === 'messen') return 'messen'; if (p !== 'rolle' || !free(s).includes(n)) return ''; const h = need(s); if (n === h) { s.d = 1; s.p = 0; s.f = 0; return 'ok'; } s.f++; return n < h ? 'niedrig' : 'hoch'; }
  function pull(s) { if (part(s) !== 'kette') return ''; const h = need(s); s.p = Math.min(h, s.p + PULL); if (s.p < h) return 'zu'; s.i++; s.m = s.d = s.p = s.f = 0; return 'fertig'; }
  const hint = s => s.f >= HINT_AT, pack = s => ({ l: s.l, i: s.i, m: s.m, d: s.d, p: s.p, f: s.f });
  function restore(z) { const s = start(z && z.l); if (!z) return s; const c = (v, n) => Math.max(0, Math.min(n, v | 0)); s.i = c(z.i, N); if (s.i < N) { s.m = c(z.m, 1); s.d = s.m && c(z.d, 1); s.p = s.d ? Math.min(c(z.p, 9), need(s) - 1) : 0; s.f = Math.max(0, z.f | 0); } return s; }
  return { CARS, N, HINT_AT, PULL, ORDERS, start, car, need, done, free, part, measure, hang, pull, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = TorLogik;
