/* =====================================================================
   Menü für Eltern (Zahnrad): Ton an/aus, Steuerung (Antippen / Steuerkreuz),
   optional Spielstand löschen (3 s halten). Gemeinsam für Hof und Stadt.
   Einbinden nach basis.js:
     <script src="gemeinsam/menue.js?v=…"></script>
     Menue.init({ button: $('menubtn'), reset: true, resetTo: 'hof.html',
                  onOpen: () => { … }, onClose: () => { … } });
   reset: false lässt den Mülleimer weg (Stadt, bis das Löschen abgesichert ist, #103).
   ===================================================================== */
(function () {
  function init(o) {
    o = o || {};
    const d = document.createElement('div');
    d.id = 'menu'; d.className = 'overlay hidden';
    d.innerHTML = '<div class="row">' +
      '<button class="home" id="menusound" aria-label="Ton an/aus"><i class="ico soundico" data-ico="sound"></i></button>' +
      '<button class="home" id="menutap" aria-label="Steuern durch Antippen"><i class="ico" data-ico="finger"></i></button>' +
      '<button class="home" id="menupad" aria-label="Steuern mit Steuerkreuz"><i class="ico" data-ico="dpad"></i></button>' +
      (o.reset ? '<button class="home" id="menureset" aria-label="Spielstand löschen (3 Sekunden halten)"><i class="ico" data-ico="trash"></i></button>' : '') +
      '<button class="big" id="menuclose" aria-label="Weiter">' +
        '<svg width="70" height="70" viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="#5a3d00"/></svg>' +
      '</button></div>';
    document.body.appendChild(d);
    applyIcons(d);

    const refreshCtl = () => { $('menutap').classList.toggle('sel', ctlMode === 'tippen'); $('menupad').classList.toggle('sel', ctlMode === 'kreuz'); };

    if (o.button) o.button.addEventListener('click', () => {
      initAudio(); clearHeld(); hide('ctrl'); setMuted(muted); refreshCtl(); show('menu');
      if (o.onOpen) o.onOpen();
    });
    $('menuclose').addEventListener('click', () => {
      hide('menu'); show('ctrl');
      if (o.onClose) o.onClose();
    });
    $('menutap').addEventListener('click', () => { setCtlMode('tippen'); refreshCtl(); sfx.click(); });
    $('menupad').addEventListener('click', () => { setCtlMode('kreuz'); refreshCtl(); sfx.click(); });
    $('menusound').addEventListener('click', () => { setMuted(!muted); if (!muted) { initAudio(); sfx.click(); } });

    if (o.reset) {
      let resetT = null, resetStart = 0;
      const resetBtn = $('menureset');
      const resetDraw = p => { resetBtn.style.background = p > 0 ? `conic-gradient(#e03b3b ${p * 360}deg, #fff 0)` : '#fff'; };
      resetBtn.addEventListener('pointerdown', e => {
        e.preventDefault(); resetStart = performance.now();
        resetT = setInterval(() => {
          const p = (performance.now() - resetStart) / 3000; resetDraw(Math.min(1, p));
          if (p >= 1) {
            clearInterval(resetT);
            try { localStorage.removeItem('bauernhof.spielstand'); sessionStorage.clear(); } catch (er) {}
            location.href = o.resetTo || location.pathname;
          }
        }, 50);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => resetBtn.addEventListener(ev, () => { clearInterval(resetT); resetDraw(0); }));
    }
  }
  window.Menue = { init };
})();
