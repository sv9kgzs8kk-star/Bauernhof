/* Regeln vom Einsatz FAHRRADDIEB (#214) ohne Grafik, geprüft mit node pruefen.js.
   1. Foto: 4 Fahrräder { c Farbe, f Besonderheit }, eins fehlt am Ständer. Die anderen haben je etwas mit ihm gemeinsam, damit man genau hinschauen muss.
   2. Straßen: ein Rundweg mit Seitenstraßen: 'auf' führt hinaus, 'zu' ist eine Sackgasse, 'polizei' versperrt das Polizeiauto. Genau so viele Sperren wie offene Straßen; jede Sperre in eine Seitenstraße (b[i] = Straße oder -1). */
const RadLogik = (() => {
  const rnd = n => Math.floor(Math.random() * n), HINT_AT = 2, FAR = 900;
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function bikes() {
    const c = mix([0, 1, 2]), f = mix([0, 1, 2, 3]), all = [{ c: c[0], f: f[0] }, { c: c[0], f: f[1] }, { c: c[1], f: f[0] }, { c: c[2], f: f[rnd(2) + 1] }];   // all[0] fehlt
    const rack = mix([1, 2, 3]); rack.splice(rnd(4), 0, -1); let photo; do photo = mix([0, 1, 2, 3]); while (photo.some((q, i) => q === rack[i]) || photo.indexOf(0) === rack.indexOf(-1));   // auf dem Foto steht nichts an derselben Stelle
    return { all, rack, photo, f: 0 };
  }
  // Koordinaten in der Szene 264 × 204; die erste Stelle jeder Seitenstraße liegt auf dem Rundweg
  const MAPS = [
    { ring: [72, 68, 196, 136], n: 2, spurs: [{ k: 'polizei', p: [[72, 102], [-FAR, 102]] }, { k: 'auf', p: [[134, 68], [134, -FAR]] }, { k: 'zu', p: [[196, 102], [232, 102]] }, { k: 'zu', p: [[102, 136], [102, 172]] }, { k: 'auf', p: [[166, 136], [166, FAR]] }] },
    { ring: [82, 70, 190, 134], n: 3, spurs: [{ k: 'polizei', p: [[82, 102], [-FAR, 102]] }, { k: 'zu', p: [[108, 70], [108, 40], [66, 40]] }, { k: 'auf', p: [[160, 70], [160, 36], [FAR, 36]] }, { k: 'zu', p: [[190, 102], [230, 102], [230, 74]] }, { k: 'auf', p: [[172, 134], [172, 166], [FAR, 166]] }, { k: 'zu', p: [[138, 134], [138, 172]] }, { k: 'auf', p: [[104, 134], [104, FAR]] }] },
  ];
  function map(m, flip) {
    const M = MAPS[m], X = x => flip ? 264 - x : x, [a, b, c, d] = M.ring;
    return { m, ring: [Math.min(X(a), X(c)), b, Math.max(X(a), X(c)), d], spurs: M.spurs.map(s => ({ k: s.k, p: s.p.map(([x, y]) => [X(x), y]) })), n: M.n, b: Array(M.n).fill(-1), f: 0 };
  }
  // Stelle auf der Seitenstraße, d Pixel vom Rundweg; dir = Richtung der Straße dort
  function at(sp, d) { const p = sp.p; for (let i = 0; i < p.length - 1; i++) { const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy); if (d <= l || i === p.length - 2) return { x: p[i][0] + dx / l * Math.min(d, l), y: p[i][1] + dy / l * Math.min(d, l), a: Math.atan2(dy, dx) }; d -= l; } }
  const len = sp => sp.p.reduce((n, q, i) => i ? n + Math.hypot(q[0] - sp.p[i - 1][0], q[1] - sp.p[i - 1][1]) : 0, 0);
  function put(s, i, k) { if (k >= 0 && (s.spurs[k].k === 'polizei' || s.b.some((q, j) => q === k && j !== i))) return false; s.b[i] = k; return true; }
  const holes = s => s.spurs.map((q, i) => i).filter(i => s.spurs[i].k === 'auf' && !s.b.includes(i));
  const full = s => s.b.every(k => k >= 0);
  // Alle Sperren stehen: true = eingekreist; sonst kommen die Sperren aus den Sackgassen zurück
  function check(s) { if (!full(s)) return null; if (!holes(s).length) return true; s.f++; return false; }
  function back(s) { s.b = s.b.map(k => k >= 0 && s.spurs[k].k === 'zu' ? -1 : k); }
  return { HINT_AT, MAPS, mix, bikes, map, at, len, put, holes, full, check, back };
})();
if (typeof module !== 'undefined') module.exports = RadLogik;
