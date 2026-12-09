/* =====================================================================
   PLATZ RÄUMEN – Regeln ohne Grafik (Rettungswache Schritt 1, Michael 09.12.)
   Feld wie in der Stadt: oben Straße (Zeile 0), links Straße (Spalte 0), dazwischen Bauzaun (Zeile 1, Spalte 1)
   mit einem Tor in Spalte 1 (2 Felder hoch). Im Hof (ab Zeile 2, Spalte 2) stehen Bagger, Kipper und 4 Hütchen;
   zwei Hütchen stehen im Tor und versperren den Weg.
   Der Tieflader steht links auf der Straße (Fahrerhaus oben, Ladefläche 2 Felder, Rampe darunter = obere Torzeile).
   Bagger: durchs Tor auf die Straße = fährt selbst über die Rampe auf den Tieflader. Kipper: auf die Straße = fährt nach unten weg.
   Zustand: { b: Bagger weg, k: Kipper weg, p: Bitmaske der weggeräumten Hütchen (Bit i = Hütchen i) }
   ===================================================================== */
const RaeumLogik = (() => {
  // Lage aller Dinge für ein Feld mit gc Spalten und gr Zeilen (gc ≥ 8, gr ≥ 8)
  function layout(gc, gr) {
    const d = Math.max(3, Math.min(gr - 5, Math.floor(gr / 2) - 1));    // obere Zeile der Ladefläche
    const cab = d - 1, ramp = d + 2, gate = [d + 2, d + 3];              // Fahrerhaus, Rampe, Tor (2 Zeilen)
    const right = gc - 1, bottom = gr - 1;
    const bag = { r: 2, c: Math.max(4, Math.min(right - 1, Math.floor((gc + 2) / 2))) };           // Bagger oben im Hof
    const kip = { r: bottom, c: Math.max(3, Math.min(right - 2, Math.floor((gc + 2) / 2) - 1)) };   // Kipper unten im Hof
    const cones = [
      { r: gate[0], c: 1 }, { r: gate[1], c: 1 },                        // 0, 1: im Tor
      { r: 2, c: right }, { r: Math.min(bottom - 1, 4), c: right },      // 2, 3: am rechten Rand (wie in der Stadt)
    ];
    return { gc, gr, d, cab, ramp, gate, bag, kip, cones, stack: { r: bottom, c: 1 } };
  }
  const coneAt = (L, s, r, c) => L.cones.findIndex((q, i) => !(s.p & (1 << i)) && q.r === r && q.c === c);
  // Ist das Feld für ein Fahrzeug frei? who = 'bag' | 'kip'; pos = aktuelle Felder beider Fahrzeuge { bag, kip }
  function free(L, s, who, r, c, pos) {
    if (r < 0 || c < 0 || r >= L.gr || c >= L.gc) return false;
    if (coneAt(L, s, r, c) >= 0) return false;
    const other = who === 'bag' ? (s.k ? null : pos.kip) : (s.b ? null : pos.bag);
    if (other && other.r === r && other.c === c) return false;
    if (c >= 2 && r >= 2) return true;                                    // Hof
    if (c === 1) return L.gate.includes(r);                               // Zaun, nur das Tor ist offen
    if (c === 0) return r >= L.ramp;                                      // Straße links: unterhalb der Rampe (darüber steht der Tieflader)
    return false;                                                         // obere Straße und Zaun
  }
  // Ziel erreicht? Bagger: Straße (Spalte 0) → fährt dann selbst über die Rampe; Kipper: Straße → fährt weg
  const atGoal = (L, who, r, c) => c === 0;
  // Kürzester Weg (Liste von Feldern) oder null
  function path(L, s, who, from, goal, pos) {
    const key = (r, c) => r * 1000 + c, prev = new Map([[key(from.r, from.c), null]]), q = [from];
    while (q.length) {
      const p = q.shift();
      if (goal(p.r, p.c)) { const out = []; let k = key(p.r, p.c), cur = p; while (cur) { out.unshift(cur); cur = prev.get(key(cur.r, cur.c)); } return out; }
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const r = p.r + dr, c = p.c + dc;
        if (prev.has(key(r, c)) || !free(L, s, who, r, c, pos)) continue;
        prev.set(key(r, c), p); q.push({ r, c });
      }
    }
    return null;
  }
  const canExit = (L, s, who, pos) => !!path(L, s, who, pos[who], (r, c) => atGoal(L, who, r, c), pos);
  const gateBlocked = (L, s) => !(s.p & 1) && !(s.p & 2);                 // beide Tor-Hütchen stehen noch
  const done = s => !!(s.b && s.k && (s.p & 15) === 15);
  function restore(x) {
    const s = { b: 0, k: 0, p: 0 };
    if (x && typeof x === 'object') { s.b = x.b ? 1 : 0; s.k = x.k ? 1 : 0; s.p = (x.p | 0) & 15; }
    return s;
  }
  return { layout, free, path, atGoal, canExit, gateBlocked, coneAt, done, restore };
})();
if (typeof module !== 'undefined') module.exports = RaeumLogik;
