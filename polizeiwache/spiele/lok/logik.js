/* Regeln vom Schwertransport LOKOMOTIVE ohne Grafik, geprüft mit node pruefen.js. Maße in Kästchen: Die Lok auf dem Lkw ist HOCH = 5 hoch und BREIT = 4 breit, die Messlatte auf dem Polizeiauto auch.
   1. arches: 2 Runden mit je 3 Brücken, genau eine ist hoch und breit genug. 2. wires: 4 Sachen über der Straße, 2 oder 3 hängen zu tief. 3. Rampe aus 3 Keilen (3, 2, 1 hoch), dann die Lok mit der Seilwinde herunterlassen. */
const LokLogik = (() => {
  const HOCH = 5, BREIT = 4, HINT_AT = 2, rnd = n => Math.floor(Math.random() * n), WIRE = ['kabel', 'ampel', 'wimpel', 'schild'];
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function setup() {
    const arches = [mix([{ h: 3, w: 5 }, { h: 4, w: 5 }, { h: 6, w: 5 }]), mix([{ h: 4, w: 5 }, { h: 6, w: 3 }, { h: 6, w: 5 }])], n = 2 + rnd(2), low = mix([0, 1, 2, 3]).slice(0, n);
    return { r: 0, arches, seen: [[], []], wires: mix(WIRE.slice()).map((k, i) => ({ k, low: low.includes(i), up: 0 })), ramp: mix([1, 2, 3]), put: [0, 0, 0], f: 0, roll: 0, fast: 0 };
  }
  const why = a => a.h < HOCH ? 'niedrig' : a.w < BREIT ? 'schmal' : 'passt';
  function test(s, i) { const w = why(s.arches[s.r][i]); if (w === 'passt') s.r++; else if (!s.seen[s.r].includes(i)) s.seen[s.r].push(i); return w; }
  const stop = s => s.wires.findIndex(w => w.low && w.up < 1);            // das nächste, das zu tief hängt; -1 = freie Fahrt
  function lift(s, i, u) { const w = s.wires[i]; if (!w.low || w.up === 1) return false; w.up = Math.max(0, Math.min(1, u)); if (w.up > .92) { w.up = 1; return true; } return false; }
  function wedge(s, i, k) { if (s.put[i]) return 'schon'; if (3 - i !== k) { s.f++; return k > 3 - i ? 'hoch' : 'flach'; } s.put[i] = k; s.f = 0; return s.put.every(Boolean) ? 'fertig' : 'gut'; }   // Platz 0 am Lkw = 3 hoch
  // Seilwinde: Hebel v 0..1, ab .75 zu schnell: die Bremse zieht an (fast = Sekunden Pause)
  function winch(s, v, dt) { if (s.fast > 0) { s.fast = Math.max(0, s.fast - dt); return 'bremse'; } if (v > .75) { s.fast = 1.4; return 'schnell'; } if (v < .12) return 'steht'; s.roll = Math.min(1, s.roll + v * dt * .3); return s.roll === 1 ? 'fertig' : 'rollt'; }
  return { HOCH, BREIT, HINT_AT, WIRE, mix, setup, why, test, stop, lift, wedge, winch };
})();
if (typeof module !== 'undefined') module.exports = LokLogik;
