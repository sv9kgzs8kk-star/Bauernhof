/* FAHRZEUGWAHL bei Alarm in der Hauptwache (Michael 27.12./29.12.): Welche Fahrzeuge braucht dieser Einsatz? Prüfen mit: node hauptwache/pruefen.js
   Plätze: 0 Polizeiauto, 1 Löschfahrzeug, 2 Drehleiter, 3 Rüstwagen, 4 Rettungswagen. CLUE je Einsatz: [was passiert ist, was wir brauchen]. Neue Einsätze hier eintragen.
   Der erste Satz sagt nur, was los ist (Denkaufgabe); der zweite kommt nach einem Fehler. EXTRA = besondere Antwort für ein naheliegendes, aber falsches Fahrzeug. */
// Gemeinsame Einsätze mehrerer Dienste (Michael 29.12.): neue hier eintragen (veh = Plätze, page = Ordner in hauptwache/spiele/), dazu CLUE unten und ein Bild in drawGemeinsamIcon
const GEMEINSAM = { riesenrad: { word: 'riesenrad', veh: [0, 2, 4], page: 'riesenrad' } };
if (typeof WORDS !== 'undefined') Object.assign(WORDS, { riesenrad: ['RIESENRAD', 'Das Riesenrad steht still'] });
function drawGemeinsamIcon(F, x, y, key) {                             // 28 × 18 für Tafel und Monitor
  F('#8fd0f5', x, y, 28, 18); F('#d8c49a', x, y + 15, 28, 3); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; F('#ffffff', x + Math.round(14 + Math.cos(a) * 6), y + Math.round(8 + Math.sin(a) * 6), 1, 1); }
  for (let j = 1; j < 9; j++) { F('#d0483e', x + 14 - Math.round(j * .55), y + 7 + j, 1, 1); F('#d0483e', x + 14 + Math.round(j * .55), y + 7 + j, 1, 1); } [['#e53935', 9, 3], ['#ffd23f', 14, 1], ['#2a6fdb', 19, 3], ['#3f9a3f', 7, 8], ['#8e44ad', 21, 8], ['#e67e22', 9, 12], ['#2fa3a3', 19, 12]].forEach(([c, a, b]) => F(c, x + a - 1, y + b, 3, 2));
}
const WahlLogik = (() => {
  const HINT_AT = 2, PLATZ = { lf: 1, dlk: 2, rw: 3 }, HOCH = 'Wir müssen hoch hinauf!', WASSER = 'Wir brauchen Wasser zum Löschen!', HILFE = 'Hier ist jemand verletzt oder krank!', REGELN = 'Jemand muss auf den Verkehr aufpassen!', DIEB = 'Wir müssen den Dieb finden!';
  const NAME = ['Das Polizeiauto', 'Das Löschfahrzeug', 'Die Drehleiter', 'Der Rüstwagen', 'Der Rettungswagen'];
  const WHY = ['Das Polizeiauto hilft bei Dieben und im Verkehr.', 'Das Löschfahrzeug hat Wasser, Kettensäge und Rettungsschere.', 'Die Drehleiter fährt, wenn wir hoch hinauf müssen.', 'Der Rüstwagen hat Seilwinde, Bindemittel und Sprungtuch.', 'Der Rettungswagen hilft Kranken und Verletzten.'];
  const CLUE = {
    katze: ['Eine Katze sitzt oben im Baum und kommt nicht mehr herunter!', HOCH], ball: ['Ein Ball liegt oben auf dem Dach!', HOCH],
    haus: ['Ein hohes Haus brennt! Oben am Fenster wartet jemand auf die Leiter!', 'Wir brauchen Wasser und eine lange Leiter!'], gross: ['Ein großes Haus brennt! Oben wartet jemand auf das Sprungtuch!', 'Wir brauchen Wasser und das Sprungtuch!'],
    klein: ['Ein kleines Haus brennt!', WASSER], muell: ['Eine Mülltonne brennt!', WASSER],
    unfall: ['Ein Auto ist gegen eine Laterne gefahren. Die Tür klemmt!', 'Wir brauchen die Rettungsschere!'], baum: ['Ein Baum ist auf die Straße gefallen!', 'Wir brauchen die Kettensäge!'], ast: ['Ein dicker Ast liegt auf einem Auto!', 'Wir brauchen Kettensäge und Rettungsschere!'],
    oel: ['Auf der Straße ist Öl ausgelaufen!', 'Wir brauchen das Bindemittel!'], graben: ['Ein Auto ist in den Graben gerutscht!', 'Wir brauchen die Seilwinde!'],
    fahrrad: ['Ein Junge ist vom Fahrrad gefallen. Sein Knie tut weh!', HILFE], oma: ['Oma ist hingefallen und kann nicht aufstehen!', HILFE], fussball: ['Ein Mädchen hat sich beim Fußball am Fuß verletzt!', HILFE], biene: ['Eine Biene hat den Bauern gestochen!', HILFE],
    baustelle: ['Einem Bauarbeiter ist ein Stein auf den Fuß gefallen!', HILFE], teich: ['Ein Kind war im Teich. Jetzt friert es ganz doll!', HILFE], bahnhof: ['Dem Lokführer ist ganz schwindelig!', HILFE], feuerwache: ['Ein Feuerwehrmann hat Rauch eingeatmet und hustet!', HILFE],
    keksdieb: ['In der Bäckerei hat jemand Kekse geklaut!', DIEB], raddieb: ['Jemand hat ein Fahrrad geklaut!', DIEB], blumendieb: ['Jemand hat Blumen aus dem Beet geklaut!', DIEB], schmierer: ['Jemand hat eine Wand vollgeschmiert!', 'Wir müssen herausfinden, wer das war!'],
    ampel: ['Die Ampel ist kaputt! Alle Autos fahren durcheinander!', REGELN], blitzer: ['Vor der Schule fahren die Autos viel zu schnell!', REGELN], kuehe: ['Die Kühe laufen auf der Straße herum!', REGELN], papa: ['Ein Kind hat seinen Papa verloren!', 'Wir müssen den Papa suchen!'],
    fluegel: ['Ein riesiger Windradflügel muss durch die Straßen!', REGELN], lok: ['Eine Lokomotive fährt auf einem Lastwagen durch die Stadt!', REGELN], pruefung: ['Die Kinder machen heute die Fahrradprüfung!', 'Jemand muss die Verkehrsregeln erklären!'],
    riesenrad: ['Das Riesenrad steht still! Oben sitzen Leute fest, unten stehen viele im Weg, und manchen geht es nicht gut!', 'Wir müssen den Platz absperren, hoch hinauf und den Leuten helfen!'] };
  const SPAETER = 'Der Rettungswagen kommt nachher noch dazu.', EXTRA = { haus: { 4: SPAETER }, gross: { 2: 'Die Leiter reicht hier nicht bis nach oben.', 4: SPAETER }, ast: { 4: SPAETER } };
  const plaetze = (srv, veh) => srv === 'all' ? veh.slice() : srv === 'pol' ? [0] : srv === 'res' ? [4] : veh.map(k => PLATZ[k]);
  const start = need => ({ need, pick: [], f: 0, ok: false }), missing = s => s.need.filter(i => !s.pick.includes(i));
  function pick(s, i) { if (s.ok) return ''; if (s.pick.includes(i)) return 'schon'; if (!s.need.includes(i)) { s.f++; return 'falsch'; } s.pick.push(i); s.f = 0; if (!missing(s).length) { s.ok = true; return 'fertig'; } return 'ja'; }
  const wrong = (key, i) => ((EXTRA[key] || {})[i] || WHY[i]) + ' ' + CLUE[key][1], ask = (key, n) => CLUE[key][0] + ' ' + (n > 2 ? 'Welche drei Fahrzeuge brauchen wir?' : n > 1 ? 'Welche zwei Fahrzeuge brauchen wir?' : 'Welches Fahrzeug brauchen wir?');
  return { HINT_AT, NAME, WHY, CLUE, EXTRA, plaetze, start, missing, pick, wrong, ask };
})();
if (typeof module !== 'undefined') module.exports = Object.assign({ GEMEINSAM }, WahlLogik);
