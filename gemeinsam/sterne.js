/* =====================================================================
   Gemeinsamer Spielstand für den Hof und alle Minispiele.
   Wird von jeder Seite eingebunden – nur hier wird gespeichert.
   ===================================================================== */
(function () {
  const KEY = 'bauernhof.spielstand';

  function standard() {
    return {
      stars: 0,                 // gesammelte Sterne (Währung)
      level: 1,                 // Feld-Stufe (1–5), wird mit Sternen gekauft
      meadowLevel: 1,           // Wiesen-Stufe (1–4), wird mit Sternen gekauft
      sheep: 0,                 // gekaufte Schafe (= Herde beim Schafe hüten)
      wool: 0,                  // Wolle im Lager
      hay: 0,                   // Heuballen in der Scheune (jede Wolle kostet 1 Ballen)
      visitor: null,            // wartende Besucherin { n: Anzahl, item: 'wool' | 'milk' }
      cows: 0,                  // gekaufte Kühe
      milk: 0,                  // Milch im Lager
      wide: {},                 // gekaufte breite Geräte: { harvest, cultivate, sow, mow: true }
      tank: {},                 // größere Tanks (Michael 17.12.): { harvest: 0–2 Mähdrescher, sow: 0–2 Sämaschine }, fehlt = 0
      colors: { tractor: 'red', combine: 'green' },   // Fahrzeugfarben (kostenlos)
      field: { stage: 'ripe', crop: 'wheat', sownAt: 0, layout: null },
      meadow: { stage: 'tall', at: 0, layout: null, bales: null },  // Wiese: tall → mown → baled → regrow → tall
      fishParts: 0,             // Angeln: gefangene Fische zum nächsten Stern (0–4, 5 Fische = 1 Stern)
      woodParts: 0,             // Wald: gefällte Bäume zum nächsten Stern (0–4, 5 Bäume = 1 Stern)
      saw: false,               // Kettensäge gekauft
      trees: null,              // Wald: je Baum Zeitpunkt des Fällens (0 = steht)
      house: { step: 0, type: 0, maxType: 0, pick: false, built: 0, seenInside: false, signIntro: false, color: 'creme' },   // seenInside: fertiges Haus schon betreten (dann steht das Schild „Neues Haus“), signIntro: Schild schon einmal vorgestellt   // Baustelle Wohnhaus: erledigte Bauschritte (0–5), Haustyp, größter wählbarer Typ, Auswahl offen (nach Abriss), Anzahl Abrisse
      farm: { items: [] },                   // Bauernhaus-Möbel; load = Verladestation am Hof { done, z }, rail = Gleis zum Hof { done, z } (fehlt = nicht gebaut)
      fire: { step: 0 },                     // Feuerwache: erledigte Bauschritte (0–5), wie house.step                   // Bauernhaus innen: Möbel wie beim Wohnhaus [{ k, x, y }]
      station: { step: 0 },                  // Güterbahnhof: erledigte Bauschritte (0–5); board = Zwischenstand beim Planieren { p, h, f }, bed = beim Gleisbett { i, d, r, fails }, rail = bei den Gleisen { i, m, fails }, sw = bei Weiche + Probefahrt { b, w, r, fails }, crane = beim Portalkran { p, fails }, ops = Betrieb { rounds, run: { seed, w, load } }, ext = Ausbau { ramp, silo, rp } (fehlt = nichts gebaut), grain = Getreide am Silo { ph voll/leer/auftrag/bereit, crop, n, u, f } (fehlt = voll mit Weizen, sobald das Silo steht), menu = { done: [Schlüssel der einmal geschafften Betriebs-Spiele] } (Kachel-Menü, fehlt = keins)
      rescue: { step: 0 },                   // Rettungswache (Michael 09.12.): erledigte Bauschritte (0–6, RESCUE_STEPS in bau.js); clr = Zwischenstand beim Räumen { b, k, p } (fehlt = nichts geräumt), wall = Zwischenstand beim Mauern, band = Muster der fertigen Wand ('RY' …), solar = Zwischenstand Solardach (danach { l } = welches Dach), strom = Zwischenstand Kabel (danach { l })
      police: { step: 0 },                   // Polizeiwache (#187, Michael 22.12.): erledigte Bauschritte (0–5, POLICE_STEPS in bau.js); peg = Zwischenstand beim Abstecken { m, s, p, k, h, f } (fehlt = nichts gemacht), ram = beim Pfähle-Rammen { l, i, r, p, f }, wall = bei den Wänden { m, k, t, d, f }, mast = beim Funkmast { o, n, h, a, k, r, f }, sign = beim Schriftzug { o, r, p, m, g, a, l, c, b, f }
      cities: {},                            // Bauwagen-Buch (#136, #137): Gebäude in anderen Städten A–D, je { station: { step, Zwischenstände wie save.station }, fire: { step } }; fehlt = nichts gebaut
      home: { unlocked: false, items: [] }   // Wohnhaus innen: freigeschaltet? Möbel [{ k: 'bed', x, y } …] (x/y = 0–1 im Zimmer, mehrfach möglich)
    };
  }

  const Hof = window.Hof = { save: standard() };

  // Bauwagen-Buch (#136): Bau-Seiten mit ?stadt=A–D bauen in einer anderen Stadt. Dort wird NUR save.cities gespeichert (siehe Hof.persist),
  // die eigene Stadt (Bahnhof, Sterne, alles andere) bleibt auf solchen Seiten garantiert unverändert.
  const CITY_IDS = ['A', 'B', 'C', 'D'];
  const STADT = (q => CITY_IDS.includes(q) ? q : null)(new URLSearchParams(location.search).get('stadt'));
  Hof.CITY_IDS = CITY_IDS;
  Hof.city = STADT;

  // Weitere Schlüssel (#103): letzter guter Stand, kaputter Text (zum Retten), gelöschter Stand (Rückgängig)
  const BACKUP = KEY + '.sicherung', BROKEN = KEY + '.defekt', TRASH = KEY + '.geloescht';
  const VERSION = 1;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
  // Text → Spielstand-Objekt oder null (kaputt, leer, kein Objekt)
  function parse(txt) {
    if (!txt) return null;
    try { const o = JSON.parse(txt); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
  }
  Hof.problem = null;   // 'kaputt' (Sicherung geladen), 'speichern' (Speichern fehlgeschlagen)

  // Gespeicherten Stand in die heutige Form bringen (alte Stände nur ergänzen, nie umbauen; Regel 3)
  function migrate(s) {
    const d = standard();
    Object.assign(d, s);
    d.field = Object.assign(standard().field, s.field || {});
    d.meadow = Object.assign(standard().meadow, s.meadow || {});
    d.colors = Object.assign(standard().colors, s.colors || {});
    d.wide = Object.assign({}, s.wide || {});
    d.tank = Object.assign({}, s.tank || {});
    d.roads = s.roads && typeof s.roads === 'object' && !Array.isArray(s.roads) ? Object.assign({}, s.roads) : {};   // Straßenbau (#185): { done: [Abschnitte], z: Zwischenstand }
    if (!Array.isArray(d.roads.done)) d.roads.done = [];
    d.house = Object.assign(standard().house, s.house || {});
    d.home = Object.assign(standard().home, s.home || {});
    if (d.home.items && !Array.isArray(d.home.items) && typeof d.home.items === 'object')   // alte Form { bed: {x,y} } → Liste
      d.home.items = Object.entries(d.home.items).map(([k, p]) => ({ k, x: p.x, y: p.y }));
    if (!Array.isArray(d.home.items)) d.home.items = [];
    d.station = Object.assign(standard().station, s.station || {});
    d.rescue = Object.assign(standard().rescue, s.rescue && typeof s.rescue === 'object' ? s.rescue : {});
    d.police = Object.assign(standard().police, s.police && typeof s.police === 'object' ? s.police : {});
    d.farm = Object.assign(standard().farm, s.farm || {}); if (!Array.isArray(d.farm.items)) d.farm.items = [];
    if (!d.cities || typeof d.cities !== 'object' || Array.isArray(d.cities)) d.cities = {};
    if (!Number.isFinite(d.stars) || d.stars < 0) d.stars = Math.max(0, parseInt(d.stars, 10) || 0);
    d.v = VERSION;
    return d;
  }

  // Spielstand (neu) aus dem Speicher lesen. Das Objekt Hof.save bleibt dasselbe.
  // Hauptstand kaputt oder weg → letzter guter Stand aus der Sicherung; der kaputte Text bleibt unter BROKEN erhalten.
  Hof.load = function () {
    const raw = get(KEY);
    let s = parse(raw);
    if (!s) {
      const b = parse(get(BACKUP));
      if (raw && !get(BROKEN)) put(BROKEN, raw);
      if (b) { s = b; if (raw) Hof.problem = 'kaputt'; put(KEY, JSON.stringify(b)); }
    }
    const d = s ? migrate(s) : migrate({});
    Object.keys(Hof.save).forEach(k => delete Hof.save[k]);
    Object.assign(Hof.save, d);
    return Hof.save;
  };

  // Speichern: vorher den bisherigen (lesbaren) Stand als Sicherung ablegen
  Hof.persist = function () {
    const old = get(KEY), oldS = parse(old);
    if (oldS) put(BACKUP, old);
    if (STADT && oldS) {                           // Bauen in einer anderen Stadt: vom gespeicherten Stand nur save.cities ersetzen, alles andere bleibt wie es war
      const keep = migrate(oldS); keep.cities = Hof.save.cities;
      Object.keys(Hof.save).forEach(k => delete Hof.save[k]); Object.assign(Hof.save, keep);
    }
    Hof.save.v = VERSION;
    if (!put(KEY, JSON.stringify(Hof.save))) { Hof.problem = 'speichern'; try { console.error('Spielstand konnte nicht gespeichert werden'); } catch (e) {} }
  };

  /* --- Eltern-Bereich (#103): sichern, laden, löschen, wiederherstellen --- */
  // Kurzbeschreibung eines Stands für die Anzeige
  Hof.summary = function (s) {
    s = s || Hof.save; const n = v => v | 0;
    return { stars: n(s.stars), house: n(s.house && s.house.step), houses: n(s.house && s.house.built),
             fire: n(s.fire && s.fire.step), station: n(s.station && s.station.step), rescue: n(s.rescue && s.rescue.step), police: n(s.police && s.police.step), hq: n(s.hq && s.hq.step) };
  };
  // Datei-Inhalt zum Sichern
  Hof.exportText = function () {
    Hof.load();
    return JSON.stringify({ spiel: 'bauernhof', v: VERSION, datum: new Date().toISOString(), spielstand: Hof.save });
  };
  // Datei prüfen (ohne zu laden). Gibt den Spielstand zurück oder wirft einen Fehler mit Text für Eltern.
  Hof.checkImport = function (txt) {
    const o = parse(String(txt || '').replace(/^\uFEFF/, ''));
    if (!o) throw new Error('Die Datei ist kein Spielstand.');
    const s = o.spielstand && typeof o.spielstand === 'object' ? o.spielstand : o;
    if (o.spielstand && o.spiel !== 'bauernhof') throw new Error('Die Datei ist kein Spielstand.');
    if (typeof s.stars !== 'number' || !Number.isFinite(s.stars) || s.stars < 0) throw new Error('Die Datei ist kein Spielstand.');
    if (!('house' in s) && !('field' in s) && !('level' in s)) throw new Error('Die Datei ist kein Spielstand.');
    return s;
  };
  // Geprüften Stand übernehmen; der bisherige wandert in die Sicherung
  Hof.importSave = function (s) {
    const old = get(KEY); if (parse(old)) put(BACKUP, old);
    if (!put(KEY, JSON.stringify(migrate(s)))) throw new Error('Speichern hat nicht geklappt.');
    Hof.load();
  };
  // Löschen: Stand nur beiseitelegen (wiederherstellbar)
  Hof.resetSave = function () {
    const cur = parse(get(KEY)) || parse(get(BACKUP));
    if (cur) put(TRASH, JSON.stringify({ datum: new Date().toISOString(), spielstand: cur }));
    del(KEY); del(BACKUP);
    try { sessionStorage.clear(); } catch (e) {}
    Hof.load();
  };
  // Gelöschten Stand: { datum, spielstand } oder null
  Hof.trashInfo = function () { const t = parse(get(TRASH)); return t && t.spielstand && typeof t.spielstand === 'object' ? t : null; };
  Hof.restoreTrash = function () {
    const t = Hof.trashInfo(); if (!t) return false;
    Hof.importSave(t.spielstand); del(TRASH); return true;
  };

  // Sterne gutschreiben: erst frisch lesen, dann speichern (nie doppelt zählen)
  Hof.addStars = function (n) {
    Hof.load(); Hof.save.stars += n; Hof.persist();
    return Hof.save.stars;
  };

  // Sterne ausgeben. Gibt true zurück, wenn genug da waren.
  Hof.spend = function (n) {
    Hof.load();
    if (Hof.save.stars < n) return false;
    Hof.save.stars -= n; Hof.persist();
    return true;
  };

  Hof.addWool = function (n) {
    Hof.load(); Hof.save.wool = Math.max(0, Hof.save.wool + n); Hof.persist();
    return Hof.save.wool;
  };

  Hof.addMilk = function (n) {
    Hof.load(); Hof.save.milk = Math.max(0, Hof.save.milk + n); Hof.persist();
    return Hof.save.milk;
  };

  // Sternteil dazu (z. B. 'fishParts'): bei 5 Teilen gibt es 1 ganzen Stern. Gibt true zurück, wenn der Stern voll wurde.
  Hof.addPart = function (key) {
    Hof.load();
    const n = (Hof.save[key] || 0) + 1;
    if (n >= 5) { Hof.save[key] = 0; Hof.save.stars += 1; Hof.persist(); return true; }
    Hof.save[key] = n; Hof.persist(); return false;
  };

  // Haus abreißen: Möbel bleiben gespeichert (Umzugskiste), Bauplatz leer, ein größerer Haustyp kommt zur Auswahl dazu
  Hof.demolishHouse = function (stars, maxTypes) {
    Hof.load(); const h = Hof.save.house;
    h.maxType = Math.min(maxTypes - 1, Math.max(h.maxType | 0, (h.type | 0) + 1));
    h.step = 0; h.pick = true; h.built = (h.built | 0) + 1; h.seenInside = false;
    Hof.save.stars += stars; Hof.persist();
  };
  // Fertiges Haus betreten (danach steht das Schild „Neues Haus“) bzw. Schild vorgestellt
  Hof.markHouse = function (key) { Hof.load(); if (!Hof.save.house[key]) { Hof.save.house[key] = true; Hof.persist(); } };

  // Putzfarbe des Hauses (beim Mauern gewählt)
  Hof.setHouseColor = function (key) { Hof.load(); Hof.save.house.color = key; Hof.persist(); };

  // Neues Haus auf dem leeren Bauplatz auswählen (Bauen beginnt wieder mit der Grube)
  Hof.pickHouse = function (type) {
    Hof.load(); const h = Hof.save.house;
    h.type = Math.max(0, Math.min(h.maxType | 0, type | 0)); h.pick = false; h.step = 0; Hof.persist();
  };

  // Wohnhaus freischalten (die Sterne dafür vorher mit Hof.spend abziehen)
  Hof.unlockHome = function () {
    Hof.load(); Hof.save.home.unlocked = true; Hof.persist();
  };

  // Feuerwache freischalten (fertig gebaut, Sterne vorher mit Hof.spend abziehen); fire.unlocked fehlt in alten Spielständen = zu
  Hof.unlockFire = function () {
    Hof.load(); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 5 }; Hof.save.fire.unlocked = true; Hof.persist();
  };

  // Feuerwehr-Einsatz geschafft: mitzählen (fire.missions, fehlt = 0) und merken, welcher (fire.done = Liste der Schlüssel, fehlt = [])
  Hof.fireMission = function (key) {
    Hof.load(); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 5 }; Hof.save.fire.missions = (Hof.save.fire.missions | 0) + 1;
    if (key) { if (!Array.isArray(Hof.save.fire.done)) Hof.save.fire.done = []; if (!Hof.save.fire.done.includes(key)) Hof.save.fire.done.push(key); }
    Hof.persist();
  };
  // Anbau der Feuerwache: Stufe merken (1 = freigeschaltet, 2 = Halle mit drittem Tor gebaut, 3 = Treppe und Landeplatz); nie zurück
  Hof.setFireAnnex = function (n) {   // mit ?stadt=X: Anbau der Wache dieser Stadt (#138)
    Hof.load(); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 5 }; const f = Hof.fire(); f.annex = Math.max(f.annex | 0, n); Hof.persist();
  };
  // Anbau Etappe 1 in Teilen (fire.annexStep fehlt = 0): 1 = Grube und Beton, 2 = Wand eingerissen und Schutt weg; danach Kran → annex 2
  Hof.setFireAnnexStep = function (n) {
    Hof.load(); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 5 }; const f = Hof.fire(); f.annexStep = Math.max(f.annexStep | 0, n); Hof.persist();
  };
  // Anbau der Feuerwache freigeschaltet (alle Einsätze einmal geschafft); fire.annex fehlt = 0. Bleibt freigeschaltet, auch wenn neue Einsätze dazukommen.
  Hof.openFireAnnex = function () {
    Hof.load(); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 5 }; if (!(Hof.save.fire.annex > 0)) { Hof.save.fire.annex = 1; Hof.persist(); return true; } return false;
  };

  // Bauwagen-Buch: Objekt eines Gebäudes in einer anderen Stadt (id 'A'–'D', key 'station'); fehlt = wird angelegt (erst beim Speichern dauerhaft)
  Hof.cityObj = function (id, key) {
    const c = Hof.save.cities; if (!c[id] || typeof c[id] !== 'object') c[id] = {};
    if (!c[id][key] || typeof c[id][key] !== 'object') c[id][key] = { step: 0 };
    return c[id][key];
  };
  // Bahnhof, an dem gerade gebaut wird: mit ?stadt=X der Bahnhof dieser Stadt, sonst der eigene
  Hof.station = function () { return STADT ? Hof.cityObj(STADT, 'station') : Hof.save.station; };
  // Feuerwache, an der gerade gebaut wird (#137): mit ?stadt=X die Wache dieser Stadt, sonst die eigene
  Hof.fire = function () { if (STADT) return Hof.cityObj(STADT, 'fire'); if (!Hof.save.fire || typeof Hof.save.fire !== 'object') Hof.save.fire = { step: 0 }; return Hof.save.fire; };

  // Rettungswache (Michael 09.12.): Fortschritt { step, clr }; fehlt = noch nichts gebaut
  // mit ?stadt=X (Bauwagen-Buch, #162) die Rettungswache dieser Stadt; dort ohne Sterne (Hof.persist ersetzt dann nur save.cities)
  Hof.rescue = function () { if (STADT) return Hof.cityObj(STADT, 'rescue'); if (!Hof.save.rescue || typeof Hof.save.rescue !== 'object') Hof.save.rescue = { step: 0 }; return Hof.save.rescue; };
  // Räumen (Schritt 1): Zwischenstand { b: Bagger weg, k: Kipper weg, p: Hütchen weg (Bitmaske) }; null = löschen
  Hof.setRescueClear = function (clr) { Hof.load(); const r = Hof.rescue(); if (clr) r.clr = clr; else delete r.clr; Hof.persist(); };
  // Dino-Fund beim Baggern der Rettungswache (Michael 10.12.): dino = { s: 1 entdeckt / 2 geborgen, m: ausgehobene Felder ('0'/'1'), l: Ladungen, f: Schaufel,
  // c: freigelegte Knochen (Bitmaske), b: Knochen in der Kiste (Bitmaske) }; null = löschen
  Hof.setRescueDino = function (d) { Hof.load(); const r = Hof.rescue(); if (d) r.dino = d; else delete r.dino; Hof.persist(); };
  // Fund geborgen (Museums-Lkw ist weg): danach geht es mit dem Baggern weiter
  Hof.finishRescueDino = function (stars) {
    Hof.load(); const r = Hof.rescue(), d = r.dino || {};
    if ((d.s | 0) < 2) Hof.save.stars += stars;
    d.s = 2; delete d.c; delete d.b; r.dino = d; Hof.persist();
  };
  // Mauern (Schritt 4, Michael 10.12.): Zwischenstand { p: Muster-Nummer, m: gesetzte Steine ('0'/'1' je Platz), f: Fehler }; null = löschen
  Hof.setRescueWall = function (w) { Hof.load(); const r = Hof.rescue(); if (w) r.wall = w; else delete r.wall; Hof.persist(); };
  // Solardach (Schritt 5, Michael 10.12.): Zwischenstand { l: Dach, p: gelegte Paneele 'x,y,r;…', o: Drehung der übrigen, f: Fehler }; null = löschen
  Hof.setRescueSolar = function (x) { Hof.load(); const r = Hof.rescue(); if (x) r.solar = x; else delete r.solar; Hof.persist(); };
  // Strom anschließen (Schritt 6, Michael 10.12.): Zwischenstand { l: Grundriss, c: fertige Kabel 'Feld.Feld…' je Farbe, f: Fehler }; null = löschen
  Hof.setRescueStrom = function (x) { Hof.load(); const r = Hof.rescue(); if (x) r.strom = x; else delete r.strom; Hof.persist(); };
  // Bauschritt der Rettungswache fertig: Zwischenstand weg, Sterne nur beim ersten Mal; extra = Felder, die bleiben (z. B. band = Muster der Wand)
  Hof.finishRescueStep = function (step, stars, extra) {
    Hof.load(); const r = Hof.rescue(); delete r.clr; delete r.wall; if (r.solar && r.solar.p !== undefined) delete r.solar; if (r.strom && r.strom.c !== undefined) delete r.strom;
    if (extra) Object.assign(r, extra);
    if ((r.step | 0) < step) { r.step = step; Hof.save.stars += stars; }
    Hof.persist();
  };

  // Polizeiwache (#187): { step, peg }; mit ?stadt=X (Bauwagen-Buch) die dieser Stadt
  Hof.police = function () { if (STADT) return Hof.cityObj(STADT, 'police'); if (!Hof.save.police || typeof Hof.save.police !== 'object') Hof.save.police = { step: 0 }; return Hof.save.police; };
  // Abstecken (Schritt 1): Zwischenstand { m: Pflöcke (Bitmaske), s: gespannte Schnüre, p: Parkplatz-Schild steht, k: lockerer Pflock (-1 = keiner), h: Schläge darauf, f: Fehler }; null = löschen
  Hof.setPolicePegs = function (z) { Hof.load(); const p = Hof.police(); if (z) p.peg = z; else delete p.peg; Hof.persist(); };
  // Pfähle rammen (Schritt 2, #189): Zwischenstand { l: Satz, i: Pfahl, r: Streifen übrig, p: Platte liegt, f: Fehler }; null = löschen
  Hof.setPoliceRam = function (z) { Hof.load(); const p = Hof.police(); if (z) p.ram = z; else delete p.ram; Hof.persist(); };
  // Wände aufrichten (Schritt 3, #191): Zwischenstand { m: stehende Wände (Bitmaske), k: Wand an der Winde (-1 = keine), t: Züge, d: Dachteile (Bitmaske), f: Fehler }; null = löschen
  Hof.setPoliceWalls = function (z) { Hof.load(); const p = Hof.police(); if (z) p.wall = z; else delete p.wall; Hof.persist(); };
  // Funkmast (Schritt 4, #193): Zwischenstand { o: Reihenfolge auf dem Lkw, n: stehende Teile, h: Seile (Bitmaske), a: fehlende Züge je Seil, k: Kanäle, r: erreichte Wagen, f: Fehler }; null = löschen
  Hof.setPoliceMast = function (z) { Hof.load(); const p = Hof.police(); if (z) p.mast = z; else delete p.mast; Hof.persist(); };
  // Schriftzug + Eröffnung (Schritt 5, #197): Zwischenstand { o: Reihenfolge am Boden, r: Drehungen, p/m: angebrachte Buchstaben/Umrisse, g/a: Blaulicht dran/an, l: Striche, c: Auto parkt, b: Band, f: Fehler }; null = löschen
  Hof.setPoliceSign = function (z) { Hof.load(); const p = Hof.police(); if (z) p.sign = z; else delete p.sign; Hof.persist(); };
  // Dieb (#201): höchstens einer, Aufbau siehe DiebLogik in gemeinsam/dieb.js; null = freigelassen. Der letzte bleibt als police.last (Aussehen), damit der nächste anders aussieht
  Hof.setThief = function (t) { Hof.load(); const p = Hof.police(); if (t) p.thief = t; else { if (p.thief) p.last = p.thief.look; delete p.thief; } Hof.persist(); };
  // Einsatz geschafft bzw. Dieb hat es wieder gutgemacht: 1 Stern, mitzählen (police.missions, police.done, police.sorry; fehlen = 0 bzw. [])
  Hof.policeMission = function (key, thief) { Hof.load(); const p = Hof.police(); p.missions = (p.missions | 0) + 1; if (!Array.isArray(p.done)) p.done = []; if (!p.done.includes(key)) p.done.push(key); if (thief) p.thief = thief; Hof.save.stars += 1; Hof.persist(); };
  Hof.thiefSorry = function () { Hof.load(); const p = Hof.police(); if (!p.thief || p.thief.st !== 'reue') return; p.thief.st = 'frei'; p.sorry = (p.sorry | 0) + 1; Hof.save.stars += 1; Hof.persist(); };
  Hof.finishPoliceStep = function (step, stars) {
    Hof.load(); const p = Hof.police(); delete p.peg; delete p.ram; delete p.wall; delete p.mast; delete p.sign; if (STADT) stars = 0;
    if ((p.step | 0) < step) { p.step = step; Hof.save.stars += stars; }
    Hof.persist();
  };

  // Hauptwache (Michael 27.12.): { step, steel }; fehlt = noch nichts gebaut
  Hof.hq = function () { if (STADT) return Hof.cityObj(STADT, 'hq'); if (!Hof.save.hq || typeof Hof.save.hq !== 'object') Hof.save.hq = { step: 0 }; return Hof.save.hq; };
  // Krankenhaus in der alten Polizeiwache (Michael 30.12.): { step 0–4, clear }; fehlt = noch nichts umgebaut. save.police.step bleibt dabei immer unverändert (Hauptwache und Bauwagen-Buch hängen daran)
  Hof.clinic = function () { if (!Hof.save.clinic || typeof Hof.save.clinic !== 'object') Hof.save.clinic = { step: 0 }; return Hof.save.clinic; };
  Hof.setClinicClear = function (z) { Hof.load(); const p = Hof.clinic(); if (z) p.clear = z; else delete p.clear; Hof.persist(); };   // Entrümpeln (Schritt 1): Zwischenstand { l, o, b, w, t, c, f }; null = löschen
  Hof.setClinicLift = function (z) { Hof.load(); const p = Hof.clinic(); if (z) p.lift = z; else delete p.lift; Hof.persist(); };   // Aufstocken (Schritt 2): Zwischenstand { o, q, l, r, m, d, f }; null = löschen
  Hof.setClinicPipes = function (z) { Hof.load(); const p = Hof.clinic(); if (z) p.pipes = z; else delete p.pipes; Hof.persist(); };   // Wasser und Strom (Schritt 3): Zwischenstand { o, i, g, f, d }; null = löschen
  Hof.setClinicPaint = function (z) { Hof.load(); const p = Hof.clinic(); if (z) p.paint = z; else delete p.paint; Hof.persist(); };   // Malern (Schritt 4): Zwischenstand { k, w, c, t, z, x, h, a, f }; null = löschen
  Hof.setClinicOps = function (z) { Hof.load(); const p = Hof.clinic(); if (z) p.ops = z; else delete p.ops; Hof.persist(); };   // Betrieb: { p: Patienten, t: Aufgaben, d: geschafft, … } (KlinikLogik); fehlt = frisch eröffnet
  Hof.clinicTask = function (z) { Hof.setClinicOps(z); return Hof.addPart('clinicParts'); };   // Aufgabe geschafft: 5 Teile = 1 Stern (true = Stern ist voll)
  Hof.finishClinicStep = function (step, stars, more) {   // more = { color } bleibt für immer (Streifenfarbe, CLINIC_COLS in krankenhaus.js)
    Hof.load(); const p = Hof.clinic(); delete p.clear; delete p.lift; delete p.pipes; delete p.paint; if (more) Object.assign(p, more); if ((p.step | 0) < step) { p.step = step; Hof.save.stars += stars; } Hof.persist(); };
  // Umzug in die Hauptwache (Michael 28.12.): moved = Dienste, die schon umgezogen sind ('police', später 'fire', 'rescue'); mv = Zwischenstand des laufenden Umzugs (UmzugLogik.pack)
  Hof.hqMoved = function (k) { const p = Hof.save.hq; return !!p && Array.isArray(p.moved) && p.moved.includes(k); };
  Hof.setHQMove = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.mv = z; else delete p.mv; Hof.persist(); };
  Hof.setHQMoveFire = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.mvf = z; else delete p.mvf; Hof.persist(); };   // Umzug der Feuerwehr (FeuerUmzug.pack)
  Hof.setHQMoveRescue = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.mvr = z; else delete p.mvr; Hof.persist(); };   // Umzug des Rettungsdienstes (RettungsUmzug.pack)
  Hof.finishHQMove = function (k, stars) { Hof.load(); const p = Hof.hq(); delete p[k === 'fire' ? 'mvf' : k === 'rescue' ? 'mvr' : 'mv']; if (!Hof.hqMoved(k)) { p.moved = (Array.isArray(p.moved) ? p.moved : []).concat([k]); Hof.save.stars += stars; } Hof.persist(); };
  // Gemeinsamer Einsatz mehrerer Dienste geschafft (Michael 29.12.): Sterne, mitzählen (hq.missions, hq.done; fehlen = 0 bzw. [])
  Hof.jointMission = function (key, stars) { Hof.load(); const p = Hof.hq(); p.missions = (p.missions | 0) + 1; if (!Array.isArray(p.done)) p.done = []; if (!p.done.includes(key)) p.done.push(key); Hof.save.stars += stars; Hof.persist(); };
  // Stahlgerüst (Schritt 1): Zwischenstand { l: Aufgabe, c: Stützen, b: Träger (Bitmasken), k: Träger beim Schrauben (-1 = keiner), e: feste Schrauben, f: Fehler }; null = löschen
  Hof.setHQSteel = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.steel = z; else delete p.steel; Hof.persist(); };
  // Aufzug (Schritt 2): Zwischenstand { l, r: Seil, m: Teile, q: Gleichgewichte, b: Gewichte, p: Fahrgäste, f: Fehler }; null = löschen
  Hof.setHQLift = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.lift = z; else delete p.lift; Hof.persist(); };
  // Glasfassade (Schritt 3): Zwischenstand { seed, r: Feld, d: eingebaut, m: andersherum, f: Fehler }; null = löschen
  Hof.setHQGlass = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.glass = z; else delete p.glass; Hof.persist(); };
  // Rolltore (Schritt 4): Zwischenstand { l, h: Tore hängen, w: Kabel je Knopf, ok: Knöpfe geprüft, a: Alarm, f: Fehler }; null = löschen
  Hof.setHQGates = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.gates = z; else delete p.gates; Hof.persist(); };
  // Zwischenstand der Landeplätze (PadLogik.pack)
  Hof.setHQPads = function (z) { Hof.load(); const p = Hof.hq(); if (z) p.pads = z; else delete p.pads; Hof.persist(); };
  Hof.finishHQStep = function (step, stars) { Hof.load(); const p = Hof.hq(); delete p.steel; delete p.lift; delete p.glass; delete p.gates; delete p.pads; if (STADT) stars = 0; if ((p.step | 0) < step) { p.step = step; Hof.save.stars += stars; } Hof.persist(); };

  // Autowerkstatt in der alten Rettungswache (Michael 30.12.): { step 0–4, z: Zwischenstand des laufenden Umbau-Spiels }; fehlt = noch nichts umgebaut. save.rescue.step bleibt unverändert (Hauptwache und Bauwagen-Buch hängen daran)
  Hof.workshop = function () { if (!Hof.save.workshop || typeof Hof.save.workshop !== 'object') Hof.save.workshop = { step: 0 }; return Hof.save.workshop; };
  Hof.setWorkshop = function (z) { Hof.load(); const p = Hof.workshop(); if (z) p.z = z; else delete p.z; Hof.persist(); };
  Hof.setWorkshopOps = function (z) { Hof.load(); const p = Hof.workshop(); if (z) p.ops = z; else delete p.ops; Hof.persist(); };   // Betrieb (Innenraum autowerkstatt/): { c: Autos je Platz, d: geschafft, … } (WerkstattLogik); fehlt = frisch eröffnet
  Hof.workshopTask = function (z) { Hof.setWorkshopOps(z); return Hof.addPart('workshopParts'); };   // Reparatur geschafft: 5 Teile = 1 Stern (true = Stern ist voll)
  Hof.finishWorkshopStep = function (step, stars) { Hof.load(); const p = Hof.workshop(); delete p.z; if ((p.step | 0) < step) { p.step = step; Hof.save.stars += stars; } Hof.persist(); };
  // Museum in der alten Feuerwache (Michael 30.12.): { step 0–3, z: Zwischenstand des laufenden Umbau-Spiels }; fehlt = noch nichts umgebaut. Nur in der eigenen Stadt
  Hof.museum = function () { if (!Hof.save.museum || typeof Hof.save.museum !== 'object') Hof.save.museum = { step: 0 }; return Hof.save.museum; };
  Hof.setMuseum = function (z) { Hof.load(); const p = Hof.museum(); if (z) p.z = z; else delete p.z; Hof.persist(); };
  Hof.finishMuseumStep = function (step, stars) { Hof.load(); const p = Hof.museum(); delete p.z; if ((p.step | 0) < step) { p.step = step; Hof.save.stars += stars; } Hof.persist(); };

  // Rettungsdienst-Einsatz geschafft (Michael 15.12.): 1 Stern, mitzählen (rescue.missions, fehlt = 0) und merken, welcher (rescue.done, fehlt = [])
  Hof.rescueMission = function (key) {
    Hof.load(); const r = Hof.rescue(); r.missions = (r.missions | 0) + 1; Hof.save.stars += 1;
    if (key) { if (!Array.isArray(r.done)) r.done = []; if (!r.done.includes(key)) r.done.push(key); }
    Hof.persist();
  };

  // Güterbahnhof: Zwischenstand beim Planieren merken
  Hof.setStationBoard = function (board) { Hof.load(); Hof.station().board = board; Hof.persist(); };
  // Güterbahnhof: Zwischenstand beim Gleisbett merken
  Hof.setStationBed = function (bed) { Hof.load(); Hof.station().bed = bed; Hof.persist(); };
  // Güterbahnhof: Zwischenstand bei den Gleisen merken
  Hof.setStationRail = function (rail) { Hof.load(); Hof.station().rail = rail; Hof.persist(); };
  // Güterbahnhof: Zwischenstand bei Weiche + Probefahrt merken
  Hof.setStationSwitch = function (sw) { Hof.load(); Hof.station().sw = sw; Hof.persist(); };
  // Güterbahnhof: Zwischenstand beim Portalkran merken
  Hof.setStationCrane = function (crane) { Hof.load(); Hof.station().crane = crane; Hof.persist(); };
  // Güterbahnhof Betrieb (Container auf Lkw): laufenden Durchgang merken { seed, w, load } (ops.run; fehlt = keiner); ops.rounds = geschaffte Runden (fehlt = 0)
  Hof.setStationOps = function (run) {
    Hof.load(); const s = Hof.save.station; if (!s.ops || typeof s.ops !== 'object') s.ops = {};
    if (run) s.ops.run = run; else delete s.ops.run;
    Hof.persist();
  };
  // Betrieb: Runde (3 Durchgänge) geschafft = 1 Stern, Zwischenstand weg
  // key = Schlüssel des gespielten Spiels (farbe, wuerfel, rechnen, rangieren, autos, autozug): merkt es in station.menu.done, das Kachel-Menü schaltet damit das nächste Spiel frei
  Hof.finishStationRound = function (key) {
    Hof.load(); const s = Hof.save.station, n = (((s.ops && s.ops.rounds) | 0) + 1);
    s.ops = { rounds: n }; Hof.save.stars += 1;
    if (key) {
      if (!s.menu || typeof s.menu !== 'object') s.menu = {};
      if (!Array.isArray(s.menu.done)) s.menu.done = [];
      if (!s.menu.done.includes(String(key))) s.menu.done.push(String(key));
    }
    Hof.persist();
    return n;
  };
  // Güterbahnhof Ausbau (Autorampe, später Silo): ext = { ramp, silo } (fehlt = nichts gebaut), dazu Zwischenstand beim Bauen (ext.rp bei der Rampe; null = löschen)
  const stationExtObj = () => { const s = Hof.station(); if (!s.ext || typeof s.ext !== 'object') s.ext = {}; return s.ext; };
  Hof.setStationExt = function (key, val) { Hof.load(); const e = stationExtObj(); if (val) e[key] = val; else delete e[key]; Hof.persist(); };
  // Ausbau fertig (key 'ramp' oder 'silo'): Zwischenstand weg, Sterne nur beim ersten Mal
  Hof.finishStationExt = function (key, stars, tmp) { Hof.load(); if (STADT) stars = 0; const e = stationExtObj(); if (tmp) delete e[tmp]; if ((e[key] | 0) < 1) { e[key] = 1; Hof.save.stars += stars; } Hof.persist(); };
  // Getreide-Kreislauf am Silo (#173, Michael 17.12.): station.grain = { ph, crop, n, u } – nur am eigenen Bahnhof.
  // ph 'voll' = Silo voll, auf Lkw umladen; 'leer' = Silo leer, neues Getreide vom Bauernhof holen (folgt). crop = Sorte im Silo (wheat/corn/raps),
  // n = wie oft das Silo schon geleert wurde, u = Zwischenstand beim Umladen. Fehlt grain, aber das Silo steht: voll mit Weizen (Probefüllung beim Bau).
  Hof.grain = function () {
    const s = Hof.save.station, e = s.ext && typeof s.ext === 'object' ? s.ext : {};
    if (!(e.silo | 0)) return null;
    const g = s.grain && typeof s.grain === 'object' ? s.grain : {};
    const ph = ['leer', 'auftrag', 'bereit'].includes(g.ph) ? g.ph : 'voll';
    return { ph, crop: CROPS_OK.includes(g.crop) ? g.crop : 'wheat', n: g.n | 0, u: g.u && typeof g.u === 'object' ? g.u : null, f: ph === 'auftrag' && g.f ? 1 : 0, z: ph === 'bereit' && g.z && typeof g.z === 'object' ? g.z : null };
  };
  const CROPS_OK = ['wheat', 'corn', 'raps'];
  // Teil 3 (#179): Auftrag. ph 'auftrag' = am Hof wartet ein Zug mit 3 leeren Wagen auf `crop` (Sorte reihum Weizen → Mais → Raps); f = 1: die passende Ernte ist da,
  // der Zug wird beim nächsten Besuch auf dem Hof beladen. ph 'bereit' = der volle Zug ist zum Bahnhof gefahren (Entladen am Silo folgt).
  Hof.startGrainOrder = function () { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'leer') return g; delete g.u; g.ph = 'auftrag'; g.crop = CROPS_OK[(CROPS_OK.indexOf(g.crop) + 1) % 3]; g.f = 0; Hof.save.station.grain = g; Hof.persist(); return g; };
  Hof.grainHarvested = function (crop) { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'auftrag' || g.crop !== crop) return false; g.f = 1; Hof.save.station.grain = g; Hof.persist(); return true; };
  // Teil 4: Getreidezug am Silo entladen (spiele/silo/?zug=1). z = Zwischenstand der Silo-Szene; fertig = Silo voll mit der neuen Sorte, 1 Stern.
  Hof.setGrainTrain = function (z) { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'bereit') return; g.z = z || null; Hof.save.station.grain = g; Hof.persist(); };
  Hof.finishGrainTrain = function (stars) { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'bereit') return; g.ph = 'voll'; g.z = null; g.f = 0; Hof.save.station.grain = g; Hof.save.stars += stars; Hof.persist(); };
  Hof.grainTrainGone = function () { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'auftrag') return; g.ph = 'bereit'; g.f = 0; Hof.save.station.grain = g; Hof.persist(); };
  Hof.setGrainUnload = function (u) { Hof.load(); const g = Hof.grain(); if (!g) return; if (u) g.u = u; else delete g.u; Hof.save.station.grain = g; Hof.persist(); };
  // Silo leer geladen: 1 Stern, Zwischenstand weg
  Hof.finishGrainUnload = function (stars) { Hof.load(); const g = Hof.grain(); if (!g || g.ph !== 'voll') return; delete g.u; g.ph = 'leer'; g.n += 1; Hof.save.station.grain = g; Hof.save.stars += stars; Hof.persist(); };
  // Verladestation am Bauernhof (#175, Michael 17.12.): farm.load = { done: 1 = gebaut, z: Zwischenstand beim Bauen } (fehlt = nicht gebaut).
  // Bauen geht erst, wenn das Silo am eigenen Bahnhof steht (Hof.loadOpen()).
  Hof.loadOpen = function () { const e = Hof.save.station && Hof.save.station.ext; return !!(e && typeof e === 'object' && (e.silo | 0)); };
  // Gleis zum Bauernhof (#177): farm.rail = { done, z } (fehlt = nicht gelegt). Wer die Verladestation schon gebaut hat, hat das Gleis auch (alte Testspielstände).
  Hof.farmRail = function () { const f = Hof.save.farm.rail, l = Hof.save.farm.load; const done = (f && f.done) || (l && l.done) ? 1 : 0; return { done, z: !done && f && f.z && typeof f.z === 'object' ? f.z : null }; };
  Hof.setFarmRail = function (z) { Hof.load(); if (Hof.farmRail().done) return; Hof.save.farm.rail = z ? { z } : {}; Hof.persist(); };
  Hof.finishFarmRail = function (stars) { Hof.load(); if (Hof.farmRail().done) return; Hof.save.farm.rail = { done: 1 }; Hof.save.stars += stars; Hof.persist(); };
  // Straßenbau in der eigenen Stadt (#185, Michael 17.12.): 3 Abschnitte nacheinander, Start im Bauwagen (Plan an der Wand)
  Hof.ROAD_KEYS = ['haupt', 'quer', 'kreuzung'];
  Hof.roads = function () { const r = Hof.save.roads || {}; return { done: Array.isArray(r.done) ? r.done.filter(k => Hof.ROAD_KEYS.includes(k)) : [], z: r.z && typeof r.z === 'object' ? r.z : null }; };
  Hof.roadNext = function () { const d = Hof.roads().done; return Hof.ROAD_KEYS.find(k => !d.includes(k)) || null; };
  Hof.setRoadWork = function (z) { Hof.load(); const r = Hof.roads(); Hof.save.roads = z ? { done: r.done, z } : { done: r.done }; Hof.persist(); };
  Hof.finishRoad = function (key, stars) { Hof.load(); const r = Hof.roads(); if (r.done.includes(key)) return; Hof.save.roads = { done: r.done.concat([key]) }; Hof.save.stars += stars; Hof.persist(); };
  Hof.loadStation = function () { const f = Hof.save.farm.load; return f && typeof f === 'object' ? { done: f.done ? 1 : 0, z: f.z && typeof f.z === 'object' ? f.z : null } : { done: 0, z: null }; };
  Hof.setLoadStation = function (z) { Hof.load(); const f = Hof.loadStation(); if (f.done) return; if (z) f.z = z; else delete f.z; Hof.save.farm.load = f; Hof.persist(); };
  Hof.finishLoadStation = function (stars) { Hof.load(); const f = Hof.loadStation(); if (f.done) return; Hof.save.farm.load = { done: 1 }; Hof.save.stars += stars; Hof.persist(); };
  // Güterbahnhof: Bauschritt fertig (Sterne gibt es nur beim ersten Mal; in anderen Städten keine Sterne, #136)
  Hof.finishStationStep = function (step, stars) {
    Hof.load(); const s = Hof.station(); if (STADT) stars = 0; delete s.board; delete s.bed; delete s.rail; delete s.sw; delete s.crane;
    if ((s.step | 0) < step) { s.step = step; Hof.save.stars += stars; }
    Hof.persist();
  };

  // Möbel im Wohnhaus speichern: Liste [{ k, x, y }] (x/y je 0–1 im Zimmer), gleiche Möbel dürfen mehrfach vorkommen
  Hof.setHome = function (list, where, layout) {  // where = 'farm' für das Bauernhaus, sonst Wohnhaus; layout = Haustyp, für den die Etagen gelten (save.home.layout, fehlt = altes Haus)
    Hof.load();
    if (layout && where !== 'farm') Hof.save.home.layout = layout;
    Hof.save[where === 'farm' ? 'farm' : 'home'].items = list.slice(0, 60).map(i => Object.assign({ k: i.k, x: Math.round(i.x * 1000) / 1000, y: Math.round(i.y * 1000) / 1000 }, i.f ? { f: i.f } : {}, i.r ? { r: i.r & 3 } : {}));   // f = Etage (fehlt = unten), r = gedreht (0–3 × 90°)
    Hof.persist();
  };

  Hof.addHay = function (n) {
    Hof.load(); Hof.save.hay = Math.max(0, Hof.save.hay + n); Hof.persist();
    return Hof.save.hay;
  };

  Hof.load();
  // Browser bitten, den Speicher nicht von selbst zu leeren (wirkt nicht überall, schadet nicht)
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

  // Schatzsuche (Michael 30.12.): save.museum.fund { kiste: gefunden, noch nicht ausgestellt; vitrine: ausgestellt; niete: Nieten in Folge je Fundart; stelle: ausgeloste Funde je angefangener Grube; truhe: 1 = aufgeschlossen }.
  // Erst wenn das Museum fertig ist (step 3), vorher liefert es null und es liegt kein Schatz im Boden. Liest den Stand frisch und schreibt NUR diesen Teil (und Sterne):
  // so geht auch ein Fund in einer Bauwagen-Stadt nicht verloren, wo Hof.persist() sonst nur save.cities übernimmt.
  Hof.museumFund = function (fn) {
    const old = get(KEY), s = parse(old); if (!s || !s.museum || (s.museum.step | 0) < 3) return null;
    const f = Object.assign({}, s.museum.fund), list = a => Array.isArray(a) ? a.filter((k, i) => typeof k === 'string' && a.indexOf(k) === i) : [], obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    f.vitrine = list(f.vitrine); f.kiste = list(f.kiste).filter(k => !f.vitrine.includes(k)); f.niete = obj(f.niete); f.stelle = obj(f.stelle); s.museum.fund = f;
    if (fn) { const st = s.stars, r = fn(f, s); put(BACKUP, old); if (!put(KEY, JSON.stringify(s))) Hof.problem = 'speichern'; if (s.stars !== st) Hof.save.stars = s.stars; Hof.save.museum = s.museum; return r === undefined ? f : r; }
    return f;
  };
  // Schatz aus der Kiste in seine Vitrine: 1 Stern, für den letzten 5 dazu. Gibt { alle } zurück
  Hof.placeTreasure = function (key, n) { return Hof.museumFund((f, s) => { if (!f.kiste.includes(key)) return { alle: false, neu: false }; f.kiste = f.kiste.filter(k => k !== key); f.vitrine.push(key); const alle = f.vitrine.length >= n; s.stars = (s.stars | 0) + 1 + (alle ? 5 : 0); return { alle, neu: true }; }); };
  Hof.openChest = function () { return Hof.museumFund((f, s) => { if (f.truhe) return false; f.truhe = 1; s.stars = (s.stars | 0) + 1; return true; }); };

  // Nur in der Testversion (raw.githack.com): ?sterne=50 setzt Sterne, ?heu=10 setzt Heu, ?bau=0 setzt den Hausbau zurück, ?haus=0 das Wohnhaus – zum Ausprobieren.
  // In der echten App (github.io) hat das keine Wirkung.
  if (/githack\.com$/.test(location.hostname)) {
    const q = new URLSearchParams(location.search);
    if (q.has('sterne')) { Hof.save.stars = Math.max(0, parseInt(q.get('sterne'), 10) || 0); Hof.persist(); }
    if (q.has('heu')) { Hof.save.hay = Math.max(0, parseInt(q.get('heu'), 10) || 0); Hof.persist(); }
    if (q.has('bau')) { Object.assign(Hof.save.house, { step: Math.max(0, Math.min(5, parseInt(q.get('bau'), 10) || 0)), pick: false }); Hof.persist(); }   // Hausbau-Schritt setzen
    if (q.has('haustyp')) { const t = Math.max(0, parseInt(q.get('haustyp'), 10) || 0); Object.assign(Hof.save.house, { type: t, maxType: Math.max(t, Hof.save.house.maxType | 0) }); Hof.persist(); }   // Haustyp (0 klein, 1 groß)
    if (q.has('moebel')) { Hof.save.home.items = [{ k: 'bed', x: .9, y: .1 }, { k: 'sofa', x: .1, y: .5 }, { k: 'tv', x: .2, y: .05 }, { k: 'tub', x: .9, y: .9 }]; Hof.persist(); }   // ein paar Möbel fürs Umzug-Testen
    if (q.has('wache')) { Hof.save.house.towerDone = true; Hof.save.fire = Object.assign(Hof.save.fire || {}, { step: Math.max(0, Math.min(5, parseInt(q.get('wache'), 10) || 0)) }); Hof.persist(); }   // Feuerwache: freischalten und Bauschritt setzen
    if (q.has('einsaetze')) { const n = parseInt(q.get('einsaetze'), 10) || 0, all = ['katze', 'muell', 'haus', 'baum', 'unfall', 'ball', 'ast', 'klein'];   // Feuerwache: so viele Einsätze gelten als geschafft (Anbau wieder zu)
      Hof.save.fire = Object.assign(Hof.save.fire || {}, { done: all.slice(0, Math.max(0, n)), annex: 0 }); Hof.persist(); }
    if (q.has('anbau')) { Hof.save.house.towerDone = true; Hof.save.fire = (n => Object.assign(Hof.save.fire || {}, { step: 5, unlocked: true, annex: n >= 3 ? 2 : 1, annexStep: Math.min(2, n) }))(Math.max(0, Math.min(3, parseInt(q.get('anbau'), 10) || 0))); Hof.persist(); }   // Anbau: Teil 0–2 setzen, 3 = Anbau fertig
    if (q.has('rettung')) { Hof.save.rescue = { step: Math.max(0, Math.min(6, parseInt(q.get('rettung'), 10) || 0)) }; Hof.persist(); }   // Dino-Fund gilt dann als noch nicht gefunden   // Rettungswache: Bauschritt setzen, Zwischenstand weg
    if (q.has('bahnhof')) { Hof.save.station = { step: Math.max(0, Math.min(5, parseInt(q.get('bahnhof'), 10) || 0)) }; Hof.persist(); }   // Güterbahnhof: Bauschritt setzen, Zwischenstand weg
    if (q.has('polizei')) { Hof.save.station = Object.assign({}, Hof.save.station, { step: 5 }); Hof.save.rescue = Object.assign({}, Hof.save.rescue, { step: 6 }); Hof.save.police = { step: Math.max(0, Math.min(5, parseInt(q.get('polizei'), 10) || 0)) }; Hof.persist(); }   // Polizeiwache: ?polizei=0..5 (Bahnhof und Rettungswache gelten als fertig)
    if (q.has('zentrale') || q.has('umgezogen')) { Hof.save.house.towerDone = true; Hof.save.station = Object.assign({}, Hof.save.station, { step: 5 }); Hof.save.fire = Object.assign({}, Hof.save.fire, { step: 5, unlocked: true }); Hof.save.rescue = Object.assign({}, Hof.save.rescue, { step: 6 }); Hof.save.police = Object.assign({}, Hof.save.police, { step: 5 }); Hof.save.hq = { step: Math.max(0, Math.min(5, parseInt((q.get('zentrale') || '5'), 10) || 0)) }; Hof.persist(); }   // Hauptwache: ?zentrale=0..5 (alle drei Wachen gelten als fertig)
    if (q.has('umgezogen')) { const p = Hof.hq(); p.step = 5; p.moved = q.get('umgezogen').split(',').filter(k => ['police', 'fire', 'rescue'].includes(k)); delete p.mv; delete p.mvf; delete p.mvr; if (p.moved.length) { const f = Hof.save.fire = Object.assign({ step: 5 }, Hof.save.fire); f.unlocked = true; f.annex = 2; } Hof.persist(); }   // Hauptwache: ?umgezogen=police (Dienste, die schon umgezogen sind; leer = keiner)
    if (q.has('museum')) { const p = Hof.hq(); Hof.save.fire = Object.assign({}, Hof.save.fire, { step: 5, unlocked: true, annex: 2 }); Hof.save.house.towerDone = true; Hof.save.station = Object.assign({}, Hof.save.station, { step: 5 }); Hof.save.rescue = Object.assign({}, Hof.save.rescue, { step: 6 }); Hof.save.police = Object.assign({}, Hof.save.police, { step: 5 });   // Museum: ?museum=0..3 (alles davor gilt als fertig, Polizei und Feuerwehr umgezogen)
      p.step = 5; p.moved = [...new Set((p.moved || []).concat(['police', 'fire']))]; Hof.save.museum = { step: Math.max(0, Math.min(3, parseInt(q.get('museum'), 10) || 0)) }; Hof.persist(); }
    if (q.has('autowerkstatt')) { const p = Hof.hq(); Hof.save.fire = Object.assign({}, Hof.save.fire, { step: 5, unlocked: true, annex: 2 }); Hof.save.house.towerDone = true; Hof.save.station = Object.assign({}, Hof.save.station, { step: 5 }); Hof.save.rescue = Object.assign({}, Hof.save.rescue, { step: 6 }); Hof.save.police = Object.assign({}, Hof.save.police, { step: 5 });   // Autowerkstatt: ?autowerkstatt=0..4 (alles davor gilt als fertig, alle drei Dienste umgezogen)
      p.step = 5; p.moved = ['police', 'fire', 'rescue']; Hof.save.workshop = { step: Math.max(0, Math.min(4, parseInt(q.get('autowerkstatt'), 10) || 0)) };
      if (q.has('teile') || q.has('fotos') || q.has('werkzeug')) { let n = Math.max(0, Math.min(38, parseInt(q.get('teile'), 10) || 0)); const C = [['oldtimer', 5, 1, 0, 0, 0], ['pickup', 9, 2, 0, 1, 2], ['rennwagen', 7, 0, 1, 0, 1], ['monster', 8, 1, 0, 4, 3], ['dino', 9, 2, 0, 2, 0]], done = [];   // Innenraum: ?teile=0..38 (eingebaute Teile an den eigenen Autos, 3 Pakete liegen bereit; 5, 14, 21, 29, 38 = Auto fertig), ?fotos=0..12, ?werkzeug=0..6 (neue Werkzeuge)
        while (done.length < 5 && n >= C[done.length][1]) { const [k, m, w, r, c, s] = C[done.length]; n -= m; done.push({ k, w, r, c, s }); } const W = Math.max(0, Math.min(6, parseInt(q.get('werkzeug'), 10) || 0));
        Hof.save.workshop.ops = { own: { p: n, b: q.has('teile') && done.length < 5 ? 3 : 0, w: 1, r: 0, done }, nw: W, nt: 1, fo: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].slice(0, Math.max(0, parseInt(q.get('fotos'), 10) || 0)) }; }
      Hof.persist(); }
    if (q.has('dinos')) { const L = q.get('dinos').split(','), C = { stego: 'A', ptero: 'B', diplo: 'C', trice: 'D' }; Hof.save.rescue = Object.assign({}, Hof.save.rescue, L.includes('trex') ? { step: 6, dino: { s: 2 } } : { step: 0, dino: null }); Hof.save.cities = Hof.save.cities || {};   // Museum: ausgegrabene Dinos, z. B. ?dinos=trex,stego (leer = keine)
      for (const k in C) { const c = Hof.save.cities[C[k]] = Hof.save.cities[C[k]] || {}; c.rescue = L.includes(k) ? { step: 2, dino: { s: 2 } } : { step: 0 }; } Hof.persist(); }
    if (q.has('funde') || q.has('kiste')) { const L = k => (q.get(k) || '').split(',').filter(Boolean); Hof.museum().fund = { vitrine: L('funde'), kiste: L('kiste') }; Hof.persist(); }   // Museum: Schätze in den Vitrinen und in der Kiste, z. B. ?funde=ei,truhe&kiste=auto
    if (q.has('klinik')) { Hof.save.house.towerDone = true; Hof.save.station = Object.assign({}, Hof.save.station, { step: 5 }); Hof.save.fire = Object.assign({}, Hof.save.fire, { step: 5, unlocked: true }); Hof.save.rescue = Object.assign({}, Hof.save.rescue, { step: 6 }); Hof.save.police = Object.assign({}, Hof.save.police, { step: 5 }); const p = Hof.hq(); p.step = 5; if (!Hof.hqMoved('police')) p.moved = (Array.isArray(p.moved) ? p.moved : []).concat(['police']); Hof.save.clinic = { step: Math.max(0, Math.min(4, parseInt(q.get('klinik'), 10) || 0)) }; Hof.persist(); }   // Krankenhaus: ?klinik=0..4 (Umbauschritt; die Polizei gilt als umgezogen)
    if (q.has('dieb')) { const st = ['bring', 'zelle', 'reue', 'frei'].includes(q.get('dieb')) ? q.get('dieb') : null; Hof.save.police = Object.assign({}, Hof.save.police, { step: 5 }); if (st) Hof.save.police.thief = { e: q.get('wer') || 'keksdieb', look: { h: 0, c: 2, s: 0, t: 0, p: 1, k: 1 }, st, w: ['apple', 'blanket'], n: st === 'reue' || st === 'frei' ? 2 : 0 }; else delete Hof.save.police.thief; Hof.persist(); }   // Polizeiwache: ?dieb=bring|zelle|reue|frei|0, dazu &wer=raddieb|schmierer|blumendieb
    if (q.has('rampe')) { const st = Hof.save.station; st.ext = Object.assign(st.ext && typeof st.ext === 'object' ? st.ext : {}, { ramp: q.get('rampe') === '1' ? 1 : 0 }); delete st.ext.rp; if (q.get('rampe') === '0') st.ops = Object.assign(st.ops && typeof st.ops === 'object' ? st.ops : {}, { rounds: Math.max(6, (st.ops && st.ops.rounds) | 0) }); Hof.persist(); }   // Güterbahnhof: Autorampe ?rampe=0 (frei, noch bauen) / 1 (gebaut)
    if (q.has('park')) { const st = Hof.save.station; st.ext = Object.assign(st.ext && typeof st.ext === 'object' ? st.ext : {}, { ramp: 1, park: { step: Math.max(0, Math.min(3, parseInt(q.get('park'), 10) || 0)) } }); Hof.persist(); }   // Güterbahnhof: Parkfläche ?park=0..3 (Rampe gilt als gebaut)
    if (q.has('strassen')) { const n = Math.max(0, Math.min(3, parseInt(q.get('strassen'), 10) || 0)); Hof.save.roads = { done: Hof.ROAD_KEYS.slice(0, n) }; Hof.persist(); }   // Straßenbau: ?strassen=0..3 (so viele Abschnitte fertig)
    if (q.has('gleis')) { Hof.save.farm.rail = q.get('gleis') === '1' ? { done: 1 } : {}; if (q.get('gleis') !== '1') Hof.save.farm.load = {}; Hof.persist(); }   // Gleis zum Hof: ?gleis=0 (nicht gelegt, auch keine Verladestation) / 1 (gelegt)
    if (q.has('verlade')) { Hof.save.farm.load = q.get('verlade') === '1' ? { done: 1 } : {}; Hof.persist(); }   // Verladestation am Hof: ?verlade=0 (nicht gebaut) / 1 (gebaut)
    if (q.has('korn')) {   // Getreide: ?korn=voll|leer (Silo gebaut) bzw. ?korn=ohne (Silo noch nicht gebaut); Bahnhof, Rampe, Parkfläche und alle Spiele gelten als fertig (kurzer Testlink, lange Links werden auf GitHub nicht anklickbar)
      const k = q.get('korn'), st = Hof.save.station = Object.assign({}, Hof.save.station, { step: 5, menu: { done: ['farbe', 'wuerfel', 'rechnen', 'autos', 'autozug', 'rangieren', 'verteilen'] } });
      st.ext = { ramp: 1, park: { step: 3 } }; if (k !== 'ohne') st.ext.silo = 1;
      if (k === 'ohne') delete st.grain; else if (k === 'auftrag' || k === 'bereit') { st.grain = { ph: k, crop: 'corn', n: 1, f: 0 }; Hof.save.farm.rail = { done: 1 }; Hof.save.farm.load = { done: 1 }; Hof.save.field = Object.assign({}, Hof.save.field, { stage: 'ripe', crop: 'wheat' }); }
      else st.grain = { ph: k === 'leer' ? 'leer' : 'voll', crop: 'wheat', n: 0 };
      if (k === 'leer') { Hof.save.farm.load = {}; Hof.save.farm.rail = {}; }   // Gleis und Verladestation am Hof noch nicht gebaut (#175, #177)
      Hof.persist(); }
    if (q.has('gespielt')) { const st = Hof.save.station; st.menu = { done: q.get('gespielt').split(',').map(x => x.trim()).filter(Boolean) }; Hof.persist(); }   // Güterbahnhof-Menü: ?gespielt=farbe,wuerfel (diese Spiele gelten als geschafft; leer = keins; alle: farbe,wuerfel,autos,rechnen,autozug,rangieren)
    if (q.has('runden')) { const st = Hof.save.station; st.ops = Object.assign(st.ops && typeof st.ops === 'object' ? st.ops : {}, { rounds: Math.max(0, parseInt(q.get('runden'), 10) || 0) }); Hof.persist(); }   // Güterbahnhof: so viele Betriebs-Runden gelten als gespielt (Rampe frei ab 6)
    if (q.has('staedte')) { Hof.save.cities = {}; Hof.persist(); }   // Bauwagen-Buch: alle anderen Städte leer
    CITY_IDS.forEach(id => { if (q.has('stadt' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]); c.station = { step: Math.max(0, Math.min(5, parseInt(q.get('stadt' + id), 10) || 0)) }; Hof.persist(); }   // ?stadtA=3: Bahnhof in Stadt A bei Schritt 3
      if (q.has('wache' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]); c.fire = { step: Math.max(0, Math.min(5, parseInt(q.get('wache' + id), 10) || 0)) }; Hof.persist(); }   // ?wacheA=3: Feuerwache in Stadt A bei Schritt 3
      if (q.has('rampe' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]); c.station = Object.assign({ step: 5 }, c.station, { ext: q.get('rampe' + id) === '1' ? { ramp: 1 } : {} }); Hof.persist(); }   // ?rampeA=0|1: Autorampe in Stadt A (Bahnhof dort fertig)
      if (q.has('rettung' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]); c.rescue = { step: Math.max(0, Math.min(6, parseInt(q.get('rettung' + id), 10) || 0)) }; Hof.persist(); }   // ?rettungA=3: Rettungswache in Stadt A bei Schritt 3
      if (q.has('polizei' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]); c.police = { step: Math.max(0, Math.min(5, parseInt(q.get('polizei' + id), 10) || 0)) }; Hof.persist(); }   // ?polizeiA=3: Polizeiwache in Stadt A bei Schritt 3
      if (q.has('anbau' + id)) { const c = Hof.save.cities[id] = Object.assign({}, Hof.save.cities[id]), n = Math.max(0, Math.min(3, parseInt(q.get('anbau' + id), 10) || 0)); c.fire = Object.assign({ step: 5 }, c.fire, { annexStep: Math.min(2, n), annex: n >= 3 ? 2 : 0 }); Hof.persist(); } });   // ?anbauA=0..3: Anbau in Stadt A (3 = fertig)
    if (q.has('haus')) { Hof.save.home = { unlocked: q.get('haus') === '1', items: [] }; Hof.persist(); }   // Wohnhaus: ?haus=0 zu und leer, ?haus=1 offen und leer
  }
})();
