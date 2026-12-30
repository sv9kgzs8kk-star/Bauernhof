/* =====================================================================
   SCHÄTZE und DINOS im Museum (Michael 30.12.) – gemeinsam für das Museum (museum/) und die Schatzsuche in den Bagger-Spielen und beim Grubbern (folgt)
   DINOS: 5 Plätze im Erdgeschoss. Gefunden = Dino geborgen (dino.s 2) ODER Grube der Rettungswache fertig (step ≥ 2): sehr alte Gruben sind älter als der Dino-Fund.
   SCHÄTZE: 12 Vitrinen im Obergeschoss, je 16 × 16 Pixel ('k' = dunkle Linie; damit ist auch der Umriss in der leeren Vitrine gezeichnet, Unterschied immer über die Form).
   art: grube = Baugrube, acker = Grubbern, schutt = Abriss. Ausgestellt: save.museum.fund.vitrine (Liste der Schlüssel; fehlt = alles leer).
   ===================================================================== */
const MUSEUM_DINOS = [{ key: 'trex', city: '' }, { key: 'stego', city: 'A' }, { key: 'ptero', city: 'B' }, { key: 'diplo', city: 'C' }, { key: 'trice', city: 'D' }];
function museumHasDino(save, d) {
  const r = d.city ? save && save.cities && save.cities[d.city] && save.cities[d.city].rescue : save && save.rescue;
  return !!r && ((r.step | 0) >= 2 || ((r.dino && r.dino.s) | 0) >= 2);
}
const museumDinos = save => MUSEUM_DINOS.filter(d => museumHasDino(save, d)).map(d => d.key);

const TREASURES = {
  ei: { art: 'grube', word: 'DINO-EI', say: 'Ein Dino-Ei', pal: { a: '#efe2bd', b: '#b98a55', c: '#cdb98a' }, pic: [
    '......kkkk......', '....kkaaaakk....', '...kaaaabaaak...', '..kaabaaaaaaak..', '..kabbbaaabaak..', '.kaaabaaabbbaak.', '.kaaaaaaaabaaak.', '.kaabaaaaaaaaak.',
    '.kabbbaaaabaaak.', '.kaabaaaabbbaak.', '.kaaaaaaaabaack.', '..kaaabaaaaack..', '..kaabbbaaacck..', '...kaabaaacck...', '....kkaccckk....', '......kkkk......'] },
  ammonit: { art: 'grube', word: 'AMMONIT', say: 'Ein Ammonit, eine Schnecke aus Stein', pal: { a: '#c9a06a', b: '#9a7040' }, pic: [
    '....kkkkkkkk....', '..kkaabaabaakk..', '.kaabaaabaaabak.', '.kbaakkkkkkabaak', 'kaakkaabaabkkabk', 'kabkabaaabaakaak', 'kaakaakkkkabkabk', 'kbakabkabbkakaak',
    'kaakaakakkakkabk', 'kabkabakaaakaaak', 'kaakaabakkkaabkk', '.kbakaabaabaakk.', '.kaabkkkkkkkaabk', '..kaabaabaabaaak', '...kkabaabaabakk', '.....kkkkkkkkk..'] },
  zahn: { art: 'grube', word: 'MAMMUTZAHN', say: 'Ein Zahn von einem Mammut', pal: { a: '#f7efd8', b: '#cdbb8e' }, pic: [
    '................', 'kkkkk...........', 'kaaak.........kk', 'kaaak........kak', 'kaaak........kak', 'kaabk.......kaak', 'kaaabk......kabk', '.kaabk.....kaak.',
    '.kaaabk...kaabk.', '.kkaaabkkkaaak..', '..kaaaabbaabkk..', '..kkaaaaaabbk...', '...kkaaabbbkk...', '....kkkbbkkk....', '......kkkk......', '................'] },
  kristall: { art: 'grube', word: 'KRISTALL', say: 'Ein funkelnder Kristall', pal: { a: '#d7b6f7', b: '#9a5fd0', h: '#ffffff' }, pic: [
    '.......kk.......', '......kabk......', '......kabk......', '.kk..kahabk..kk.', 'kabk.kahabk.kabk', 'kabk.kaaabk.kabk', 'kabbkkaaabkkaabk', 'kaabkkaaabkkabbk',
    '.kabbkaaabkaabk.', '.kaabkaaabkabbk.', '..kabkaaabkabk..', '..kabkaaabkabk..', '.kkkkkkkkkkkkkk.', 'kbbbbbbbbbbbbbbk', '.kbbbbbbbbbbbbk.', '..kkkkkkkkkkkk..'] },
  helm: { art: 'grube', word: 'RITTERHELM', say: 'Ein alter Ritterhelm', pal: { a: '#c3ccd6', b: '#8593a1', r: '#d63a2f' }, pic: [
    '...rrrrrr.......', '..rrrrrrrrr.....', '.rrrkkkkkkkk....', '.rrkaaaaaabbk...', '.rkaaaaaaaabbk..', '.rkaaaaaaaabbk..', '..kaaaaaaaabbk..', '..kkkkkkkkkkkkk.',
    '..kaakkkkkkkkkk.', '..kkkkkkkkkkkkk.', '..kaaaakakakabk.', '..kaaaaakakabk..', '..kaaaakakakbk..', '.kkbbbbbbbbbkkk.', '.kaaaaaaaaaabbk.', '.kkkkkkkkkkkkkk.'] },
  truhe: { art: 'grube', word: 'TRUHE', say: 'Eine Piratentruhe', pal: { a: '#a8652c', b: '#7a4420', g: '#ffd23f' }, pic: [
    '................', '..kkkkkkkkkkkk..', '.kaagaaaaaagaak.', 'kaaagaaaaaagaaak', 'kaaagaaaaaagaaak', 'kbbbgbbbbbbgbbbk', 'kkkkkkkkkkkkkkkk', 'kggggkggggkggggk',
    'kkkkkkgkkgkkkkkk', 'kaaagkgkkgkgaaak', 'kaaagkggggkgaaak', 'kaaagakkkkagaaak', 'kaaagaaaaaagaaak', 'kbbbgbbbbbbgbbbk', 'kkkkkkkkkkkkkkkk', '................'] },
  hufeisen: { art: 'acker', word: 'HUFEISEN', say: 'Ein Hufeisen', pal: { a: '#9aa5b0', h: '#3a444e' }, pic: [
    '..kkkk....kkkk..', '.kaaak....kaaak.', '.kahak....kahak.', '.kaaak....kaaak.', 'kaaak......kaaak', 'kahak......kahak', 'kaaak......kaaak', 'kaaak......kaaak',
    'kahak......kahak', 'kaaakk....kkaaak', '.kaaakk..kkaaak.', '.kkahaakkaahakk.', '..kkaaaaaaaakk..', '...kkaahhaakk...', '.....kkkkkk.....', '................'] },
  muenze: { art: 'acker', word: 'GOLDMÜNZE', say: 'Eine alte Goldmünze', pal: { a: '#fff0a0', g: '#ffd23f', b: '#c98f1a', h: '#fff6c8' }, pic: [
    '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaggggggaak..', '.kaggggkkggggak.', '.kagggkhhkgggak.', 'kaggkkkhhkkkggak', 'kagkhhhhhhhhkgak', 'kaggkhhhhhhkggbk',
    'kagggkhhhhkgggbk', 'kaggkhhhhhhkggbk', 'kaggkhkkkkhkggbk', '.kagkkggggkkgbk.', '.kaggggggggggbk.', '..kaaggggggbbk..', '...kkbbbbbbkk...', '.....kkkkkk.....'] },
  glocke: { art: 'acker', word: 'KUHGLOCKE', say: 'Eine alte Kuhglocke', pal: { a: '#e0a83c', b: '#a8701c', h: '#ffe08a', d: '#5c6b7a' }, pic: [
    '......kkkk......', '.....k....k.....', '.....k....k.....', '....kkkkkkkk....', '...kaaaaaabbk...', '...kahaaaabbk...', '..kaahaaaaabbk..', '..kahaaaaaabbk..',
    '..kahaaaaaabbk..', '.kaahaaaaaaabbk.', '.kahaaaaaaaabbk.', '.kahaaaaaaaabbk.', 'kaaaaaaaaaaabbbk', 'kkkkkkkkkkkkkkkk', '......kddk......', '.......kk.......'] },
  meteorit: { art: 'acker', word: 'METEORIT', say: 'Ein Stein aus dem Weltall', pal: { a: '#7d7488', b: '#4d4558' }, pic: [
    '..........kkk...', '......kkkkaaakk.', '....kkaaaaaaaaak', '...kaaakkaaaabak', '..kaaakbbkaaabbk', '.kaaaakbbkaabbbk', '.kaaaaakkaaakkbk', 'kaakkaaaaaakbbkk',
    'kakbbkaaaaakbbk.', 'kakbbkaaaaaakkk.', 'kaakkaaakkaabbk.', 'kaaaaaakbbkabk..', '.kbaaaaakkabbk..', '.kkbbaaaaabbk...', '...kkbbbbbkk....', '.....kkkkk......'] },
  schluessel: { art: 'schutt', word: 'SCHLÜSSEL', say: 'Ein alter Schlüssel', pal: { a: '#e8b93c', b: '#b07f1c' }, pic: [
    '.....kkkkkk.....', '....kaaaaaak....', '...kaakkkkaak...', '...kak....kak...', '...kak....kak...', '...kaakkkkabk...', '....kaaaabbk....', '.....kkabkk.....',
    '......kabk......', '......kabk......', '......kabkkkk...', '......kaaaaak...', '......kabkkkk...', '......kaaaak....', '......kabkkk....', '......kkkk......'] },
  auto: { art: 'schutt', word: 'BLECHAUTO', say: 'Ein altes Blechauto', pal: { a: '#e0483c', b: '#a02a20', f: '#a8dcf5', g: '#ffe08a', w: '#c3ccd6' }, pic: [
    '................', '................', '...kkkkkkkk.....', '..kffkkffffk....', '..kffkkfffffk...', '.kfffkkffffffk..', 'kkkkkkkkkkkkkkkk', 'kaaaaaaaaaaaaggk',
    'kaaaaaakkaaaaggk', 'kaaaaaaaaaaaaaak', 'kbbkkkbbbbkkkbbk', 'kkkwwwkkkkwwwkkk', '..kwkwk..kwkwk..', '..kwwwk..kwwwk..', '...kkk....kkk...', '................'] },
};
const TREASURE_KEYS = Object.keys(TREASURES);
// Schatz zeichnen, u = Pixelgröße; line = { k: Linie, f: Fläche } zeichnet nur den Umriss (leere Vitrine)
function drawTreasure(F, key, x, y, u = 1, line) {
  const T0 = TREASURES[key]; T0.pic.forEach((row, j) => { for (let i = 0; i < 16; i++) { const c = row[i]; if (c !== '.') F(line ? c === 'k' ? line.k : line.f : c === 'k' ? '#2b1d12' : T0.pal[c], x + i * u, y + j * u, u, u); } });
}
const museumShown = save => { const f = save && save.museum && save.museum.fund, v = f && Array.isArray(f.vitrine) ? f.vitrine : []; return TREASURE_KEYS.filter(k => v.includes(k)); };
if (typeof module !== 'undefined') module.exports = { MUSEUM_DINOS, museumHasDino, museumDinos, TREASURES, TREASURE_KEYS, drawTreasure, museumShown };
