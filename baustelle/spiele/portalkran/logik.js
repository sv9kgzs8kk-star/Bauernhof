/* =====================================================================
   PORTALKRAN AUFBAUEN – Spielregel ohne Grafik (auch mit node testbar: require)
   Vier Teile kommen mit Tiefladern: Brücke, 2 Stützen (zusammen auf Tieflader 1), Führerhaus mit Laufkatze (Tieflader 2).
   Auf Tieflader 1 liegt die BRÜCKE OBEN auf den Stützen: sie muss zuerst herunter, passt aber erst auf die Stützen, wenn die stehen.
   Deshalb gibt es den ABSTELLPLATZ (ein Teil darf dort parken): Brücke parken → Stützen aufstellen → Brücke aufsetzen → Führerhaus aufsetzen.
   Zustand s = { p: 'TTTT', h, from, fails }: p = Ort je Teil (0 Brücke, 1 + 2 Stützen, 3 Führerhaus): T Tieflader, P Abstellplatz, S eingebaut, H am Haken;
   h = Teil am Haken (-1 keins), from = woher (T oder P), fails = Fehlversuche in Folge. Gespeichert wird nur zwischen den Zügen (nichts am Haken).
   Kein Scheitern: Passt ein Teil nicht, springt es dahin zurück, wo es herkam.
   NACH JEDER ÄNDERUNG: node pruefen.js
   ===================================================================== */
const KranLogik = (() => {
  const TYPES = ['bridge', 'leg', 'leg', 'cab'];
  const N = 4;                                    // Teile; so viele Stellen sind zu bauen (Brücke, 2 Stützen, Führerhaus)
  const start = () => ({ p: 'TTTT', h: -1, from: '', fails: 0 });
  const put = (p, i, c) => p.slice(0, i) + c + p.slice(i + 1);
  const mk = (p, fails, h = -1, from = '') => ({ p, h, from, fails });
  const legsIn = s => (s.p[1] === 'S' ? 1 : 0) + (s.p[2] === 'S' ? 1 : 0);
  const placed = s => [...s.p].filter(c => c === 'S').length;
  const done = s => s.p === 'SSSS';
  const t1Left = s => [0, 1, 2].some(i => s.p[i] === 'T');
  const truckTop = s => { for (const i of [0, 1, 2]) if (s.p[i] === 'T') return i; return s.p[3] === 'T' ? 3 : -1; };   // Brücke zuerst, dann Stützen, dann (neuer Tieflader) Führerhaus
  const parkIdx = s => s.p.indexOf('P');
  const typeOf = i => TYPES[i];
  // Vom Tieflader heben: want 'any' = das oberste Teil, 'leg' = eine Stütze gewollt (liegt unter der Brücke → geht nicht)
  function liftTruck(s, want = 'any') {
    if (s.h >= 0) return { why: 'nein' };
    const i = truckTop(s); if (i < 0) return { why: 'nein' };
    if (want === 'leg' && TYPES[i] !== 'leg') return { why: 'unter', next: mk(s.p, s.fails + 1) };
    if (TYPES[i] === 'cab' && s.p[0] !== 'S') return { why: 'bruecke', next: mk(s.p, s.fails + 1) };   // Führerhaus erst, wenn die Brücke liegt
    return { why: null, i, next: mk(put(s.p, i, 'H'), s.fails, i, 'T') };
  }
  function liftPark(s) {
    const i = parkIdx(s); if (s.h >= 0 || i < 0) return { why: 'nein' };
    return { why: null, i, next: mk(put(s.p, i, 'H'), s.fails, i, 'P') };
  }
  // Teil am Haken absetzen: target 'park' (nur Brücke), 'legs' (Stützenplatz), 'bridge', 'cab' oder 'back' (zurücklegen ohne Fehler, z. B. beim Drehen des Geräts). Bei why !== null springt das Teil zurück (Fehlversuch).
  function drop(s, target) {
    if (s.h < 0) return { why: 'nein' };
    const t = TYPES[s.h]; let c = null, why = null;
    if (target === 'park') { if (t !== 'bridge') why = 'falsch'; else if (parkIdx(s) >= 0) why = 'voll'; else c = 'P'; }   // der Abstellplatz ist nur für die Brücke
    else if (target === 'legs') { if (t !== 'leg' || legsIn(s) >= 2) why = 'falsch'; else c = 'S'; }
    else if (target === 'back') return { why: null, next: mk(put(s.p, s.h, s.from), s.fails) };   // zurücklegen, wo es herkam (kein Fehler)
    else if (target === 'bridge') { if (t !== 'bridge') why = 'falsch'; else if (legsIn(s) < 2) why = 'stuetzen'; else c = 'S'; }
    else if (target === 'cab') { if (t !== 'cab') why = 'falsch'; else if (s.p[0] !== 'S') why = 'bruecke'; else c = 'S'; }
    else why = 'falsch';
    if (why) return { why, next: mk(put(s.p, s.h, s.from), s.fails + 1) };
    return { why: null, next: mk(put(s.p, s.h, c), 0) };
  }
  // Tipps (nach 2 Fehlern): wohin mit dem Teil am Haken, bzw. wo gibt es das nächste Teil
  function hintDrop(s) {
    if (s.h < 0) return null;
    const t = TYPES[s.h];
    if (t === 'bridge') return legsIn(s) < 2 ? 'park' : 'bridge';
    if (t === 'leg') return 'legs';
    return 'cab';                                  // das Führerhaus lässt sich erst heben, wenn die Brücke liegt
  }
  function hintLift(s) {
    if (s.h >= 0) return null;
    const pk = parkIdx(s);
    if (pk >= 0 && legsIn(s) === 2) return 'park';
    const top = truckTop(s);
    if (top >= 0 && (top !== 3 || s.p[0] === 'S')) return 'truck';
    return pk >= 0 ? 'park' : 'truck';
  }
  // Sprechblasen-Gründe
  const WHY = { unter: 'Die Stütze liegt unter der Brücke!', stuetzen: 'Erst die Stützen!', bruecke: 'Erst die Brücke!', falsch: 'Das passt hier nicht!', voll: 'Der Platz ist schon besetzt!' };
  // Gespeicherten Stand prüfen (kaputt → null); was am Haken war, liegt wieder an seinem Ort
  const save = s => ({ p: s.h >= 0 ? put(s.p, s.h, s.from) : s.p, fails: s.fails });
  function restore(o) {
    if (!o || typeof o !== 'object' || typeof o.p !== 'string' || !/^[TPS]{4}$/.test(o.p)) return null;
    const s = mk(o.p, Math.max(0, o.fails | 0));
    if ([...s.p].filter(c => c === 'P').length > 1) return null;                   // der Abstellplatz fasst ein Teil
    if (s.p[3] !== 'T' && t1Left(s)) return null;                                  // Führerhaus kommt erst, wenn Tieflader 1 leer ist
    if (s.p[0] === 'T' && (s.p[1] !== 'T' || s.p[2] !== 'T')) return null;        // Stützen liegen unter der Brücke, solange sie auf dem Tieflader liegt
    if (s.p[0] === 'S' && legsIn(s) < 2) return null;                              // Brücke nur auf stehenden Stützen
    if (s.p[3] === 'S' && s.p[0] !== 'S') return null;                             // Führerhaus nur auf der Brücke
    if (s.p[1] === 'P' || s.p[2] === 'P' || s.p[3] === 'P') return null;           // Abstellplatz nur für die Brücke
    return done(s) ? null : s;
  }
  return { N, start, legsIn, placed, done, t1Left, truckTop, parkIdx, typeOf, liftTruck, liftPark, drop, hintDrop, hintLift, WHY, save, restore };
})();
if (typeof module !== 'undefined') module.exports = KranLogik;
