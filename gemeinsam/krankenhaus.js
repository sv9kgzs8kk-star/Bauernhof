/* =====================================================================
   KRANKENHAUS gemeinsam (Michael 30.12.: Adrian hat es ausgesucht; Plan krankenhaus-plan.md im Projekt)
   Die alte Polizeiwache wird umgebaut: Grundriss, Wände und Öffnungen bleiben POLICE_PLAN (gemeinsam/polizei.js, vorher einbinden).
   Kein Rotes Kreuz (geschütztes Zeichen), stattdessen ein weißes H auf Blau.
   ===================================================================== */
// Weißes H auf Blau, 9 × 9 ab (x, y)
function drawClinicH(F, x, y) { F('#ffffff', x, y, 9, 9); F('#1e5fd0', x + 1, y + 1, 7, 7); F('#ffffff', x + 2, y + 2, 2, 5); F('#ffffff', x + 5, y + 2, 2, 5); F('#ffffff', x + 4, y + 4, 1, 1); }
// Kleines Krankenhaus (Bauschild), Fläche 22 × 13 ab (x, y)
function drawClinicIcon(F, x, y) {
  F('rgba(0,0,0,.25)', x + 1, y + 12, 21, 2); F('#7f8b99', x, y, 22, 13); F('#f4f7fa', x + 1, y + 2, 20, 11); F('#c3ccd6', x + 1, y + 1, 20, 1);
  for (const a of [2, 17]) for (const b of [4, 8]) { F('#2b3a4a', x + a, y + b, 3, 3); F('#7cc8f5', x + a, y + b, 3, 2); }
  drawClinicH(F, x + 6, y + 1); F('#2b3a4a', x + 9, y + 10, 4, 3); F('#9fe3ff', x + 10, y + 11, 2, 2);
}
// Platz in der Stadt (48 × 48) ab (x, y) mit st geschafften Umbauschritten: 0 = verlassen mit Brettern und Unkraut, 1 = entrümpelt (noch grau, sauberes Pflaster)
function drawClinicSite(B, x, y, st, ctx2) {
  if (st < 1) { drawPoliceSite(B, x, y, POLICE_STEPS, ctx2, false, true); return; }
  const w = 48, h = 48, u = 5, px = x + 2, py = y + 15, GF = (c, ...a) => B(greyCol(c), ...a);
  B('#a8a29a', x + 1, y + 1, w - 2, h - 2); for (let i = 0; i < 30; i++) B(i % 2 ? '#9a948b' : '#b8b2a9', x + 3 + ((i * 13) % (w - 8)), y + 3 + ((i * 7) % (h - 8)), 2, 2);
  drawPoliceHouse(GF, px, py, u, 7); B('#8d9196', x, py + 3 * u + 1, 3 * u + 2, 2 * u + 4);
}
