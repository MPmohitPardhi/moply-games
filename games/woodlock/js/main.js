/* Game controller: screens, modes, input, boosters, rewards. */
(function () {
  'use strict';
  var Core = WLCore, R = WLRender, A = WLAudio, L = WLLevels;
  var save = WLSave.load();
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('board'), g = cv.getContext('2d'), phys = new WLPhysics();
  var PRICE = { hint: 30, undo: 15, extra: 60, hammer: 80 };
  var ACH = {
    first: ['First Release', 'Clear your first board'], ten: ['Apprentice', 'Clear 10 classic levels'],
    fifty: ['Joiner', 'Clear 50 classic levels'], all: ['Master Carpenter', 'Clear all 100 classic levels'],
    stars: ['Star Collector', 'Earn 100 stars'], daily: ['Daily Habit', 'Clear 3 daily puzzles'],
    endless: ['Marathon', 'Reach endless stage 10'], pure: ['No Help Needed', 'Clear a Hard or tougher board with no boosters']
  };
  var game = null, scale = 1, boardImg = null, sprites = [], anim = null, shake = null, particles = [], dirty = true, hover = -1, paused = false;

  /* ---------- helpers ---------- */
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dailyIndex(day) { var p = day.split('-'); return ((Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5) % L.daily.length + L.daily.length) % L.daily.length; }
  function buzz(ms) { if (save.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, 2600); }
  function coins() { [].forEach.call(document.querySelectorAll('.coinCount'), function (e) { e.textContent = save.coins; }); }
  function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
  function totalStars() { return Object.keys(save.levels).reduce(function (n, k) { return n + save.levels[k].stars; }, 0); }

  /* ---------- level flow ---------- */
  function levelFor(mode, n) {
    if (mode === 'classic') return L.classic[n - 1];
    if (mode === 'challenge') return L.challenge[n - 1];
    if (mode === 'daily') return L.daily[dailyIndex(n)];
    var tier = n < 3 ? 1 : Math.min(6, 2 + Math.floor((n - 3) / 2)), l = null;
    for (var i = 0; !l && i < 6; i++) l = WLGen.generate(save.endless.seed * 7919 + n * 131 + i, tier, ((n - 1) % 3) / 2);
    if (l) l.id = 'E2-' + n;
    return l;
  }
  function start(mode, n, opts) {
    var level = levelFor(mode, n);
    if (!level) { menu(); return; }
    var model = new Core.Model(level);
    game = { mode: mode, n: n, level: level, model: model, state: model.start(level), history: [], moves: 0, time: 0, extra: 0,
      sel: -1, hint: null, hammer: false, done: false, used: false, angle: model.holes.map(function (_, i) { return (i * 0.7) % 1.5; }),
      timed: !!(opts && opts.timed), limit: mode === 'challenge' ? level.par + 4 : 0, timeLimit: level.par * 9 };
    if (mode === 'classic') save.current = n;
    save.session = { mode: mode, n: n, timed: game.timed };
    restore();
    persist();
    $('screen').innerHTML = ''; closeModal(); $('play').hidden = false;
    phys.clear(); anim = null; particles = []; paused = false;
    A.music(mode === 'daily' ? 'daily' : 'game');
    layout(); hud();
    if ((game.limit && game.moves >= game.limit) || !model.moves(game.state).length) fail(game.limit && game.moves >= game.limit ? 'Out of moves' : 'No moves left');
    if (mode === 'classic' && n === 1 && !game.moves) toast('Tap a brass screw, then tap an empty hole.');
    else if (mode === 'classic' && n === 11) toast('Planks fall only when every screw in them is gone.');
  }
  /* resume an unfinished board after a refresh */
  function restore() {
    var b = save.board;
    if (!b || b.id !== game.level.id || b.mode !== game.mode || b.n !== game.n || (game.mode === 'endless' && b.seed !== save.endless.seed)) return;
    b.holes.slice(game.model.holes.length).forEach(function (h) { game.model.addHole(h); game.angle.push(0); });
    game.state = { occ: b.occ.slice(), alive: b.alive.slice() };
    game.moves = b.moves; game.time = b.time; game.extra = b.extra; game.used = b.used; game.hammered = b.hammered; game.history = b.history || [];
  }
  function persist() {
    if (game && !game.done) save.board = { id: game.level.id, mode: game.mode, n: game.n, seed: save.endless.seed, holes: game.model.holes,
      occ: game.state.occ, alive: game.state.alive, moves: game.moves, time: game.time, extra: game.extra, used: game.used, hammered: !!game.hammered, history: game.history.slice(-40) };
    else save.board = null;
    WLSave.save();
  }
  function restart() { save.board = null; start(game.mode, game.n, { timed: game.timed }); }
  function hud() {
    if (!game) return;
    var names = { classic: 'Level ' + game.n, challenge: 'Challenge ' + game.n, daily: 'Daily Puzzle', endless: 'Endless ' + game.n };
    $('lvlName').textContent = names[game.mode];
    var info = game.level.difficulty + ' · Moves ' + game.moves + (game.limit ? '/' + game.limit : ' · Target ' + game.level.par);
    if (game.timed) info += ' · ' + fmt(Math.max(0, game.timeLimit - game.time));
    $('lvlInfo').textContent = info;
    ['undo', 'hint', 'extra', 'hammer'].forEach(function (k) {
      $('n-' + k).textContent = save.boosters[k] > 0 ? save.boosters[k] : '+' + PRICE[k] + '¢';
    });
    document.querySelector('[data-act=undo]').disabled = !game.history.length;
    document.querySelector('[data-act=hammer]').className = game.hammer ? 'on' : '';
    coins(); dirty = true;
  }

  /* ---------- moves ---------- */
  function snapshot() { game.history.push({ occ: game.state.occ.slice(), alive: game.state.alive.slice(), moves: game.moves, hammered: !!game.hammered }); }
  function revealed(before) {
    return game.model.holes.some(function (_, h) { return !before[h] && game.model.clear(game.state, h); });
  }
  function clearMap() { return game.model.holes.map(function (_, h) { return game.model.clear(game.state, h); }); }
  function drop(list, before) {
    list.forEach(function (p, i) {
      var s = sprites[p]; phys.add(s, (s.x + s.w / 2 < 300 ? -1 : 1) * (0.6 + (p % 3) * 0.3), i * 0.12);
    });
    if (list.length) { A.play('creak'); A.play('fall'); buzz(25); if (revealed(before)) setTimeout(function () { A.play('reveal'); }, 280); }
  }
  function tryMove(to) {
    var from = game.sel, s = game.state, m = game.model;
    if (!m.canPlace(s, to)) return invalid(to, s.occ[to] ? 'That hole already has a screw.' : 'A plank is covering that hole.');
    snapshot();
    var before = clearMap();
    game.sel = -1; game.hint = null;
    s.occ[from] = 0;
    anim = { from: from, to: to, t: 0, done: function () {
      s.occ[to] = 1; game.angle[to] = game.angle[from] + 0.8;
      game.moves++;
      drop(m.release(s), before);
      burst(m.holes[to], '#fff2bf', 8);
      A.play('place'); buzz(12);
      after();
    } };
    A.play('slide'); A.play('rotate'); hud();
  }
  function after() {
    hud(); persist();
    var m = game.model, s = game.state;
    if (m.won(s)) return win();
    if (game.limit && game.moves >= game.limit) return fail('Out of moves');
    if (!m.moves(s).length) fail('No moves left');
  }
  function invalid(h, msg) { A.play('invalid'); buzz(40); shake = { h: h, t: 0.35 }; toast(msg); dirty = true; }
  function tap(h) {
    if (!game || game.done || anim || paused) return;
    var m = game.model, s = game.state;
    if (h === game.sel) { game.sel = -1; A.play('click'); }
    else if (s.occ[h]) {
      if (!m.clear(s, h)) return invalid(h, 'That screw is hidden under a plank.');
      game.sel = h; A.play('select'); A.play('click'); A.play('unscrew'); buzz(8);
    } else if (game.sel >= 0) return tryMove(h);
    else return invalid(h, 'Select a screw first.');
    dirty = true;
  }

  /* ---------- boosters ---------- */
  function spend(kind) {
    if (save.boosters[kind] > 0) save.boosters[kind]--;
    else if (save.coins >= PRICE[kind]) save.coins -= PRICE[kind];
    else { A.play('invalid'); toast('Not enough coins (' + PRICE[kind] + ' needed).'); return false; }
    game.used = true; return true;
  }
  var boost = {
    undo: function () {
      if (!game.history.length || !spend('undo')) return;
      var h = game.history.pop();
      while (h.occ.length < game.model.holes.length) h.occ.push(0);
      game.state = { occ: h.occ, alive: h.alive }; game.hammered = h.hammered; game.moves = h.moves; game.sel = -1; game.hint = null; game.done = false;
      anim = null; phys.clear(); A.play('undo'); closeModal(); hud(); persist();
    },
    hint: function () {
      if (game.hint) { toast('Follow the glowing screw and hole.'); return; }
      var res = game.model.solve(game.state, 12000);
      if (!res.solution || !res.solution.length) {
        A.play('invalid');
        toast(res.exhausted ? 'This position cannot be solved. Undo or Restart.' : 'No hint found from here. Try Undo.'); return;
      }
      if (!spend('hint')) return;
      game.hint = res.solution[0]; game.sel = -1; A.play('hint'); hud(); persist();
    },
    extra: function () {
      if (game.extra >= 2) { toast('Only two extra holes per board.'); return; }
      var m = game.model, spot = null, best = -1;
      for (var y = 80; y <= 640; y += 31) for (var x = 80; x <= 520; x += 27.5) {
        if (m.planks.some(function (p, i) { return game.state.alive[i] && Core.covers(p, x, y, 20); })) continue;
        var d = Math.min.apply(null, m.holes.map(function (h) { return Math.hypot(h[0] - x, h[1] - y); }));
        /* prefer spots no removed plank used to occupy, so Undo cannot bury it */
        var score = d + (m.coverList([x, y]).length ? 0 : 1000);
        if (d >= 44 && score > best) { best = score; spot = [x, y]; }
      }
      if (!spot) { toast('No room for another hole right now.'); return; }
      if (!spend('extra')) return;
      m.addHole(spot); game.state.occ.push(0); game.angle.push(0); game.extra++; game.hint = null;
      burst(spot, '#8fe3ff', 22); A.play('extra'); hud(); persist();
    },
    hammer: function () {
      game.hammer = !game.hammer; game.sel = -1; A.play('button');
      if (game.hammer) toast('Tap a plank to break it. Tap Hammer again to cancel.');
      hud();
    }
  };
  function smash(x, y) {
    var m = game.model, hit = -1;
    m.planks.forEach(function (p, i) { if (game.state.alive[i] && Core.covers(p, x, y, 0)) hit = i; });
    if (hit < 0) { toast('Tap directly on a plank.'); return; }
    if (!spend('hammer')) { game.hammer = false; hud(); return; }
    snapshot(); var before = clearMap();
    game.state.alive[hit] = 0; game.hammer = false; game.hint = null; game.hammered = true;
    A.play('hammer'); buzz(60); burst([x, y], '#c99752', 30);
    drop([hit].concat(m.release(game.state)), before);
    after();
  }

  /* ---------- results ---------- */
  function award(id) { if (!save.achievements[id]) { save.achievements[id] = today(); save.coins += 25; return ACH[id][0]; } return null; }
  function win() {
    game.done = true;
    var par = game.level.par, stars = game.moves <= par ? 3 : game.moves <= par + 3 ? 2 : 1;
    if (game.hammered) stars = Math.min(stars, 2);
    var earned = 0, note = '', time = Math.round(game.time);
    function record(store, key) {
      var old = store[key] || { stars: 0, moves: 1e9, time: 1e9 };
      var gain = (store[key] ? 0 : 10) + Math.max(0, stars - old.stars) * 5;
      store[key] = { stars: Math.max(old.stars, stars), moves: Math.min(old.moves, game.moves), time: Math.min(old.time, time) };
      return gain;
    }
    if (game.mode === 'classic') { earned = record(save.levels, game.n); save.unlocked = Math.max(save.unlocked, Math.min(100, game.n + 1)); }
    else if (game.mode === 'challenge') {
      var first = !save.challenge[game.n]; earned = record(save.challenge, game.n) * 2;
      if (game.timed) { save.challenge[game.n].timedWin = true; }
      if (first) { var k = ['hint', 'undo', 'extra', 'hammer'][(game.n - 1) % 4]; save.boosters[k]++; note = 'Challenge reward: +1 ' + k + ' booster'; }
    } else if (game.mode === 'daily') {
      if (!save.daily.done[game.n]) { earned = 40 + stars * 5; save.daily.done[game.n] = stars; } else note = 'Already rewarded today.';
    } else {
      earned = 5 + stars * 3; save.endless.best = Math.max(save.endless.best, game.n); save.endless.stage = game.n + 1;
    }
    save.coins += earned;
    var cleared = Object.keys(save.levels).length, got = [award('first'), cleared >= 10 && award('ten'), cleared >= 50 && award('fifty'),
      cleared >= 100 && award('all'), totalStars() >= 100 && award('stars'), Object.keys(save.daily.done).length >= 3 && award('daily'),
      save.endless.best >= 10 && award('endless'), !game.used && ['Hard', 'Expert', 'Master'].indexOf(game.level.difficulty) >= 0 && award('pure')].filter(Boolean);
    if (got.length) note += (note ? ' · ' : '') + 'Achievement: ' + got.join(', ') + ' (+' + 25 * got.length + ')';
    persist(); coins();
    var finished = game;
    setTimeout(function () {
      if (game !== finished || !game.done) return;
      A.play('complete'); A.play('victory'); A.music('victory');
      var s = '', i; for (i = 0; i < 3; i++) s += '<span class="' + (i < stars ? 'got' : '') + '" style="animation-delay:' + (0.3 + i * 0.3) + 's">★</span>';
      var last = (game.mode === 'classic' && game.n === 100) || (game.mode === 'challenge' && game.n === L.challenge.length) || game.mode === 'daily';
      modal('<h2>Level Complete!</h2><div class="stars" aria-label="' + stars + ' of 3 stars">' + s + '</div>' +
        '<p><span class="coin"></span> <b id="earn">0</b> coins earned</p><p>Moves <b>' + game.moves + '</b> (3★ ≤ ' + par + ', 2★ ≤ ' + (par + 3) + ') · Time <b>' + fmt(time) + '</b></p>' +
        (note ? '<p>' + note + '</p>' : '') + (last ? '' : '<button class="go" data-act="next">Next Level</button>') +
        '<button data-act="restart">Replay</button><button data-act="home">Home</button>');
      for (i = 0; i < stars; i++) setTimeout(function () { A.play('star'); }, 300 + i * 300);
      var t0 = performance.now(); (function count(t) { var e = $('earn'); if (!e) return; var k = Math.max(0, Math.min(1, (t - t0) / 900)); e.textContent = Math.round(earned * k); if (k < 1) requestAnimationFrame(count); })(t0);
      for (i = 0; i < 40; i++) {
        var c = document.createElement('i'); c.className = 'confetti'; c.style.left = Math.random() * 100 + '%';
        c.style.background = ['#249A36', '#D68A3D', '#279AC0', '#E5A947'][i % 4]; c.style.animationDelay = Math.random() * 0.8 + 's';
        $('modal').appendChild(c);
      }
    }, 900);
  }
  function fail(why) {
    game.done = true; A.play('invalid');
    modal('<h2>' + why + '</h2><p>Undo your last move or restart the board.</p>' +
      (game.history.length && why !== 'Time is up' ? '<button class="go" data-act="undo">Undo' + (save.boosters.undo ? '' : ' (' + PRICE.undo + ' coins)') + '</button>' : '') +
      '<button data-act="restart">Restart</button><button data-act="home">Main Menu</button>');
  }

  /* ---------- screens ---------- */
  function modal(html) { $('card').innerHTML = html; $('modal').hidden = false; coins(); }
  function closeModal() { $('modal').hidden = true; [].forEach.call(document.querySelectorAll('.confetti'), function (e) { e.remove(); }); paused = false; }
  function page(html) { game = null; $('play').hidden = true; closeModal(); $('screen').innerHTML = html; $('screen').scrollTop = 0; coins(); A.music('menu'); }
  function bar(title) { return '<div class="bar"><button data-act="home" aria-label="Back">←</button><h2>' + title + '</h2><div class="coins"><i></i><span class="coinCount"></span></div></div>'; }
  function menu() {
    var gift = save.lastGift !== today(), done = save.daily.done[today()];
    save.session && WLSave.save();
    page('<div class="logo"><h1>WOODLOCK</h1><p>Nuts &amp; Bolts Puzzle</p></div><div class="coins"><i></i><span class="coinCount"></span> · ★ ' + totalStars() + '</div>' +
      '<div class="menu"><button class="go wide" data-act="playClassic">Play<small>Level ' + save.unlocked + '</small></button>' +
      '<button class="wide" data-act="continue"' + (save.session ? '' : ' disabled') + '>Continue</button>' +
      '<button data-act="levels">Level Selection</button><button data-act="daily">Daily Puzzle<small>' + (done ? 'Completed ✓' : 'New today') + '</small></button>' +
      '<button data-act="challenges">Challenge Mode</button><button data-act="endless">Endless Mode<small>Stage ' + save.endless.stage + '</small></button>' +
      '<button data-act="settings">Settings</button><button data-act="how">How to Play</button>' +
      '<button data-act="achievements">Achievements</button><button data-act="gift"' + (gift ? '' : ' disabled') + '>Daily Reward<small>' + (gift ? '+30 coins' : 'Claimed today') + '</small></button></div>');
  }
  function levelGrid(kind) {
    var list = L[kind], html = bar(kind === 'classic' ? 'Select Level' : 'Challenges'), last = '';
    if (kind === 'challenge') html += '<p>Move limit: target + 4. First clear gives a booster.</p><label class="row"><input type="checkbox" id="timed"> Add a time limit</label>';
    list.forEach(function (l, i) {
      var n = i + 1;
      if (l.difficulty !== last) { html += (last ? '</div>' : '') + '<h3>' + l.difficulty + '</h3><div class="grid">'; last = l.difficulty; }
      var rec = (kind === 'classic' ? save.levels : save.challenge)[n];
      var locked = kind === 'classic' ? n > save.unlocked : n > 1 && !save.challenge[n - 1];
      html += '<button data-act="' + kind + '" data-n="' + n + '"' + (locked ? ' disabled' : '') + ' title="' + (rec ? 'Best: ' + rec.moves + ' moves, ' + fmt(rec.time) : '') + '">' + n +
        '<small>' + (locked ? '🔒' : rec ? '★★★'.slice(0, rec.stars) : '') + '</small></button>';
    });
    page(html + '</div>');
  }
  function settings() {
    var s = save.settings;
    function range(k, label) { return '<label class="row">' + label + '<input type="range" min="0" max="1" step="0.05" data-set="' + k + '" value="' + s[k] + '"></label>'; }
    function check(k, label) { return '<label class="row">' + label + '<input type="checkbox" data-set="' + k + '"' + (s[k] ? ' checked' : '') + '></label>'; }
    modal('<h2>Settings</h2>' + range('master', 'Master volume') + range('music', 'Music volume') + range('sfx', 'Effects volume') +
      check('soundOn', 'Sound effects') + check('musicOn', 'Music') + (navigator.vibrate ? check('haptics', 'Haptic feedback') : '') +
      '<button class="go" data-act="closeSettings">Done</button>');
  }
  function pause() { if (!game || game.done) return; paused = true; modal('<h2>Paused</h2><button class="go" data-act="resume">Resume</button><button data-act="restart">Restart Level</button><button data-act="settings">Settings</button><button data-act="home">Main Menu</button>'); paused = true; }

  var acts = {
    home: function () { persist(); menu(); },
    playClassic: function () { start('classic', save.unlocked); },
    continue: function () { var s = save.session; if (s) start(s.mode, s.n, s); },
    levels: function () { levelGrid('classic'); },
    challenges: function () { levelGrid('challenge'); },
    classic: function (n) { start('classic', n); },
    challenge: function (n) { start('challenge', n, { timed: $('timed') && $('timed').checked }); },
    daily: function () { start('daily', today()); },
    endless: function () { start('endless', save.endless.stage); },
    next: function () { start(game.mode, game.n + 1, { timed: game.timed }); },
    restart: function () { restart(); }, pause: pause, resume: closeModal,
    settings: settings,
    closeSettings: function () { WLSave.save(); if (game) { paused = false; pause(); } else closeModal(); },
    how: function () { modal('<h2>How to Play</h2><ol><li>Tap a brass screw that is not covered.</li><li>Tap a glowing empty hole to move it there.</li><li>A plank falls once no screw holds it.</li><li>Fallen planks uncover hidden holes.</li><li>Remove every plank to win.</li></ol><p>A screw placed back into a plank’s hole holds that plank again, so plan where you park.</p><p><b>Keys:</b> U or Z undo · R restart · H hint · Esc pause</p><button class="go" data-act="resume">Got it</button>'); },
    achievements: function () { modal('<h2>Achievements</h2><ul>' + Object.keys(ACH).map(function (k) { return '<li>' + (save.achievements[k] ? '✅ ' : '⬜ ') + '<b>' + ACH[k][0] + '</b>: ' + ACH[k][1] + ' (+25 coins)</li>'; }).join('') + '</ul><button class="go" data-act="resume">Close</button>'); },
    gift: function () { if (save.lastGift === today()) return; save.lastGift = today(); save.coins += 30; WLSave.save(); A.play('star'); menu(); },
    undo: function () { boost.undo(); }, hint: function () { if (!anim && !game.done) boost.hint(); },
    extra: function () { if (!anim && !game.done) boost.extra(); }, hammer: function () { if (!anim && !game.done) boost.hammer(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    A.init(); A.play('button');
    acts[b.dataset.act](+b.dataset.n);
  });
  document.addEventListener('input', function (e) {
    var k = e.target.dataset.set; if (!k) return;
    save.settings[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
    A.apply(save.settings); WLSave.save();
  });
  document.addEventListener('keydown', function (e) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === 'escape') { if (!$('modal').hidden && paused) closeModal(); else if ($('modal').hidden) pause(); return; }
    if (!$('modal').hidden) return;
    if (k === 'u' || k === 'z') boost.undo(); else if (k === 'r') restart(); else if (k === 'h') acts.hint();
  });

  /* ---------- input ---------- */
  function point(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 720]; }
  function nearest(p) {
    var best = -1, d = 40;
    game.model.holes.forEach(function (h, i) {
      /* a covered, empty hole is invisible and must not steal taps */
      if (!game.state.occ[i] && !game.model.clear(game.state, i)) return;
      var q = Math.hypot(h[0] - p[0], h[1] - p[1]); if (q < d) { d = q; best = i; }
    });
    return best;
  }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); A.init(); if (!game || game.done || anim || paused) return;
    var p = point(e);
    if (game.hammer) { smash(p[0], p[1]); return; }
    var h = nearest(p);
    if (h >= 0) tap(h); else if (game.sel >= 0) { invalid(-1, 'Pick a glowing empty hole.'); }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!game || e.pointerType === 'touch') return;
    var h = nearest(point(e)); if (h !== hover) { hover = h; dirty = true; }
    cv.style.cursor = h >= 0 || game.hammer ? 'pointer' : 'default';
  });

  /* ---------- drawing ---------- */
  function layout() {
    if (!game) return;
    var st = $('stage'), w = st.clientWidth, h = st.clientHeight, fit = Math.max(0.1, Math.min(w / 600, h / 720));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = 600 * fit + 'px'; cv.style.height = 720 * fit + 'px';
    cv.width = Math.round(600 * fit * dpr); cv.height = Math.round(720 * fit * dpr);
    scale = fit * dpr;
    boardImg = R.board(scale);
    sprites = game.level.planks.map(function (p, i) { return R.plank(p, game.model.holes, scale, i * 17 + game.n.toString().length); });
    dirty = true;
  }
  function burst(at, color, n) {
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 50 + Math.random() * 180; particles.push({ x: at[0], y: at[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6, c: color }); }
  }
  function ring(h, color, t) {
    g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.arc(h[0], h[1], 23 + Math.sin(t / 180) * 3, 0, 7); g.stroke();
  }
  var ease = function (k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
  var lift = 0, last = 0;
  function draw(t) {
    var m = game.model, s = game.state;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, 600, 720);
    g.drawImage(boardImg, 0, 0, 600, 720);
    m.holes.forEach(function (h, i) { R.socket(g, h[0], h[1]); if (i >= game.level.holes.length) ring(h, '#238CB5', 0); });
    /* bottom-up: plank, then the screws whose topmost pinned plank it is */
    var top = m.holes.map(function (_, h) { var z = -1; m.planks.forEach(function (p, i) { if (s.alive[i] && p.pins.indexOf(h) >= 0) z = i; }); return z; });
    function screwsAt(z) {
      m.holes.forEach(function (h, i) {
        if (!s.occ[i] || top[i] !== z || i === game.sel) return;
        var dx = shake && shake.h === i ? Math.sin(shake.t * 60) * 5 : 0;
        R.screw(g, h[0] + dx, h[1], game.angle[i], hover === i && m.clear(s, i) ? 0.12 : 0, false);
      });
    }
    screwsAt(-1);
    m.planks.forEach(function (p, i) {
      if (!s.alive[i]) return;
      var sp = sprites[i];
      g.save(); g.shadowColor = 'rgba(45,22,4,.45)'; g.shadowBlur = 9 * scale; g.shadowOffsetY = 6 * scale;
      g.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h); g.restore();
      screwsAt(i);
    });
    if (game.sel >= 0) {
      m.holes.forEach(function (h, i) {
        if (m.canPlace(s, i)) { g.fillStyle = 'rgba(190,255,160,.3)'; g.beginPath(); g.arc(h[0], h[1], 22, 0, 7); g.fill(); ring(h, hover === i ? '#fff' : '#7dff6a', t); }
      });
      var q = m.holes[game.sel];
      R.screw(g, q[0], q[1], game.angle[game.sel] - lift * 7, lift, true);
    }
    if (game.hint) { ring(m.holes[game.hint[0]], '#fff27a', t); ring(m.holes[game.hint[1]], '#4fd8ff', t + 500); }
    if (shake && shake.h >= 0) ring(m.holes[shake.h], '#e0442e', 0);
    if (anim) {
      var a = m.holes[anim.from], b = m.holes[anim.to], k = ease(anim.t);
      R.screw(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, game.angle[anim.from] + k * 10,
        anim.t > 0.8 ? (1 - anim.t) * 5 : 1, false);
    }
    phys.bodies.forEach(function (o) { g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.drawImage(o.s.img, -o.s.w / 2, -o.s.h / 2, o.s.w, o.s.h); g.restore(); });
    particles.forEach(function (p) { g.globalAlpha = Math.max(0, p.life / 0.6); g.fillStyle = p.c; g.fillRect(p.x - 3, p.y - 3, 6, 6); });
    g.globalAlpha = 1;
  }
  var frames = 0, shownSec = -1;
  function loop(t) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!game || document.hidden) return;
    if (!paused && !game.done && $('modal').hidden) {
      game.time += dt;
      if (game.timed) {
        if (Math.floor(game.time) !== shownSec) { shownSec = Math.floor(game.time); hud(); }
        if (game.time >= game.timeLimit && !anim) fail('Time is up');
      }
    }
    var busy = anim || phys.bodies.length || particles.length || shake || game.sel >= 0 || game.hint;
    if (paused) return;
    if (anim) { anim.t += dt / 0.38; if (anim.t >= 1) { var a = anim; anim = null; a.done(); dirty = true; } }
    if (!game) return;
    lift = game.sel >= 0 ? Math.min(1, lift + dt * 5) : 0;
    phys.update(dt, function () { A.play('impact'); });
    particles = particles.filter(function (p) { p.life -= dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; });
    if (shake && (shake.t -= dt) <= 0) { shake = null; dirty = true; }
    if (busy || dirty) { dirty = false; draw(t); frames++; }
  }
  window.addEventListener('resize', layout);
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('stage'));
  window.addEventListener('pagehide', function () { if (game) persist(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && game) { persist(); pause(); } });
  A.apply(save.settings);
  menu(); requestAnimationFrame(loop);

  /* read-only hooks used by the automated tests */
  window.WLDebug = { game: function () { return game; }, save: function () { return save; }, dailyIndex: dailyIndex, frames: function () { return frames; } };
})();
