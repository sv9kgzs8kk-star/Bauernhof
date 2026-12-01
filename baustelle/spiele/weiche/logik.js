/* =====================================================================
   WEICHE + PROBEFAHRT – Spielregel ohne Grafik (auch mit node testbar: require)
   Der Zug steht auf dem MITTLEREN Gleis (1). Auf diesem Gleis liegen zwei Weichen hintereinander:
     Weiche 0 (A) zweigt nach OBEN ab (Gleis 0), Weiche 1 (B) zweigt nach UNTEN ab (Gleis 2).
   Teil 1 „Weichen einbauen“: Weiche k passt nur in Lücke k (Richtung des Abzweigs), falsche springt zurück.
   Teil 2 „Probefahrt“: GOALS = Zielgleis je Fahrt. Das Kind stellt die Weichen (geradeaus / Abzweig) und fährt mit dem Hebel.
     Die Weichen behalten ihre Stellung auch nach einer Fahrt (Fahrt 2 braucht A wieder geradeaus und B auf Abzweig).
     Falsches Gleis = Zug rollt zurück, Weichen bleiben, kein Scheitern.
   Zustand s = { b: Bitmaske eingebaute Weichen (0–3), w: Bitmaske Weiche steht auf Abzweig (0–3), r: geschaffte Fahrten (0–3), fails }
   NACH JEDER ÄNDERUNG an GOALS: node pruefen.js
   ===================================================================== */
const WeicheLogik = (() => {
  const START = 1;                 // Gleis, auf dem der Zug steht
  const DIR = [-1, 1];             // Weiche 0 zweigt nach oben ab (Gleis 0), Weiche 1 nach unten (Gleis 2)
  const GOALS = [0, 2, 1];         // Zielgleis je Fahrt: oben (A umlegen), unten (A zurück, B umlegen), Mitte (alles geradeaus)
  const N = 2;                     // Anzahl Weichen
  const bitsOf = (v, n) => { let c = 0; for (let k = 0; k < n; k++) c += v >> k & 1; return c; };
  const start = () => ({ b: 0, w: 0, r: 0, fails: 0 });
  const builtCount = s => bitsOf(s.b, N);
  const allBuilt = s => builtCount(s) === N;
  const isBuilt = (s, k) => (s.b >> k & 1) === 1;
  const isBranch = (s, k) => (s.w >> k & 1) === 1;
  const done = s => s.r >= GOALS.length;
  const goal = s => GOALS[Math.min(s.r, GOALS.length - 1)];
  // Weiche k mit Richtung kind (0 = oben, 1 = unten) in Lücke k einbauen: passt nur, wenn die Richtung stimmt
  function build(s, k, kind) {
    if (k < 0 || k >= N || (kind !== 0 && kind !== 1) || isBuilt(s, k)) return { why: 'nein' };
    if (DIR[k] === (kind ? 1 : -1)) return { why: null, next: { b: s.b | 1 << k, w: s.w, r: s.r, fails: builtCount({ b: s.b | 1 << k }) === N ? 0 : s.fails } };
    return { why: 'falsch', next: { b: s.b, w: s.w, r: s.r, fails: s.fails + 1 } };
  }
  // Weiche k umlegen (geradeaus ↔ Abzweig); erst wenn sie eingebaut ist
  function flip(s, k) {
    if (k < 0 || k >= N || !isBuilt(s, k)) return { why: 'nein' };
    return { why: null, next: { b: s.b, w: s.w ^ 1 << k, r: s.r, fails: s.fails } };
  }
  // Auf welchem Gleis kommt der Zug an? (Weiche 0 zuerst; zweigt sie ab, gibt es Weiche 1 nicht mehr zu passieren)
  function route(s) {
    if (isBuilt(s, 0) && isBranch(s, 0)) return START + DIR[0];
    if (isBuilt(s, 1) && isBranch(s, 1)) return START + DIR[1];
    return START;
  }
  // Probefahrt zu Ende: lane = Gleis, auf dem der Zug wirklich ankam (sonst nach Stand der Weichen). ok = Zielgleis erreicht (dann zählt die Fahrt), sonst Fehlversuch
  function arrive(s, lane = route(s)) {
    const ok = lane === goal(s);
    return { lane, ok, next: ok ? { b: s.b, w: s.w, r: s.r + 1, fails: 0 } : { b: s.b, w: s.w, r: s.r, fails: s.fails + 1 } };
  }
  // Welche Weiche muss umgelegt werden, damit es klappt? (für den Tipp nach 2 Fehlern) – -1 = alles richtig
  function need(s) {
    const g = goal(s);
    if (g === START) return [0, 1].find(k => isBranch(s, k)) ?? -1;                          // alles geradeaus
    if (g === START + DIR[0]) return isBranch(s, 0) ? -1 : 0;                                // A auf Abzweig (B egal)
    return isBranch(s, 0) ? 0 : isBranch(s, 1) ? -1 : 1;                                     // A geradeaus, B auf Abzweig
  }
  const total = () => GOALS.length;
  // Gespeicherten Stand prüfen (kaputt oder schon fertig → null)
  function restore(o) {
    if (!o || typeof o !== 'object') return null;
    const s = { b: o.b | 0, w: o.w | 0, r: o.r | 0, fails: Math.max(0, o.fails | 0) };
    if (s.b < 0 || s.b > 3 || s.w < 0 || s.w > 3 || s.r < 0 || s.r >= GOALS.length) return null;
    if (s.w & ~s.b) return null;                  // nur eingebaute Weichen können auf Abzweig stehen
    if (s.r > 0 && !allBuilt(s)) return null;     // Fahren erst, wenn beide Weichen eingebaut sind
    return s;
  }
  return { START, DIR, GOALS, N, start, builtCount, allBuilt, isBuilt, isBranch, done, goal, build, flip, route, arrive, need, total, restore };
})();
if (typeof module !== 'undefined') module.exports = WeicheLogik;
