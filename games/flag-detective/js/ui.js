/* UI framework + all non-gameplay screens. Gameplay controllers live in play.js. */
(function () {
  const FD = (window.FD = window.FD || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => FD.Storage.data;
  const snd = (n) => FD.Audio.sfx(n);
  const svg = (p, fill) => '<svg viewBox="0 0 24 24" width="22" height="22" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const ICON = {
    back: svg('<path d="M15 5l-7 7 7 7"/>'), pause: svg('<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>', 1),
    play: svg('<path d="M7 4.5v15l12-7.5z"/>', 1), check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    sound: svg('<path d="M4 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
    mute: svg('<path d="M4 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>'),
    star: svg('<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 17l-5.5 2.9 1.2-6.1L3.2 9.6l6.1-.8z"/>', 1)
  };
  const UI = { $, $$, esc, svg, ICON, state: { rounds: 10, lbTab: 'daily', colFilter: 'all', colQ: '', practice: { continent: 'all', tier: 0, type: 'flag2name', timer: false } }, actions: {}, screens: {}, cleanups: [] };
  FD.UI = UI;

  /* ---------- helpers ---------- */
  UI.flagImg = (code, cls = '', alt) => {
    const c = FD.byCode[code];
    return '<img class="flag ' + cls + '" src="' + esc(FD.flagUrl(code)) + '" alt="' + esc(alt != null ? alt : FD.flagAlt(c)) + '" data-code="' + code + '" decoding="async" draggable="false">';
  };
  UI.fmt = (n) => Number(n).toLocaleString('en');
  UI.reduced = () => S().settings.reduceMotion || S().settings.lowPerf;
  UI.countTo = (el, to, ms = 700, from = 0, fmt = UI.fmt) => {
    if (!el) return;
    if (UI.reduced() || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    (function f(t) { const p = Math.min(1, (t - t0) / ms); el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  };
  UI.toast = (html, kind = '') => {
    const root = $('#toasts'); if (!root) return;
    const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html; root.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  };
  UI.burst = (x, y, color = '#34D399', n = 16) => {
    if (UI.reduced()) return;
    const root = $('#fx'); if (!root) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'pt';
      const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 90;
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;background:' + (i % 3 ? color : '#fff') + ';--dx:' + Math.cos(a) * d + 'px;--dy:' + Math.sin(a) * d + 'px';
      root.appendChild(p); setTimeout(() => p.remove(), 900);
    }
  };
  UI.float = (x, y, text, cls = '') => {
    const root = $('#fx'); if (!root) return;
    const e = document.createElement('div'); e.className = 'float-pts ' + cls; e.textContent = text; e.style.left = x + 'px'; e.style.top = y + 'px';
    root.appendChild(e); setTimeout(() => e.remove(), 1000);
  };
  UI.curMusic = () => (UI.current === 'game' && FD.Play && FD.Play.ctl && FD.Play.ctl.s && FD.Play.ctl.s.cfg && FD.Play.ctl.s.cfg.music) || (UI.current === 'game' ? 'classic' : 'menu');
  UI.applySettings = () => {
    const s = S().settings, h = document.documentElement;
    h.classList.toggle('reduce-motion', !!s.reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
    h.classList.toggle('low-perf', !!s.lowPerf);
    FD.Audio.apply();
  };
  UI.isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  UI.toggleFullscreen = () => {
    const el = document.documentElement;
    try {
      if (UI.isFullscreen()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } catch (e) { UI.toast('Fullscreen is not available here'); }
  };
  UI.modal = (html, opts = {}) => {
    const root = $('#overlay');
    const m = document.createElement('div'); m.className = 'modal-backdrop'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="modal glass ' + (opts.cls || '') + '">' + html + '</div>';
    m._dismissable = opts.dismissable !== false; m._onClose = opts.onClose;
    root.appendChild(m);
    m.addEventListener('mousedown', (e) => { if (e.target === m && m._dismissable) UI.closeModal(m); });
    const f = $('[data-autofocus]', m) || $('button', m); f && f.focus({ preventScroll: true });
    return m;
  };
  UI.closeModal = (m) => { m = m || $$('.modal-backdrop').pop(); if (!m) return false; m.remove(); m._onClose && m._onClose(); return true; };
  UI.modalOpen = () => $$('.modal-backdrop').length > 0;
  UI.addCleanup = (fn) => UI.cleanups.push(fn);
  const runCleanups = () => { UI.cleanups.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); };
  UI.confirm = (title, text, yes, onYes) => {
    const m = UI.modal('<h2>' + esc(title) + '</h2><p class="muted">' + esc(text) + '</p><div class="row"><button class="btn" data-modal-close>Cancel</button><button class="btn danger" data-confirm data-autofocus>' + esc(yes) + '</button></div>');
    $('[data-confirm]', m).onclick = () => { UI.closeModal(m); onYes(); };
  };

  /* ---------- navigation ---------- */
  UI.go = (name, params = {}) => {
    const sc = UI.screens[name]; if (!sc) return;
    runCleanups();
    FD.Globe.unmount();
    const root = $('#screen');
    root.className = 'screen screen-' + name;
    root.innerHTML = sc.render(params);
    void root.offsetWidth; root.classList.add('in');
    document.body.dataset.screen = name;
    document.body.classList.toggle('playing', !!sc.playing);
    root.scrollTop = 0; window.scrollTo(0, 0);
    if (sc.music !== undefined && sc.music) FD.Audio.music(sc.music);
    sc.after && sc.after(params, root);
    UI.current = name;
  };
  const back = (to, label) => '<button class="icon-btn" data-go="' + (to || 'menu') + '" aria-label="' + (label || 'Back') + '">' + ICON.back + '</button>';
  const header = (title, to, right) => '<header class="top"><div class="top-l">' + back(to) + '</div><h1 class="top-title">' + title + '</h1><div class="top-r">' + (right || '') + '</div></header>';
  UI.header = header;

  /* ---------- click / key delegation ---------- */
  function onClick(e) {
    const modalClose = e.target.closest('[data-modal-close]');
    if (modalClose) { snd('click'); UI.closeModal(modalClose.closest('.modal-backdrop')); return; }
    const t = e.target.closest('[data-go],[data-act]'); if (!t || t.disabled) return;
    FD.Audio.unlock();
    if (t.dataset.go) { snd('click'); UI.closeModal(); UI.go(t.dataset.go, t.dataset.param ? JSON.parse(t.dataset.param) : {}); return; }
    const fn = UI.actions[t.dataset.act];
    if (fn) { if (!t.hasAttribute('data-quiet')) snd('click'); fn(t, e); }
  }
  document.addEventListener('click', onClick);
  document.addEventListener('pointerdown', () => FD.Audio.unlock(), { once: true });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (UI.modalOpen()) { const m = $$('.modal-backdrop').pop(); if (m._dismissable) { UI.closeModal(m); e.preventDefault(); } return; }
      if (UI.onEscape && UI.onEscape()) { e.preventDefault(); return; }
      const b = $('#screen .top-l [data-go]'); if (b) { UI.go(b.dataset.go); e.preventDefault(); }
    }
    if (UI.onKey && !e.ctrlKey && !e.metaKey && !e.altKey) UI.onKey(e);
  });
  document.addEventListener('fullscreenchange', () => { $$('[data-act="fullscreen"]').forEach((b) => b.setAttribute('aria-pressed', UI.isFullscreen())); });
  // Missing flag asset -> graceful fallback tile
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.classList.contains('flag') && !img.dataset.failed) {
      img.dataset.failed = '1';
      const d = document.createElement('div'); d.className = 'flag-missing ' + img.className.replace('flag', '').trim(); d.setAttribute('role', 'img'); d.setAttribute('aria-label', img.alt || 'Flag unavailable');
      d.innerHTML = '<b>' + esc((img.dataset.code || '?').toUpperCase()) + '</b><small>flag unavailable</small>';
      img.replaceWith(d);
    }
  }, true);

  /* ---------- actions ---------- */
  const A = UI.actions;
  A.fullscreen = () => UI.toggleFullscreen();
  A.start = (el) => {
    const m = el.dataset.mode; snd('start');
    if (m === 'mystery') FD.Play.startMystery();
    else if (m === 'memory') FD.Play.startMemory();
    else { const mk = () => FD.Modes.createSession(m, { count: UI.state.rounds }); FD.Play.start(mk(), mk); }
  };
  A.rounds = (el) => { UI.state.rounds = +el.dataset.n; $$('.chip[data-act="rounds"]').forEach((c) => c.setAttribute('aria-pressed', c === el)); };
  A.chip = (el) => {
    const k = el.dataset.key, v = el.dataset.val, st = UI.state.practice;
    st[k] = k === 'tier' ? +v : v; $$('.chip[data-key="' + k + '"]').forEach((c) => c.setAttribute('aria-pressed', c === el));
  };
  A.practiceTimer = (el) => { UI.state.practice.timer = !UI.state.practice.timer; el.setAttribute('aria-checked', UI.state.practice.timer); el.classList.toggle('on', UI.state.practice.timer); };
  A.startPractice = () => { snd('start'); const o = Object.assign({}, UI.state.practice), mk = () => FD.Modes.createSession('practice', o); FD.Play.start(mk(), mk); };
  A.dailyStart = (el) => {
    snd('start');
    const official = el.dataset.official === '1' ? FD.Modes.Daily.begin().official : false;
    const mk = () => FD.Modes.createSession('daily', { official: false });
    FD.Play.start(FD.Modes.createSession('daily', { official }), official ? null : mk);
  };
  A.dailyShare = (el) => {
    const key = FD.Modes.Daily.key(), a = FD.Modes.Daily.attempt(key); if (!a) return;
    const text = FD.Modes.Daily.share(a, key);
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => UI.toast('Result copied to clipboard ✔'), () => UI.toast('Could not copy'));
    else UI.toast('Sharing is not supported in this browser');
  };
  A.level = (el) => {
    const lv = FD.Levels.byId[el.dataset.id]; if (!lv) return;
    const p = FD.Levels.progress(lv.id), r = FD.Levels.region(lv.regionId);
    const n = FD.Levels.countries(lv).length;
    const m = UI.modal('<div class="lv-brief"><div class="lv-ico" style="--c:' + r.color + '">' + r.icon + '</div><h2>Level ' + lv.number + ' · ' + esc(lv.title) + '</h2><p class="muted">' + esc(r.name) + ' · ' + FD.TIER_NAMES[lv.tier] + '</p>' +
      '<div class="stars big">' + stars(p.stars) + '</div><ul class="facts"><li><b>' + n + '</b> questions</li><li><b>' + lv.time + 's</b> per question</li><li>★ at 50% · ★★ at 70% · ★★★ at 90%</li></ul>' +
      '<div class="row"><button class="btn" data-modal-close>Close</button><button class="btn primary" data-lv-start="' + lv.id + '" data-autofocus>' + ICON.play + ' Start</button></div></div>');
    $('[data-lv-start]', m).onclick = () => { UI.closeModal(m); snd('start'); const mk = () => FD.Modes.createSession('level', { level: lv }); FD.Play.start(mk(), mk); };
  };
  A.lbTab = (el) => { UI.state.lbTab = el.dataset.tab; UI.go('leaderboard'); };
  A.colFilter = (el) => { UI.state.colFilter = el.dataset.val; UI.go('collection'); };
  A.country = (el) => {
    const c = FD.byCode[el.dataset.code]; if (!c) return;
    const seen = S().seen[c.code] || 0;
    UI.modal('<div class="country-detail">' + UI.flagImg(c.code, 'flag-lg') + '<h2>' + esc(c.name) + '</h2>' + (c.note ? '<p class="note">ℹ️ ' + esc(c.note) + '</p>' : '') +
      '<dl><dt>Capital</dt><dd>' + esc(c.capital) + '</dd><dt>Continent</dt><dd>' + c.continent + '</dd><dt>Currency</dt><dd>' + esc(c.currency) + '</dd><dt>Population</dt><dd>~' + FD.fmtPop(c.pop) + '</dd><dt>Languages</dt><dd>' + esc(c.languages) + '</dd><dt>Landmark</dt><dd>' + esc(c.landmark) + '</dd><dt>Identified</dt><dd>' + seen + '×</dd></dl>' +
      '<p class="fact">💡 ' + esc(c.fact) + '</p><button class="btn primary" data-modal-close data-autofocus>Close</button></div>', { cls: 'wide' });
  };
  A.toggle = (el) => {
    const k = el.dataset.key; S().settings[k] = !S().settings[k]; FD.Storage.save(); UI.applySettings();
    el.setAttribute('aria-checked', S().settings[k]); el.classList.toggle('on', S().settings[k]);
    if (k === 'music') { if (S().settings.music) FD.Audio.music(UI.curMusic()); }
    if (k === 'lowPerf' && UI.current === 'menu') UI.go('menu');
    if (k === 'sfx' && S().settings.sfx) snd('click');
  };
  A.mute = () => {
    const s = S().settings, on = s.music || s.sfx; s.music = !on; s.sfx = !on; FD.Storage.save(); UI.applySettings();
    if (!on) FD.Audio.music(UI.curMusic());
    $$('[data-act="mute"]').forEach((b) => { b.innerHTML = on ? ICON.mute : ICON.sound; b.setAttribute('aria-label', on ? 'Unmute' : 'Mute'); });
    if (!on) snd('click');
  };
  A.resetAll = () => UI.confirm('Reset all progress?', 'Levels, XP, stats, achievements and daily streak on this device will be deleted. This cannot be undone.', 'Reset', () => { FD.Storage.reset(); UI.applySettings(); UI.toast('Progress reset'); UI.go('menu'); });
  A.saveName = () => { const v = ($('#name-input') || {}).value || ''; S().name = v.trim().slice(0, 16) || 'Detective'; FD.Storage.save(); UI.toast('Name saved ✔'); };

  const stars = (n, max = 3) => { let s = ''; for (let i = 0; i < max; i++) s += '<span class="st ' + (i < n ? 'on' : '') + '" aria-hidden="true">★</span>'; return '<span role="img" aria-label="' + n + ' of ' + max + ' stars">' + s + '</span>'; };
  UI.stars = stars;
  const slider = (key, label) => '<label class="slider"><span>' + label + '</span><input type="range" min="0" max="1" step="0.05" value="' + S().settings[key] + '" data-vol="' + key + '" aria-label="' + label + '"><output>' + Math.round(S().settings[key] * 100) + '%</output></label>';
  const toggle = (key, label, hint) => '<div class="setting"><div><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div><button class="switch ' + (S().settings[key] ? 'on' : '') + '" role="switch" aria-checked="' + !!S().settings[key] + '" aria-label="' + label + '" data-act="toggle" data-key="' + key + '"><i></i></button></div>';
  const xpBar = () => { const l = FD.Storage.levelInfo(); return '<div class="xpbar" role="progressbar" aria-valuenow="' + Math.round(l.pct * 100) + '" aria-valuemin="0" aria-valuemax="100" aria-label="XP to next level"><i style="width:' + Math.round(l.pct * 100) + '%"></i></div>'; };
  UI.xpBar = xpBar;

  /* ---------- SCREENS ---------- */
  const SC = UI.screens;

  SC.loading = {
    render: () => '<div class="loading"><div class="logo"><span class="logo-kicker">3D WORLD FLAG MYSTERY</span><h1>FLAG <b>DETECTIVE</b></h1></div><div class="spin-globe" aria-hidden="true">🌍</div>' +
      '<div class="load-bar" role="progressbar" aria-label="Loading"><i id="load-fill"></i></div><p class="muted" id="load-text">Gathering clues…</p><button class="btn primary big hidden" id="load-start" data-act="enter">Tap to start</button></div>'
  };
  A.enter = () => { FD.Audio.unlock(); snd('start'); FD.Audio.music('menu'); UI.go('menu'); };

  SC.menu = {
    music: 'menu',
    render() {
      const d = S(), l = FD.Storage.levelInfo(), streak = FD.Modes.Daily.streak();
      const tile = (ico, name, sub, attrs) => '<button class="tile glass" ' + attrs + '><span class="t-ico">' + ico + '</span><b>' + name + '</b><small>' + sub + '</small></button>';
      return '<div class="menu"><div class="menu-top"><button class="icon-btn" data-act="fullscreen" aria-label="Toggle fullscreen" aria-pressed="false">' + ICON.full + '</button><button class="icon-btn" data-go="settings" aria-label="Settings">' + ICON.gear + '</button></div>' +
        '<div class="globe-wrap" id="globe"></div><div class="menu-content">' +
        '<div class="logo"><span class="logo-kicker">3D WORLD FLAG MYSTERY</span><h1>FLAG <b>DETECTIVE</b></h1></div>' +
        '<div class="stat-strip glass"><div class="ss-level"><span class="lvl-badge" aria-label="Player level ' + l.level + '">' + l.level + '</span><div><small>' + esc(d.name) + ' · ' + UI.fmt(d.xp) + ' XP</small>' + xpBar() + '</div></div>' +
        '<div class="ss-item"><span>🔥</span><b>' + streak + '</b><small>day streak</small></div><div class="ss-item"><span>🏆</span><b>' + UI.fmt(d.stats.bestScore) + '</b><small>best score</small></div></div>' +
        '<button class="btn primary big pulse" data-go="modes">' + ICON.play + ' Play Now</button>' +
        '<div class="tiles">' +
        tile('📅', 'Daily Challenge', streak ? streak + '-day streak' : 'New every day', 'data-go="daily"') +
        tile('🗺️', 'Level Journey', FD.Levels.completionPct() + '% complete', 'data-go="levels"') +
        tile('⚡', 'Speed Quiz', '60 seconds', 'data-act="start" data-mode="speed"') +
        tile('❤️', 'Survival', 'Best ' + UI.fmt(d.stats.bestSurvival), 'data-act="start" data-mode="survival"') +
        tile('⚔️', 'Multiplayer', 'Pass & Play', 'data-go="lobby"') +
        tile('🎯', 'Practice', 'No pressure', 'data-go="practice"') +
        tile('🏳️', 'Flag Collection', Object.keys(d.seen).length + ' / ' + FD.COUNTRIES.length, 'data-go="collection"') +
        tile('📊', 'Stats & Awards', Object.keys(d.ach).length + ' / ' + FD.Modes.ACH.length, 'data-go="profile"') +
        '</div></div></div>';
    },
    after() { FD.Globe.mount($('#globe')); }
  };

  SC.modes = {
    music: 'menu',
    render() {
      const d = S().stats, r = UI.state.rounds;
      const card = (m) => {
        const best = m.best && d[m.best] ? '<em class="best">Best ' + UI.fmt(d[m.best]) + '</em>' : '';
        const attrs = m.id === 'daily' ? 'data-go="daily"' : m.id === 'practice' ? 'data-go="practice"' : 'data-act="start" data-mode="' + m.id + '"';
        return '<button class="mode-card glass" ' + attrs + '><span class="m-ico">' + m.icon + '</span><span class="m-txt"><b>' + m.name + '</b><small>' + m.desc + '</small></span>' + best + '</button>';
      };
      const extra = '<button class="mode-card glass" data-go="levels"><span class="m-ico">🗺️</span><span class="m-txt"><b>Level Journey</b><small>100 levels across 10 regions with stars and XP.</small></span><em class="best">' + FD.Levels.completionPct() + '%</em></button>' +
        '<button class="mode-card glass" data-go="lobby"><span class="m-ico">⚔️</span><span class="m-txt"><b>Multiplayer</b><small>Same questions, head to head.</small></span></button>';
      return header('Choose a mode', 'menu') + '<div class="chips-row"><span class="muted">Round length</span>' + [10, 20, 30].map((n) => '<button class="chip" data-act="rounds" data-n="' + n + '" aria-pressed="' + (n === r) + '">' + n + '</button>').join('') + '</div>' +
        '<div class="mode-grid">' + LIST_FOR_GRID().map(card).join('') + extra + '</div>';
    }
  };
  const LIST_FOR_GRID = () => FD.Modes.LIST;

  SC.practice = {
    music: 'menu',
    render() {
      const p = UI.state.practice, chip = (k, v, label, on) => '<button class="chip" data-act="chip" data-key="' + k + '" data-val="' + v + '" aria-pressed="' + on + '">' + label + '</button>';
      return header('Practice', 'menu') + '<div class="panel glass"><p class="muted">No scoring pressure. Every answer shows the capital, a fact and more.</p>' +
        '<h3>Region</h3><div class="chips">' + chip('continent', 'all', 'All', p.continent === 'all') + FD.CONTINENTS.map((c) => chip('continent', c, c, p.continent === c)).join('') + '</div>' +
        '<h3>Difficulty</h3><div class="chips">' + chip('tier', 0, 'All levels', p.tier === 0) + [1, 2, 3, 4, 5].map((t) => chip('tier', t, FD.TIER_NAMES[t], p.tier === t)).join('') + '</div>' +
        '<h3>Question type</h3><div class="chips">' + [['flag2name', 'Flag → Country'], ['name2flag', 'Country → Flag'], ['capital2country', 'Capitals'], ['landmark2country', 'Landmarks']].map((t) => chip('type', t[0], t[1], p.type === t[0])).join('') + '</div>' +
        '<div class="setting"><div><b>Timer</b><small>Off by default in practice</small></div><button class="switch ' + (p.timer ? 'on' : '') + '" role="switch" aria-checked="' + p.timer + '" aria-label="Timer" data-act="practiceTimer"><i></i></button></div>' +
        '<button class="btn primary big" data-act="startPractice">' + ICON.play + ' Start practice</button></div>';
    }
  };

  SC.daily = {
    music: 'menu',
    render() {
      const D = FD.Modes.Daily, key = D.key(), a = D.attempt(key), streak = D.streak();
      let body;
      if (!a) body = '<p>Ten questions, the same for every player today. Your first run counts as your official score.</p><button class="btn primary big" data-act="dailyStart" data-official="1">' + ICON.play + ' Start today’s challenge</button>';
      else body = '<div class="daily-done"><div class="big-score">' + UI.fmt(a.score) + '</div><p>' + a.correct + ' / 10 correct' + (a.done ? '' : ' · run not finished') + '</p><div class="bits" aria-hidden="true">' + esc(a.bits || '') + '</div>' +
        '<p class="note">Official score locked. Extra runs are practice only and don’t change your score, XP or streak.</p>' +
        '<div class="row"><button class="btn" data-act="dailyStart" data-official="0">Practice run</button><button class="btn primary" data-act="dailyShare">Share result</button></div></div>';
      return header('Daily Challenge', 'menu') + '<div class="panel glass center"><div class="date-pill">📅 ' + key + ' (UTC)</div><div class="streak-big">🔥 ' + streak + '<small>day streak</small></div>' + body +
        '<p class="muted small" id="reset-text">' + esc(D.resetText()) + '</p></div>';
    }
  };

  SC.levels = {
    music: 'menu',
    render() {
      const L = FD.Levels, tot = L.LEVELS.length * 3;
      const regions = L.REGIONS.map((r) => {
        const done = L.regionDone(r.id), nodes = L.LEVELS.filter((l) => l.regionId === r.id).map((l) => {
          const p = L.progress(l.id), un = L.isUnlocked(l.id);
          return '<button class="node ' + (un ? '' : 'locked') + ' ' + (p.done ? 'done' : '') + '" ' + (un ? 'data-act="level" data-id="' + l.id + '"' : 'disabled') + ' aria-label="Level ' + l.number + ', ' + l.title + (un ? ', ' + p.stars + ' stars' : ', locked') + '">' +
            '<span class="n-num">' + (un ? l.index + 1 : '🔒') + '</span><span class="n-stars">' + (un ? stars(p.stars) : '') + '</span></button>';
        }).join('');
        return '<section class="region" id="reg-' + r.id + '" style="--c:' + r.color + '"><div class="reg-head"><span class="reg-ico">' + r.icon + '</span><div><h2>' + r.name + '</h2><small>' + done + ' / 10 complete</small></div><div class="mini-bar"><i style="width:' + done * 10 + '%"></i></div></div><div class="path">' + nodes + '</div></section>';
      }).join('');
      return header('Level Journey', 'menu', '<span class="pill">' + L.completionPct() + '% · ★ ' + L.totalStars() + '/' + tot + '</span>') + '<div class="regions">' + regions + '</div>';
    },
    after(p, root) {
      const L = FD.Levels, next = L.LEVELS.find((l) => !L.isDone(l.id) && L.isUnlocked(l.id));
      if (next) { const n = $('[data-id="' + next.id + '"]', root); n && n.scrollIntoView({ block: 'center' }); n && n.classList.add('current'); }
    }
  };

  SC.leaderboard = {
    music: 'menu',
    render() {
      const tab = UI.state.lbTab, tabs = [['daily', 'Daily'], ['weekly', 'Weekly'], ['all', 'All-time'], ['friends', 'Friends'], ['global', 'Global']];
      const d = S(), E = FD.Engine;
      let body;
      if (tab === 'friends' || tab === 'global') {
        body = '<div class="empty"><div class="e-ico">🌐</div><h3>' + (tab === 'global' ? 'Global' : 'Friends') + ' leaderboard needs a server</h3><p class="muted">Real rankings require accounts and a shared database, so none are shown here — no made-up players. This build keeps scores on your device. The online battle client and reference server in <code>/server</code> are the starting point for a real backend.</p></div>';
      } else {
        let runs = d.runs.slice();
        if (tab === 'daily') runs = runs.filter((r) => r.date === E.dateKey());
        if (tab === 'weekly') runs = runs.filter((r) => r.week === E.weekKey());
        runs.sort((a, b) => b.score - a.score); runs = runs.slice(0, 10);
        const nm = (m) => (FD.Modes.LIST.find((x) => x.id === m) || { name: m, icon: '🎮' });
        body = '<p class="muted small center">Your best runs on this device · ' + (tab === 'daily' ? 'today (UTC)' : tab === 'weekly' ? 'this week' : 'all time') + '</p>' +
          (runs.length ? '<ol class="lb">' + runs.map((r, i) => '<li><span class="rank r' + (i + 1) + '">' + (i + 1) + '</span><span class="lb-name">' + esc(d.name) + '<small>' + nm(r.mode).icon + ' ' + esc(nm(r.mode).name) + ' · ' + new Date(r.ts).toLocaleDateString() + '</small></span><b>' + UI.fmt(r.score) + '</b></li>').join('') + '</ol>' : '<div class="empty"><div class="e-ico">🏁</div><p class="muted">No runs yet for this period. Play a round to set your first score!</p></div>');
        const pbs = [['Classic', d.stats.bestClassic], ['Speed', d.stats.bestSpeed], ['Survival', d.stats.bestSurvival], ['Mystery', d.stats.bestMystery], ['Memory', d.stats.bestMemory]];
        if (tab === 'all') body += '<h3 class="center">Personal bests</h3><div class="pb-grid">' + pbs.map((p) => '<div class="glass pb"><small>' + p[0] + '</small><b>' + UI.fmt(p[1]) + '</b></div>').join('') + '</div>';
      }
      return header('Leaderboard', 'menu') + '<div class="tabs" role="tablist">' + tabs.map((t) => '<button role="tab" class="tab" aria-selected="' + (t[0] === tab) + '" data-act="lbTab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div><div class="panel glass">' + body + '</div>';
    }
  };

  SC.collection = {
    music: 'menu',
    render() {
      const d = S(), f = UI.state.colFilter, q = FD.norm(UI.state.colQ);
      const list = FD.COUNTRIES.filter((c) => (f === 'all' || c.continent === f) && (!q || c.search.includes(q)));
      const known = Object.keys(d.seen).length;
      return header('Flag Collection', 'menu', '<span class="pill">' + known + ' / ' + FD.COUNTRIES.length + '</span>') +
        '<div class="col-tools"><input id="col-search" class="input" type="search" placeholder="Search countries" value="' + esc(UI.state.colQ) + '" aria-label="Search countries"><div class="chips">' +
        ['all'].concat(FD.CONTINENTS).map((c) => '<button class="chip" data-act="colFilter" data-val="' + c + '" aria-pressed="' + (c === f) + '">' + (c === 'all' ? 'All' : c) + '</button>').join('') + '</div></div>' +
        '<div class="col-grid" id="col-grid">' + list.map((c) => {
          const n = d.seen[c.code] || 0;
          return '<button class="col-card glass ' + (n ? 'known' : '') + '" data-act="country" data-code="' + c.code + '" data-quiet aria-label="' + esc(c.name) + (n ? ', identified' : ', not yet identified') + '">' + UI.flagImg(c.code, 'flag-thumb').replace('decoding', 'loading="lazy" decoding') + '<span>' + esc(c.name) + '</span>' + (n ? '<i class="tick">✓</i>' : '') + '</button>';
        }).join('') + (list.length ? '' : '<p class="muted center">No matches.</p>') + '</div>';
    },
    after(p, root) {
      const input = $('#col-search', root); let t;
      input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { UI.state.colQ = input.value; const pos = input.selectionStart; UI.go('collection'); const n = $('#col-search'); n.focus(); n.setSelectionRange(pos, pos); }, 250); });
    }
  };

  SC.profile = {
    music: 'menu',
    render() {
      const d = S(), s = d.stats, l = FD.Storage.levelInfo(), acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0, L = FD.Levels;
      const st = (v, label) => '<div class="glass stat"><b>' + v + '</b><small>' + label + '</small></div>';
      return header('Player Profile', 'menu', '<button class="btn small" data-go="achievements">🏅 Awards</button>') +
        '<div class="panel glass profile-head"><span class="lvl-badge big" aria-label="Level ' + l.level + '">' + l.level + '</span><div class="grow"><label class="name-edit"><span class="muted small">Detective name</span><span class="row tight"><input id="name-input" class="input" maxlength="16" value="' + esc(d.name) + '"><button class="btn small" data-act="saveName">Save</button></span></label>' +
        xpBar() + '<small class="muted">' + UI.fmt(l.into) + ' / ' + UI.fmt(l.need) + ' XP to level ' + (l.level + 1) + '</small></div></div>' +
        '<div class="stat-grid">' + st(UI.fmt(Object.keys(d.seen).length), 'Flags identified') + st(UI.fmt(s.games), 'Games played') + st(acc + '%', 'Accuracy') + st(UI.fmt(s.answered), 'Questions answered') + st(UI.fmt(s.bestScore), 'Best score') + st(s.bestStreak, 'Best streak') +
        st(FD.Modes.Daily.streak() + ' 🔥', 'Daily streak') + st(L.completionPct() + '%', 'Levels complete') + st(L.totalStars() + ' ★', 'Stars earned') + st(UI.fmt(s.bestSpeed), 'Best Speed') + st(UI.fmt(s.bestSurvival), 'Best Survival') + st(UI.fmt(s.bestClassic), 'Best Classic') + '</div>';
    }
  };

  SC.achievements = {
    music: 'menu',
    render() {
      const d = S(), list = FD.Modes.ACH, got = Object.keys(d.ach).length;
      return header('Achievements', 'profile', '<span class="pill">' + got + ' / ' + list.length + '</span>') + '<div class="ach-grid">' + list.map((a) => {
        const on = !!d.ach[a.id];
        return '<div class="ach glass ' + (on ? 'on' : 'off') + '"><span class="a-ico" aria-hidden="true">' + (on ? a.icon : '🔒') + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' + (on ? '<em>Unlocked ' + new Date(d.ach[a.id]).toLocaleDateString() + '</em>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
  };

  SC.settings = {
    music: 'menu',
    render() {
      return header('Settings', 'menu') + '<div class="panel glass"><h3>Audio</h3>' + toggle('music', 'Music', 'Calm menu music, energetic quiz music') + slider('musicVol', 'Music volume') + toggle('sfx', 'Sound effects') + slider('sfxVol', 'Effects volume') +
        '<h3>Display</h3>' + toggle('reduceMotion', 'Reduced motion', 'Fewer animations and particle effects') + toggle('lowPerf', 'Low-performance mode', 'Disables the 3D globe and blur effects') +
        '<div class="setting"><div><b>Fullscreen</b><small>Press Esc to exit</small></div><button class="btn small" data-act="fullscreen" aria-pressed="false">' + ICON.full + ' Toggle</button></div>' +
        '<h3>Data</h3><div class="setting"><div><b>Reset progress</b><small>Deletes everything saved on this device</small></div><button class="btn small danger" data-act="resetAll">Reset</button></div>' +
        '<h3>About</h3><p class="muted small">Flag images come from the site flag library. All music and sound effects are synthesised in your browser — no audio files. Keyboard: 1–4 answer, Enter continue, Esc pause / close.</p></div>';
    },
    after(p, root) {
      $$('[data-vol]', root).forEach((r) => r.addEventListener('input', () => { S().settings[r.dataset.vol] = +r.value; r.nextElementSibling.textContent = Math.round(r.value * 100) + '%'; FD.Audio.apply(); }));
      $$('[data-vol]', root).forEach((r) => r.addEventListener('change', () => { FD.Storage.save(); snd('correct'); }));
    }
  };

  SC.lobby = {
    music: 'menu',
    render() {
      const online = FD.Multiplayer.online();
      return header('Multiplayer', 'menu') +
        '<div class="panel glass"><h3>⚔️ Pass & Play <span class="tag">local demo</span></h3><p class="muted">Two players share this device. Both get the exact same 10 questions; each player locks in an answer in turn and the result is revealed after both have answered.</p>' +
        '<div class="row"><input id="p1" class="input" maxlength="12" value="Player 1" aria-label="Player 1 name"><input id="p2" class="input" maxlength="12" value="Player 2" aria-label="Player 2 name"></div>' +
        '<p class="muted small">Room code (local only): <b class="code" id="room-code">' + FD.Multiplayer.code() + '</b></p><button class="btn primary big" data-act="startLocal">' + ICON.play + ' Start match</button></div>' +
        '<div class="panel glass"><h3>🌐 Online battle <span class="tag ' + (online ? 'ok' : '') + '">' + (online ? 'server configured' : 'not configured') + '</span></h3>' +
        (online ? '<div class="row"><button class="btn" data-act="onlineCreate">Create private room</button></div><div class="row"><input id="join-code" class="input code-input" maxlength="6" placeholder="ROOM CODE" aria-label="Room code" autocapitalize="characters"><button class="btn" data-act="onlineJoin">Join room</button></div><p class="muted small" id="online-status">Connecting uses ' + esc(FD.config.serverUrl) + '</p>'
          : '<p class="muted">Real-time battles need a server that picks the questions and keeps score, so this stays switched off until one is connected — there are no simulated opponents. Run the reference server in <code>/server</code> and set <code>FD.config.serverUrl</code> (see README).</p><button class="btn" disabled>Create room (server required)</button>') + '</div>';
    }
  };
  A.startLocal = () => {
    const n1 = ($('#p1') || {}).value || 'Player 1', n2 = ($('#p2') || {}).value || 'Player 2';
    snd('match'); FD.Play.startLocal([n1.trim() || 'Player 1', n2.trim() || 'Player 2']);
  };
  A.onlineCreate = () => FD.Play.startOnline('create');
  A.onlineJoin = () => { const c = (($('#join-code') || {}).value || '').trim(); if (c.length < 4) return UI.toast('Enter the room code'); FD.Play.startOnline('join', c); };

  SC.game = { playing: true, render: (p) => FD.Play.shell(p), after: (p) => FD.Play.mount(p) };
  SC.results = { music: 'menu', render: (p) => FD.Play.resultsHTML(p), after: (p) => FD.Play.resultsAfter(p), };
})();
