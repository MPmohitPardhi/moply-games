/**
 * App flow + match controller.
 * Engines (pure logic) decide everything; this file only: collects setup, runs the action queue,
 * animates the events the engine returns, schedules bots and talks to the network session.
 */
(function () {
  'use strict';
  var E = LudoEngine, SE = SnakesEngine, AI = LudoAI, A = LudoAudio, U = LudoUI, $ = U.$, esc = U.esc;

  var GAME_NAME = { ludo: 'Ludo', snakes: 'Snakes & Ladders' };
  var LIMITS = { ludo: { bots: [1, 3], pass: [2, 4], max: [2, 4] }, snakes: { bots: [1, 5], pass: [2, 6], max: [2, 6] } };
  var HEX = { ludo: LudoBoard.COL, snakes: SnakesBoard.COL };
  var COLOR_LABEL = { ludo: ['Red', 'Green', 'Yellow', 'Blue'], snakes: ['Red', 'Green', 'Yellow', 'Blue', 'Purple', 'Orange'] };
  var ONLINE_ERR = {
    'bad-code': 'That room code is not valid.', 'not-found': 'No room found with that code.', 'wrong-game': 'That room is for the other game.',
    started: 'That game has already started.', full: 'That room is full.'
  };

  var settings = U.store.load({
    name: '', sfx: true, music: true, level: 'medium', game: 'ludo',
    counts: { ludo: { bots: 3, pass: 4, max: 4 }, snakes: { bots: 3, pass: 4, max: 4 } }
  });
  function save() { U.store.save(settings); }
  A.setSfx(settings.sfx); A.setMusic(settings.music);

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function cleanName(s, fallback) { s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14); return s || fallback; }
  function colorIdx(game, n, seat) { return game === 'ludo' ? E.SEATING[n][seat] : seat; }
  function hexOf(game, n, seat) { return HEX[game][colorIdx(game, n, seat)]; }
  function randomSeed() { return (Math.random() * 0x7fffffff) | 0; }

  /* =====================================================================
     MENU
     ===================================================================== */
  var form = { mode: null, names: ['', '', '', '', '', ''], code: '' };
  var session = null;           // online session
  var match = null;             // running match

  function renderMenu() {
    var g = settings.game;
    document.querySelectorAll('.hub-card').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-game') === g)); });
    var logo = $('logo');
    if (g === 'ludo') { logo.className = 'logo'; logo.innerHTML = '<span>L</span><span>U</span><span>D</span><span>O</span>'; logo.setAttribute('aria-label', 'Ludo'); }
    else { logo.className = 'logo snakes'; logo.innerHTML = 'SNAKES &amp; LADDERS'.split('').map(function (c, i) { return c === ' ' ? ' ' : '<span style="animation-delay:' + (i * 0.08) + 's">' + c + '</span>'; }).join(''); logo.setAttribute('aria-label', 'Snakes and Ladders'); }
    $('tagline').textContent = g === 'ludo' ? 'Classic board game · 1-4 players' : 'Climb the ladders · 2-6 players';
    $('btnSfx').setAttribute('aria-pressed', String(settings.sfx));
    $('btnMusic').setAttribute('aria-pressed', String(settings.music));
  }
  document.querySelectorAll('.hub-card').forEach(function (b) {
    b.addEventListener('click', function () { A.unlock(); A.play('click'); settings.game = b.getAttribute('data-game'); save(); renderMenu(); });
  });
  document.querySelectorAll('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () { A.unlock(); A.play('click'); openSetup(b.getAttribute('data-mode')); });
  });
  $('btnSfx').addEventListener('click', function () { settings.sfx = !settings.sfx; A.setSfx(settings.sfx); A.play('click'); save(); renderMenu(); });
  $('btnMusic').addEventListener('click', function () { A.unlock(); settings.music = !settings.music; A.setMusic(settings.music); save(); renderMenu(); });
  $('btnHelp').addEventListener('click', function () { A.unlock(); A.play('click'); showRules(); });
  document.addEventListener('pointerdown', function first() { A.unlock(); document.removeEventListener('pointerdown', first); });

  function showRules() {
    var ludo = settings.game === 'ludo';
    U.modal('<h2>How to play</h2><div style="font-weight:700;line-height:1.45;font-size:15px;color:#dbeaff">' + (ludo
      ? '<p style="text-align:left">&bull; Roll a <b>6</b> to bring a token out of your yard.<br>&bull; Move a token the number you rolled, clockwise round the board.<br>&bull; A <b>6</b>, a <b>capture</b> or getting a token <b>home</b> gives you another roll. Three 6s in a row lose the turn.<br>&bull; Land on an opponent to send their token back to the yard &mdash; except on a <b>star</b> or a start square, which are safe.<br>&bull; Tokens enter your coloured home column after one lap and need the <b>exact</b> number to reach the centre.<br>&bull; First player to bring all 4 tokens home wins.</p>'
      : '<p style="text-align:left">&bull; Roll the dice and move that many squares from 1 to 100.<br>&bull; <b>Ladders</b> carry you up, <b>snakes</b> slide you down.<br>&bull; A <b>6</b> gives another roll; three 6s in a row lose the turn.<br>&bull; You need the <b>exact</b> number to land on 100 &mdash; first to arrive wins.</p>')
      + '</div><div class="btn-row"><button class="btn-game blue" data-act="ok">Got it</button></div>', { ok: U.closeModal });
  }

  /* =====================================================================
     SETUP SCREENS
     ===================================================================== */
  function seg(key, from, to, cur, cls) {
    var h = '<div class="seg ' + (cls || '') + '" data-key="' + key + '">';
    for (var v = from; v <= to; v++) h += '<button data-v="' + v + '" aria-pressed="' + (v === cur) + '">' + v + '</button>';
    return h + '</div>';
  }
  function levelSeg() {
    return '<div class="seg lvl" data-key="level">' + ['easy', 'medium', 'hard'].map(function (l) {
      return '<button data-v="' + l + '" aria-pressed="' + (settings.level === l) + '" style="font-size:17px;text-transform:capitalize">' + l + '</button>';
    }).join('') + '</div>';
  }
  function nameField() {
    return '<div class="field"><label for="fName">Your name</label><input type="text" id="fName" maxlength="14" autocomplete="nickname" value="' + esc(settings.name) + '" placeholder="Player"></div>';
  }
  function onlineReady() { return window.LudoFirebase && LudoFirebase.configured(); }
  function notConfiguredNote() {
    return '<p class="note err"><b>Online play is not set up on this site yet.</b><br>The site owner needs to add a free Firebase project (5 minutes) in <code>games/ludo/js/online-config.js</code>. Nothing is simulated &mdash; Computer and Pass N Play work without it.</p>';
  }

  function openSetup(mode) {
    form.mode = mode; form.err = '';
    U.show('setup'); renderSetup();
  }
  function renderSetup() {
    var g = settings.game, mode = form.mode, L = LIMITS[g], c = settings.counts[g], h = '', title;
    if (mode === 'computer') {
      title = 'Vs Computer';
      h += nameField();
      h += '<div class="field"><span class="lbl">Opponents</span>' + seg('bots', L.bots[0], L.bots[1], c.bots) + '</div>';
      h += '<div class="field"><span class="lbl">Difficulty</span>' + levelSeg() + '</div>';
      h += '<div class="btn-row"><button class="btn-game green" id="goStart">Start Game</button></div>';
    } else if (mode === 'pass') {
      title = 'Pass N Play';
      h += '<div class="field"><span class="lbl">Players</span>' + seg('pass', L.pass[0], L.pass[1], c.pass) + '</div>';
      h += '<div class="field"><span class="lbl">Names</span><div class="names">';
      for (var i = 0; i < c.pass; i++) {
        h += '<div class="name-row"><span class="dot" style="background:' + hexOf(g, c.pass, i) + '"></span><input type="text" data-name="' + i + '" maxlength="14" value="' + esc(form.names[i]) + '" placeholder="Player ' + (i + 1) + '" aria-label="Player ' + (i + 1) + ' name"></div>';
      }
      h += '</div></div><div class="btn-row"><button class="btn-game green" id="goStart">Start Game</button></div>';
    } else if (mode === 'friends') {
      title = 'Play With Friends';
      h += nameField();
      if (!onlineReady()) h += notConfiguredNote();
      h += '<div class="field"><span class="lbl">Create a private room for</span>' + seg('max', L.max[0], L.max[1], c.max) + '</div>';
      h += '<div class="btn-row"><button class="btn-game green" id="goCreate"' + (onlineReady() ? '' : ' disabled') + '>Create Room</button></div>';
      h += '<div class="or">- OR -</div>';
      h += '<div class="field"><label for="fCode">Join with a code</label><input type="text" class="code" id="fCode" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="CODE" value="' + esc(form.code) + '"></div>';
      h += '<div class="btn-row"><button class="btn-game blue" id="goJoin"' + (onlineReady() ? '' : ' disabled') + '>Join Room</button></div>';
    } else {
      title = 'Play Online';
      h += nameField();
      if (!onlineReady()) h += notConfiguredNote();
      h += '<div class="field"><span class="lbl">Players per match</span>' + seg('max', L.max[0], L.max[1], c.max) + '</div>';
      h += '<p class="note">You will be matched with real players who pick the same size.</p>';
      h += '<div class="btn-row"><button class="btn-game green" id="goQuick"' + (onlineReady() ? '' : ' disabled') + '>Find Match</button></div>';
    }
    if (form.err) h += '<p class="note err">' + esc(form.err) + '</p>';
    $('setupCard').innerHTML = '<h2>' + title + ' <span style="display:block;font-size:14px;color:#bfe0ff;letter-spacing:.1em">' + GAME_NAME[g] + '</span></h2>' + h;
  }

  $('setupBack').addEventListener('click', function () { A.play('click'); U.show('menu'); });
  $('setupCard').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = settings.game, sg = b.closest('.seg');
    if (sg) {
      A.play('click');
      var key = sg.getAttribute('data-key'), v = b.getAttribute('data-v');
      if (key === 'level') settings.level = v; else settings.counts[g][key] = +v;
      save(); renderSetup(); return;
    }
    A.unlock(); A.play('click');
    if (b.id === 'goStart') return startOffline();
    if (b.id === 'goCreate') return goOnline('create');
    if (b.id === 'goJoin') return goOnline('join');
    if (b.id === 'goQuick') return goOnline('quick');
  });
  $('setupCard').addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'fName') { settings.name = t.value; save(); }
    else if (t.id === 'fCode') { form.code = t.value.toUpperCase(); t.value = form.code; }
    else if (t.hasAttribute('data-name')) form.names[+t.getAttribute('data-name')] = t.value;
  });

  /* =====================================================================
     STARTING OFFLINE MATCHES
     ===================================================================== */
  function startOffline() {
    var g = settings.game, c = settings.counts[g], seats = [], n, i;
    if (form.mode === 'computer') {
      n = c.bots + 1;
      seats.push({ name: cleanName(settings.name, 'Player'), type: 'human' });
      for (i = 1; i < n; i++) seats.push({ name: n === 2 ? 'Computer' : 'Computer ' + i, type: 'bot' });
      startMatch({ game: g, kind: 'computer', seats: seats, level: settings.level, seed: randomSeed() });
    } else {
      n = c.pass;
      for (i = 0; i < n; i++) seats.push({ name: cleanName(form.names[i], 'Player ' + (i + 1)), type: 'human' });
      startMatch({ game: g, kind: 'pass', seats: seats, seed: randomSeed() });
    }
  }

  /* =====================================================================
     ONLINE: lobby + matchmaking
     ===================================================================== */
  async function goOnline(kind) {
    var g = settings.game, max = settings.counts[g].max;
    if (kind === 'join') {
      var code = LudoNet.normaliseCode(form.code);
      if (code.length !== LudoNet.CODE_LEN) { form.err = 'Enter the 5-character room code.'; renderSetup(); return; }
    }
    $('lobbyCard').innerHTML = '<h2>Connecting&hellip;</h2><p class="status-line"><span class="spinner"></span>Contacting game server</p>';
    U.show('lobby');
    try {
      var adapter = await LudoFirebase.connect();
      session = LudoNet.createSession(adapter, { game: g, name: cleanName(settings.name, 'Player') });
      var mine = session;
      session.on('lobby', function (s) { if (session === mine) renderLobby(s, kind); })
        .on('start', function (info) { if (session === mine) startOnlineMatch(info); })
        .on('closed', function (info) { if (session === mine) onNetClosed(info); });
      if (kind === 'create') await session.createRoom({ max: max, isPublic: false });
      else if (kind === 'join') await session.joinRoom(code);
      else await session.quickMatch({ max: max });
      if (session !== mine) return;
      renderLobby({ code: session.code, game: g, max: session.lobby ? session.lobby.max : max, players: session.players(), isHost: session.isHost, isPublic: kind === 'quick' }, kind);
    } catch (err) {
      var msg = ONLINE_ERR[err && err.code] || (err && err.code === 'not-configured' ? 'Online play is not configured.' : 'Could not connect to the game server. Check your internet connection and try again.');
      if (session) { try { session.destroy(); } catch (e) { /* ignore */ } session = null; }
      form.err = msg; U.show('setup'); renderSetup();
    }
  }

  function renderLobby(s, kind) {
    if (!session || match) return;
    var g = settings.game, max = s.max || settings.counts[g].max, list = s.players || [], isQuick = !!s.isPublic;
    var h = '<h2>' + (isQuick ? 'Finding Players' : 'Private Room') + '<span style="display:block;font-size:14px;color:#bfe0ff;letter-spacing:.1em">' + GAME_NAME[g] + '</span></h2>';
    if (!isQuick && s.code) {
      h += '<div class="room-code"><div class="lbl">Room code</div><div class="big">' + esc(s.code) + '</div></div>' +
        '<div class="btn-row" style="margin:0 0 6px"><button class="btn-game small blue" id="lbCopy">Copy code</button><button class="btn-game small blue" id="lbLink">Copy invite link</button></div>';
    }
    h += '<div class="status-line">' + (list.length >= max ? 'Starting&hellip;' : '<span class="spinner"></span>Waiting for players ' + list.length + '/' + max) + '</div>';
    h += '<div class="slots">';
    for (var i = 0; i < max; i++) {
      var p = list[i];
      if (p) {
        h += '<div class="slot filled" style="--c:' + hexOf(g, max, i) + '"><span class="dot" style="background:' + hexOf(g, max, i) + '"></span><span class="nm">' + esc(p.name) +
          (p.host ? '<span class="badge">HOST</span>' : '') + (p.you ? '<span class="badge" style="background:#fff">YOU</span>' : '') + '</span>' +
          '<span class="st' + (p.online ? '' : ' off') + '"><i></i>' + (p.online ? 'Online' : 'Offline') + '</span></div>';
      } else h += '<div class="slot"><span class="dot" style="background:rgba(255,255,255,.12)"></span><span class="nm" style="opacity:.5">Waiting&hellip;</span><span class="st wait"><i></i>Empty</span></div>';
    }
    h += '</div><div class="btn-row">';
    if (s.isHost && list.length >= 2) h += '<button class="btn-game green" id="lbStart">Start now (' + list.length + ')</button>';
    else if (!s.isHost && !isQuick) h += '<p class="note" style="width:100%">Waiting for the host to start&hellip;</p>';
    h += '<button class="btn-game red small" id="lbLeave">' + (isQuick ? 'Cancel' : 'Leave room') + '</button></div>';
    $('lobbyCard').innerHTML = h; U.show('lobby');
    lobbyCode = s.code;
  }
  var lobbyCode = '';
  $('lobbyCard').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    A.play('click');
    if (b.id === 'lbLeave') { leaveLobby(); }
    else if (b.id === 'lbStart') { b.disabled = true; session.startNow(); }
    else if (b.id === 'lbCopy') copyText(lobbyCode, 'Code copied');
    else if (b.id === 'lbLink') copyText(location.origin + location.pathname + '?room=' + lobbyCode + '&g=' + settings.game, 'Invite link copied');
  });
  function copyText(t, ok) {
    var done = function () { U.toast(ok); };
    try { navigator.clipboard.writeText(t).then(done, function () { U.toast('Copy failed - code is ' + lobbyCode); }); }
    catch (e) { U.toast('Room code: ' + lobbyCode, 3500); }
  }
  async function leaveLobby() {
    var s = session; session = null;
    if (s) { try { await s.leave(); } catch (e) { /* ignore */ } s.destroy(); }
    form.err = ''; U.show('setup'); renderSetup();
  }
  function onNetClosed(info) {
    var wasPlaying = !!match;
    if (match) { match.destroy(); match = null; }
    session = null; U.closeModal();
    U.toast(wasPlaying ? 'The room was closed.' : (info && info.reason === 'host-left' ? 'The host left the room.' : 'The room was closed.'), 3000);
    U.show('menu');
  }
  function startOnlineMatch(info) {
    var seats = info.players.map(function (p) { return { name: p.name, type: 'human', uid: p.uid }; });
    startMatch({ game: info.game, kind: 'online', seats: seats, mySeat: info.mySeat, seed: info.seed, net: session, code: info.code });
  }

  /* =====================================================================
     MATCH CONTROLLER
     ===================================================================== */
  function startMatch(cfg) {
    if (match) match.destroy();
    U.stopConfetti(); U.closeModal();
    match = new Match(cfg);
  }

  function Match(cfg) {
    var self = this, game = cfg.game, n = cfg.seats.length, online = cfg.kind === 'online', demo = !!cfg.demo;
    var Eng = game === 'ludo' ? E : SE;
    var colors = game === 'ludo' ? E.SEATING[n] : null;
    var state = game === 'ludo' ? E.createGame({ colors: colors, seed: cfg.seed }) : SE.createGame({ players: n, seed: cfg.seed });
    var speed = cfg.speed || +new URLSearchParams(location.search).get('speed') || 1;
    var queue = [], pumping = false, destroyed = false, paused = false, sent = false, epoch = 0, resumeFns = [];
    var elapsed = 0, lastTick = Date.now(), timerId, dropId, offlineSince = {};
    var dice = new LudoDice(), board, panels = [], sub = [], onlineFlags = cfg.seats.map(function () { return true; });
    self.cfg = cfg;

    function isLocal(seat) {
      if (demo) return false;
      if (online) return seat === cfg.mySeat;
      return cfg.seats[seat].type === 'human';
    }
    function hex(seat) { return hexOf(game, n, seat); }
    function panelName(seat) {
      return esc(cfg.seats[seat].name) + ((online && seat === cfg.mySeat) || (cfg.kind === 'computer' && !demo && seat === 0) ? '<span class="you-tag">YOU</span>' : '');
    }

    /* ---------- build the screen ---------- */
    var stage = $('stage');
    function panelHTML(cls, seat, c) {
      if (seat == null) return '<div class="panel ' + cls + ' empty"></div>';
      return '<div class="panel ' + cls + '" style="--c:' + c + '" data-seat="' + seat + '"><div class="av">' + esc((cfg.seats[seat].name || '?').charAt(0).toUpperCase()) + '</div>' +
        '<div class="nm">' + panelName(seat) + '</div><div class="sub"></div><div class="slot-dice"></div></div>';
    }
    if (game === 'ludo') {
      var AREA = ['p-tl', 'p-tr', 'p-br', 'p-bl'], html = '';
      for (var c = 0; c < 4; c++) { var seat = colors.indexOf(c); html += panelHTML(AREA[c], seat === -1 ? null : seat, HEX.ludo[c]); }
      stage.className = 'stage';
      stage.innerHTML = html + '<div class="board-wrap"><div class="board-frame"><div id="boardHost"></div></div></div>';
    } else {
      var strip = '';
      for (var s = 0; s < n; s++) strip += panelHTML('', s, HEX.snakes[s]);
      stage.className = 'stage snakes';
      stage.innerHTML = '<div class="strip">' + strip + '<div class="dock"></div></div><div class="board-wrap"><div class="board-frame"><div id="boardHost"></div></div></div>';
    }
    for (var q = 0; q < n; q++) { var pe = stage.querySelector('.panel[data-seat="' + q + '"]'); panels[q] = pe; sub[q] = pe.querySelector('.sub'); }
    board = game === 'ludo' ? new LudoBoard($('boardHost'), colors, { speed: speed }) : new SnakesBoard($('boardHost'), n, { speed: speed });
    $('hudTag').textContent = GAME_NAME[game] + (online ? ' · ' + cfg.code : '');
    $('hudMenu').title = online ? 'Menu' : 'Pause';
    $('hudMenu').style.visibility = demo ? 'hidden' : '';
    $('hudExit').style.visibility = demo ? 'hidden' : '';
    $('hudTimer').textContent = '00:00';
    board.layout(state);
    U.show('gameScreen');

    /* ---------- board input ---------- */
    if (game === 'ludo') board.onToken = function (seat, k) {
      if (destroyed || paused || sent || state.over || state.phase !== 'move' || seat !== state.turn || !isLocal(seat)) return;
      if (E.distinctMoves(state).indexOf(k) === -1) return;
      board.setCan(0, [], false); A.play('click');
      submit({ t: 'move', s: seat, k: k });
    };
    dice.el.addEventListener('click', function () {
      if (destroyed || paused || sent || state.over || state.phase !== 'roll' || !isLocal(state.turn)) return;
      A.play('click'); submit({ t: 'roll', s: state.turn });
    });

    /* ---------- actions ---------- */
    function submit(action) {
      sent = true; dice.el.classList.remove('ready');
      if (online) {
        cfg.net.send(action, function () { return !destroyed && !state.over; }).then(function (ok) {
          if (!ok && !destroyed) { sent = false; settle(); }
        }, function () { if (!destroyed) { sent = false; U.toast('Connection problem - try again'); settle(); } });
      } else { queue.push(action); pump(); }
    }
    if (online) {
      cfg.net.on('action', function (e) {
        if (destroyed || cfg.net !== session) return;
        if (e.action.u === cfg.net.uid) sent = false;
        queue.push(e.action); pump();
      });
      cfg.net.on('lobby', function (snap) {
        if (destroyed || cfg.net !== session) return;
        snap.players.forEach(function (p) { onlineFlags[p.seat] = p.online; });
        renderPanels();
      });
    }

    function unpaused() { return paused ? new Promise(function (r) { resumeFns.push(r); }) : Promise.resolve(); }
    function later(fn, ms) {
      var my = epoch;
      setTimeout(function () {
        if (destroyed || my !== epoch) return;
        unpaused().then(function () { if (!destroyed && my === epoch) fn(); });
      }, ms / speed);
    }

    async function pump() {
      if (pumping) return;
      pumping = true;
      try {
        while (queue.length && !destroyed) {
          var a = queue.shift(), ev = Eng.applyAction(state, a);
          if (!ev) { if (a.u === (cfg.net && cfg.net.uid) || !online) sent = false; continue; }
          if (!online) sent = false;
          epoch++;
          await playEvents(ev);
        }
      } finally { pumping = false; }
      if (!destroyed) settle();
    }

    function setActive(seat) {
      panels.forEach(function (p, i) { p.classList.toggle('active', i === seat); });
      var slot = game === 'snakes' ? stage.querySelector('.dock') : panels[seat].querySelector('.slot-dice');
      if (dice.el.parentNode !== slot) slot.appendChild(dice.el);
      if (game === 'ludo') board.setTurn(colors[seat]);
    }

    async function playEvents(events) {
      for (var i = 0; i < events.length; i++) {
        var e = events[i];
        await unpaused(); if (destroyed) return;
        switch (e.type) {
          case 'roll':
            setActive(e.seat); board.setCan && game === 'ludo' && board.setCan(0, [], false);
            dice.el.classList.remove('ready'); A.play('dice');
            await dice.roll(e.value, 1 / speed);
            if (e.value === 6) A.play('six');
            await wait(260 / speed); break;
          case 'triple-six': U.toast('Three 6s in a row - turn lost!'); await wait(700 / speed); break;
          case 'no-move': await wait(650 / speed); break;
          case 'bounce': U.toast('Need an exact roll to finish'); await wait(550 / speed); break;
          case 'move':
            if (game === 'ludo') await board.animateMove(e, state, A.play); else await board.animateMove(e, A.play);
            break;
          case 'capture': A.play('capture'); await board.animateCapture(e, state); break;
          case 'ladder': case 'snake': await board.animateSlide(e, A.play); break;
          case 'home': A.play('home'); await wait(300 / speed); break;
          case 'turn':
            if (panels[e.seat]) { var changed = !panels[e.seat].classList.contains('active'); setActive(e.seat); if (changed) { dice.set(null); if (isLocal(e.seat)) A.play('turn'); } }
            break;
          case 'drop': U.toast(cfg.seats[e.seat].name + ' left the game', 2600); board.layout(state); renderPanels(); break;
          case 'win': break;
        }
      }
      board.layout(state); renderPanels();
    }

    /* ---------- after every batch of events: decide who acts next ---------- */
    function renderPanels() {
      state.dropped.forEach(function (d, s) {
        panels[s].classList.toggle('gone', !!d);
        panels[s].classList.toggle('off', online && !d && onlineFlags[s] === false);
        if (game === 'ludo') {
          var home = state.tokens[s].filter(function (t) { return t === E.HOME; }).length, h = '';
          for (var k = 0; k < 4; k++) h += '<span class="pip' + (k < home ? ' on' : '') + '"></span>';
          sub[s].innerHTML = d ? 'Left' : h;
        } else sub[s].textContent = d ? 'Left' : (state.pos[s] === 0 ? 'Start' : '#' + state.pos[s]);
      });
    }
    function banner(html) { $('banner').innerHTML = html; }
    function who(seat) { return '<b style="--c:' + hex(seat) + '">' + esc(cfg.seats[seat].name) + '</b>'; }

    function settle() {
      if (destroyed) return;
      renderPanels();
      if (state.over) return finish();
      var seat = state.turn, local = isLocal(seat), bot = !online && cfg.seats[seat].type === 'bot' || (demo && !online);
      setActive(seat);
      if (state.phase === 'roll') {
        board.setCan && game === 'ludo' && board.setCan(0, [], false);
        dice.el.classList.toggle('ready', local && !sent);
        banner(local ? who(seat) + (online ? 'your turn - tap the dice' : 'tap the dice') : who(seat) + (online ? 'is playing…' : 'is rolling…'));
        if (bot) later(function () { submit({ t: 'roll', s: seat }); }, 750);
        return;
      }
      // phase === 'move' (Ludo only)
      dice.el.classList.remove('ready');
      var moves = E.distinctMoves(state);
      if (bot) {
        banner(who(seat) + 'is thinking…');
        later(function () { var k = AI.choose(state, cfg.level || 'hard'); submit({ t: 'move', s: seat, k: k }); }, 650);
      } else if (local) {
        if (moves.length === 1) { banner(who(seat) + 'moving…'); later(function () { submit({ t: 'move', s: seat, k: moves[0] }); }, 450); }
        else { banner(who(seat) + 'pick a token'); if (!sent) board.setCan(seat, moves, true); }
      } else banner(who(seat) + 'is choosing…');
    }

    /* ---------- finish ---------- */
    var finished = false;
    function finish() {
      if (finished) return; finished = true;
      board.setCan && game === 'ludo' && board.setCan(0, [], false);
      dice.el.classList.remove('ready');
      var rows = Eng.standings(state);
      banner('');
      if (demo) return;
      A.play('win'); A.pauseMusic();
      var win = state.winner, list = '';
      rows.forEach(function (r, i) {
        var detail = game === 'ludo' ? r.home + '/4 home' : (r.pos + '/100');
        if (r.dropped) detail = 'left';
        list += '<div class="r' + (i === 0 ? ' first' : '') + '"><span class="n">' + (i + 1) + '</span><span class="dot" style="background:' + hex(r.seat) + ';width:20px;height:20px"></span>' + esc(cfg.seats[r.seat].name) + '<span class="v">' + detail + '</span></div>';
      });
      var humanWon = win >= 0 && isLocal(win), title = win < 0 ? 'Game over' : esc(cfg.seats[win].name) + ' wins!';
      var sub = state.reason === 'forfeit' ? 'Everyone else left the game' : (cfg.kind === 'computer' ? (humanWon ? 'Great game!' : 'Better luck next time') : 'Congratulations!');
      var cols = [HEX[game][0], HEX[game][1], HEX[game][2], HEX[game][3], '#fff'];
      var buttons = online ? '<button class="btn-game blue" data-act="menu">Main menu</button>'
        : '<button class="btn-game green" data-act="again">Play again</button><button class="btn-game blue" data-act="menu">Main menu</button>';
      setTimeout(function () {
        if (destroyed) return;
        U.modal('<div class="win-card"><div class="trophy">🏆</div><h2>' + title + '</h2><p class="sub">' + sub + ' &middot; ' + state.moves + ' moves &middot; ' + fmt(elapsed) + '</p><div class="rank">' + list + '</div><div class="btn-row">' + buttons + '</div></div>', {
          again: function () { startMatch({ game: game, kind: cfg.kind, seats: cfg.seats, level: cfg.level, seed: randomSeed() }); A.resumeMusic(); },
          menu: function () { self.exit(true); }
        });
        U.confetti(cols);
      }, 650);
    }

    /* ---------- timer ---------- */
    function fmt(ms) { var s = Math.floor(ms / 1000); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
    timerId = setInterval(function () {
      var now = Date.now(); if (!paused && !state.over) elapsed += now - lastTick; lastTick = now;
      $('hudTimer').textContent = fmt(elapsed);
    }, 250);

    /* ---------- online: drop players who stay offline ---------- */
    if (online) dropId = setInterval(function () {
      if (destroyed || state.over) return;
      var list = cfg.net.players(), now = Date.now(), alive = list.filter(function (p) { return p.online && !state.dropped[p.seat]; });
      if (!alive.length || alive[0].seat !== cfg.mySeat) return;                // lowest online seat is the arbiter
      list.forEach(function (p) {
        if (state.dropped[p.seat]) return;
        if (p.online) { delete offlineSince[p.seat]; return; }
        if (!offlineSince[p.seat]) offlineSince[p.seat] = now;
        else if (now - offlineSince[p.seat] > 12000) { offlineSince[p.seat] = now + 1e9; cfg.net.send({ t: 'drop', s: p.seat }, function () { return !state.dropped[p.seat]; }); }
      });
    }, 2500);

    /* ---------- pause / menu / exit ---------- */
    function setPaused(v) {
      if (online) return; paused = v;
      if (!v) { lastTick = Date.now(); var f = resumeFns; resumeFns = []; f.forEach(function (r) { r(); }); }
    }
    function menuModal() {
      if (state.over) return;
      setPaused(true);
      U.modal('<h2>' + (online ? 'Menu' : 'Paused') + '</h2><div class="toggle-row"><button class="chip-btn" data-act="sfx" aria-pressed="' + settings.sfx + '" aria-label="Sound effects" title="Sound effects">' + $('btnSfx').innerHTML + '</button><button class="chip-btn" data-act="music" aria-pressed="' + settings.music + '" aria-label="Music" title="Music">' + $('btnMusic').innerHTML + '</button></div>' +
        '<div class="btn-row"><button class="btn-game green" data-act="resume">' + (online ? 'Back to game' : 'Resume') + '</button>' + (online ? '' : '<button class="btn-game blue" data-act="restart">Restart</button>') + '<button class="btn-game red" data-act="exit">Exit game</button></div>', {
        resume: function () { U.closeModal(); setPaused(false); },
        restart: function () { restartConfirm(); },
        exit: function () { exitConfirm(); },
        sfx: function (b) { settings.sfx = !settings.sfx; A.setSfx(settings.sfx); b.setAttribute('aria-pressed', settings.sfx); save(); renderMenu(); },
        music: function (b) { settings.music = !settings.music; A.setMusic(settings.music); b.setAttribute('aria-pressed', settings.music); save(); renderMenu(); }
      });
    }
    function restartConfirm() {
      U.modal('<h2>Restart?</h2><p>The current game will be lost.</p><div class="btn-row"><button class="btn-game green" data-act="yes">Yes, restart</button><button class="btn-game blue" data-act="no">Keep playing</button></div>', {
        yes: function () { startMatch({ game: game, kind: cfg.kind, seats: cfg.seats, level: cfg.level, seed: randomSeed() }); },
        no: menuModal
      });
    }
    function exitConfirm() {
      U.modal('<h2>Leave game?</h2><p>' + (online ? 'You will forfeit this match.' : 'Your progress will be lost.') + '</p><div class="btn-row"><button class="btn-game red" data-act="yes">Yes, leave</button><button class="btn-game blue" data-act="no">Stay</button></div>', {
        yes: function () { self.exit(true); }, no: function () { if (state.over) U.closeModal(); else menuModal(); }
      });
    }
    self.menu = menuModal; self.exitConfirm = exitConfirm;
    self.togglePause = function () { if (U.modalOpen()) { if (!state.over) { U.closeModal(); setPaused(false); } } else menuModal(); };

    self.exit = async function (toMenu) {
      if (online && cfg.net && !state.over) {
        try { await Promise.race([cfg.net.send({ t: 'leave', s: cfg.mySeat }, function () { return true; }), wait(1500)]); } catch (e) { /* ignore */ }
      }
      var s = session; self.destroy();
      if (online && s) { try { s.destroy(); } catch (e) { /* ignore */ } session = null; }
      if (match === self) match = null;
      U.stopConfetti(); U.closeModal(); A.resumeMusic();
      if (toMenu) U.show('menu');
    };
    self.destroy = function () { destroyed = true; epoch++; clearInterval(timerId); clearInterval(dropId); resumeFns.forEach(function (r) { r(); }); resumeFns = []; };

    A.resumeMusic();
    settle();
    window.__match = { state: function () { return state; }, cfg: cfg, dbg: function () { return { sent: sent, pumping: pumping, paused: paused, q: queue.length, epoch: epoch }; } };      // test hook (read-only view)
  }

  $('hudMenu').addEventListener('click', function () { A.play('click'); if (match) match.menu(); });
  $('hudExit').addEventListener('click', function () { A.play('click'); if (match) match.exitConfirm(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && match && $('gameScreen').classList.contains('active')) match.togglePause();
    else if ((e.key === ' ' || e.key === 'Enter') && match && $('gameScreen').classList.contains('active') && !U.modalOpen()) {
      var d = document.querySelector('.dice.ready'); if (d) { e.preventDefault(); d.click(); }
    }
  });
  window.addEventListener('pagehide', function () { if (session) { try { session.destroy(); } catch (e) { /* ignore */ } } });

  /* =====================================================================
     BOOT: ?demo=ludo|snakes (attract mode used to record the card preview), ?room=CODE&g=ludo (invite link)
     ===================================================================== */
  renderMenu();
  var q = new URLSearchParams(location.search);
  if (q.get('demo')) {
    var dg = q.get('demo') === 'snakes' ? 'snakes' : 'ludo', dn = dg === 'ludo' ? 4 : 4, seats = [];
    for (var i = 0; i < dn; i++) seats.push({ name: ['Aarav', 'Mia', 'Zoe', 'Kabir', 'Ira', 'Leo'][i], type: 'bot' });
    A.setSfx(false); A.setMusic(false);
    settings.game = dg;
    startMatch({ game: dg, kind: 'computer', seats: seats, level: 'hard', seed: +q.get('seed') || 7, demo: true, speed: +q.get('speed') || 1.5 });
  } else if (q.get('room')) {
    if (q.get('g') === 'snakes' || q.get('g') === 'ludo') { settings.game = q.get('g'); renderMenu(); }
    form.code = String(q.get('room')).toUpperCase().slice(0, 5);
    openSetup('friends');
  }
})();
