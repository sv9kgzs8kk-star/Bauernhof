// Prüft die Fahrzeugwahl: node hauptwache/pruefen.js (jeder Einsatz aller drei Dienste hat Hinweise und lösbare Plätze)
const L = require('./fahrzeuge.js'), assert = require('assert'), fs = require('fs'), path = require('path');
const lies = (f, n) => { const t = fs.readFileSync(path.join(__dirname, '../gemeinsam', f), 'utf8'), i = t.indexOf('const ' + n + ' = {'); let d = 0, j = t.indexOf('{', i); do { if (t[j] === '{') d++; if (t[j] === '}') d--; j++; } while (d); return new Function(t.slice(i, j) + ';return ' + n)(); };
const alle = { fire: lies('feuerwehr.js', 'EINSAETZE'), res: lies('rettung.js', 'RESCUE_EINSAETZE'), pol: lies('dieb.js', 'POLICE_EINSAETZE'), all: L.GEMEINSAM }, seen = new Set();
for (const [srv, E] of Object.entries(alle)) for (const [k, e] of Object.entries(E)) {
  assert(!seen.has(k), 'Schlüssel doppelt: ' + k); seen.add(k); assert(L.CLUE[k] && L.CLUE[k].length === 2, 'Hinweis fehlt: ' + k); const need = L.plaetze(srv, e.veh || []); assert(need.length >= 1 && need.length <= 3 && need.every(i => i >= 0 && i < 7), k);
  if (srv === 'all') assert(need.length > 1 && fs.existsSync(path.join(__dirname, 'spiele', e.page, 'index.html')), k);
  for (let g = 0; g < 40; g++) { const s = L.start(need); let n = 0; while (!s.ok) { assert(n++ < 400); const i = Math.floor(Math.random() * 7), a = L.pick(s, i); assert.strictEqual(a === 'falsch', !need.includes(i)); if (a === 'falsch') assert(L.wrong(k, i).length > 20); } assert.deepStrictEqual(s.pick.slice().sort(), need.slice().sort()); }
}
for (const k of Object.keys(L.CLUE)) assert(seen.has(k), 'Hinweis ohne Einsatz: ' + k); for (const [k, m] of Object.entries(L.EXTRA)) for (const i of Object.keys(m)) { const srv = Object.keys(alle).find(q => alle[q][k]); assert(srv && !L.plaetze(srv, alle[srv][k].veh || []).includes(+i), k); }
for (const e of Object.values(alle.all)) assert(e.veh.filter(i => i > 4).length < 2 && (!e.veh.some(i => i > 4) || e.danach));
console.log('Fahrzeugwahl: alles in Ordnung,', seen.size, 'Einsätze');
