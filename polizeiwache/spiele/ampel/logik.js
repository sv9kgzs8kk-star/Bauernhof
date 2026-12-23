/* AMPEL KAPUTT: Regeln ohne Grafik (prüfen mit node pruefen.js).
   Straßen: 0 links, 1 rechts, 2 unten. Stand { r: Runde 0–2, q: wartende Autos je Straße, go: Straße, die gerade fährt (-1 = keine), ev: null | 'blau' | 'zebra', at: Straße mit Blaulicht, hold: alle halten, f: Fehler } */
const AmpelLogik = (() => {
  const ROUNDS = 3, HINT_AT = 2, rnd = n => Math.floor(Math.random() * n);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Runde 0: 3, 2, 1 Autos. Runde 1: eine Straße ist leer, dort kommt das Blaulicht. Runde 2: wieder 3, 2, 1, dazu Fußgänger
  function round(r) { return { r, q: mix(r === 1 ? [3, 2, 0] : [3, 2, 1]), go: -1, ev: null, at: -1, hold: false, seen: false, f: 0 }; }
  const best = s => { const m = Math.max(...s.q); return m ? [0, 1, 2].filter(i => s.q[i] === m) : []; };
  // Was jetzt richtig ist: 'halt', eine Liste von Straßen oder [] (nichts zu tun)
  const want = s => s.ev === 'zebra' ? 'halt' : s.ev === 'blau' ? [s.at] : s.go >= 0 ? [s.go] : best(s);
  // Kelle zeigt auf Straße d (0–2) oder nach oben (3 = alle halten)
  function point(s, d) {
    if (d === 3) { if (s.ev === 'blau') { s.f++; return 'blau'; } if (s.go >= 0 && s.ev !== 'zebra') return 'laeuft'; s.go = -1; s.hold = true; s.f = 0; return s.ev === 'zebra' ? 'halt' : 'alle'; }
    if (s.ev === 'zebra') { if (s.hold) return 'warten'; s.f++; return 'zebra'; }
    if (s.ev === 'blau') { if (d !== s.at) { s.f++; return 'blau'; } s.go = d; s.hold = false; s.f = 0; return 'ok'; }
    if (s.go >= 0) return d === s.go ? 'ok' : 'laeuft';
    if (!s.q[d]) return 'leer';
    if (!best(s).includes(d)) { s.f++; return 'weniger'; }
    s.go = d; s.hold = false; s.f = 0; return 'ok';
  }
  // Ein Auto der Straße, die dran ist, fährt über die Haltelinie. Danach kommt in Runde 1 und 2 das Ereignis (einmal)
  function pass(s) { if (s.go < 0 || !s.q[s.go]) return false; s.q[s.go]--; if (!s.seen && s.r > 0) { s.seen = true; if (s.r === 1) { s.ev = 'blau'; s.at = s.q.map((n, i) => i).filter(i => i !== s.go && !s.q[i])[0]; } else s.ev = 'zebra'; } return true; }
  function empty(s) { if (s.go >= 0 && !s.q[s.go] && s.ev !== 'blau') s.go = -1; }        // Straße leer: Kelle runter
  function evDone(s) { s.ev = null; s.at = -1; s.go = -1; s.hold = false; s.f = 0; }     // Blaulicht durch bzw. Fußgänger drüben
  const done = s => !s.ev && s.go < 0 && s.q.every(n => !n);
  return { ROUNDS, HINT_AT, mix, round, best, want, point, pass, empty, evDone, done };
})();
if (typeof module !== 'undefined') module.exports = AmpelLogik;
