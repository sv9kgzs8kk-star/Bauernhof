// Prüft: jede Karte braucht genau n Gatter und ist lösbar, ohne Gatter kommt man nie ans Ziel, der Hinweis führt immer ans Ziel (auch von wild aufgestellten Gattern aus), Kühe laufen nie im Kreis.
const L = require('./logik.js'), ri = n => Math.floor(Math.random() * n), ok = (b, t) => { if (!b) { console.log('FEHLER:', t); process.exit(1); } }; const cnt = {};
for (let g = 0; g < 1500; g++) for (const n of [1, 2, 3]) {
  const m = L.make(n), S = L.solve(m, n); ok(S.length >= 1 && S.length <= 4, 'Lösungen'); cnt[n + ':' + S.length] = (cnt[n + ':' + S.length] || 0) + 1; ok(L.walk(m, {}).end !== m.goal, 'ohne Gatter'); for (const s of S) ok(L.walk(m, s).end === m.goal && Object.keys(s).length === n, 'Lösung stimmt nicht');
  ok(Object.keys(m.wrong).length >= 4 && !m.wrong[m.goal], 'Plätze'); const G = {}; for (let i = 0; i < n; i++) G[ri(3) + ',' + ri(3)] = ri(2) * 2 - 1; ok(L.walk(m, G).nodes.length < 40, 'Kreis');
  let k = 0, h; while ((h = L.hint(m, G))) { ok(++k < 12, 'Hinweis endet nicht'); if (!(h.k in G) && Object.keys(G).length >= n) { const good = L.solve(m, n).find(s => s[h.k] === h.o && true); delete G[Object.keys(G).find(q => good[q] !== G[q])]; } G[h.k] = h.o; } ok(L.walk(m, G).end === m.goal, 'Hinweis falsch');
}
console.log('Alles OK, Gatter:Lösungen', JSON.stringify(cnt));
