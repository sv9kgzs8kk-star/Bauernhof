/* Regeln für die ROLLTORE der Hauptwache (ohne Grafik; prüfen mit: node pruefen.js)
   Teil 1: fünf gleiche Tore einhängen. Teil 2: am Schaltkasten sind die Kabel vertauscht: Knopf drücken, schauen, welches Tor aufgeht, Stecker umstecken (tauschen), bis jeder Knopf das Tor
   seines Fahrzeugs öffnet. Runde 1 mit 2 Kabeln, Runde 2 mit 3. Fahrzeug i steht hinter Tor i (wie HQ_PLAN.gates). Teil 3: Alarmknopf. */
const TorLogik = (() => {
  const CARS = ['pol', 'lf', 'dlk', 'rw', 'rtw'], N = 5, HINT_AT = 3;
  const SETS = [                                                                   // order = Knöpfe von links, rounds = Fahrzeuge je Runde, wire[b] = Tor, an dem Knopf b am Anfang hängt
    { order: [2, 0, 4, 1, 3], rounds: [[0, 2], [1, 3, 4]], wire: [2, 4, 0, 1, 3] },
    { order: [3, 4, 0, 2, 1], rounds: [[1, 4], [0, 2, 3]], wire: [3, 4, 0, 2, 1] },
    { order: [1, 4, 2, 3, 0], rounds: [[0, 3], [1, 2, 4]], wire: [3, 2, 4, 0, 1] }
  ];
  const all = a => a.reduce((m, i) => m | 1 << i, 0);
  const start = l => { l = ((l | 0) % SETS.length + SETS.length) % SETS.length; return { l, h: 0, w: SETS[l].wire.slice(), ok: 0, a: 0, f: 0 }; };   // h = Tore hängen, w = Kabel, ok = Knopf stimmt (geprüft), a = Alarm gedrückt, f = Fehler
  const set = s => SETS[s.l], is = (m, i) => !!(m >> i & 1);
  const round = s => { const k = set(s).rounds.findIndex(r => (s.ok & all(r)) !== all(r)); return k < 0 ? 2 : k; }, active = s => round(s) < 2 ? set(s).rounds[round(s)] : [];
  const part = s => s.h !== 31 ? 'tore' : round(s) < 2 ? 'kabel' : s.a ? 'done' : 'alarm';
  function hang(s, g) { if (part(s) !== 'tore' || is(s.h, g)) return false; s.h |= 1 << g; return true; }
  function press(s, b) { if (part(s) !== 'kabel' || !(active(s).includes(b) || is(s.ok, b))) return ''; if (s.w[b] === b) { const neu = !is(s.ok, b); s.ok |= 1 << b; if (neu) s.f = 0; return neu ? 'neu' : 'ok'; } s.f++; return 'falsch'; }
  // Stecker von Knopf b an Tor g: der Stecker, der dort steckt, kommt an die alte Stelle (nie eine Sackgasse)
  function plug(s, b, g) { if (part(s) !== 'kabel' || !active(s).includes(b) || is(s.ok, b)) return ''; if (s.w[b] === g) return 'gleich'; const c = s.w.indexOf(g); if (is(s.ok, c)) return 'fest'; if (!active(s).includes(c)) return 'zu'; s.w[c] = s.w[b]; s.w[b] = g; return 'ok'; }
  function alarm(s) { if (part(s) !== 'alarm') return false; s.a = 1; return true; }
  const hint = s => s.f >= HINT_AT, pack = s => ({ l: s.l, h: s.h, w: s.w.slice(), ok: s.ok, a: s.a, f: s.f });
  function restore(z) {
    const s = start(z && z.l); if (!z) return s; s.h = (z.h | 0) & 31; if (s.h !== 31) return s; s.f = Math.max(0, z.f | 0);
    if (Array.isArray(z.w) && set(s).rounds.every(r => JSON.stringify(r.map(b => z.w[b]).sort()) === JSON.stringify(r.slice().sort()))) s.w = z.w.slice(0, 5);
    s.ok = s.w.reduce((m, g, b) => g === b && is(z.ok | 0, b) ? m | 1 << b : m, 0); s.a = round(s) === 2 && z.a ? 1 : 0; return s;
  }
  return { CARS, N, HINT_AT, SETS, start, set, is, round, active, part, hang, press, plug, alarm, hint, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = TorLogik;
