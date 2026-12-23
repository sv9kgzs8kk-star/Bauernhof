/* KIND VERLOREN: Regeln ohne Grafik (prüfen mit node pruefen.js).
   Leute { sex: 'm' | 'w', f: [Merkmale] }. Runde 0: Hinweise nacheinander, wer es ist, steht erst am Ende fest (jeder Hinweis stimmt immer für die Übrigen). Runde 1: Bild mit 3 Merkmalen, genau eine Person passt.
   Stand { r, sex, people: 8, clues: [bekannte Merkmale], cand: [Nummern der noch möglichen], f: Fehler, found } */
const PapaLogik = (() => {
  const HINT_AT = 2, FEAT = { m: ['hut', 'bart', 'brille', 'schal', 'tasche', 'schirm'], w: ['hut', 'brille', 'schal', 'tasche', 'schirm'] }, SAME = 6, N = 8, rnd = n => Math.floor(Math.random() * n);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const has = (p, fs) => fs.every(k => p.f.includes(k));
  const some = sex => FEAT[sex].filter(() => Math.random() < .5).slice(0, 4);
  // Nächster Hinweis, nachdem x gezeigt wurde: ein Merkmal, das x nicht hat und mindestens min der anderen haben
  function next(s, x, min) { const rest = s.cand.filter(i => i !== x); return FEAT[s.sex].filter(k => !s.clues.includes(k) && !s.people[x].f.includes(k)).map(k => ({ k, c: rest.filter(i => s.people[i].f.includes(k)) })).filter(o => o.c.length >= min); }
  const step = (s, o) => Object.assign({}, s, { clues: s.clues.concat(o.k), cand: o.c });
  // Runde 0 ist gut, wenn man egal wen man zuerst zeigt, noch 2 Hinweise bekommt (4 → 2 → 1)
  const good = s => s.cand.length === 4 && s.cand.every(x => { const o = next(s, x, 2).filter(o => o.c.length === 2); return o.length && o.every(q => { const t = step(s, q); return t.cand.every(y => next(t, y, 1).length); }); });
  function crowd(sex) { const other = sex === 'm' ? 'w' : 'm'; return mix([...Array(N)].map((_, i) => { const g = i < SAME ? sex : other; return { sex: g, f: some(g) }; })); }
  function round(r, sex) {
    for (let g = 0; g < 200000; g++) {
      const people = crowd(sex), base = { r, sex, people, f: 0, found: -1 };
      if (r === 0) { const k = FEAT[sex][rnd(FEAT[sex].length)], s = Object.assign(base, { clues: [k], cand: people.map((p, i) => i).filter(i => people[i].sex === sex && has(people[i], [k])) }); if (good(s)) return s; }
      else { const clues = mix(FEAT[sex]).slice(0, 3), own = people.map((p, i) => i).filter(i => people[i].sex === sex), cand = own.filter(i => has(people[i], clues)), near = own.filter(i => clues.filter(k => people[i].f.includes(k)).length === 2); if (cand.length === 1 && near.length >= 3) return Object.assign(base, { clues, cand }); }
    }
  }
  // Person i gezeigt: { z: 'sex' } falsches Geschlecht, { z: 'fehlt', k } Merkmal fehlt, { z: 'mehr', k } passt, ist es aber nicht (neuer Hinweis k), { z: 'ja' }
  function show(s, i) {
    const p = s.people[i]; if (p.sex !== s.sex) { s.f++; return { z: 'sex' }; }
    const k = s.clues.find(q => !p.f.includes(q)); if (k) { s.f++; return { z: 'fehlt', k }; }
    if (s.cand.length === 1) { s.found = i; return { z: 'ja' }; }
    const all = next(s, i, 1), o = all.find(q => q.c.length === 2 && s.cand.length === 4) || all.sort((a, b) => a.c.length - b.c.length)[0];
    s.clues.push(o.k); s.cand = o.c; s.f = 0; return { z: 'mehr', k: o.k };
  }
  return { HINT_AT, FEAT, N, mix, has, round, show };
})();
if (typeof module !== 'undefined') module.exports = PapaLogik;
