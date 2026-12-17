/* =====================================================================
   Verladestation am Bauernhof: Regeln ohne Grafik (#175). Prüfen mit: node pruefen.js
   Teile: zwei Stützen (l0, l1), Behälter (bin), Förderband (belt). Lkw 1 bringt Stützen + Behälter, Lkw 2 das Förderband.
   Logische Reihenfolge (die Denkaufgabe): erst beide Stützen, dann der Behälter obendrauf, dann das Förderband vom Hof-Silo zum Behälter.
   Behälter zu früh = „Erst die Stützen!“. Die beiden Stützen sind gleich, jede passt an jede der zwei Stellen (Stelle s0/s1).
   Danach Förderband einschalten (Hebel am Hof-Silo), Behälter läuft voll = fertig.
   Zustand { m: Bitmaske eingebaut (l0 1, l1 2, bin 4, belt 8), s: welche Stelle schon eine Stütze hat (Bitmaske), on, fails }.
   ===================================================================== */
const VerladeLogik = (() => {
  const BIT = { l0: 1, l1: 2, bin: 4, belt: 8 }, ALL = 15;
  const TRUCK = [['l0', 'l1', 'bin'], ['belt']];               // was welcher Lkw bringt
  const WHY = { stuetzen: 'Erst die Stützen! Worauf soll der Behälter sonst stehen?', voll: 'Da steht schon eine Stütze!', schon: 'Das ist schon eingebaut!', band: 'Erst das Förderband!' };
  const start = () => ({ m: 0, s: 0, on: 0, fails: 0 });
  const has = (st, k) => !!(st.m & BIT[k]);
  const truck = st => has(st, 'l0') && has(st, 'l1') && has(st, 'bin') ? 1 : 0;   // welcher Lkw gerade da ist
  const onTruck = st => TRUCK[truck(st)].filter(k => !has(st, k));
  // Darf das Teil angehoben werden? Nur Teile, die noch auf dem Lkw liegen. (Die Reihenfolge wird erst beim Absetzen geprüft.)
  const canLift = (st, k) => onTruck(st).includes(k);
  // Wohin gehört das Teil? Stütze: freie Stelle; sonst feste Stelle.
  function slotsFor(st, k) { if (k === 'l0' || k === 'l1') return [0, 1].filter(i => !(st.s & (1 << i))).map(i => 's' + i); return [k]; }
  // Absetzen an Stelle `at` ('s0', 's1', 'bin', 'belt')
  function place(st, k, at) {
    if (has(st, k)) return { why: 'schon' };
    if (k === 'bin') { if (!(has(st, 'l0') && has(st, 'l1'))) return { why: 'stuetzen', fail: true }; if (at !== 'bin') return { why: null }; }
    else if (k === 'belt') { if (at !== 'belt') return { why: null }; }
    else { if (at !== 's0' && at !== 's1') return { why: null }; const i = +at[1]; if (st.s & (1 << i)) return { why: 'voll' }; }
    const n = { m: st.m | BIT[k], s: st.s, on: st.on, fails: st.fails };
    if (k === 'l0' || k === 'l1') n.s |= 1 << +at[1];
    return { next: n };
  }
  const fail = st => ({ m: st.m, s: st.s, on: st.on, fails: st.fails + 1 });
  const built = st => st.m === ALL;
  function switchOn(st) { if (!built(st)) return { why: 'band' }; return { next: { m: st.m, s: st.s, on: 1, fails: st.fails } }; }
  const save = st => ({ m: st.m, s: st.s, on: st.on, f: st.fails });
  function restore(z) {
    if (!z || typeof z !== 'object') return null;
    const m = z.m | 0, s = z.s | 0;
    if (m < 0 || m > ALL || s < 0 || s > 3) return null;
    const legs = (m & 1 ? 1 : 0) + (m & 2 ? 1 : 0), slots = (s & 1 ? 1 : 0) + (s & 2 ? 1 : 0);
    if (legs !== slots) return null;
    if ((m & 4) && legs < 2) return null;
    if ((m & 8) && !(m & 4)) return null;
    return { m, s, on: z.on && m === ALL ? 1 : 0, fails: Math.max(0, z.f | 0) };
  }
  return { BIT, ALL, TRUCK, WHY, start, has, truck, onTruck, canLift, slotsFor, place, fail, built, switchOn, save, restore };
})();
if (typeof module !== 'undefined') module.exports = VerladeLogik;
