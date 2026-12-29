/* Regeln für den UMZUG DER POLIZEI (ohne Grafik; prüfen mit: node pruefen.js)
   PACKEN: Laderaum von der Seite, Stücke fallen von oben hinein. Sie müssen ganz aufliegen, auf Zerbrechliches darf nichts, alles muss hineinpassen.
     Keine Sackgasse: ein Stück, nach dem der Rest nicht mehr passt, wird nicht angenommen ('eng', Zerbrechliches unten: 'oben').
   RAUM: jedes Möbelstück durch Flur und Türen in sein Zimmer schieben; breite Stücke muss man drehen. EINPARKEN: Polizeiauto durch das linke Tor. */
const UmzugLogik = (() => {
  const LOADS = [
    { w: 6, h: 3, items: [{ k: 'sofa', w: 4, h: 2 }, { k: 'fridge', w: 2, h: 3 }, { k: 'bunk', w: 4, h: 1 }], out: ['sofa', 'fridge', 'bunk'] },
    { w: 8, h: 4, items: [{ k: 'closet', w: 2, h: 4 }, { k: 'arcade', w: 2, h: 3 }, { k: 'plant', w: 2, h: 1, z: 1 }, { k: 'desk', w: 4, h: 2 }, { k: 'bed', w: 4, h: 1 }, { k: 'box', w: 2, h: 1 }, { k: 'screen', w: 2, h: 1, z: 1 }], out: ['desk', 'bed', 'arcade', 'closet'] }];   // z = zerbrechlich, out = was ins Haus geschoben wird (Rest kommt mit)
  const HINT_AT = 2;
  // ---------- Packen: s.p[i] = [x, y] (y = Kästchen über dem Boden) oder null ----------
  function tops(L, p) { const t = Array(L.w).fill(0), z = Array(L.w).fill(-1); p.forEach((q, i) => { if (q) for (let x = q[0]; x < q[0] + L.items[i].w; x++) if (q[1] + L.items[i].h > t[x]) { t[x] = q[1] + L.items[i].h; z[x] = i; } }); return { t, z }; }
  function test(L, p, i, x) {                                         // wohin fällt Stück i in Spalte x? { y, r }
    const it = L.items[i]; if (x < 0 || x + it.w > L.w) return { y: 0, r: 'aussen' }; const { t, z } = tops(L, p), c = t.slice(x, x + it.w), y = Math.max(...c);
    if (y + it.h > L.h) return { y, r: 'voll' }; for (let q = x; q < x + it.w; q++) if (t[q] === y && z[q] >= 0 && L.items[z[q]].z) return { y, r: 'bruch' }; if (c.some(q => q !== y)) return { y, r: 'kippt' }; return { y, r: 'ok' };
  }
  function solve(L, p, seen = new Set()) {                            // Liste der restlichen Züge [i, x] oder null
    const left = L.items.map((_, i) => i).filter(i => !p[i]); if (!left.length) return []; const { t, z } = tops(L, p), key = left.join() + '|' + t.join() + '|' + z.map(i => i >= 0 && L.items[i].z ? 1 : 0).join(''); if (seen.has(key)) return null;
    for (const i of left) for (let x = 0; x + L.items[i].w <= L.w; x++) { const a = test(L, p, i, x); if (a.r !== 'ok') continue; const q = p.slice(); q[i] = [x, a.y]; const s = solve(L, q, seen); if (s) return [[i, x]].concat(s); }
    seen.add(key); return null;
  }
  const load = s => LOADS[Math.min(s.r, 1)];
  function put(s, i, x) { if (s.ph !== 'pack' || s.p[i]) return ''; const L = load(s), a = test(L, s.p, i, x); if (a.r === 'ok') { const q = s.p.slice(); q[i] = [x, a.y]; if (!solve(L, q)) a.r = L.items[i].z ? 'oben' : 'eng'; else { s.p = q; s.f = 0; return 'ok'; } } if (a.r !== 'aussen') s.f++; return a.r; }
  const packed = s => s.ph === 'pack' && s.p.every(Boolean), hint = s => { const m = solve(load(s), s.p); return m && m.length ? m[0] : null; };
  // ---------- Haus: Grundriss wie HQ_PLAN.rooms, 22 Pixel je Kästchen ----------
  const U = 22, T = 4, MW = 264, MH = 178, Y1 = 60, Y2 = 112, DOOR = 34;   // Y1 = Wand hinten|Flur, Y2 = Wand Flur|vorne
  const ROOMS = [{ key: 'cell', x: 0, w: 2.4, back: 1 }, { key: 'bath', x: 2.4, w: 2, back: 1 }, { key: 'bedroom', x: 7.5, w: 4.5, back: 1 }, { key: 'kitchen', x: 0, w: 4 }, { key: 'control', x: 4, w: 4 }, { key: 'lounge', x: 8, w: 4 }]
    .map(r => ({ key: r.key, x: r.x * U + (r.x ? T : 0), w: r.w * U - (r.x ? T : 0), y: r.back ? 0 : Y2 + T, h: r.back ? Y1 : MH - Y2 - T, back: !!r.back }));
  const room = k => ROOMS.find(r => r.key === k), DOORS = ROOMS.map(r => ({ key: r.key, x: r.key === 'cell' ? 9 : Math.round(r.x + (r.w - DOOR) / 2), y: r.back ? Y1 : Y2, w: DOOR }));
  const WALLS = [];
  { const seg = (y, x0, x1, ds) => { let a = x0; for (const d of ds.concat([{ x: x1, w: 0 }])) { if (d.x > a) WALLS.push({ x: a, y, w: d.x - a, h: T }); a = d.x + d.w; } }, d = k => DOORS.find(q => q.key === k), b = room('bath'), s = room('bedroom');
    seg(Y1, 0, b.x + b.w + T, [d('cell'), d('bath')]); seg(Y1, s.x - T, MW, [d('bedroom')]); seg(Y2, 0, MW, [d('kitchen'), d('control'), d('lounge')]);
    for (const x of [b.x - T, b.x + b.w, s.x - T]) WALLS.push({ x, y: 0, w: T, h: Y1 }); for (const k of ['control', 'lounge']) WALLS.push({ x: room(k).x - T, y: Y2, w: T, h: MH - Y2 }); }
  const LIFT = { x: Math.round(6.2 * U), y: 22 };                       // hier kommt das Möbelstück aus dem Aufzug (Mitte)
  // Möbel im Haus: w × h ungedreht (von oben), Zimmer und fertiger Platz (at = Mitte, t = Drehung)
  const GOODS = { sofa: { w: 42, h: 22, room: 'lounge', at: [193, 150], t: 1 }, fridge: { w: 20, h: 28, room: 'kitchen', at: [12, 132], t: 0 }, bunk: { w: 40, h: 16, room: 'cell', at: [23, 9], t: 0 }, desk: { w: 40, h: 18, room: 'control', at: [134, 168], t: 0 },
    bed: { w: 28, h: 38, room: 'bedroom', at: [185, 21], t: 0 }, arcade: { w: 18, h: 26, room: 'lounge', at: [252, 131], t: 0 }, closet: { w: 30, h: 22, room: 'bedroom', at: [246, 12], t: 0 } };
  const NAME = { cell: 'die Zelle', bath: 'das Bad', bedroom: 'den Schlafraum', kitchen: 'die Küche', control: 'die Einsatzzentrale', lounge: 'den Freizeitraum' };
  const size = (k, t) => { const g = GOODS[k]; return t % 2 ? [g.h, g.w] : [g.w, g.h]; };
  function free(k, t, x, y) { const [w, h] = size(k, t), a = x - w / 2, b = y - h / 2; return a >= 0 && b >= 0 && a + w <= MW && b + h <= MH && !WALLS.some(q => a < q.x + q.w && a + w > q.x && b < q.y + q.h && b + h > q.y); }
  function slide(m, tx, ty, max) {                                    // Möbel m { k, t, x, y } Richtung Ziel schieben; rutscht an Wänden entlang und findet die Tür. Rückgabe: 'breit', wenn es an einer Tür nicht hindurchpasst
    let res = '';
    for (let n = 0; n < max; n++) {
      const dx = tx - m.x, dy = ty - m.y; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) break; let mv = false; const sx = Math.abs(dx) >= 1 ? Math.sign(dx) : 0, sy = Math.abs(dy) >= 1 ? Math.sign(dy) : 0;
      let nudge = 0;                                                  // vor einer Tür: erst zur Türmitte einfädeln
      if (sy && !free(m.k, m.t, m.x, m.y + sy)) { const h = size(m.k, m.t), d = DOORS.find(d => Math.abs(d.x + d.w / 2 - m.x) < 26 && (sy > 0 ? d.y >= m.y : d.y <= m.y) && Math.abs(d.y - m.y) < h[1] / 2 + 8); if (d) { const c = d.x + d.w / 2; if (h[0] > d.w) { if (Math.abs(c - m.x) < 16) res = 'breit'; } else if (Math.abs(c - m.x) >= 1 && Math.abs(c - tx) < 24) nudge = Math.sign(c - m.x); } }
      if (nudge && free(m.k, m.t, m.x + nudge, m.y)) { m.x += nudge; mv = true; } else if (sx && free(m.k, m.t, m.x + sx, m.y)) { m.x += sx; mv = true; }
      if (sy && free(m.k, m.t, m.x, m.y + sy)) { m.y += sy; mv = true; }
      if (!mv) break;
    }
    return res;
  }
  function turn(m) { const t = m.t ? 0 : 1; for (let r = 0; r <= 40; r++) for (let a = 0; a < 16; a++) { const x = Math.round(m.x + Math.cos(a * Math.PI / 8) * r), y = Math.round(m.y + Math.sin(a * Math.PI / 8) * r); if (free(m.k, t, x, y) && roomAt(x, y) === roomAt(m.x, m.y)) { m.t = t; m.x = x; m.y = y; return true; } } return false; }
  const roomAt = (x, y) => { const r = ROOMS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); return r ? r.key : 'flur'; };
  const now = s => s.ph === 'raum' ? load(s).out[s.d] : null;
  function drop(s, m) { const r = roomAt(m.x, m.y); if (r === 'flur') return ''; if (r !== GOODS[m.k].room) { s.f++; return r; } s.d++; s.f = 0; return 'ok'; }
  // ---------- Ablauf ----------
  const start = () => ({ r: 0, ph: 'pack', p: LOADS[0].items.map(() => null), d: 0, f: 0 });
  function next(s) { if (packed(s)) { s.ph = 'raum'; s.p = []; s.d = 0; s.f = 0; return true; } if (s.ph === 'raum' && s.d >= load(s).out.length) { s.r++; s.d = 0; s.f = 0; if (s.r < 2) { s.ph = 'pack'; s.p = LOADS[1].items.map(() => null); } else { s.ph = 'auto'; s.p = []; } return true; } return false; }
  const pack = s => ({ r: s.r, ph: s.ph, p: s.p.map(q => q ? q.slice() : null), d: s.d, f: s.f });
  function restore(z) {
    if (!z || !['pack', 'raum', 'auto'].includes(z.ph)) return start(); if (z.ph === 'auto' || z.r > 1) return { r: 2, ph: 'auto', p: [], d: 0, f: 0 }; const s = { r: z.r ? 1 : 0, ph: z.ph, p: [], d: 0, f: Math.max(0, z.f | 0) }, L = load(s);
    if (z.ph === 'raum') { s.d = Math.max(0, Math.min(L.out.length, z.d | 0)); return s; } s.p = L.items.map(() => null);
    const o = (Array.isArray(z.p) ? z.p : []).slice(0, L.items.length).map((q, i) => [q, i]).filter(([q]) => Array.isArray(q)).sort((a, b) => a[0][1] - b[0][1]); for (const [q, i] of o) { const a = test(L, s.p, i, q[0] | 0); if (a.r === 'ok') s.p[i] = [q[0] | 0, a.y]; } if (!solve(L, s.p)) s.p = L.items.map(() => null); return s;
  }
  return { LOADS, HINT_AT, load, test, solve, put, packed, hint, U, T, MW, MH, Y1, Y2, ROOMS, DOORS, WALLS, LIFT, GOODS, NAME, size, free, slide, turn, roomAt, now, drop, start, next, pack, restore };
})();
if (typeof module !== 'undefined') module.exports = UmzugLogik;
