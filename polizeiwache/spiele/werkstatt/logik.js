/* Regeln vom Wiedergutmachen FAHRRÄDER REPARIEREN (#214) ohne Grafik, geprüft mit node pruefen.js.
   3 Fahrräder { c, f, bad: [Schäden] } mit verschiedenen Besonderheiten; zusammen kommt jeder Schaden genau einmal vor (1, 1, 2). */
const WerkLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), HINT_AT = 2, BAD = ['schmutz', 'platt', 'kette', 'klingel'], TOOL = { schwamm: 'schmutz', pumpe: 'platt', kette: 'kette', klingel: 'klingel' }, PUMP = 4, TURNS = 2;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function bikes() { const c = mix([0, 1, 2, 3]), f = mix([0, 1, 2, 3]), b = mix(BAD.slice()); return [[b[0]], [b[1]], [b[2], b[3]]].map((q, i) => ({ c: c[i], f: f[i], bad: q })); }
  const helps = (b, tool) => b.bad.includes(TOOL[tool]);
  function fix(b, what) { const i = b.bad.indexOf(what); if (i < 0) return false; b.bad.splice(i, 1); return true; }
  return { HINT_AT, BAD, TOOL, PUMP, TURNS, mix, bikes, helps, fix };
})();
if (typeof module !== 'undefined') module.exports = WerkLogik;
