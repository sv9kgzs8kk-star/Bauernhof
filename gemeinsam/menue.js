/* =====================================================================
   Menü (Zahnrad) für Hof und Stadt: Ton an/aus, Steuerung (Antippen / Steuerkreuz)
   und der Eltern-Bereich (Schlüssel).
   Eltern-Bereich (#103): erst eine Zahl antippen, die als Wort dasteht (Kinder können
   noch nicht lesen), dann Spielstand sichern (Datei), laden, wiederherstellen, löschen.
   Erinnerung (Michael 30.12.): Liegt die letzte Sicherung länger als REMIND Tage zurück (oder gab es noch keine und es ist
   schon etwas gebaut), sitzt ein Schlüssel-Zeichen am Zahnrad und am Schlüssel-Knopf. Datum in localStorage `bauernhof.gesichert`,
   nur gesetzt, wenn die Datei wirklich weitergegeben wurde. Test (githack): ?gesichert=15 (vor 15 Tagen), ?gesichert=nie.
   Gelöscht wird nie endgültig: Hof.resetSave() legt den Stand beiseite (Hof.restoreTrash()).
   Einbinden nach sterne.js und basis.js:
     <script src="gemeinsam/menue.js?v=…"></script>
     Menue.init({ button: $('menubtn'), onOpen: () => { … }, onClose: () => { … } });
   ===================================================================== */
(function () {
  // Pixel-Symbol Schlüssel (Eltern-Bereich)
  ICONS.key = { pal: { y: '#ffd23f', d: '#c79a1a' }, px: [
    '.yyy......', 'y...y.....', 'y...yyyyyy', 'y...ydddyd', '.yyy....y.', '........y.'] };

  const ONES = ['', 'EINS', 'ZWEI', 'DREI', 'VIER', 'FÜNF', 'SECHS', 'SIEBEN', 'ACHT', 'NEUN'];
  const TENS = ['', '', 'ZWANZIG', 'DREISSIG', 'VIERZIG', 'FÜNFZIG', 'SECHZIG', 'SIEBZIG', 'ACHTZIG', 'NEUNZIG'];
  const word = n => (n % 10 ? (n % 10 === 1 ? 'EIN' : ONES[n % 10]) + 'UND' : '') + TENS[Math.floor(n / 10)];

  const REMIND = 14, DAY = 864e5, SAVED = 'bauernhof.gesichert';
  if (/raw\.githack\.com$/.test(location.hostname)) try {
    const g = new URLSearchParams(location.search).get('gesichert');
    if (g === 'nie') localStorage.removeItem(SAVED); else if (g) localStorage.setItem(SAVED, String(Date.now() - (+g || 0) * DAY));
  } catch (x) {}
  const savedAt = () => { try { return +localStorage.getItem(SAVED) || 0; } catch (x) { return 0; } };
  // Kalendertage seit der letzten Sicherung (null = noch nie)
  const daysAgo = () => { const t = savedAt(); if (!t) return null; const a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / DAY); };
  const due = () => {
    const d = daysAgo();
    if (d !== null) return d >= REMIND || d < 0;
    const m = Hof.summary(); return !!(m.house || m.houses || m.fire || m.station || m.stars >= 20);
  };

  const css = document.createElement('style');
  css.textContent =
    '.sichern{position:relative}' +
    '.sichern::after{content:"";position:absolute;right:-8px;top:-8px;width:30px;height:30px;border-radius:50%;box-sizing:border-box;border:3px solid #3a2a10;' +
      'background:#fff url(' + iconURL('key') + ') center/20px auto no-repeat;image-rendering:pixelated}' +
    '#eltern{z-index:60}' +
    '#eltern .panel{background:#fff;border-radius:18px;padding:18px 20px;max-width:min(92vw,520px);max-height:88vh;overflow:auto;' +
      'font:600 18px/1.35 system-ui,-apple-system,sans-serif;color:#2a1a08;box-shadow:0 8px 0 rgba(0,0,0,.25)}' +
    '#eltern h2{margin:0 0 10px;font-size:20px}' +
    '#eltern p{margin:6px 0 12px;font-weight:500}' +
    '#eltern .eb{display:block;width:100%;margin:8px 0;padding:14px 12px;border:none;border-radius:12px;background:#ffcc00;' +
      'box-shadow:0 4px 0 #c79400;font:700 18px system-ui,-apple-system,sans-serif;color:#3a2a10;cursor:pointer;text-align:left}' +
    '#eltern .eb.grau{background:#e6e6e6;box-shadow:0 4px 0 #b0b0b0}' +
    '#eltern .eb.rot{background:#e03b3b;box-shadow:0 4px 0 #8e1f1f;color:#fff}' +
    '#eltern .nums{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}' +
    '#eltern .nums .eb{width:auto;flex:1;text-align:center;font-size:24px}' +
    '#eltern .msg{min-height:1.3em;color:#c0392b}' +
    '#eltern .ok{color:#2f7d32}';
  document.head.appendChild(css);

  function init(o) {
    o = o || {};
    const d = document.createElement('div');
    d.id = 'menu'; d.className = 'overlay hidden';
    d.innerHTML = '<div class="row">' +
      '<button class="home" id="menusound" aria-label="Ton an/aus"><i class="ico soundico" data-ico="sound"></i></button>' +
      '<button class="home" id="menutap" aria-label="Steuern durch Antippen"><i class="ico" data-ico="finger"></i></button>' +
      '<button class="home" id="menupad" aria-label="Steuern mit Steuerkreuz"><i class="ico" data-ico="dpad"></i></button>' +
      '<button class="home" id="menueltern" aria-label="Für Eltern: Spielstand sichern, laden, löschen"><i class="ico" data-ico="key"></i></button>' +
      '<button class="big" id="menuclose" aria-label="Weiter">' +
        '<svg width="70" height="70" viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="#5a3d00"/></svg>' +
      '</button></div>';
    document.body.appendChild(d);
    const e = document.createElement('div');
    e.id = 'eltern'; e.className = 'overlay hidden';
    e.innerHTML = '<div class="panel" id="elternpanel"></div>';
    document.body.appendChild(e);
    applyIcons(d);

    // Erinnerung zeigen oder wegnehmen
    const remind = () => { const an = due(); if (o.button) o.button.classList.toggle('sichern', an); $('menueltern').classList.toggle('sichern', an); };
    const markSaved = () => { try { localStorage.setItem(SAVED, String(Date.now())); } catch (x) {} remind(); };
    const savedText = () => {
      const d = daysAgo(); if (d === null) return 'Noch nie als Datei gesichert.';
      return 'Letzte Sicherung: ' + new Date(savedAt()).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        (d === 0 ? ' (heute)' : d === 1 ? ' (gestern)' : d > 1 ? ' (vor ' + d + ' Tagen)' : '');
    };
    remind();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) remind(); });

    const refreshCtl = () => { $('menutap').classList.toggle('sel', ctlMode === 'tippen'); $('menupad').classList.toggle('sel', ctlMode === 'kreuz'); };

    if (o.button) o.button.addEventListener('click', () => {
      initAudio(); clearHeld(); hide('ctrl'); setMuted(muted); refreshCtl(); remind(); show('menu');
      if (o.onOpen) o.onOpen();
    });
    $('menuclose').addEventListener('click', () => {
      hide('menu'); show('ctrl');
      if (o.onClose) o.onClose();
    });
    $('menutap').addEventListener('click', () => { setCtlMode('tippen'); refreshCtl(); sfx.click(); });
    $('menupad').addEventListener('click', () => { setCtlMode('kreuz'); refreshCtl(); sfx.click(); });
    $('menusound').addEventListener('click', () => { setMuted(!muted); if (!muted) { initAudio(); sfx.click(); } });
    $('menueltern').addEventListener('click', () => { sfx.click(); gate(); });

    /* --- Eltern-Bereich --- */
    const P = $('elternpanel');
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const btn = (id, text, cls) => '<button class="eb ' + (cls || '') + '" id="' + id + '">' + esc(text) + '</button>';
    const on = (id, f) => { const b = $(id); if (b) b.addEventListener('click', f); };
    const close = () => { hide('eltern'); show('menu'); };
    const datum = iso => { try { return new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; } };
    const describe = s => {
      const m = Hof.summary(s);
      return m.stars + ' Sterne · Wohnhaus Schritt ' + m.house + '/5' + (m.houses ? ' (' + m.houses + ' abgerissen)' : '') +
        ' · Feuerwache ' + m.fire + '/5 · Bahnhof ' + m.station + '/5' + (m.rescue ? ' · Rettungswache ' + m.rescue + '/6' : '') + (m.police ? ' · Polizeiwache ' + m.police + '/5' : '') + (m.hq ? ' · Hauptwache ' + m.hq + '/5' : '');
    };

    // Kindersperre: Zahl als Wort lesen und die passende Ziffer antippen
    function gate() {
      const n = 21 + Math.floor(Math.random() * 78), opts = [n];
      while (opts.length < 4) { const k = 21 + Math.floor(Math.random() * 78); if (!opts.includes(k)) opts.push(k); }
      opts.sort(() => Math.random() - .5);
      P.innerHTML = '<h2>Für Eltern</h2><p>Tippe die Zahl <b>' + word(n) + '</b>.</p>' +
        '<div class="nums">' + opts.map(k => '<button class="eb" data-n="' + k + '">' + k + '</button>').join('') + '</div>' +
        btn('elzu', 'Zurück', 'grau');
      P.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { if (+b.dataset.n === n) main(); else close(); }));
      on('elzu', close);
      hide('menu'); show('eltern');
    }

    function main(msg, ok) {
      const t = Hof.trashInfo();
      P.innerHTML = '<h2>Spielstand</h2><p>' + esc(describe()) + '</p>' +
        '<p><b>' + esc(savedText()) + '</b>' + (due() ? '<br>Bitte jetzt sichern. Der Spielstand liegt sonst nur auf diesem Gerät.' : '') + '</p>' +
        (Hof.problem === 'kaputt' ? '<p class="msg">Der Spielstand war beschädigt, die letzte Sicherung wurde geladen.</p>' : '') +
        (Hof.problem === 'speichern' ? '<p class="msg">Speichern hat zuletzt nicht geklappt.</p>' : '') +
        '<p class="msg ' + (ok ? 'ok' : '') + '">' + esc(msg || '') + '</p>' +
        btn('elsave', 'Spielstand sichern (Datei)') +
        btn('elload', 'Spielstand laden (Datei)') +
        (t ? btn('elback', 'Gelöschten Stand wiederherstellen (' + datum(t.datum) + ', ' + Hof.summary(t.spielstand).stars + ' Sterne)') : '') +
        btn('eldel', 'Spielstand löschen', 'rot') +
        btn('elzu', 'Schließen', 'grau');
      on('elsave', exportFile); on('elload', pickFile); on('elback', askRestore); on('eldel', askDelete); on('elzu', close);
    }

    async function exportFile() {
      const name = 'spielstand-' + new Date().toISOString().slice(0, 10) + '.json', txt = Hof.exportText();
      try {
        const f = new File([txt], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Spielstand' }); markSaved(); main('Gesichert.', true); return; }
      } catch (x) { if (x && x.name === 'AbortError') { main(); return; } }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      // Ob die Datei wirklich angekommen ist, weiß die Seite nicht: nachfragen, sonst wiegt die Erinnerung in falscher Sicherheit
      P.innerHTML = '<h2>Hat es geklappt?</h2><p>Die Datei „' + esc(name) + '“ sollte jetzt bei den Downloads liegen.</p>' +
        btn('elja', 'Ja, die Datei ist da') + btn('elnein', 'Nein', 'grau');
      on('elja', () => { markSaved(); main('Gesichert.', true); });
      on('elnein', () => main('Nicht gesichert. Bitte nochmal versuchen.'));
    }

    function pickFile() {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.addEventListener('change', () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          let s; try { s = Hof.checkImport(r.result); } catch (x) { main(x.message); return; }
          P.innerHTML = '<h2>Spielstand laden?</h2><p><b>Aus der Datei:</b><br>' + esc(describe(s)) + '</p>' +
            '<p><b>Jetzt:</b><br>' + esc(describe()) + '</p><p>Der jetzige Stand wird ersetzt (er bleibt als Sicherung erhalten).</p>' +
            btn('elja', 'Laden') + btn('elnein', 'Abbrechen', 'grau');
          on('elja', () => { try { Hof.importSave(s); location.reload(); } catch (x) { main(x.message); } });
          on('elnein', () => main());
        };
        r.onerror = () => main('Die Datei ließ sich nicht lesen.');
        r.readAsText(f);
      });
      inp.click();
    }

    function askDelete() {
      P.innerHTML = '<h2>Spielstand löschen?</h2><p>' + esc(describe()) + '</p>' +
        '<p>Das Spiel beginnt von vorn. Der Stand wird beiseitegelegt und lässt sich hier wiederherstellen' +
        (Hof.trashInfo() ? ' (ein früher gelöschter Stand wird dabei ersetzt)' : '') + '.</p>' +
        btn('elja', 'Ja, löschen', 'rot') + btn('elnein', 'Abbrechen', 'grau');
      on('elja', () => { Hof.resetSave(); location.href = o.resetTo || location.pathname; });
      on('elnein', () => main());
    }

    function askRestore() {
      const t = Hof.trashInfo(); if (!t) { main(); return; }
      P.innerHTML = '<h2>Wiederherstellen?</h2><p><b>Gelöscht am ' + esc(datum(t.datum)) + ':</b><br>' + esc(describe(t.spielstand)) + '</p>' +
        '<p><b>Jetzt:</b><br>' + esc(describe()) + '</p><p>Der jetzige Stand wird ersetzt (er bleibt als Sicherung erhalten).</p>' +
        btn('elja', 'Wiederherstellen') + btn('elnein', 'Abbrechen', 'grau');
      on('elja', () => { try { Hof.restoreTrash(); location.reload(); } catch (x) { main(x.message); } });
      on('elnein', () => main());
    }
  }
  window.Menue = { init };
})();
