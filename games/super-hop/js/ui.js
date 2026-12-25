/* Super Hop – menus, settings, touch controls, boot. */
(function () {
  const SH = window.SH, G = SH.G, Au = SHAudio, Sv = SHSave, LV = SHLevels, TH = LV.THEMES;
  const $ = id => document.getElementById(id), stage = $('stage');
  Object.assign(Au.settings, Sv.data.settings);
  const screens = ['menu', 'worlds', 'levels', 'settings', 'howto', 'pause', 'pauseSet', 'complete', 'gameover', 'ending'];
  let curW = 0, playing = false;
  function show(id) { screens.forEach(s => $(s).classList.toggle('on', s === id)); }
  function hideAll() { show(null); }
  function setPlaying(v) { playing = v; document.body.classList.toggle('playing', v); }
  SH.fit = function () { const s = Math.min(innerWidth / 1024, innerHeight / 576); stage.style.width = Math.floor(1024 * s) + 'px'; stage.style.height = Math.floor(576 * s) + 'px'; stage.style.setProperty('--u', s + 'px'); };
  addEventListener('resize', SH.fit); SH.fit();
  const clickable = document.addEventListener('click', e => { const b = e.target.closest('.btn,.card'); if (b && !b.classList.contains('locked')) { Au.init(); Au.sfx('click'); } }, true);
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.go; if (t === 'worlds') buildWorlds(); show(t); }));

  /* ----- settings panel ----- */
  function buildSettings(box) {
    const S = Au.settings;
    box.innerHTML = '<div class="setrow">Sound Effects<input class="tog" type="checkbox" data-k="sfx"></div><div class="setrow">Music<input class="tog" type="checkbox" data-k="music"></div>' +
      '<div class="setrow">Master Volume<input type="range" min="0" max="100" data-k="vol"></div><div class="setrow">Music Volume<input type="range" min="0" max="100" data-k="musicVol"></div>' +
      '<div class="setrow">Touch Controls<select data-k="touch" style="font:inherit;font-size:calc(var(--u)*18);padding:4px 8px;border-radius:8px"><option value="auto">Auto</option><option value="on">Always On</option><option value="off">Off</option></select></div>';
    box.querySelectorAll('[data-k]').forEach(el => {
      const k = el.dataset.k, v = k === 'touch' ? Sv.data.settings.touch : S[k];
      if (el.type === 'checkbox') el.checked = !!v; else if (el.type === 'range') el.value = Math.round(v * 100); else el.value = v;
      el.addEventListener('input', () => {
        if (el.type === 'checkbox') S[k] = el.checked; else if (el.type === 'range') S[k] = el.value / 100; else { Sv.data.settings.touch = el.value; applyTouch(); }
        Object.assign(Sv.data.settings, { sfx: S.sfx, music: S.music, vol: S.vol, musicVol: S.musicVol }); Sv.save(); Au.init(); Au.apply(); if (k === 'sfx' && S.sfx) Au.sfx('coin');
      });
    });
  }
  buildSettings($('setBox1')); buildSettings($('setBox2'));
  $('bSet').onclick = () => show('settings'); $('bHow').onclick = () => show('howto');
  $('bReset').onclick = () => { if (confirm('Reset all progress, scores and settings?')) { Sv.reset(); Object.assign(Au.settings, Sv.data.settings); buildSettings($('setBox1')); buildSettings($('setBox2')); Au.apply(); refreshMenu(); } };

  /* ----- menu ----- */
  function refreshMenu() { $('bCont').disabled = !Sv.hasProgress(); $('verInfo').innerHTML = '★ ' + Sv.totalStars() + ' / 144 &nbsp; Best: ' + String(Sv.data.best).padStart(7, '0') + ' &nbsp; Coins: ' + Sv.data.coins; }
  function toMenu() { setPlaying(false); refreshMenu(); show('menu'); Au.stopMusic(); Au.music('menu'); G.demo = true; G.demoStart(); }
  G.hooks.menu = () => { setPlaying(false); refreshMenu(); show('menu'); Au.music('menu'); };
  function begin(w, l, fresh) {
    Au.init(); hideAll(); setPlaying(true); Au.stopMusic();
    if (fresh) G.newRun(); else { G.lives = Sv.data.lives > 0 ? Sv.data.lives : 5; G.score = Sv.data.score || 0; }
    G.coins = G.coins || 0; G.startLevel(w, l);
  }
  $('bPlay').onclick = () => begin(0, 0, true);
  $('bCont').onclick = () => { const l = Sv.data.last; begin(l.w, l.l, false); };
  $('bWorld').onclick = () => { buildWorlds(); show('worlds'); };
  $('bLevel').onclick = () => { buildLevels(Sv.data.last.w); show('levels'); };
  function buildWorlds() {
    const gr = $('worldGrid'); gr.innerHTML = '';
    TH.forEach((t, i) => {
      const un = Sv.worldUnlocked(i), el = document.createElement('div'); el.className = 'card' + (un ? '' : ' locked');
      let st = 0; for (let l = 0; l < 6; l++) { const c = Sv.data.completed[i + '-' + l]; if (c) st += c.stars; }
      el.style.background = 'linear-gradient(160deg,' + t.sky[0] + ',' + t.sky[1] + ' 55%,' + t.g.fill + ')';
      el.innerHTML = '<span class="n">' + (i + 1) + '</span>' + (un ? '<span class="st">★' + st + '/18</span>' : '<span class="lock">🔒</span>') + '<div class="t">' + t.name + '</div><div class="s">' + t.sub + '</div>';
      if (un) el.onclick = () => { buildLevels(i); show('levels'); };
      gr.appendChild(el);
    });
  }
  function buildLevels(w) {
    curW = w; const t = TH[w]; $('lvTitle').textContent = 'World ' + (w + 1) + ' – ' + t.name;
    const gr = $('levelGrid'); gr.innerHTML = '';
    for (let l = 0; l < 6; l++) {
      const un = Sv.unlocked(w, l), c = Sv.data.completed[w + '-' + l], el = document.createElement('div');
      el.className = 'card' + (un ? '' : ' locked'); el.style.background = 'linear-gradient(160deg,' + t.sky[0] + ',' + t.sky[1] + ' 60%,' + t.g.fill + ')';
      el.innerHTML = '<span class="n">' + (w + 1) + '-' + (l + 1) + '</span>' + (un ? (c ? '<span class="st">' + '★'.repeat(c.stars) + '☆'.repeat(3 - c.stars) + '</span>' : '') : '<span class="lock">🔒</span>') + '<div class="t">' + t.names[l] + '</div><div class="s">' + LV.TYPES[l] + (c ? ' • best ' + String(c.score).padStart(6, '0') : '') + '</div>';
      if (un) el.onclick = () => begin(w, l, false);
      gr.appendChild(el);
    }
  }

  /* ----- in-game ----- */
  $('pauseBtn').onclick = () => G.togglePause();
  G.hooks.pause = on => { if (on) show('pause'); else hideAll(); };
  $('pResume').onclick = () => G.resume();
  $('pRestart').onclick = () => { hideAll(); G.state = 'play'; Au.duck(false); G.restart(); };
  $('pSound').onclick = () => show('pauseSet'); $('pBack').onclick = () => show('pause');
  $('pMenu').onclick = () => { Au.duck(false); G.state = 'play'; toMenu(); };
  G.hooks.complete = st => {
    const sp = SHLevels.TYPES[st.l];
    $('cStats').innerHTML = '<span>Score</span><b>' + String(st.score).padStart(7, '0') + '</b><span>Coins</span><b>' + st.coins + ' / ' + st.coinTotal + '</b><span>Star Coins</span><b>' + st.specials + ' / 3</b><span>Time</span><b>' + st.time + 's</b><span>Time Bonus</span><b>+' + st.timeBonus + '</b>';
    const s = $('cStars').children; for (let i = 0; i < 3; i++) { s[i].className = ''; void s[i].offsetWidth; if (i < st.stars) setTimeout(() => { s[i].className = 'got'; Au.sfx('coin'); }, 500 + i * 450); }
    const nx = Sv.next(st.w, st.l); $('cNext').textContent = nx ? 'Next Level ▶' : 'Finish ▶';
    setPlaying(false); show('complete');
  };
  $('cNext').onclick = () => { const nx = Sv.next(G.w, G.l); if (!nx) { $('eStats').innerHTML = '<span>Final Score</span><b>' + String(G.score).padStart(7, '0') + '</b><span>Stars</span><b>' + Sv.totalStars() + ' / 144</b>'; Au.jingle('win'); show('ending'); return; } hideAll(); setPlaying(true); G.startLevel(nx.w, nx.l); Au.stopMusic(); };
  $('cRetry').onclick = () => { hideAll(); setPlaying(true); G.score = Sv.data.score; G.startLevel(G.w, G.l); };
  $('cMenu').onclick = () => toMenu(); $('eMenu').onclick = () => toMenu();
  G.hooks.gameover = () => { $('gStats').innerHTML = '<span>Score</span><b>' + String(G.score).padStart(7, '0') + '</b><span>Best</span><b>' + String(Math.max(Sv.data.best, G.score)).padStart(7, '0') + '</b>'; Sv.data.best = Math.max(Sv.data.best, G.score); Sv.data.score = 0; Sv.save(); setPlaying(false); show('gameover'); };
  $('gRetry').onclick = () => { hideAll(); setPlaying(true); G.newRun(); G.checkpoint = null; G.state = 'play'; G.startLevel(G.w, G.l); Au.stopMusic(); };
  $('gCont').onclick = () => { hideAll(); setPlaying(true); G.state = 'play'; G.continueGame(); };
  $('gMenu').onclick = () => toMenu();

  /* ----- fullscreen (asks the Moply Games page when embedded) ----- */
  $('fsBtn').onclick = () => {
    if (window.parent !== window) { parent.postMessage({ type: 'superhop:fullscreen' }, '*'); return; }
    const d = document, el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  /* ----- touch controls ----- */
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
  function applyTouch() { const m = Sv.data.settings.touch; document.body.classList.toggle('touch', m === 'on' || (m === 'auto' && isTouch)); }
  applyTouch();
  document.querySelectorAll('.tb').forEach(b => {
    const k = b.dataset.k, on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} SH.setVirt(k, 1); b.classList.add('on'); }, off = e => { e.preventDefault(); SH.setVirt(k, 0); b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => ['left', 'right', 'jump', 'run', 'special', 'up', 'down'].forEach(k => SH.setVirt(k, 0)));
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') G.togglePause(); });

  /* ----- boot ----- */
  Au.music('menu'); // queued until first user gesture
  G.lives = Sv.data.lives > 0 ? Sv.data.lives : 5; G.score = 0;
  G.demo = true; G.demoStart(); refreshMenu(); show('menu'); SH.start();
  window.SHReady = true;
})();
