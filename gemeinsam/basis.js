/* =====================================================================
   GEMEINSAME BASIS für Hof und alle Minispiele:
   Grafik, Sound, Steuerkreuz, Layout, Fahren auf Spuren, Szenen.
   Wird nach sterne.js und vor dem eigenen Spiel-Code eingebunden.
   Benötigt im HTML: <canvas id="game"></canvas>
   ===================================================================== */
const G = 24, T = 12;                        // Zelle (Spur) / Grafik-Kachel in Logik-Pixeln
const DIRS = { up:[0,-1,-Math.PI/2], down:[0,1,Math.PI/2], left:[-1,0,Math.PI], right:[1,0,0] };
const cvs = document.getElementById('game'), ctx = cvs.getContext('2d');
const bg = document.createElement('canvas'), bctx = bg.getContext('2d');
const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden'), hide = id => $(id).classList.add('hidden');
let W, H, gc, gr, particles = [];

function rnd(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
const approach = (v, t, s) => v < t ? Math.min(t, v + s) : Math.max(t, v - s);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2*Math.PI; while (d < -Math.PI) d += 2*Math.PI; return d; };
const pick = a => a[(Math.random()*a.length)|0];
const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
function spawn(x, y, vx, vy, life, col, grav=0) { particles.push({ x, y, vx, vy, life, col, grav }); }
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- Steuerkreuz (wird automatisch in die Seite eingefügt) ---------- */
document.body.insertAdjacentHTML('beforeend', `
<div id="ctrl" class="hidden">
  <div id="info"></div>
  <div id="pad">
    <div></div>
    <div class="pb" data-d="up"><svg viewBox="0 0 10 10"><path d="M5 1 L9 8 L1 8 Z" fill="#5a3d00"/></svg></div>
    <div></div>
    <div class="pb" data-d="left"><svg viewBox="0 0 10 10"><path d="M1 5 L8 1 L8 9 Z" fill="#5a3d00"/></svg></div>
    <div id="padcenter"></div>
    <div class="pb" data-d="right"><svg viewBox="0 0 10 10"><path d="M9 5 L2 1 L2 9 Z" fill="#5a3d00"/></svg></div>
    <div></div>
    <div class="pb" data-d="down"><svg viewBox="0 0 10 10"><path d="M5 9 L9 2 L1 2 Z" fill="#5a3d00"/></svg></div>
    <div></div>
  </div>
</div>`);
// Alle Anzeigen und Knöpfe (.hud) kommen in den Bereich neben bzw. unter dem Spielfeld
// (Anzeigen der Spiele – .gamehud – bleiben oben mittig über dem Spielfeld)
document.querySelectorAll('.hud:not(.gamehud)').forEach(h => $('info').appendChild(h));

/* ---------- Pixel-Symbole statt Emojis ---------- */
// Jedes Symbol: kleine Pixelkarte + Farben; der dunkle Rand wird automatisch ergänzt.
const ICONS = {
  star:  { pal: { y:'#ffd23f', l:'#fff3a8', d:'#e0a800' }, px: [
    '....yy....','....yl....','...yyyy...','yyyylyyyyy','.yyyyyyyy.','..yyyyyd..','..yyyyyd..','.yyy..ydd.','.yy....dd.'] },
  wool:  { pal: { w:'#f3eee2', s:'#c9bfa6' }, px: [
    '...wwww...','.wwwswwww.','.wwsswwww.','wwswwwssww','wswwwsswww','wwwwsswwsw','wwwsswwssw','.wsswwssw.','.wwwwssww.','...wwww..s'] },
  wheat: { pal: { y:'#f6d264', d:'#c9952a', s:'#a87a1c' }, px: [
    '....y.....','...yyd....','..yd.yd...','...yyd....','..yd.yd...','...yyd....','..yd.yd...','....s.....','....s.....','....s.....'] },
  corn:  { pal: { y:'#f2c230', d:'#c79a1a', g:'#5d9a2e', h:'#8fc04a' }, px: [
    '....yy....','...yyyy...','...ydyd...','...dydy...','..gydydg..','..gdydyg..','.hg.yy.gh.','.g..gg..g.','....gg....','....g.....'] },
  raps:  { pal: { y:'#ffd000', l:'#fff59a', g:'#5d9a2e' }, px: [
    '...yy.....','..yllyyy..','...yyyly..','.yy.yyy...','yllyg.....','.yy.g.yy..','....gyly..','....g.yy..','....g.....','....g.....'] },
  sheep: { pal: { w:'#f4f4f4', g:'#7a7a7a', k:'#222' }, px: [
    '..........','...www....','..wwwwwgg.','.wwwwwwgk.','.wwwwwwgg.','..wwwww...','..k..k....'] },
  truck: { pal: { r:'#e03b3b', d:'#8e1f1f', b:'#9fe3ff', k:'#222', w:'#8a6a45' }, px: [
    'wwwwww....','wwwwww.rr.','wwwwww.rbr','rrrrrrrrrr','dddddddddd','.kk...kk..','.kk...kk..'] },
  tractor: { pal: { r:'#d83a3a', d:'#8e1f1f', b:'#9fe3ff', k:'#222', y:'#ffcc00' }, px: [
    '..bbbb....','..b..b....','..b..brrr.','rrrrrrrrry','rrrrrrrrrr','.kkk...kk.','kkkkk.kkkk','.kkk...kk.'] },
  flag:  { pal: { k:'#222', w:'#ffffff', p:'#8a6a45' }, px: [
    'pkwkwkw','pwkwkwk','pkwkwkw','pwkwkwk','p......','p......','p......','p......'] },
  home:  { pal: { r:'#c0392b', w:'#e9dcc0', d:'#7a4a22', b:'#7cc0f0' }, px: [
    '....rr....','...rrrr...','..rrrrrr..','.rrrrrrrr.','rrrrrrrrrr','.wwwwwwww.','.wbbwwddw.','.wbbwwddw.','.wwwwwddw.','.wwwwwddw.'] },
  hay:   { pal: { y:'#e0c060', l:'#f6e3a0', d:'#a8862f', r:'#c0392b' }, px: [
    '.yyyyyyyy.','yylyyyyyly','yyyyyyyyyy','ydyyrydyyy','yyyyryyyyy','yyyydyyyly','.yyyryyyy.'] },
  pause: { pal: { w:'#ffffff' }, px: ['ww.ww','ww.ww','ww.ww','ww.ww','ww.ww','ww.ww'] },
  sound: { pal: { k:'#3a2a10' }, px: [
    '...k......','..kk...k..','kkkk.k..k.','kkkk..k.k.','kkkk..k.k.','kkkk.k..k.','..kk...k..','...k......'], outline: false },
  mute:  { pal: { k:'#3a2a10', r:'#e03b3b' }, px: [
    '...k......','..kk......','kkkk.r..r.','kkkk..rr..','kkkk..rr..','kkkk.r..r.','..kk......','...k......'], outline: false },
  milk:  { pal: { w:'#ffffff', s:'#c8d4dc', b:'#2a6fdb', g:'#9aa8b2' }, px: [
    '..gggg..','..gwwg..','.gwwwwg.','gwwwwwwg','gwbbbbwg','gwbwwbwg','gwbbbbwg','gwwwwwsg','gwwwwwsg','.gggggg.'] },
  fish:  { pal: { o:'#ff8a1f', d:'#d9600a', k:'#222', w:'#fff' }, px: [
    '..........','...ooo...o','.oooooo.oo','owkooddoo.','ooooooooo.','.oooooo.oo','...ooo...o','..........'] },
  saw:   { pal: { o:'#f08c00', d:'#9a5a00', g:'#b8c6d0', s:'#6f7d88', k:'#222' }, px: [
    '..........','.oo.......','oooo......','okoogggggg','oooosssssg','okoogggggg','.oo.......','..........'] },
  tree:  { pal: { g:'#3f8f37', l:'#5cb64f', d:'#24561f', b:'#6b4423' }, px: [
    '...dggd...','..dglggd..','.dgglgggd.','dgggggglgd','dglggggggd','.dgggglgd.','..dggggd..','....bb....','....bb....','...bbbb...'] },
  house: { pal: { r:'#c0392b', d:'#8e1f1f', w:'#e9dcc0', b:'#7a4a22', f:'#9fe3ff' }, px: [
    '....dd....','...drrd...','..drrrrd..','.drrrrrrd.','drrrrrrrrd','.wwwwwwww.','.wffwwbbw.','.wffwwbbw.','.wwwwwbbw.','.wwwwwbbw.'] },
  cow:   { pal: { w:'#ffffff', k:'#222', n:'#f7a8b8', h:'#c9b28a' }, px: [
    'h........h','hkwwwwwwkh','.kwwkkwwk.','.wwwkkwww.','.wkwwwwkw.','.wwwwwwww.','..nnnnnn..','..nknnkn..','...nnnn...'] },
  check: { pal: { g:'#3fa34d' }, px: [
    '........gg','.......ggg','......ggg.','g....ggg..','gg..ggg...','ggggggg...','.ggggg....','..ggg.....'] },
  gear:  { pal: { g:'#9aa8b2', d:'#6f7d88', l:'#c8d4dc' }, px: [
    '...gg.gg...','..gggggggg.','.gglggggdg.','..ggg.ggd..','gggg...gddg','gggg...gddg','..ggg.ggd..','.gggggggdg.','..gggggggg.','...gg.gg...'] },
  trash: { pal: { g:'#c0392b', d:'#8e1f1f', l:'#e86a5a' }, px: [
    '...gggg...','gggggggggg','..........','.gggggggg.','.gldgldgd.','.gldgldgd.','.gldgldgd.','.gldgldgd.','..gggggg..'] },
  finger: { pal: { s:'#f1c27d', d:'#c9965a', b:'#2a5db0' }, px: [
    '...ss.....','...ss.....','...ss.....','...sssss..','.s.ssssss.','.ssssssss.','.ssssssss.','..ssssss..','..dddddd..','..bbbbbb..'] },
  dpad:  { pal: { y:'#ffcc00', d:'#b98800' }, px: [
    '...yyy....','...yyy....','...yyy....','yyyyyyyyy.','yyyyyyyyy.','yyyyyyyyy.','...yyy....','...yyy....','...ddd....'] },
  arrow: { pal: { w:'#ffffff' }, px: [
    '......w...','......ww..','wwwwwwwww.','wwwwwwwwww','wwwwwwwww.','......ww..','......w...'] },
};
const icoCache = {};
function iconURL(name) {
  if (icoCache[name]) return icoCache[name];
  const d = ICONS[name]; if (!d) return '';
  const h = d.px.length, w = Math.max(...d.px.map(r => r.length));
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d'), filled = (x, y) => y >= 0 && y < h && x >= 0 && x < w && d.px[y][x] && d.px[y][x] !== '.';
  if (d.outline !== false) {
    g.fillStyle = '#2a1a08';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++)
      if (!filled(x, y) && (filled(x-1, y) || filled(x+1, y) || filled(x, y-1) || filled(x, y+1))) g.fillRect(x+1, y+1, 1, 1);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (filled(x, y)) { g.fillStyle = d.pal[d.px[y][x]]; g.fillRect(x+1, y+1, 1, 1); }
  return icoCache[name] = c.toDataURL();
}
function setIco(el, name) { if (!el) return; el.dataset.ico = name; el.style.backgroundImage = 'url(' + iconURL(name) + ')'; }
function applyIcons(root = document) { root.querySelectorAll('[data-ico]').forEach(el => setIco(el, el.dataset.ico)); }
applyIcons();

/* ---------- Sound ---------- */
let AC = null, master, engGain, eng, noiseBuf, muted = false;
try { muted = localStorage.getItem('bauernhof.ton') === 'aus'; } catch (e) {}
function initAudio() {
  if (AC) { AC.resume && AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(AC.destination);
    eng = AC.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 48;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
    engGain = AC.createGain(); engGain.gain.value = 0;
    eng.connect(lp); lp.connect(engGain); engGain.connect(master); eng.start();
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.12, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    AC.resume && AC.resume();
  } catch (e) { AC = null; }
}
function tone(f, dur, type='square', vol=0.12, when=0, slideTo=null) {
  if (!AC) return;
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(freqLo, freqHi, vol=0.09, n=3) {
  if (!AC) return;
  for (let i = 0; i < n; i++) {
    const s = AC.createBufferSource(); s.buffer = noiseBuf;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(freqLo, freqHi);
    const g = AC.createGain(); const t = AC.currentTime + i*0.06;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    s.connect(bp); bp.connect(g); g.connect(master); s.start(t);
  }
}
const sfx = {
  crunch() { noise(1500, 2600); },
  clod()   { noise(300, 700, .15); },
  plink()  { [0, .08, .16].forEach(w => tone(rnd(900, 1400), .06, 'sine', .06, w)); },
  honk()   { tone(392, .18, 'square', .1); tone(392, .25, 'square', .1, .25); },
  bonk()   { tone(140, .18, 'triangle', .25, 0, 70); },
  pour()   { tone(300, .6, 'triangle', .08, 0, 700); },
  load()   { tone(523, .12, 'square', .1); tone(784, .2, 'square', .1, .12); },
  win()    { [523,659,784,1047,784,1047].forEach((f,i)=>tone(f, .25, 'square', .1, i*.15)); },
  unlock() { [392,523,659,784,1047].forEach((f,i)=>tone(f, .18, 'triangle', .14, i*.09)); },
  enter()  { tone(330, .15, 'square', .08, 0, 660); },
  click()  { tone(660, .07, 'square', .07); },
  moo()    { tone(150, .5, 'sawtooth', .08, 0, 110); tone(120, .6, 'sawtooth', .06, .35, 95); },
  squirt() { noise(2500, 4000, .06, 1); },
  munch()  { noise(400, 900, .08, 2); },
  baa()    { const f = rnd(300, 380); tone(f, .12, 'sawtooth', .05, 0, f*.9); tone(f*.95, .3, 'sawtooth', .05, .1, f*.8); },
  bark()   { tone(520, .07, 'square', .09, 0, 320); tone(560, .07, 'square', .09, .12, 330); },
  splash() { noise(400, 1400, .1, 4); },
  reel()   { tone(700, .25, 'triangle', .06, 0, 1300); },
  saw()    { noise(900, 2200, .07, 3); tone(110, .18, 'sawtooth', .05, 0, 140); },
  timber() { tone(220, .5, 'triangle', .12, 0, 60); noise(150, 500, .15, 4); },
  beep()   { tone(880, .08, 'square', .06); }
};
function setEngine(on, moving, base = 46) {
  if (!AC) return;
  engGain.gain.setTargetAtTime(on ? (moving ? 0.08 : 0.03) : 0, AC.currentTime, 0.1);
  eng.frequency.setTargetAtTime(moving ? base + 24 : base, AC.currentTime, 0.15);
}
// Ton an/aus – wird gemerkt (gilt für Hof und alle Minispiele)
function setMuted(v) {
  muted = v;
  try { localStorage.setItem('bauernhof.ton', v ? 'aus' : 'an'); } catch (e) {}
  document.querySelectorAll('.mute .ico, .soundico').forEach(x => setIco(x, muted ? 'mute' : 'sound'));
  if (AC) master.gain.value = muted ? 0 : 0.6;
  if (muted) sayStop();
}
document.querySelectorAll('.mute').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setMuted(!muted); }));
document.querySelectorAll('.mute .ico').forEach(x => setIco(x, muted ? 'mute' : 'sound'));

/* ---------- Pixel-Grafik: Kacheln ---------- */
function makeTile(paint) {
  const c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'); const R = (col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  paint(R); return c;
}
const tiles = { grass: [], stubble: [], road: [], path: [], tilled: [], sown: [], sprout: [], straw: [], tall: [], cut: [], swath: [] };
const CROPS = {
  wheat: { emoji: '🌾', grain: ['#f6d264','#e2b23c'], ripe: [], green: [] },
  corn:  { emoji: '🌽', grain: ['#ffb000','#f2c230'], ripe: [], green: [] },
  raps:  { emoji: '🌼', grain: ['#4a3a22','#2e2414'], ripe: [], green: [] },
};
const tilledBase = R => {
  R('#6b4a2b',0,0,T,T);
  for (let y=1;y<T;y+=3) R('#4f3520',0,y,T,1);
  for (let i=0;i<5;i++) R('#8a6440', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
};
for (let v = 0; v < 6; v++) {
  tiles.grass.push(makeTile(R => {
    R('#5cae4a',0,0,T,T);
    for (let i=0;i<10;i++) R(Math.random()<.5?'#4f9a3f':'#72c45d', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  }));
  tiles.stubble.push(makeTile(R => {
    R('#c8a45e',0,0,T,T);
    for (let y=1;y<T;y+=3) for (let x=(y%2);x<T;x+=2) R('#a6843f',x,y,1,1);
    for (let i=0;i<3;i++) R('#ead08a', rnd(0,T-2)|0, rnd(0,T)|0, 2, 1);
  }));
  tiles.straw.push(makeTile(R => {
    R('#d8b56a',0,0,T,T);
    for (let i=0;i<8;i++) { const x = rnd(0,T-3)|0, y = rnd(0,T)|0; R(Math.random()<.5?'#f0d48c':'#b8944a', x, y, 3, 1); }
  }));
  tiles.road.push(makeTile(R => {
    R('#8d6c47',0,0,T,T); R('#76593a',0,3,T,2); R('#76593a',0,8,T,2);
    for (let i=0;i<4;i++) R(Math.random()<.5?'#a5845d':'#6a4f33', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  }));
  tiles.path.push(makeTile(R => {
    R('#b58e5e',0,0,T,T);
    for (let i=0;i<7;i++) R(Math.random()<.5?'#a07a4c':'#c9a676', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  }));
  tiles.tilled.push(makeTile(tilledBase));
  // Wiese: hohes Gras, gemäht, Heureihe (Schwad)
  tiles.tall.push(makeTile(R => {
    R('#3f8f37',0,0,T,T);
    for (let i=0;i<9;i++){ const x = rnd(0,T)|0, top = rnd(0,4)|0; R('#2f6b2a', x, top+2, 1, T-top-2); R('#6fc25a', x, top, 1, 2); R('#9be05a', x, top, 1, 1); }
  }));
  const cutBase = R => { R('#8fcf6a',0,0,T,T); for (let i=0;i<10;i++) R(Math.random()<.5?'#7cbf58':'#a8dc84', rnd(0,T)|0, rnd(0,T)|0, 1, 1); };
  tiles.cut.push(makeTile(cutBase));
  tiles.swath.push(makeTile(R => {
    cutBase(R); R('#a8933f',0,3,T,6); R('#c9b25a',0,4,T,4);
    for (let i=0;i<6;i++) R(Math.random()<.5?'#e0cf7a':'#8f7a32', rnd(0,T-3)|0, 3 + (rnd(0,6)|0), 3, 1);
  }));
  tiles.sown.push(makeTile(R => { tilledBase(R); for (let y=0;y<T;y+=3) for (let x=(rnd(0,2)|0);x<T;x+=3) R('#d9c27a',x,y,1,1); }));
  tiles.sprout.push(makeTile(R => { tilledBase(R); for (let y=0;y<T;y+=3) for (let x=(rnd(0,2)|0);x<T;x+=3) { R('#5fae38',x,y,1,2); R('#9be05a',x,y,1,1); } }));
  CROPS.wheat.ripe.push(makeTile(R => {
    R('#c9952a',0,0,T,T);
    for (let i=0;i<6;i++){ const x = i*2 + (Math.random()<.5?0:1), top = rnd(0,3)|0;
      R('#a87a1c', x, top+3, 1, T-top-3); R('#f6d264', x, top, 1, 3); R('#ffe9a0', x, top, 1, 1); }
  }));
  CROPS.wheat.green.push(makeTile(R => {
    R('#4f8f2f',0,0,T,T);
    for (let i=0;i<6;i++){ const x = i*2 + (Math.random()<.5?0:1), top = rnd(0,3)|0;
      R('#2f6b1f', x, top+2, 1, T-top-2); R('#8fd05a', x, top, 1, 2); }
  }));
  CROPS.corn.ripe.push(makeTile(R => {
    R('#5d8a2a',0,0,T,T);
    for (let x=1;x<T;x+=4){ R('#3f6d1e',x,0,1,T); R('#8fc04a',x+1,rnd(1,5)|0,2,1); R('#8fc04a',Math.max(0,x-1),rnd(6,10)|0,1,1);
      const cy = rnd(2,8)|0; R('#c79a1a',x+1,cy,2,3); R('#f2c230',x+1,cy,1,2); }
  }));
  CROPS.corn.green.push(makeTile(R => {
    R('#4f8f2f',0,0,T,T);
    for (let x=1;x<T;x+=4){ R('#2f6b1f',x,0,1,T); R('#8fd05a',x+1,rnd(1,5)|0,2,1); R('#8fd05a',Math.max(0,x-1),rnd(6,10)|0,1,1); }
  }));
  CROPS.raps.ripe.push(makeTile(R => {
    R('#7d7035',0,0,T,T);
    for (let i=0;i<4;i++) R('#6a5f2b', (rnd(0,T)|0), 0, 1, T);
    for (let i=0;i<12;i++) R('#a39446', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
    for (let i=0;i<6;i++) R('#574d22', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  }));
  CROPS.raps.green.push(makeTile(R => {
    R('#5d9a2e',0,0,T,T);
    for (let i=0;i<16;i++) R(Math.random()<.5?'#ffe14a':'#ffd000', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
    for (let i=0;i<4;i++) R('#fff59a', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  }));
}
const flowerTiles = ['#ff6b8a','#ffd23f','#ffffff','#b48cff'].map(col => makeTile(R => {
  R('#5cae4a',0,0,T,T);
  for (let i=0;i<8;i++) R('#4f9a3f', rnd(0,T)|0, rnd(0,T)|0, 1, 1);
  const x = rnd(2,8)|0, y = rnd(2,8)|0; R(col,x,y,1,1); R(col,x+2,y,1,1); R(col,x+1,y-1,1,1); R(col,x+1,y+1,1,1); R('#ffcc00',x+1,y,1,1);
}));

/* ---------- Pixel-Grafik: Fahrzeuge & Figuren ---------- */
function rotateSprite(base) {
  const S = base.width, h = S/2, O = 34, frames = [], shadows = [];
  const bd = base.getContext('2d').getImageData(0,0,S,S).data;
  for (let k = 0; k < 32; k++) {
    const a = k/32*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
    const o = document.createElement('canvas'); o.width = o.height = O;
    const s = document.createElement('canvas'); s.width = s.height = O;
    const og = o.getContext('2d'), sg = s.getContext('2d');
    const id = og.createImageData(O,O), sd = sg.createImageData(O,O);
    for (let oy=0; oy<O; oy++) for (let ox=0; ox<O; ox++) {
      const cx = ox-O/2+0.5, cy = oy-O/2+0.5;
      const sx = Math.floor(cx*ca + cy*sa + h), sy = Math.floor(-cx*sa + cy*ca + h);
      if (sx<0||sy<0||sx>=S||sy>=S) continue;
      const si = (sy*S+sx)*4; if (bd[si+3] === 0) continue;
      const di = (oy*O+ox)*4;
      id.data[di]=bd[si]; id.data[di+1]=bd[si+1]; id.data[di+2]=bd[si+2]; id.data[di+3]=255;
      sd.data[di+3]=70;
    }
    og.putImageData(id,0,0); sg.putImageData(sd,0,0);
    frames.push(o); shadows.push(s);
  }
  return { frames, shadows };
}
function sprite(S, paint) {
  const b = document.createElement('canvas'); b.width = b.height = S;
  const g = b.getContext('2d'); paint((col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);}); return b;
}
// Fahrzeugfarben (im Scheunen-Shop kostenlos wählbar): d dunkel, m mittel, l hell
const VCOL = {
  red:    { d:'#8e1f1f', m:'#d83a3a', l:'#ef6a6a' },
  green:  { d:'#1f5f2a', m:'#3fa34d', l:'#62c96f' },
  blue:   { d:'#173f80', m:'#2a6fdb', l:'#6aa0f0' },
  yellow: { d:'#a87a00', m:'#f2c230', l:'#ffe066' },
  orange: { d:'#9a4a00', m:'#f08c00', l:'#ffb24d' },
};
function paintTractor(R, ox, oy, pal = VCOL.red) {
  const P = (col,x,y,w,h) => R(col, x+ox, y+oy, w, h);
  P('#1a1a1a',2,1,7,4); P('#1a1a1a',2,17,7,4); P('#444',3,2,5,1); P('#444',3,18,5,1);
  P('#1a1a1a',14,3,4,3); P('#1a1a1a',14,16,4,3);
  P(pal.d,6,6,14,10); P(pal.m,7,7,12,8); P(pal.l,12,7,7,1);
  P('#333',13,8,1,1); P('#333',15,8,1,1);
  P(pal.d,5,5,7,12); P('#f2f2f2',6,6,5,10); P('#cfcfcf',6,14,5,2);
  P('#ffcc00',19,9,1,4);
}
const frameIdx = a => ((Math.round(a/(2*Math.PI)*32) % 32) + 32) % 32;

// Tiere (Seitenansicht, 8×6 Pixel, werden doppelt groß gezeichnet)
const ANIMALS = [
  { id: 'huhn',    need: 3,  pal: { w:'#ffffff', r:'#e23b3b', y:'#ffb000', k:'#222', o:'#ff9a1f' },
    px: ['....r...','...wwky.','ww.www..','wwwwww..','.wwww...','..o.o...'] },
  { id: 'schaf',   need: 9,  pal: { w:'#f4f4f4', g:'#7a7a7a', k:'#222' },
    px: ['..www...','.wwwwwgg','wwwwwwgk','wwwwwwgg','.wwwww..','.k..k...'] },
  { id: 'schwein', need: 18, pal: { p:'#f7a8b8', d:'#d9708a', k:'#222' },
    px: ['......p.','.ppppppp','pppppppk','ppppppdd','.ppppp..','.d..d...'] },
  { id: 'kuh',     need: 30, pal: { w:'#ffffff', k:'#222', n:'#f7a8b8' },
    px: ['k.....kk','wwkkwwww','wkkwwwwk','wwwwkwnn','wwwwww..','.k..k...'] },
  { id: 'pferd',   need: 45, pal: { b:'#8b5a2b', m:'#3b2412', k:'#222' },
    px: ['.....mb.','m....mbb','bbbbbbbk','bbbbbb..','bbbbbb..','b.b..b.b'] },
];
function drawAnimalPix(a, x, y, flip, hop = 0, scale = 2) {
  const w = a.px[0].length;
  a.px.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const ii = flip ? w - 1 - i : i;
    R(a.pal[ch], Math.round(x) + ii*scale, Math.round(y) + j*scale - hop, scale, scale);
  }));
}

function R(col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x|0, y|0, w, h); }
// Rundballen (liegend), x/y = linke obere Ecke, ca. 14×10
function drawBale(x, y) {
  x = Math.round(x); y = Math.round(y);
  R('rgba(0,0,0,.22)', x+2, y+8, 13, 3);
  R('#a8862f', x, y+1, 14, 8); R('#e0c060', x+1, y+1, 12, 7); R('#f6e3a0', x+5, y+2, 7, 1); R('#c0392b', x+9, y+1, 1, 8);
  R('#a8862f', x, y, 5, 10); R('#d9b65a', x+1, y+1, 3, 8); R('#f0d890', x+2, y+3, 1, 4);
}
const ARROW = ['..XXX..','..XXX..','..XXX..','XXXXXXX','.XXXXX.','..XXX..','...X...'];
function drawArrow(x, y) {
  ARROW.forEach((row, j) => [...row].forEach((ch, i) => { if (ch==='X') R('#5a3d00', x+i+1, y+j+1, 1, 1); }));
  ARROW.forEach((row, j) => [...row].forEach((ch, i) => { if (ch==='X') R('#ffd23f', x+i, y+j, 1, 1); }));
}
const DIG = { 0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],
  3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],
  6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111'] };
const STAR = ['00100','01110','11111','01110','01010'];
function drawPix(rows, x, y, col) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '1') R(col, x+i, y+j, 1, 1); })); }
function drawNumber(n, x, y, col) { String(n).split('').forEach((d, i) => drawPix(DIG[d], x + i*4, y, col)); }
// Hindernisse: t Baum, r Stein, p Teich
function drawObstacle(g, o, x, y, pondL, pondR) {
  const B = (col,x2,y2,w,h)=>{g.fillStyle=col;g.fillRect(x+x2,y+y2,w,h);};
  if (o === 't') {
    B('rgba(0,0,0,.28)',5,17,17,5); B('#6b4423',10,14,4,7);
    B('#24561f',4,4,16,12); B('#24561f',6,2,12,16);
    B('#3f8f37',6,4,12,10); B('#3f8f37',8,3,8,13); B('#5cb64f',8,5,4,3); B('#5cb64f',13,9,2,2);
  } else if (o === 'r') {
    B('rgba(0,0,0,.28)',5,15,17,5); B('#4d4d4d',4,8,16,11); B('#8a8a8a',5,7,14,10); B('#b3b3b3',7,8,6,3); B('#6d6d6d',5,15,14,2);
  } else if (o === 'p') {
    B('#2f6fa8', pondL?0:2, 2, G-(pondL?0:2)-(pondR?0:2), G-4); B('#3b82c4', pondL?0:3, 3, G-(pondL?0:3)-(pondR?0:3), G-6);
    B('#7cc0f0',5,8,5,1); B('#7cc0f0',13,14,6,1); B('#7cc0f0',8,17,3,1);
  }
}

/* ---------- Layout (Spielfeld + Steuerkreuz) ---------- */
function layout(recompute = true) {
  const iw = innerWidth, ih = innerHeight, land = iw > ih;
  // Bedienbereich: mit Steuerkreuz breiter; beim Antippen nur für die Anzeigen (mehr Platz fürs Spielfeld)
  const tap = window.NO_PAD || (typeof ctlMode !== 'undefined' && ctlMode === 'tippen');   // NO_PAD: Spiele nur zum Antippen
  const empty = $('info').children.length === 0;     // Spiele beim Antippen: kein Bedienbereich nötig
  const cs = tap ? (empty ? 0 : land ? clamp(Math.min(iw, ih) * 0.3, 170, 260) : clamp(ih * 0.14, 100, 150))
                 : clamp(Math.min(iw, ih) * 0.42, 190, 300);
  const aw = land ? iw - cs : iw, ah = land ? ih : ih - cs;
  if (recompute) {
    // iPad: ca. 12 Zellen auf der kurzen Seite (mehr Überblick); iPhone bleibt bei mind. 44 px pro Zelle
    const cp = Math.max(44, Math.min(aw, ah) / 12);
    gc = Math.max(8, Math.floor(aw / cp)); gr = Math.max(window.MIN_ROWS || 8, Math.floor(ah / cp));   // MIN_ROWS: Hof (#175) braucht 9 Reihen, damit das Gleis oben auch auf dem iPhone quer zu sehen ist
    W = gc*G; H = gr*G; cvs.width = W; cvs.height = H; bg.width = W; bg.height = H;
  }
  const s = Math.min(aw / W, ah / H), cw = W*s, ch = H*s, cl = (aw - cw)/2, ct = (ah - ch)/2;
  Object.assign(cvs.style, { width: cw+'px', height: ch+'px', left: cl+'px', top: ct+'px' });
  document.querySelectorAll('.gamehud').forEach(h => Object.assign(h.style, { left: (cl + cw/2)+'px', top: (ct + 8)+'px', maxWidth: (cw - 16)+'px' }));
  // Bedienbereich: Anzeigen oben bzw. links, Steuerkreuz unten bzw. rechts
  const c = $('ctrl');
  c.classList.toggle('land', land);
  if (land) Object.assign(c.style, { left: aw+'px', top: '0px', width: cs+'px', height: ih+'px' });
  else Object.assign(c.style, { left: '0px', top: ah+'px', width: iw+'px', height: cs+'px' });
  const ps = land ? Math.min(cs*0.9, ih*0.45) : Math.min(cs*0.9, iw*0.46);
  Object.assign($('pad').style, { width: ps+'px', height: ps+'px' });
}

/* ---------- Steuerkreuz-Eingabe ---------- */
const pad = $('pad'), active = new Map();
let keyDir = null, held = null, padHint = true;
function dirAt(e) {
  const r = pad.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2);
  if (Math.hypot(dx, dy) < r.width*0.1) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}
function refreshHeld() {
  held = keyDir;
  for (const d of active.values()) if (d) held = d;
  document.querySelectorAll('.pb').forEach(b => b.classList.toggle('on', b.dataset.d === held));
  if (held && padHint) { padHint = false; document.querySelectorAll('.pb').forEach(b => b.classList.remove('hint')); }
}
function clearHeld() { active.clear(); keyDir = null; refreshHeld(); }
function showPadHint() { padHint = true; document.querySelectorAll('.pb').forEach(b => b.classList.add('hint')); }
pad.addEventListener('pointerdown', e => {
  e.preventDefault(); initAudio();
  try { pad.setPointerCapture(e.pointerId); } catch (_) {}
  active.set(e.pointerId, dirAt(e)); refreshHeld();
});
pad.addEventListener('pointermove', e => { if (active.has(e.pointerId)) { active.set(e.pointerId, dirAt(e)); refreshHeld(); } });
const release = e => { active.delete(e.pointerId); refreshHeld(); };
['pointerup','pointercancel','lostpointercapture'].forEach(ev => pad.addEventListener(ev, release));
const KEYS = { ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right' };
addEventListener('keydown', e => { if (KEYS[e.key]) { keyDir = KEYS[e.key]; refreshHeld(); e.preventDefault(); } });
addEventListener('keyup', e => { if (KEYS[e.key] === keyDir) { keyDir = null; refreshHeld(); } });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- Fahren auf Spuren (Zelle für Zelle) ---------- */
function newMover(r, c, a) { return { r, c, a, moving: false, prog: 0, tr: r, tc: c, dir: null, shake: 0, bumpCd: 0, done: false }; }
const cellX = c => c*G + G/2, cellY = r => r*G + G/2;
function moverPos(m) {
  if (!m.moving) return { x: cellX(m.c), y: cellY(m.r) };
  return { x: cellX(m.c) + (cellX(m.tc)-cellX(m.c))*m.prog, y: cellY(m.r) + (cellY(m.tr)-cellY(m.r))*m.prog };
}
function moverTry(m, passable, dir = held) {
  const [dx, dy] = DIRS[dir], nr = m.r + dy, nc = m.c + dx;
  if (passable(nr, nc)) { Object.assign(m, { moving: true, prog: 0, tr: nr, tc: nc, dir, done: false }); return true; }
  if (m.bumpCd <= 0) { sfx.bonk(); m.shake = 0.25; m.bumpCd = 0.5; }
  tapGoal = null;                               // Weg versperrt: Tipp-Ziel aufgeben
  return false;
}

/* ---------- Steuerung per Antippen: Ziel-Feld, Weg wird selbst gesucht ---------- */
let tapGoal = null;                             // { r, c }
function setTapGoal(r, c) { tapGoal = { r, c }; }
function clearTapGoal() { tapGoal = null; }
// Nächste Richtung auf dem kürzesten Weg zum Ziel (oder neben das Ziel, wenn man nicht draufkann)
// cost (optional): Kosten je Feld (z. B. Straße billig, Wiese teurer) → günstigster statt kürzester Weg
function autoDir(m, passable, cost) {
  if (!tapGoal) return null;
  const g = tapGoal, ok = (r, c) => (r === g.r && c === g.c) || (!passable(g.r, g.c) && Math.abs(r - g.r) + Math.abs(c - g.c) === 1);
  if (ok(m.r, m.c)) { tapGoal = null; return null; }
  if (cost) {                                   // Dijkstra: Ziel-Feld selbst kostet immer 1
    const dist = new Map(), first = new Map(), open = [[0, m.r, m.c]], k0 = m.r*1000 + m.c; dist.set(k0, 0); first.set(k0, null);
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, r, c] = open.splice(bi, 1)[0], key = r*1000 + c;
      if (d > dist.get(key)) continue;
      if (key !== k0 && ok(r, c)) return first.get(key);
      for (const [k, [dx, dy]] of Object.entries(DIRS)) {
        const nr = r + dy, nc = c + dx, nk = nr*1000 + nc;
        if (!passable(nr, nc)) continue;
        const nd = d + (ok(nr, nc) ? 1 : cost(nr, nc));
        if (nd < (dist.has(nk) ? dist.get(nk) : Infinity)) { dist.set(nk, nd); first.set(nk, first.get(key) || k); open.push([nd, nr, nc]); }
      }
    }
    tapGoal = null; return null;
  }
  const first = new Map(), q = [[m.r, m.c]]; first.set(m.r*1000 + m.c, null);
  while (q.length) {
    const [r, c] = q.shift();
    for (const [k, [dx, dy]] of Object.entries(DIRS)) {
      const nr = r + dy, nc = c + dx, key = nr*1000 + nc;
      if (first.has(key) || !passable(nr, nc)) continue;
      const f = first.get(r*1000 + c) || k; first.set(key, f);
      if (ok(nr, nc)) return f;
      q.push([nr, nc]);
    }
  }
  tapGoal = null; return null;                  // nicht erreichbar
}
function moverUpdate(m, dt, opts) {
  m.bumpCd -= dt; m.shake = Math.max(0, m.shake - dt);
  const want = !m.moving ? (held || autoDir(m, opts.passable, opts.cost)) : null;
  if (!m.moving && want) {
    const ta = DIRS[want][2], d = angDiff(ta, m.a);
    if (Math.abs(d) > 0.02) { m.a += clamp(d, -11*dt, 11*dt); if (Math.abs(angDiff(ta, m.a)) < 0.08) m.a = ta; }
    if (Math.abs(angDiff(ta, m.a)) < 0.02) { m.a = ta; moverTry(m, opts.passable, want); }
  } else if (m.moving) {
    m.prog += opts.speed * dt;
    opts.onProg && opts.onProg(m);
    if (m.prog >= 1) {
      const left = m.prog - 1;
      m.r = m.tr; m.c = m.tc; m.moving = false; m.prog = 0;
      if (opts.onArrive && opts.onArrive(m) === 'stop') { tapGoal = null; return; }
      const next = held || autoDir(m, opts.passable, opts.cost);
      if (next && next === m.dir && moverTry(m, opts.passable, next)) m.prog = left;
    }
  }
}
function drawMover(m, spr, time) {
  const p = moverPos(m), k = frameIdx(m.a);
  const sx = m.shake > 0 ? Math.round(Math.sin(time/20)*1.5) : 0;
  const bob = m.moving && Math.sin(time/60) > 0.5 ? 1 : 0;
  ctx.drawImage(spr.shadows[k], Math.round(p.x)-17+2+sx, Math.round(p.y)-17+3);
  ctx.drawImage(spr.frames[k], Math.round(p.x)-17+sx, Math.round(p.y)-17-bob);
}

/* ---------- Steuerungsart: 'tippen' (Standard) oder 'kreuz' ---------- */
let ctlMode = 'tippen';
try { ctlMode = localStorage.getItem('bauernhof.steuerung') || 'tippen'; } catch (e) {}
function setCtlMode(m) {
  ctlMode = m; clearTapGoal(); clearHeld();
  try { localStorage.setItem('bauernhof.steuerung', m); } catch (e) {}
  $('pad').style.display = m === 'kreuz' && !window.NO_PAD ? '' : 'none';
  document.body.classList.toggle('tapmode', m === 'tippen');
  if (W) layout(false);
}
setCtlMode(ctlMode);
// Tippen aufs Spielfeld: Szene darf es selbst behandeln (scene.onPointer), sonst Ziel-Feld setzen
let pDown = false;
function canvasPoint(e) {
  const r = cvs.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
function handlePointer(type, e) {
  if (!scene) return;
  const p = canvasPoint(e), r = Math.floor(p.y / G), c = Math.floor(p.x / G);
  if (overlay) { overlay.pointer(type, p.x, p.y); return; }
  if (scene.onPointer && scene.onPointer(type, p.x, p.y, r, c)) return;
  if (ctlMode === 'tippen' && r >= 0 && c >= 0 && r < gr && c < gc) setTapGoal(r, c);
}
cvs.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); pDown = true; try { cvs.setPointerCapture(e.pointerId); } catch (_) {} handlePointer('down', e); });
cvs.addEventListener('pointermove', e => { if (pDown) handlePointer('move', e); });
['pointerup','pointercancel'].forEach(ev => cvs.addEventListener(ev, e => { if (pDown) { pDown = false; handlePointer('up', e); } }));
// Ziel-Markierung (kleine Fahne)
function drawTapGoal(time) {
  if (!tapGoal) return;
  const x = tapGoal.c*G + G/2, y = tapGoal.r*G + G/2, b = Math.abs(Math.sin(time/200))*2;
  R('rgba(0,0,0,.25)', x-3, y+5, 8, 2); R('#5a3b1c', x, y-8-b, 1, 13);
  R('#ff4d4d', x+1, y-8-b, 6, 4); R('#ffffff', x+1, y-8-b, 2, 1);
}

/* ---------- Szenen & Hauptschleife ---------- */
let scene = null;
let overlay = null;                             // Fenster über dem Spiel (Fund in schatz.js): { update(dt), draw(now), pointer(type, x, y) }; solange es offen ist, steht das Spiel still
function go(next, arg) { if (scene && scene.exit) scene.exit(); clearHeld(); clearTapGoal(); particles = []; scene = next; scene.enter(arg); }
function startLoop(first, arg) {
  addEventListener('resize', () => scene && scene.resize && scene.resize());
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last)/1000); last = now;
    if (overlay) overlay.update(dt); else scene.update(dt);
    for (const p of particles) { p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += p.grav*dt; }
    particles = particles.filter(p => p.life > 0);
    scene.draw(now);
    drawTapGoal(now);
    if (overlay) overlay.draw(now);
    for (const q of particles) R(q.col, q.x, q.y, 1, 1);
    requestAnimationFrame(loop);
  }
  go(first, arg);
  requestAnimationFrame(loop);
}
function confetti() {
  const cols = ['#ff4d4d','#ffd23f','#3fa9f5','#7ed957','#ff8ad8','#ffffff'];
  for (let i = 0; i < 160; i++) spawn(rnd(0,W), rnd(-H*.5,0), rnd(-15,15), rnd(10,40), rnd(2,4), pick(cols), 30);
}

/* ---------- Stern aus 5 Teilen (z. B. 5 Fische = 1 Stern) ---------- */
// g: Zeichenfläche, (cx, cy) Mitte, r Außenradius, parts gefüllte Zacken (0–5), glow: 0–1 Aufleuchten
function drawStarParts(g, cx, cy, r, parts, glow = 0) {
  const ri = r * 0.45, pt = k => { const a = -Math.PI/2 + k * Math.PI/5; const rr = k % 2 ? ri : r; return [cx + Math.cos(a)*rr, cy + Math.sin(a)*rr]; };
  g.save();
  g.beginPath(); for (let k = 0; k < 10; k++) { const [x, y] = pt(k); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
  for (let i = 0; i < 5; i++) {                    // Zacke i: Mitte → innen links → Spitze → innen rechts
    if (i >= parts) continue;
    const a = pt(i*2 - 1 < 0 ? 9 : i*2 - 1), b = pt(i*2), c = pt(i*2 + 1);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.closePath();
    g.fillStyle = i % 2 ? '#ffc400' : '#ffd23f'; g.fill();
  }
  g.beginPath(); for (let k = 0; k < 10; k++) { const [x, y] = pt(k); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
  g.lineWidth = Math.max(1, r / 8); g.strokeStyle = glow ? `rgba(255,255,255,${glow})` : '#5a3d00'; g.stroke();
  g.restore();
}
// Stern-Anzeige als HTML-Canvas in einer Pille (id), z. B. <canvas id="fishstar" width="64" height="64">
function paintStarCanvas(id, parts, glow = 0) {
  const c = $(id); if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  drawStarParts(g, c.width/2, c.height/2 + c.height*0.04, c.width*0.46, parts, glow);
}

/* ---------- Wörter & Vorlesen ---------- */
// Angezeigt wird immer in GROSSBUCHSTABEN, vorgelesen in normaler Schreibweise
// (sonst buchstabiert die Sprachausgabe manchmal „W-O-L-L-E“).
const WORDS = {
  wheat: ['WEIZEN', 'Weizen'], corn: ['MAIS', 'Mais'], raps: ['RAPS', 'Raps'],
  sheep: ['SCHAF', 'Schaf'], wool: ['WOLLE', 'Wolle'], field: ['FELD', 'Feld'],
  star: ['STERNE', 'Sterne'], thanks: ['DANKE', 'Danke!'],
  hay: ['HEU', 'Heu'], meadow: ['WIESE', 'Wiese'], bale: ['BALLEN', 'Ballen'],
  milk: ['MILCH', 'Milch'], cow: ['KUH', 'Kuh'], shop: ['LADEN', 'Laden'],
  fish: ['FISCH', 'Fisch'], tree: ['BAUM', 'Baum'], saw: ['SÄGE', 'Säge'], wood: ['HOLZ', 'Holz'],
  house: ['HAUS', 'Haus'], dig: ['BAGGERN', 'Baggern'], concrete: ['BETON', 'Beton'], wall: ['MAUER', 'Mauer'],
  frame: ['DACHSTUHL', 'Dachstuhl'], richtfest: ['RICHTFEST', 'Richtfest!'], roof: ['DACH', 'Dach'],
  crane: ['KRAN', 'Kran'], site: ['BAUSTELLE', 'Baustelle']
};
let deVoice = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    deVoice = vs.find(v => /^de/i.test(v.lang) && /Anna|Helena|Petra|Google/i.test(v.name)) || vs.find(v => /^de/i.test(v.lang)) || null;
  } catch (e) {}
}
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
/* Vorlesen. Das iPad sperrt die Stimme auf jeder Seite, bis speechSynthesis.speak() DIREKT in einer Antipp-Geste aufgerufen wird;
   alles davor verschluckt es ohne Fehlermeldung. Deshalb:
   - Vor dem ersten Antippen wird das letzte Wort gemerkt (saySaved) und dann nachgeholt (#30).
   - Gibt es nichts nachzuholen, schaltet eine lautlose Ansage die Stimme frei (sonst blieb sie stumm, wenn das Kind sofort tippte).
   - Frei ist sie erst, wenn der Browser die Ansage wirklich annimmt (sayOk); bis dahin versucht es jede weitere Geste.
   - Zwischen Abbrechen und neuer Ansage liegt eine kleine Pause (SAY_GAP), sonst verschluckt Safari die neue.
   - Startet eine Ansage nicht, wird sie genau einmal wiederholt (sayWatch). */
const SAY_GAP = 70, SAY_TRIES = 4;
let sayOk = false, sayTries = 0, saySaved = null, sayCur = null, sayGapT = 0, sayWatchT = 0, sayEvents = false, sayStopAt = -1e9;
const sayBusy = () => speechSynthesis.speaking || speechSynthesis.pending;
function say(text) {
  if (muted) return;
  if (!sayOk && sayTries < SAY_TRIES) { saySaved = text; return; }
  sayNow(text);
}
// läuft in jeder Antipp-Geste (auch bei Ton aus, damit die Stimme nach dem Einschalten geht)
function sayUnlock() {
  initAudio();
  if (sayOk) return;
  try {
    if (sayBusy()) { sayOk = true; return; }
    const text = muted ? null : saySaved;
    sayTries++;
    saySpeak(text || ' ', !text, false);
    if (sayBusy()) sayOk = true;
    if (sayOk || sayTries >= SAY_TRIES) saySaved = null;
  } catch (e) {}
}
['pointerup', 'touchend', 'keydown', 'click'].forEach(ev => addEventListener(ev, sayUnlock, true));
function sayStop() {
  clearTimeout(sayGapT); clearTimeout(sayWatchT); sayCur = null;
  try { if (sayBusy()) sayStopAt = performance.now(); speechSynthesis.cancel(); } catch (e) {}
}
function sayNow(text, again = false) {
  if (muted) return;
  try {
    const busy = sayBusy() || performance.now() - sayStopAt < SAY_GAP;
    clearTimeout(sayGapT); clearTimeout(sayWatchT);
    if (!busy && !again) { saySpeak(text, false, false); return; }
    sayStop();
    sayGapT = setTimeout(() => { if (!muted) try { saySpeak(text, false, again); } catch (e) {} }, SAY_GAP);
  } catch (e) {}
}
function saySpeak(text, silent, again) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE'; u.rate = 0.85; u.pitch = 1.1;
  if (silent) u.volume = 0;
  if (deVoice) u.voice = deVoice;
  u.onstart = u.onend = () => { u.ok = sayEvents = true; };
  sayCur = u; // festhalten, sonst räumt Safari die Ansage mitten im Sprechen weg
  if (speechSynthesis.paused) speechSynthesis.resume();
  speechSynthesis.speak(u);
  if (!silent && !again) sayWatch(u, text);
}
// Ansage hängt? Nach 0,4 s: verschluckt oder wartet ewig. Nach 2,5 s: angeblich am Sprechen, aber nie gestartet
// (nur wenn der Browser Starts sonst meldet, sonst würde eine hörbare Ansage doppelt kommen).
function sayWatch(u, text) {
  const dead = late => u === sayCur && !u.ok && !document.hidden && (late ? sayEvents : !speechSynthesis.speaking);
  clearTimeout(sayWatchT);
  sayWatchT = setTimeout(() => {
    if (dead(false)) { sayNow(text, true); return; }
    sayWatchT = setTimeout(() => { if (dead(true)) sayNow(text, true); }, 2100);
  }, 400);
}
// Zurück aus einer anderen App oder nach der Bildschirmsperre: hängende Stimme zurücksetzen, nächste Geste schaltet wieder frei
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  sayStop();
  if (sayOk) { sayOk = false; sayTries = SAY_TRIES; }
  if (AC && AC.state !== 'running') try { const p = AC.resume(); if (p) p.catch(() => {}); } catch (e) {}
});
const sayWord = key => WORDS[key] && say(WORDS[key][1]);
// Elemente mit data-say="wool" lesen ihr Wort beim Antippen vor
document.addEventListener('click', e => { const el = e.target.closest('[data-say]'); if (el) sayWord(el.dataset.say); });


/* ---------- Zurück zum Hof ---------- */
// Unterseiten setzen window.HOF_URL = '../../hof.html'; das #-Zeichen sagt dem Hof, woher man kommt
function goHof(tag) { location.href = (window.HOF_URL || 'hof.html') + (tag ? '#' + tag : ''); }

/* ---------- Laden: etwas mit Sternen kaufen, dann ▶ ---------- */
// Wird nur gezeigt, wenn man etwas kaufen kann oder muss – sonst startet das Spiel direkt.
document.body.insertAdjacentHTML('beforeend', `
<div id="shop" class="overlay hidden">
  <div class="row" id="shopstats"></div>
  <div class="row">
    <button class="card" id="shopbuy"><div class="emo" id="shopimg"></div><div class="word" id="shopword"></div>
      <div class="price"><i class="ico" data-ico="star"></i> <span id="shopprice"></span></div></button>
    <button class="big" id="shopplay" aria-label="Los">
      <svg width="70" height="70" viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="#5a3d00"/></svg>
    </button>
  </div>
  <button class="home" id="shophome" aria-label="Zum Hof"><i class="ico" data-ico="home"></i></button>
</div>`);
applyIcons($('shop'));
let shopCfg = null;
// cfg: { stats(): [[ico, wert, sagWort, id]], item: { draw(el), word, sayKey, price(): Zahl|null }, canPlay(), missingId, onBuy(), onPlay(), onHome() }
function openShop(cfg) {
  shopCfg = cfg; clearHeld(); hide('ctrl'); refreshShop(); show('shop');
  if (cfg.item.sayKey) setTimeout(() => sayWord(cfg.item.sayKey), 300);
}
function refreshShop() {
  const c = shopCfg; if (!c) return;
  $('shopstats').innerHTML = c.stats().map(([ico, v, sk, id]) =>
    `<div class="pill gain" ${id ? 'id="' + id + '"' : ''} data-say="${sk}" style="cursor:pointer"><i class="ico" data-ico="${ico}"></i> ${v}</div>`).join('');
  applyIcons($('shopstats'));
  const price = c.item.price(), max = price == null;
  c.item.draw($('shopimg')); $('shopword').textContent = c.item.word;
  $('shopprice').textContent = max ? '' : price;
  $('shopbuy').dataset.say = c.item.sayKey;
  $('shopbuy').classList.toggle('max', max);
  $('shopbuy').classList.toggle('off', max || Hof.save.stars < price);
  $('shopplay').classList.toggle('off', !c.canPlay());
}
const shakeEl = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
$('shopbuy').addEventListener('click', () => {
  initAudio(); const c = shopCfg, price = c.item.price();
  if (price != null && Hof.spend(price)) { c.onBuy(); sfx.unlock(); refreshShop(); bump($('shopbuy')); }
  else { sfx.bonk(); shakeEl($('shopbuy')); if (price != null) shakeEl($('shopstar')); }
});
$('shopplay').addEventListener('click', () => {
  initAudio(); const c = shopCfg;
  if (!c.canPlay()) { sfx.bonk(); shakeEl($(c.missingId && c.missingId())); if (c.onBlocked) c.onBlocked(); return; }
  hide('shop'); shopCfg = null; c.onPlay();
});
$('shophome').addEventListener('click', () => { initAudio(); shopCfg.onHome(); });

/* ---------- Fahrzeuge (für Hof und Feld-/Wiesen-Spiele) ---------- */
// Werden mit den gewählten Farben gebaut; nach einer Farbänderung buildVehicles() erneut aufrufen.
let COMBINE, TRACTOR, TRACTOR_GRUB, TRACTOR_SEED, TRACTOR_MOW, TRACTOR_BALER, TRACTOR_LOADER;
function vehicleColors() {
  const c = (window.Hof && Hof.save.colors) || {};
  return { t: VCOL[c.tractor] || VCOL.red, k: VCOL[c.combine] || VCOL.green };
}
function paintCombine(R, k = VCOL.green) {
  R('#7a5a12',19,2,5,22); R('#f2c230',20,2,4,22);
  for (let y=3;y<24;y+=3) R('#b58a10',21,y,3,1);
  R('#666',24,3,1,20); R(k.d,16,9,4,8);
  R(k.d,3,6,14,14); R(k.m,4,7,12,12); R(k.l,4,7,12,1);
  R(k.d,4,9,6,8); R('#e2b23c',5,10,4,6); R('#f6d264',5,10,4,2);
  R(k.d,11,8,5,10); R('#9fe3ff',12,9,3,8); R('#e6f8ff',12,9,1,8);
  R('#222',11,3,6,3); R('#222',11,20,6,3); R('#222',3,5,4,2); R('#222',3,19,4,2);
  R('#bdbdbd',4,4,8,2); R('#888',4,5,8,1); R('#333',7,7,1,1);
}
function buildVehicles() {
  const { t, k } = vehicleColors();
  COMBINE = rotateSprite(sprite(26, R => paintCombine(R, k)));
  TRACTOR = rotateSprite(sprite(22, R => paintTractor(R, 0, 0, t)));
  TRACTOR_GRUB = rotateSprite(sprite(26, R => {             // mit Grubber
    R('#555',4,1,2,24); for (let y=2;y<25;y+=3) { R('#333',1,y,3,1); R('#888',0,y,1,1); }
    R('#555',6,12,3,2); paintTractor(R, 6, 2, t);
  }));
  TRACTOR_SEED = rotateSprite(sprite(26, R => {             // mit Sämaschine
    R('#555',0,1,2,24); for (let y=2;y<25;y+=3) R('#333',0,y,1,1);
    R('#163d7a',2,3,5,20); R('#2a6fdb',3,4,3,18); R('#7cb0ff',3,4,3,2);
    R('#555',7,12,2,2); paintTractor(R, 6, 2, t);
  }));
  TRACTOR_MOW = rotateSprite(sprite(26, R => {              // mit Mähwerk vorne
    paintTractor(R, 0, 2, t);
    R('#555',20,0,2,26); R('#c0392b',21,1,4,24); R('#e86a5a',22,1,1,24); for (let y=2;y<25;y+=3) R('#eee',24,y,2,1);
  }));
  TRACTOR_BALER = rotateSprite(sprite(26, R => {            // mit Ballenpresse hinten
    R('#555',7,12,2,2);
    R('#1f5f2a',0,5,8,16); R('#3fa34d',1,6,6,14); R('#62c96f',1,6,6,2); R('#e0c060',2,10,4,6);
    R('#333',0,3,2,20); paintTractor(R, 6, 2, t);
  }));
  TRACTOR_LOADER = rotateSprite(sprite(26, R => {           // mit Frontlader
    paintTractor(R, 0, 2, t);
    R('#ffcc00',17,4,4,2); R('#ffcc00',17,20,4,2); R('#555',21,3,2,20); R('#777',23,3,2,2); R('#777',23,21,2,2);
  }));
}
buildVehicles();

// Breites Gerät: zusätzlicher Balken zur rechten Seite (bearbeitet die Nachbarspur mit)
// kind: 'front' (Schneidwerk, Mähwerk) oder 'back' (Grubber, Sämaschine)
function drawWideBar(m, kind, col, col2) {
  if (m.dir == null && !DIRS_BY_ANGLE(m.a)) return;
  const d = DIRS_BY_ANGLE(m.a); if (!d) return;            // nur zeichnen, wenn gerade ausgerichtet
  const [dx, dy] = DIRS[d], sx = -dy, sy = dx, p = moverPos(m);
  const off = kind === 'front' ? 11 : -12;
  const cx = p.x + dx*off, cy = p.y + dy*off;
  // Balken von -10 bis +G+10 quer zur Fahrtrichtung
  const x1 = cx + sx*-10, y1 = cy + sy*-10, x2 = cx + sx*(G+10), y2 = cy + sy*(G+10);
  const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1) || 3, h = Math.abs(y2 - y1) || 3;
  R('rgba(0,0,0,.25)', x+1, y+2, w, h); R(col, x, y, w, h);
  if (col2) R(col2, x + (w > h ? 0 : 1), y + (w > h ? 1 : 0), w > h ? w : 1, w > h ? 1 : h);
}
function DIRS_BY_ANGLE(a) {
  for (const [k, v] of Object.entries(DIRS)) if (Math.abs(angDiff(v[2], a)) < 0.05) return k;
  return null;
}
