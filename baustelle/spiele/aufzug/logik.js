/* Regeln für den AUFZUG der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Die Kabine hängt an einem Seil über dem Rad, auf der anderen Seite das Gegengewicht. Die Kabine wird dreimal schwerer (Rahmen, Boden, Wände);
   jedes Mal müssen so viele Gewichte ins Gegengewicht, dass beide Seiten gleich viele Punkte haben. Danach 3 Probefahrten. */
const AufzugLogik = (() => {
  const RACK = [1, 1, 2, 2, 3, 4], CAP = 10, HINT_AT = 2;                          // Gewichte im Lager (Punkte), so viele Punkte passen ins Gegengewicht
  const SETS = [                                                                  // cab = Rahmen, Boden, Wände (Punkte); rides = [wartet auf Etage, will nach Etage]
    { cab: [3, 2, 4], rides: [[0, 2], [1, 0], [2, 1]] },
    { cab: [2, 3, 4], rides: [[0, 1], [2, 0], [1, 2]] },
    { cab: [4, 2, 3], rides: [[2, 0], [0, 1], [1, 2]] }
  ];
  const start = l => ({ l: ((l | 0) % SETS.length + SETS.length) % SETS.length, r: 0, m: 0, q: 0, b: [], p: 0, f: 0 });   // r = Seil hängt, m = angebaute Teile, q = so oft im Gleichgewicht, b = Gewichte im Gegengewicht (Nummern, von unten), p = Fahrgäste
  const set = s => SETS[s.l], sum = a => a.reduce((x, y) => x + y, 0);
  const cabin = s => sum(set(s).cab.slice(0, 1 + s.m)), counter = s => sum(s.b.map(i => RACK[i])), diff = s => cabin(s) - counter(s);   // diff > 0: Kabine schwerer
  const part = s => !s.r ? 'seil' : s.q < 3 ? (s.m < s.q ? 'teil' : 'waage') : s.p < 3 ? 'fahrt' : 'done';
  function put(s, i) { if (part(s) !== 'waage' || s.b.includes(i)) return ''; if (counter(s) + RACK[i] > CAP) return 'voll'; s.b.push(i); const d = diff(s); if (d < 0) s.f++; return d > 0 ? 'leicht' : d < 0 ? 'schwer' : 'gleich'; }
  function take(s, i) { const k = s.b.indexOf(i); if (part(s) !== 'waage' || k < 0) return ''; s.b.splice(k, 1); return 'raus'; }
  function level(s) { if (part(s) !== 'waage' || diff(s)) return false; s.q++; s.f = 0; return true; }
  function mount(s, n) { if (part(s) !== 'teil') return ''; if (n !== s.m) return 'falsch'; s.m++; return 'ok'; }
  // Hilfe: welches Gewicht als Nächstes hinein (add) oder heraus?
  function help(s) {
    const d = diff(s); if (!d) return null; const free = RACK.map((w, i) => i).filter(i => !s.b.includes(i));
    if (d > 0) { const ok = free.filter(i => RACK[i] <= d).sort((a, b) => RACK[b] - RACK[a]); if (ok.length) return { i: ok[0], add: true }; }
    const inside = s.b.slice().sort((a, b) => RACK[b] - RACK[a]), fit = inside.filter(i => RACK[i] <= -d); return { i: fit.length ? fit[0] : inside[inside.length - 1], add: false };
  }
  function arrive(s, f, inside) { const [a, b] = set(s).rides[s.p] || []; if (!inside) return f === a ? 'ein' : 'leer'; if (f === b) { s.p++; s.f = 0; return 'aus'; } s.f++; return 'falsch'; }
  const hint = s => s.f >= HINT_AT;
  const pack = s => ({ l: s.l, r: s.r, m: s.m, q: s.q, b: s.b.slice(), p: s.p, f: s.f });
  function restore(z) {
    const s = start(z && z.l); if (!z || !z.r) return s; s.r = 1; s.q = Math.max(0, Math.min(3, z.q | 0)); s.m = Math.max(0, Math.min(2, z.m | 0)); if (s.m > s.q || s.m < s.q - 1) s.m = Math.min(2, Math.max(0, s.q - 1));
    if (s.q === 3) s.m = 2; for (const i of Array.isArray(z.b) ? z.b : []) if (Number.isInteger(i) && i >= 0 && i < RACK.length && !s.b.includes(i) && counter(s) + RACK[i] <= CAP) s.b.push(i);
    s.p = s.q === 3 ? Math.max(0, Math.min(3, z.p | 0)) : 0; s.f = Math.max(0, z.f | 0); return s;
  }
  return { RACK, CAP, HINT_AT, SETS, start, set, cabin, counter, diff, part, put, take, level, mount, help, arrive, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = AufzugLogik;
