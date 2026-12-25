/* Gameplay controllers: Quiz (all multiple-choice modes), Mystery Reveal, Flag Memory, Pass & Play versus, Online battle, plus the results screen. */
(function () {
  const FD = (window.FD = window.FD || {});
  const UI = FD.UI, $ = UI.$, $$ = UI.$$, esc = UI.esc, ICON = UI.ICON;
  const snd = (n) => FD.Audio.sfx(n);
  const S = () => FD.Storage.data;
  const Play = { ctl: null, last: null };
  FD.Play = Play;

  /* ---------- shared view builders ---------- */
  const hud = (mid, right) => '<header class="hud"><button class="icon-btn" data-act="gPause" aria-label="Pause menu">' + ICON.back + '</button>' + mid + '<span class="grow"></span>' + (right || '') +
    '<button class="icon-btn" data-act="gPause" aria-label="Pause">' + ICON.pause + '</button><button class="icon-btn" data-act="mute" aria-label="' + (S().settings.music || S().settings.sfx ? 'Mute' : 'Unmute') + '">' + (S().settings.music || S().settings.sfx ? ICON.sound : ICON.mute) + '</button>' +
    '<button class="icon-btn hide-sm" data-act="fullscreen" aria-label="Toggle fullscreen" aria-pressed="false">' + ICON.full + '</button></header>';
  const pill = (ico, id, val, label) => '<div class="pill" aria-label="' + label + '"><span class="p-ico" aria-hidden="true">' + ico + '</span><b id="' + id + '">' + val + '</b></div>';
  Play.promptHTML = (q) => {
    const p = q.prompt;
    if (p.kind === 'flag') return '<div class="prompt"><p class="q-label">' + esc(p.text) + '</p><div class="flag-frame tilt">' + UI.flagImg(p.code, 'flag-main', 'Mystery flag. Choose the matching country.') + '</div></div>';
    if (p.kind === 'landmark') return '<div class="prompt"><p class="q-label">' + esc(p.text) + '</p><div class="landmark-card"><img class="lm-img" src="assets/landmarks/' + p.code + '.jpg" alt="" onerror="this.remove()"><div class="lm-body"><span aria-hidden="true">📍</span><strong>' + esc(p.big) + '</strong></div></div></div>';
    return '<div class="prompt"><div class="text-card glass">' + (q.type === 'name2flag' ? '<small>' + esc(p.text) + '</small><strong>' + esc(p.big) + '</strong>' : '<strong>' + esc(p.big) + '</strong><small>' + esc(p.text) + '</small>') + '</div></div>';
  };
  Play.answersHTML = (q) => q.options.map((code, i) => {
    const c = FD.byCode[code];
    return q.flagOptions
      ? '<button class="ans ans-flag" data-i="' + i + '" aria-label="Option ' + (i + 1) + '"><kbd>' + (i + 1) + '</kbd>' + UI.flagImg(code, 'flag-opt', 'Flag option ' + (i + 1)) + '<span class="ans-name">' + esc(c.name) + '</span></button>'
      : '<button class="ans" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(c.name) + '</span></button>';
  }).join('');
  const factSheet = (c, o) => '<div class="sheet ' + o.cls + '" role="status"><div class="sh-flag">' + UI.flagImg(c.code, 'flag-sheet') + '</div><div class="sh-body"><h3>' + o.title + '</h3><p class="sh-name">' + esc(c.name) + '</p><p class="sh-meta">Capital: ' + esc(c.capital) + ' · ' + c.continent + '</p><p class="sh-fact">💡 ' + esc(c.fact) + '</p>' + (c.note ? '<p class="sh-note">ℹ️ ' + esc(c.note) + '</p>' : '') + '</div>' +
    '<button class="btn primary" data-act="gNext" data-quiet data-autofocus>' + (o.label || 'Continue') + ' <kbd class="k">⏎</kbd></button></div>';
  const mark = (btns, correctIdx, pickedIdx) => btns.forEach((b, i) => {
    b.classList.add('locked'); b.setAttribute('aria-disabled', 'true');
    if (i === correctIdx) { b.classList.add('correct'); b.setAttribute('aria-label', (b.getAttribute('aria-label') || '') + ' correct'); }
    else if (i === pickedIdx) b.classList.add('wrong'); else b.classList.add('dim');
    b.classList.add('revealed');
  });
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const soundBtns = () => $$('[data-act="mute"]').forEach((b) => { const on = S().settings.music || S().settings.sfx; b.innerHTML = on ? ICON.sound : ICON.mute; });
  const live = (t) => { const l = $('#live'); if (l) l.textContent = t; };
  const switchRow = (key, label) => '<div class="setting"><b>' + label + '</b><button class="switch ' + (S().settings[key] ? 'on' : '') + '" role="switch" aria-checked="' + !!S().settings[key] + '" aria-label="' + label + '" data-act="toggle" data-key="' + key + '"><i></i></button></div>';

  /* Base controller with pause / quit / auto-pause handling */
  class Base {
    constructor() { this.paused = false; this.quitting = false; this.left = false; this.raf = 0; this.timers = []; }
    later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
    baseMount() {
      this.onVis = () => { if (document.hidden && !this.paused && this.running) this.pause(); };
      document.addEventListener('visibilitychange', this.onVis);
      UI.addCleanup(() => this.destroy());
      UI.onKey = (e) => this.onKey && this.onKey(e);
      UI.onEscape = () => { if (UI.current !== 'game') return false; if (this.escape && this.escape()) return true; if (!this.paused) { this.pause(); return true; } return false; };
    }
    destroy() { cancelAnimationFrame(this.raf); this.timers.forEach(clearTimeout); this.timers = []; document.removeEventListener('visibilitychange', this.onVis); if (UI.onKey) UI.onKey = null; UI.onEscape = null; this.running = false; this.dead = true; }
    pause() {
      if (this.paused || this.dead) return;
      this.paused = true; snd('click');
      const canRestart = !!this.restart;
      const m = UI.modal('<h2>Paused</h2><div class="stack"><button class="btn primary big" data-modal-close data-autofocus>' + ICON.play + ' Resume</button>' + (canRestart ? '<button class="btn" data-act="gRestart">↻ Restart</button>' : '') +
        switchRow('music', 'Music') + switchRow('sfx', 'Sound effects') + '<button class="btn danger" data-act="gQuit">' + (this.endLabel || 'Quit') + '</button></div>', { cls: 'pause', onClose: () => { if (!this.quitting) this.resume(); } });
      m.setAttribute('aria-label', 'Paused');
    }
    resume() { this.paused = false; }
    quit() {
      this.quitting = true; UI.closeModal();
      const m = UI.modal('<h2>' + (this.endLabel === 'End practice' ? 'End practice?' : 'Leave this game?') + '</h2><p class="muted">' + (this.quitNote || 'Your progress in this run will be lost.') + '</p><div class="row"><button class="btn" data-modal-close data-autofocus>Keep playing</button><button class="btn danger" data-leave>' + (this.endLabel === 'End practice' ? 'See results' : 'Leave') + '</button></div>',
        { onClose: () => { if (!this.left) { this.quitting = false; this.resume(); } } });
      $('[data-leave]', m).onclick = () => { this.left = true; UI.closeModal(m); this.leave(); };
    }
    leave() { UI.go(this.backTo || 'modes'); }
  }
  UI.actions.gPause = () => Play.ctl && Play.ctl.pause();
  UI.actions.gQuit = () => Play.ctl && Play.ctl.quit();
  UI.actions.gNext = () => Play.ctl && Play.ctl.next && Play.ctl.next();
  UI.actions.gRestart = () => { const c = Play.ctl; if (c && c.restart) { c.quitting = true; UI.closeModal(); c.restart(); } };

  /* ================= Quiz ================= */
  class Quiz extends Base {
    constructor(session, restart) {
      super(); this.s = session; this.restart = restart; this.locked = false; this.limit = 0; this.remaining = 0; this.globalLeft = (session.cfg && session.cfg.totalTime) || 0; this.lastTick = -1; this.waiting = false; this.shownScore = 0;
      const m = session.mode;
      this.backTo = m === 'level' ? 'levels' : m === 'daily' ? 'daily' : 'modes';
      if (session.cfg.practice) { this.endLabel = 'End practice'; this.quitNote = 'You will see your practice results.'; }
      if (m === 'daily') { this.quitNote = 'Your daily attempt is already counted with your current score.'; if (session.cfg.official) this.restart = null; }
    }
    hudMid() {
      const s = this.s;
      if (s.cfg.versus) return '<div class="pill pill-p"><span id="v-0">0</span></div><div class="pill pill-p"><span id="v-1">0</span></div>';
      return pill('✔', 'h-correct', 0, 'Correct answers') + pill('★', 'h-score', 0, 'Score') + '<div class="pill pill-x" id="h-x" aria-live="off"></div>';
    }
    shell() {
      return '<section class="game game-quiz" data-mode="' + this.s.mode + '" aria-label="' + esc(this.s.cfg.label || 'Game') + '">' + hud(this.hudMid()) +
        '<div class="qprog"><div class="qbar"><i id="qbar"></i></div><span id="qtext"></span></div>' +
        '<main class="stage" id="stage"><div id="prompt"></div><div class="timer hidden" id="timer" role="progressbar" aria-label="Time left"><i id="tfill"></i><b id="ttext"></b></div><div class="answers" id="answers"></div></main>' +
        '<div class="sheet-host" id="sheet"></div><div class="sr-only" id="live" aria-live="polite"></div><div class="turn-cover hidden" id="turn"></div></section>';
    }
    mount() {
      Play.ctl = this; this.baseMount(); this.running = true;
      FD.Audio.music(this.s.cfg.music || 'classic');
      $('#answers').addEventListener('click', (e) => { const b = e.target.closest('.ans'); if (b) this.pick(+b.dataset.i); });
      this.showQuestion(); this.updateHud();
      this.last = performance.now(); const loop = (t) => { this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop);
    }
    updateHud(res) {
      const s = this.s;
      if (s.cfg.versus) { const m = s.m; [0, 1].forEach((i) => { const el = $('#v-' + i); if (el) el.innerHTML = '<small>' + esc(m.players[i].name) + '</small> ' + m.players[i].score; el && el.parentNode.classList.toggle('active', m.turn === i); }); return; }
      const sc = $('#h-score'); UI.countTo(sc, s.score, 500, this.shownScore); this.shownScore = s.score;
      const c = $('#h-correct'); if (c) c.textContent = s.correct;
      const x = $('#h-x'); if (!x) return;
      if (s.maxLives) x.innerHTML = '<span aria-label="' + s.lives + ' lives left">' + '❤️'.repeat(s.lives) + '<span class="lost">' + '🖤'.repeat(s.maxLives - s.lives) + '</span></span>';
      else if (s.mode === 'speed') { const mult = FD.Scoring.speedMultiplier(s.combo); x.innerHTML = '<span aria-label="Combo multiplier">⚡ x' + mult + '</span>'; x.classList.toggle('hot', mult > 1); }
      else x.innerHTML = s.streak >= 2 ? '<span aria-label="Streak ' + s.streak + '">🔥 ' + s.streak + '</span>' : '';
    }
    showQuestion() {
      const s = this.s, q = s.q; if (!q) return this.finish();
      this.locked = false; this.waiting = false; this.limit = s.timeLimit(); this.remaining = this.limit; this.lastTick = -1;
      $('#prompt').innerHTML = Play.promptHTML(q); $('#answers').innerHTML = Play.answersHTML(q); $('#answers').className = 'answers' + (q.flagOptions ? ' flags' : '');
      $('#sheet').innerHTML = ''; $('#turn').classList.add('hidden'); $('#stage').classList.remove('hide-q');
      const st = $('#stage'); st.classList.remove('enter'); void st.offsetWidth; st.classList.add('enter');
      const tm = $('#timer'); const showT = this.limit > 0 || this.globalLeft > 0; tm.classList.toggle('hidden', !showT); this.setTimer(1, this.globalLeft ? this.globalLeft : this.limit);
      const total = s.total; $('#qtext').textContent = total ? 'Question ' + Math.min(s.index + 1, total) + ' / ' + total : s.cfg.versus ? '' : 'Question ' + (s.index + 1) + (s.cfg.practice ? ' · practice' : '');
      $('#qbar').style.width = (total ? (s.index / total) * 100 : 0) + '%'; $('#qbar').parentNode.classList.toggle('hidden', !total);
      if (s.cfg.versus) $('#qtext').textContent = 'Question ' + (s.m.idx + 1) + ' / ' + s.total + ' · ' + esc(s.m.players[s.m.turn].name) + '’s turn';
      live($('#qtext').textContent);
    }
    setTimer(frac, secs) {
      const f = $('#tfill'), t = $('#ttext'); if (!f) return;
      f.style.transform = 'scaleX(' + Math.max(0, Math.min(1, frac)) + ')';
      $('#timer').className = 'timer' + (frac < 0.25 ? ' danger' : frac < 0.5 ? ' warn' : '') + (this.limit > 0 || this.globalLeft > 0 ? '' : ' hidden');
      const whole = Math.ceil(secs);
      t.textContent = this.s.cfg.totalTime ? Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0') : whole + 's';
      $('#timer').setAttribute('aria-valuenow', Math.ceil(secs));
    }
    tick(t) {
      const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
      if (this.paused || !this.running) return;
      const s = this.s;
      if (this.globalLeft) {
        this.globalLeft -= dt; const sec = Math.ceil(Math.max(0, this.globalLeft));
        this.setTimer(this.globalLeft / s.cfg.totalTime, Math.max(0, this.globalLeft));
        if (sec <= 5 && sec !== this.lastTick && this.globalLeft > 0) { this.lastTick = sec; snd('tick'); }
        if (this.globalLeft <= 0) { this.running = false; this.finish(); }
      } else if (this.limit && !this.locked) {
        this.remaining -= dt; const sec = Math.ceil(Math.max(0, this.remaining));
        this.setTimer(this.remaining / this.limit, Math.max(0, this.remaining));
        if (sec <= 3 && sec > 0 && sec !== this.lastTick) { this.lastTick = sec; snd('tick'); }
        if (this.remaining <= 0) this.pick(-1);
      }
    }
    pick(i) {
      if (this.locked || this.paused || !this.running) return;
      const btns = $$('#answers .ans'); if (i >= btns.length) return;
      this.locked = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const s = this.s, frac = this.limit ? Math.max(0, this.remaining / this.limit) : 0;
      const res = s.answer(i, frac); if (!res) return;
      if (res.pending) return this.passDevice(res);
      if (res.both) return this.revealVersus(res, btns, i);
      mark(btns, res.correctIndex, i);
      this.later(() => { const cb = btns[res.correctIndex]; cb && cb.scrollIntoView && cb.scrollIntoView({ block: 'nearest', behavior: UI.reduced() ? 'auto' : 'smooth' }); }, 60);
      const c = FD.byCode[res.q.answer], pick = btns[i] || btns[res.correctIndex], [x, y] = centerOf(res.correct ? pick : btns[res.correctIndex]);
      this.updateHud(res);
      if (s.mode === 'daily' && s.cfg.official) FD.Modes.Daily.progress(s);
      if (res.correct) {
        snd('correct'); UI.burst(x, y, '#34D399'); UI.float(x, y - 20, '+' + res.points, 'good');
        if (res.streak && res.streak % 5 === 0) UI.toast('🔥 ' + res.streak + ' in a row!', 'good');
      } else { snd('wrong'); UI.float(x, y - 20, res.points < 0 ? res.points : '', 'bad'); const st = $('#stage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); }
      live(res.correct ? 'Correct. ' + c.name : (res.timedOut ? 'Time is up. ' : 'Incorrect. ') + 'The answer is ' + c.name);
      const sheetMode = s.cfg.feedback === 'sheet' && (!res.correct || s.cfg.practice);
      const gone = () => !this.dead && this.running;
      if (s.cfg.feedback === 'quick') this.later(() => gone() && this.next(), res.correct ? 380 : 800);
      else if (sheetMode) {
        $('#sheet').innerHTML = factSheet(c, { cls: res.correct ? 'ok' : 'bad', title: res.correct ? 'Correct! +' + res.points : (res.timedOut ? '⏱ Time’s up' : 'Not quite') + (res.lives === 0 && s.maxLives ? ' · last life lost' : '') });
        this.waiting = true; const b = $('#sheet [data-autofocus]'); b && b.focus({ preventScroll: true });
      } else {
        $('#sheet').innerHTML = '<div class="strip ok" role="status">✔ Correct! <b>+' + res.points + '</b><small>' + (res.speed ? 'speed +' + res.speed : '') + (res.combo ? ' · combo +' + res.combo : '') + '</small></div>';
        this.waiting = true; this.later(() => gone() && this.next(), 1000);
      }
    }
    next() {
      if (!this.locked && !this.waiting) return;
      this.waiting = false; this.timers.forEach(clearTimeout); this.timers = [];
      if (this.s.over) return this.finish();
      this.s.advance(); this.showQuestion(); this.updateHud();
    }
    /* ---- Pass & play ---- */
    passDevice(res) {
      const s = this.s, name = s.m.players[res.nextPlayer].name; snd('click'); this.updateHud();
      $('#stage').classList.add('hide-q');
      const t = $('#turn'); t.classList.remove('hidden');
      t.innerHTML = '<div class="turn-card glass"><div class="big-ico">🔒</div><h2>Answer locked in</h2><p>Pass the device to <b>' + esc(name) + '</b>. Same question — no peeking!</p><button class="btn primary big" data-act="gTurn" data-autofocus>' + esc(name) + ' is ready</button></div>';
      $('[data-autofocus]', t).focus(); this.timers.forEach(clearTimeout);
    }
    startTurn() { const t = $('#turn'); t.classList.add('hidden'); $('#stage').classList.remove('hide-q'); this.locked = false; this.remaining = this.limit; this.lastTick = -1; this.setTimer(1, this.limit); this.updateHud(); $('#qtext').textContent = 'Question ' + (this.s.m.idx + 1) + ' / ' + this.s.total + ' · ' + this.s.m.players[this.s.m.turn].name + '’s turn'; }
    revealVersus(res, btns) {
      const s = this.s, c = FD.byCode[res.q.answer], names = s.m.players.map((p) => p.name);
      mark(btns, res.correctIndex, -1); this.updateHud(); snd(res.both.some((b) => b.correct) ? 'correct' : 'wrong');
      const line = res.both.map((b, i) => '<span class="vr ' + (b.correct ? 'ok' : 'bad') + '">' + esc(names[i]) + ' ' + (b.correct ? '✔ +' + b.points : '✘') + '</span>').join('');
      $('#sheet').innerHTML = factSheet(c, { cls: 'ok', title: line, label: res.over ? 'See results' : 'Next question' }); this.waiting = true;
      const b = $('#sheet [data-autofocus]'); b && b.focus({ preventScroll: true });
    }
    onKey(e) {
      if (this.paused || UI.modalOpen() || !this.running) return;
      if (/^[1-4]$/.test(e.key)) { if (!$('#turn').classList.contains('hidden')) return; this.pick(+e.key - 1); e.preventDefault(); }
      else if (e.key === 'Enter') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; if (this.waiting) { this.next(); e.preventDefault(); } }
      else if (e.key === 'p' || e.key === 'P') this.pause();
    }
    leave() { if (this.s.cfg.practice && this.s.answered > 0) return this.finish(); super.leave(); }
    finish() {
      if (this.finished) return; this.finished = true; this.running = false;
      const s = this.s;
      if (s.cfg.versus) { const m = s.m, w = FD.Multiplayer.winner(m); this.destroy(); return Play.show({ kind: 'match', players: m.players, winner: w }, this.restart); }
      const summary = s.finish();
      const result = FD.Modes.record({ mode: s.mode, summary, extra: { level: s.cfg.level, official: s.cfg.official !== false, dailyKey: s.cfg.dailyKey } });
      result.label = s.cfg.label; this.destroy(); Play.show(result, this.restart);
    }
  }
  UI.actions.gTurn = () => Play.ctl && Play.ctl.startTurn && Play.ctl.startTurn();

  Play.start = (session, restart) => { Play.ctl = new Quiz(session, restart); UI.go('game'); };
  Play.startLocal = (names) => {
    const mk = () => {
      const m = FD.Multiplayer.createLocal(names, 10);
      return { mode: 'versus', m, cfg: { label: 'Pass & Play', music: 'classic', versus: true, feedback: 'sheet' }, get index() { return m.idx; }, total: m.questions.length, over: false, maxLives: 0, answered: 0, correct: 0, streak: 0, lives: 0,
        get q() { return m.questions[Math.min(m.idx, m.questions.length - 1)]; }, get score() { return 0; }, timeLimit: () => 12, advance() { return this.q; },
        answer(choice, frac) {
          const turn = m.turn, r = FD.Multiplayer.localAnswer(m, choice, frac);
          if (turn < m.players.length - 1) { this.first = r; return { pending: true, nextPlayer: m.turn }; }
          const both = [this.first, r]; this.first = null; this.over = m.over; return { both, correct: r.correct, correctIndex: r.correctIndex, q: r.q, over: m.over };
        } };
    };
    const go = () => { Play.ctl = new Quiz(mk(), go); UI.go('game'); }; go();
  };
  UI.actions.gTurn = () => Play.ctl && Play.ctl.startTurn();

  /* ================= Mystery Flag ================= */
  class Mystery extends Base {
    constructor() { super(); this.M = FD.Modes.Mystery; this.run = this.M.createRun(5); this.round = null; this.sel = null; this.ac = []; this.acIdx = -1; this.backTo = 'modes'; this.restart = () => Play.startMystery(); this.winStreak = 0; this.bestStreak = 0; this.shown = 0; this.LIMIT = 60; this.left = 60; }
    shell() {
      return '<section class="game game-mystery" aria-label="Mystery Flag">' + hud(pill('🧩', 'h-correct', 0, 'Solved') + pill('★', 'h-score', 0, 'Score')) +
        '<div class="qprog"><div class="qbar"><i id="qbar"></i></div><span id="qtext"></span></div><main class="stage" id="stage"><div class="timer" id="timer" role="progressbar" aria-label="Time left for this flag"><i id="tfill"></i><b id="ttext"></b></div><div id="board"></div><div class="hint-row"><button type="button" class="btn small hint-btn" id="hint-btn" data-act="mHint" data-quiet aria-pressed="false"></button><span class="hint-info" id="hint-info"></span><button type="button" class="btn small giveup-btn" id="giveup-btn" data-act="mGiveUp" data-quiet>🏳️ Show answer</button></div><div class="guess-dots" id="dots" aria-label="Guesses used"></div><div class="guess-list" id="glist"></div>' +
        '<form class="guess-form" id="gform" autocomplete="off"><div class="ac"><input id="gin" class="input" type="text" role="combobox" aria-expanded="false" aria-controls="aclist" aria-autocomplete="list" placeholder="Type a country name…" aria-label="Country guess" autocapitalize="off" autocorrect="off" spellcheck="false"><ul class="aclist hidden" id="aclist" role="listbox"></ul></div><button class="btn primary" id="gbtn" type="submit" disabled>Guess</button></form></main>' +
        '<div class="sheet-host" id="sheet"></div><div class="sr-only" id="live" aria-live="polite"></div></section>';
    }
    mount() {
      Play.ctl = this; this.baseMount(); this.running = true; FD.Audio.music('classic');
      const inp = $('#gin');
      inp.addEventListener('input', () => { this.sel = null; this.refreshAc(); $('#gbtn').disabled = !this.matchExact(); });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (this.ac.length) { this.acIdx = (this.acIdx + (e.key === 'ArrowDown' ? 1 : -1) + this.ac.length) % this.ac.length; this.drawAc(); e.preventDefault(); } }
        else if (e.key === 'Enter') { if (this.acIdx >= 0 && this.ac[this.acIdx]) { this.choose(this.ac[this.acIdx].code); e.preventDefault(); } }
      });
      $('#aclist').addEventListener('mousedown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); this.choose(li.dataset.code); } });
      $('#aclist').addEventListener('touchstart', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); this.choose(li.dataset.code); } }, { passive: false });
      $('#gform').addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
      this.newRound();
      this.last = performance.now(); const loop = (t) => { this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop);
    }
    tick(t) {
      const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
      const r = this.round; if (!r || r.over || this.paused || this.finishedRound) return;
      this.left -= dt; const f = Math.max(0, this.left / this.LIMIT), sec = Math.ceil(Math.max(0, this.left));
      const tf = $('#tfill'); if (!tf) return; tf.style.transform = 'scaleX(' + f + ')'; $('#ttext').textContent = sec + 's';
      $('#timer').className = 'timer' + (f < 0.25 ? ' danger' : f < 0.5 ? ' warn' : ''); $('#timer').setAttribute('aria-valuenow', sec);
      if (sec <= 5 && sec > 0 && sec !== this.lastTick) { this.lastTick = sec; snd('tick'); }
      if (this.left <= 0) { r.over = true; this.lose('⏱ Time’s up'); }
    }
    giveUp() {
      const r = this.round; if (!r || r.over) return;
      if (!this.giveArm) {
        this.giveArm = true; const b = $('#giveup-btn'); b.textContent = 'Tap again to show answer'; b.classList.add('arm'); snd('click');
        this.later(() => { this.giveArm = false; const g = $('#giveup-btn'); if (g) { g.textContent = '🏳️ Show answer'; g.classList.remove('arm'); } }, 3000); return;
      }
      r.over = true; this.lose('Answer revealed');
    }
    escape() { if (!$('#aclist').classList.contains('hidden')) { this.closeAc(); return true; } if (this.hintMode) { this.toggleHint(); return true; } return false; }
    matchExact() { const q = FD.norm($('#gin').value); if (this.sel) return true; const m = FD.searchCountries(q).find((c) => c.search === q || c.aliases.some((a) => FD.norm(a) === q)); if (m) { this.sel = m.code; return true; } return false; }
    refreshAc() {
      const r = this.round; this.ac = FD.searchCountries($('#gin').value).filter((c) => !r.guesses.includes(c.code)).slice(0, 6); this.acIdx = this.ac.length ? 0 : -1; this.drawAc();
    }
    drawAc() {
      const ul = $('#aclist'); ul.classList.toggle('hidden', !this.ac.length); $('#gin').setAttribute('aria-expanded', !!this.ac.length);
      ul.innerHTML = this.ac.map((c, i) => '<li role="option" id="ac-' + i + '" data-code="' + c.code + '" aria-selected="' + (i === this.acIdx) + '" class="' + (i === this.acIdx ? 'on' : '') + '">' + UI.flagImg(c.code, 'flag-tiny', '').replace('class="flag', 'aria-hidden="true" class="flag') + '<span>' + esc(c.name) + '</span></li>').join('');
      if (this.acIdx >= 0) $('#gin').setAttribute('aria-activedescendant', 'ac-' + this.acIdx); else $('#gin').removeAttribute('aria-activedescendant');
    }
    closeAc() { this.ac = []; this.acIdx = -1; this.drawAc(); }
    choose(code) { this.sel = code; $('#gin').value = FD.byCode[code].name; this.closeAc(); $('#gbtn').disabled = false; $('#gbtn').focus({ preventScroll: true }); }
    newRound() {
      const run = this.run, M = this.M; this.round = M.newRound(run.countries[run.i]); this.sel = null; this.finishedRound = false; this.left = this.LIMIT; this.lastTick = -1; this.giveArm = false;
      $('#qtext').textContent = 'Flag ' + (run.i + 1) + ' / ' + run.countries.length; $('#qbar').style.width = (run.i / run.countries.length) * 100 + '%';
      $('#sheet').innerHTML = ''; $('#glist').innerHTML = ''; $('#gin').value = ''; $('#gin').disabled = false; $('#gform').classList.remove('hidden');
      let tiles = ''; for (let i = 0; i < 9; i++) tiles += '<button type="button" class="tc" data-t="' + i + '" aria-label="Hidden tile ' + (i + 1) + ' of 9" tabindex="-1"><span>?</span></button>';
      $('#board').innerHTML = '<div class="flag-frame mystery"><div class="mystery-inner">' + UI.flagImg(this.round.country.code, 'flag-main', 'Hidden mystery flag') + '<div class="tiles-cover" aria-hidden="true">' + tiles + '</div></div></div>';
      this.hintMode = false; this.syncTiles(false); this.drawDots(); this.drawHint(); this.closeAc(); $('#gbtn').disabled = true;
      $('#board .tiles-cover').onclick = (e) => { const t = e.target.closest('.tc'); if (t && this.hintMode) this.useHint(+t.dataset.t); };
      const b = $('#board .flag-main'); if (b) b.setAttribute('alt', 'Mystery flag, partly hidden');
      $('#gin').focus({ preventScroll: true }); live('Flag ' + (run.i + 1) + ' of ' + run.countries.length + '. Tiles revealed: ' + this.round.open.size + ' of 9.');
    }
    syncTiles(animate) {
      const open = new Set(this.M.tilesOpen(this.round)); $$('#board .tc').forEach((t) => { const o = open.has(+t.dataset.t); if (o && !t.classList.contains('open')) { t.classList.add('open'); } });
      if (animate) snd('reveal');
    }
    drawHint() {
      const r = this.round, M = this.M, left = M.MAX_HINTS - r.hints, b = $('#hint-btn'); if (!b) return;
      const g = $('#giveup-btn'); if (g) g.disabled = r.over; b.disabled = r.over || left <= 0; b.setAttribute('aria-pressed', this.hintMode); b.classList.toggle('on', this.hintMode);
      b.innerHTML = '💡 ' + (this.hintMode ? 'Tap a tile…' : 'Hint');
      $('#hint-info').innerHTML = 'Hints used <b>' + r.hints + ' / ' + M.MAX_HINTS + '</b>' + (r.hints ? ' · −' + r.hints * M.HINT_COST + ' pts' : left > 0 ? ' · each costs ' + M.HINT_COST + ' pts' : '');
      $$('#board .tc').forEach((t) => { const can = this.hintMode && !r.over && !t.classList.contains('open'); t.tabIndex = can ? 0 : -1; t.classList.toggle('pickable', can); });
    }
    toggleHint() { const r = this.round; if (!r || r.over || r.hints >= this.M.MAX_HINTS) return; this.hintMode = !this.hintMode; snd('click'); this.drawHint(); live(this.hintMode ? 'Hint mode. Choose a hidden tile to reveal.' : 'Hint cancelled.'); }
    useHint(tile) {
      const r = this.round; if (!this.M.hint(r, tile)) return;
      const el = $('#board .tc[data-t="' + tile + '"]'), pos = el ? centerOf(el) : null;
      this.hintMode = false; this.syncTiles(true); this.drawHint(); if (pos) UI.float(pos[0], pos[1], '−' + this.M.HINT_COST, 'bad');
      live('Tile revealed. Hints used ' + r.hints + ' of ' + this.M.MAX_HINTS + '.'); $('#gin').focus({ preventScroll: true });
    }
    drawDots() { const r = this.round; $('#dots').innerHTML = Array.from({ length: 6 }, (_, i) => '<i class="dot ' + (i < r.guesses.length ? (r.won && i === r.guesses.length - 1 ? 'win' : 'used') : '') + '"></i>').join(''); $('#dots').setAttribute('aria-label', r.guesses.length + ' of 6 guesses used'); }
    submit() {
      const r = this.round; if (r.over || !this.matchExact()) return;
      const code = this.sel; this.sel = null; const res = this.M.guess(r, code); if (res.dup) return;
      $('#gin').value = ''; $('#gbtn').disabled = true; this.closeAc(); this.drawDots();
      const c = FD.byCode[code];
      if (res.correct) { this.win(res); return; }
      $('#glist').insertAdjacentHTML('beforeend', '<span class="gchip bad">✘ ' + esc(c.name) + '</span>'); snd('wrong');
      const st = $('#stage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
      if (res.lost) return this.lose();
      this.hintMode = false; this.syncTiles(true); this.drawHint(); live('Wrong. ' + (6 - res.n) + ' guesses left. Tiles revealed: ' + res.revealed + ' of 9.'); $('#gin').focus({ preventScroll: true });
    }
    endRound(title, cls) {
      const r = this.round, c = r.country; this.finishedRound = true; this.hintMode = false; this.drawHint(); $$('#board .tc').forEach((t) => t.classList.add('open')); $('#gin').disabled = true; $('#gform').classList.add('hidden');
      const last = this.run.i >= this.run.countries.length - 1;
      $('#sheet').innerHTML = factSheet(c, { cls, title, label: last ? 'See results' : 'Next flag' }); this.waiting = true;
      const b = $('#sheet [data-autofocus]'); b && b.focus({ preventScroll: true });
    }
    win(res) {
      const r = this.round, run = this.run; run.score += res.points; run.wins++; run.log.push({ code: r.country.code, ok: true }); this.winStreak++; this.bestStreak = Math.max(this.bestStreak, this.winStreak); if (res.n === 1) run.oneGuess = true;
      snd('correct'); snd('reveal'); const board = $('#board .flag-frame'), [x, y] = centerOf(board); UI.burst(x, y, '#22D3EE', 26); UI.float(x, y, '+' + res.points, 'good');
      UI.countTo($('#h-score'), run.score, 500, run.score - res.points); $('#h-correct').textContent = run.wins; this.drawDots();
      this.endRound('Solved in ' + res.n + (res.n === 1 ? ' guess' : ' guesses') + (r.hints ? ' · ' + r.hints + (r.hints === 1 ? ' hint' : ' hints') : '') + '! +' + res.points, 'ok');
    }
    lose(title) { const run = this.run; this.round.over = true; run.log.push({ code: this.round.country.code, ok: false }); this.winStreak = 0; snd('wrong'); this.endRound(title || 'Out of guesses', 'bad'); }
    next() {
      if (!this.waiting) return; this.waiting = false; const run = this.run; run.i++;
      if (run.i >= run.countries.length) return this.finish(); this.newRound();
    }
    onKey(e) { if (this.paused || UI.modalOpen()) return; if (e.key === 'Enter' && this.waiting && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { this.next(); e.preventDefault(); } }
    finish() {
      if (this.finished) return; this.finished = true; const run = this.run;
      const summary = { score: run.score, correct: run.wins, answered: run.countries.length, total: run.countries.length, bestStreak: this.bestStreak, log: run.log, perfect: false };
      const result = FD.Modes.record({ mode: 'mystery', summary, extra: { oneGuess: run.oneGuess } }); result.label = 'Mystery Flag'; this.destroy(); Play.show(result, this.restart);
    }
  }
  Play.startMystery = () => { Play.ctl = new Mystery(); UI.go('game'); };

  /* ================= Flag Memory ================= */
  class Memory extends Base {
    constructor() { super(); this.M = FD.Modes.Memory; this.r = 0; this.score = 0; this.hits = 0; this.total = 0; this.picked = new Set(); this.log = []; this.allPerfect = false; this.perfects = 0; this.restart = () => Play.startMemory(); this.backTo = 'modes'; this.phase = 'show'; }
    shell() {
      return '<section class="game game-memory" aria-label="Flag Memory">' + hud(pill('✔', 'h-correct', 0, 'Flags recalled') + pill('★', 'h-score', 0, 'Score')) + '<div class="qprog"><div class="qbar"><i id="qbar"></i></div><span id="qtext"></span></div>' +
        '<main class="stage" id="stage"><p class="q-label" id="mem-title"></p><div class="timer" id="timer" role="progressbar" aria-label="Memorise time"><i id="tfill"></i><b id="ttext"></b></div><div class="flag-grid" id="mem-grid"></div><div class="mem-actions" id="mem-actions"></div></main><div class="sheet-host" id="sheet"></div><div class="sr-only" id="live" aria-live="polite"></div></section>';
    }
    mount() { Play.ctl = this; this.baseMount(); this.running = true; FD.Audio.music('classic'); this.startRound(); this.last = performance.now(); const loop = (t) => { this.raf = requestAnimationFrame(loop); this.tick(t); }; this.raf = requestAnimationFrame(loop); }
    startRound() {
      const n = this.M.SIZES[this.r]; this.round = this.M.createRound(n); this.phase = 'show'; this.left = this.round.seconds; this.picked = new Set(); this.lastTick = -1;
      $('#qtext').textContent = 'Round ' + (this.r + 1) + ' / ' + this.M.SIZES.length; $('#qbar').style.width = (this.r / this.M.SIZES.length) * 100 + '%'; $('#sheet').innerHTML = '';
      $('#mem-title').textContent = 'Memorise these ' + n + ' flags'; $('#timer').classList.remove('hidden');
      $('#mem-grid').className = 'flag-grid show n' + n; $('#mem-grid').innerHTML = this.round.shown.map((c, i) => '<div class="mem-card glass">' + UI.flagImg(c.code, 'flag-opt', 'Flag to remember, number ' + (i + 1)) + '</div>').join('');
      $('#mem-actions').innerHTML = '<button class="btn" data-act="mReady" data-quiet>I’m ready ⏎</button>'; snd('reveal'); live('Memorise these ' + n + ' flags. You have ' + this.round.seconds + ' seconds.');
    }
    tick(t) {
      const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; if (this.paused || this.phase !== 'show') return;
      this.left -= dt; const f = this.left / this.round.seconds, tf = $('#tfill'); tf.style.transform = 'scaleX(' + Math.max(0, f) + ')'; $('#ttext').textContent = Math.ceil(Math.max(0, this.left)) + 's'; $('#timer').className = 'timer' + (f < 0.25 ? ' danger' : f < 0.5 ? ' warn' : '');
      const sec = Math.ceil(this.left); if (sec <= 3 && sec > 0 && sec !== this.lastTick) { this.lastTick = sec; snd('tick'); }
      if (this.left <= 0) this.startPick();
    }
    startPick() {
      this.phase = 'pick'; const n = this.round.n; $('#timer').classList.add('hidden'); $('#mem-title').textContent = 'Which ' + n + ' flags did you see?';
      $('#mem-grid').className = 'flag-grid pick'; $('#mem-grid').innerHTML = this.round.grid.map((c, i) => '<button class="mem-card pick glass" data-code="' + c.code + '" aria-pressed="false" aria-label="Flag option ' + (i + 1) + '">' + UI.flagImg(c.code, 'flag-opt', 'Flag option ' + (i + 1)) + '<span class="ans-name">' + esc(c.name) + '</span><i class="sel-mark">✓</i></button>').join('');
      $$('#mem-grid .pick').forEach((b) => b.addEventListener('click', () => this.toggle(b)));
      this.drawActions(); live('Select the ' + n + ' flags you saw.');
    }
    toggle(b) { if (this.phase !== 'pick') return; const c = b.dataset.code; if (this.picked.has(c)) this.picked.delete(c); else if (this.picked.size < this.round.n) this.picked.add(c); else return UI.toast('Deselect a flag first'); b.setAttribute('aria-pressed', this.picked.has(c)); b.classList.toggle('sel', this.picked.has(c)); snd('click'); this.drawActions(); }
    drawActions() { const n = this.round.n; $('#mem-actions').innerHTML = '<span class="muted">Selected ' + this.picked.size + ' / ' + n + '</span><button class="btn primary" data-act="mSubmit" ' + (this.picked.size === n ? '' : 'disabled') + '>Check answers</button>'; }
    submit() {
      if (this.phase !== 'pick' || this.picked.size !== this.round.n) return; this.phase = 'result';
      const res = this.M.check(this.round, this.picked), want = new Set(this.round.shown.map((c) => c.code));
      $$('#mem-grid .pick').forEach((b) => { const c = b.dataset.code, sel = this.picked.has(c); b.classList.add('revealed', 'locked'); b.classList.add(want.has(c) ? (sel ? 'correct' : 'missed') : (sel ? 'wrong' : 'dim')); });
      this.score += res.points; this.hits += res.hits; this.total += this.round.n; if (res.perfect) this.perfects++;
      this.round.shown.forEach((c) => this.log.push({ code: c.code, ok: this.picked.has(c.code) }));
      UI.countTo($('#h-score'), this.score, 500, this.score - res.points); $('#h-correct').textContent = this.hits; snd(res.perfect ? 'correct' : res.hits ? 'xp' : 'wrong');
      const last = this.r >= this.M.SIZES.length - 1;
      $('#mem-actions').innerHTML = ''; $('#sheet').innerHTML = '<div class="sheet ' + (res.perfect ? 'ok' : 'bad') + '" role="status"><div class="sh-body"><h3>' + (res.perfect ? 'Perfect recall! 🧠' : res.hits + ' of ' + this.round.n + ' recalled') + '</h3><p class="sh-name">+' + res.points + ' points</p><p class="sh-meta">Green = remembered · amber outline = missed · red = wrong pick</p></div><button class="btn primary" data-act="gNext" data-quiet data-autofocus>' + (last ? 'See results' : 'Next round') + ' <kbd class="k">⏎</kbd></button></div>';
      this.waiting = true; const b = $('#sheet [data-autofocus]'); b && b.focus({ preventScroll: true });
    }
    next() { if (!this.waiting) return; this.waiting = false; this.r++; if (this.r >= this.M.SIZES.length) return this.finish(); this.startRound(); }
    onKey(e) { if (this.paused || UI.modalOpen()) return; if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { if (this.phase === 'show') { this.startPick(); e.preventDefault(); } else if (this.waiting) { this.next(); e.preventDefault(); } } }
    finish() {
      if (this.finished) return; this.finished = true;
      const summary = { score: this.score + (this.perfects === this.M.SIZES.length ? FD.Scoring.PERFECT_BONUS : 0), correct: this.hits, answered: this.total, total: this.total, bestStreak: 0, log: this.log, perfect: this.perfects === this.M.SIZES.length };
      const result = FD.Modes.record({ mode: 'memory', summary, extra: { memoryPerfect: this.perfects > 0 } }); result.label = 'Flag Memory'; this.destroy(); Play.show(result, this.restart);
    }
  }
  UI.actions.mGiveUp = () => Play.ctl && Play.ctl.giveUp && Play.ctl.giveUp();
  UI.actions.mHint = () => Play.ctl && Play.ctl.toggleHint && Play.ctl.toggleHint();
  UI.actions.mReady = () => Play.ctl && Play.ctl.phase === 'show' && Play.ctl.startPick();
  UI.actions.mSubmit = () => Play.ctl && Play.ctl.submit();
  Play.startMemory = () => { Play.ctl = new Memory(); UI.go('game'); };

  /* ================= Online battle (server-authoritative) ================= */
  class Online extends Base {
    constructor(mode, code) { super(); this.mode = mode; this.joinCode = code; this.backTo = 'lobby'; this.players = []; this.code = ''; this.q = null; this.locked = false; this.myName = S().name; this.scores = [0, 0]; this.phase = 'connecting'; this.me = -1; }
    shell() { return '<section class="game game-online" aria-label="Online battle">' + hud('<div class="pill" id="o-conn">Connecting…</div>') + '<main class="stage" id="stage"><div id="o-body" class="panel glass center"><div class="spin-globe">🌍</div><p class="muted">Connecting to server…</p></div></main><div class="sheet-host" id="sheet"></div><div class="sr-only" id="live" aria-live="polite"></div></section>'; }
    mount() {
      Play.ctl = this; this.baseMount(); this.running = false; FD.Audio.music('menu');
      this.c = new FD.Multiplayer.Client(FD.config.serverUrl); this.c.on((m) => this.msg(m));
      this.c.connect().then(() => { this.mode === 'create' ? this.c.create(this.myName) : this.c.join(this.joinCode, this.myName); }).catch(() => { $('#o-body').innerHTML = '<div class="e-ico">⚠️</div><h3>Can’t reach the server</h3><p class="muted">Check that the server is running and FD.config.serverUrl is correct.</p><button class="btn" data-go="lobby">Back</button>'; });
      UI.addCleanup(() => this.c && this.c.close());
    }
    leave() { UI.go('lobby'); }
    msg(m) {
      const body = $('#o-body'); if (!body && m.t !== 'end') return;
      if (m.t === 'conn') { const el = $('#o-conn'); if (el) { el.textContent = m.ok ? '● Online' : '● Reconnecting…'; el.classList.toggle('bad', !m.ok); } }
      else if (m.t === 'error') { UI.toast('⚠️ ' + esc(m.msg)); if (this.phase === 'connecting') UI.go('lobby'); }
      else if (m.t === 'room') { this.players = m.players; this.code = m.code; this.me = typeof m.you === 'number' ? m.you : m.players.findIndex((p) => p.name === this.myName); if (this.phase === 'connecting' || this.phase === 'lobby') { this.phase = 'lobby'; this.drawLobby(); } }
      else if (m.t === 'start') { snd('match'); this.running = true; this.phase = 'playing'; FD.Audio.music('classic'); body.innerHTML = '<div class="spin-globe">⚔️</div><h2>Match starting…</h2>'; }
      else if (m.t === 'q') this.showQ(m);
      else if (m.t === 'result') this.showResult(m);
      else if (m.t === 'end') this.end(m);
    }
    drawLobby() {
      const names = this.players.map((p) => '<li>' + esc(p.name) + ' <span class="tag ' + (p.ready ? 'ok' : '') + '">' + (p.ready ? 'ready' : p.online ? 'waiting' : 'offline') + '</span></li>').join('');
      $('#o-body').innerHTML = '<h2>Room <span class="code">' + esc(this.code) + '</span></h2><p class="muted">Share this code with your opponent.</p><ul class="plist">' + names + '</ul>' + (this.players.length < 2 ? '<p class="muted">Waiting for an opponent…</p>' : '') + '<button class="btn primary big" data-act="oReady" ' + (this.players.length < 2 || (this.players[this.me] && this.players[this.me].ready) ? 'disabled' : '') + '>I’m ready</button>';
    }
    showQ(m) {
      this.q = m; this.locked = false; this.qid = m.qid; this.limit = m.limit; this.deadline = Date.now() + m.limit * 1000; $('#sheet').innerHTML = '';
      const fake = { type: m.type, prompt: m.prompt, options: m.options, flagOptions: m.flagOptions };
      $('#o-body').className = ''; $('#o-body').innerHTML = '<div class="qprog"><span>Question ' + (m.i + 1) + ' / ' + m.total + '</span><span class="vs" id="o-scores"></span></div>' + Play.promptHTML(fake) + '<div class="timer" id="timer"><i id="tfill"></i><b id="ttext"></b></div><div class="answers ' + (m.flagOptions ? 'flags' : '') + '" id="answers">' + Play.answersHTML(fake) + '</div>';
      $('#answers').addEventListener('click', (e) => { const b = e.target.closest('.ans'); if (b) this.pick(+b.dataset.i); }); this.drawScores();
      this.last = performance.now(); cancelAnimationFrame(this.raf); const loop = (t) => { this.raf = requestAnimationFrame(loop); const left = Math.max(0, (this.deadline - Date.now()) / 1000), f = left / this.limit; const tf = $('#tfill'); if (!tf) return; tf.style.transform = 'scaleX(' + f + ')'; $('#ttext').textContent = Math.ceil(left) + 's'; $('#timer').className = 'timer' + (f < 0.25 ? ' danger' : f < 0.5 ? ' warn' : ''); }; this.raf = requestAnimationFrame(loop);
    }
    drawScores() { const el = $('#o-scores'); if (el) el.innerHTML = this.players.map((p, i) => esc(p.name) + ' <b>' + (this.scores[i] || 0) + '</b>').join(' · '); }
    pick(i) { if (this.locked || !this.q) return; this.locked = true; this.c.answer(this.qid, i); const b = $$('#answers .ans')[i]; b && b.classList.add('chosen'); $$('#answers .ans').forEach((x) => x.setAttribute('aria-disabled', 'true')); live('Answer sent. Waiting for opponent.'); snd('click'); }
    showResult(m) {
      cancelAnimationFrame(this.raf); this.locked = true; this.scores = m.scores; const btns = $$('#answers .ans'); const mine = m.answers[this.me] || {};
      mark(btns, m.correctIndex, mine.choice); this.drawScores(); snd(mine.correct ? 'correct' : 'wrong');
      const c = FD.byCode[this.q.options[m.correctIndex]];
      $('#sheet').innerHTML = '<div class="strip ' + (mine.correct ? 'ok' : 'bad') + '" role="status">' + m.answers.map((a) => '<span class="vr ' + (a.correct ? 'ok' : 'bad') + '">' + esc(a.name) + ' ' + (a.correct ? '✔ +' + a.points : '✘') + '</span>').join('') + '<small>' + esc(c.name) + '</small></div>';
    }
    end(m) {
      this.running = false; const names = (m.players || []).map((p) => p.name); const scores = this.scores;
      const players = (m.players || []).map((p, i) => ({ name: p.name, score: scores[i] || p.score || 0, correct: 0 }));
      const winner = players.find((p) => p.name === m.winner) || null; this.destroy(); this.c && this.c.close(); Play.show({ kind: 'match', players, winner, forfeit: m.forfeit, online: true });
    }
  }
  UI.actions.oReady = () => Play.ctl && Play.ctl.c && Play.ctl.c.ready();
  Play.startOnline = (mode, code) => { if (!FD.Multiplayer.online()) return UI.toast('No server configured'); Play.ctl = new Online(mode, code); UI.go('game'); };

  /* ---------- Shell/mount dispatch + results ---------- */
  Play.shell = () => Play.ctl.shell();
  Play.mount = () => Play.ctl.mount();
  Play.show = (result, restart) => { Play.last = { result, restart }; UI.go('results'); };

  UI.actions.rRestart = () => Play.last && Play.last.restart && Play.last.restart();
  UI.actions.rNextLevel = (el) => { const lv = FD.Levels.byId[el.dataset.id]; if (lv) { const mk = () => FD.Modes.createSession('level', { level: lv }); Play.start(mk(), mk); } };
  UI.actions.rRetryLevel = (el) => { const lv = FD.Levels.byId[el.dataset.id]; if (lv) { const mk = () => FD.Modes.createSession('level', { level: lv }); Play.start(mk(), mk); } };

  Play.resultsHTML = () => {
    const L = Play.last; if (!L) return UI.header('Results', 'menu');
    const r = L.result;
    if (r.kind === 'match') {
      const p = r.players;
      return '<div class="results"><div class="res-head"><div class="trophy" aria-hidden="true">' + (r.winner ? '🏆' : '🤝') + '</div><h1>' + (r.winner ? esc(r.winner.name) + ' wins!' : 'It’s a draw!') + '</h1>' + (r.forfeit ? '<p class="muted">' + esc(r.forfeit) + ' disconnected.</p>' : '') + (r.online ? '' : '<p class="muted small">Local Pass & Play match</p>') + '</div><div class="vs-board">' + p.map((x, i) => '<div class="glass vs-card ' + (r.winner && r.winner.name === x.name ? 'win' : '') + '"><small>' + esc(x.name) + '</small><b class="countup" data-to="' + x.score + '">0</b>' + (r.online ? '' : '<span>' + x.correct + ' / 10 correct</span>') + '</div>').join('') + '</div>' +
        '<div class="row wrap">' + (L.restart ? '<button class="btn primary" data-act="rRestart">Rematch</button>' : '') + '<button class="btn" data-go="lobby">Multiplayer</button><button class="btn" data-go="menu">Menu</button></div></div>';
    }
    const s = r.summary, acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0, lvl = r.extra && r.extra.level, mode = r.mode;
    let title = 'Round complete', sub = r.label || '';
    if (mode === 'level') { title = r.lvlRes && r.lvlRes.stars ? 'Level complete!' : 'Level failed'; }
    else if (mode === 'survival' || mode === 'speed') title = 'Game over';
    else if (mode === 'daily') title = r.official ? 'Daily results' : 'Practice run';
    else if (s.perfect) title = 'Perfect round! 💎'; else if (acc >= 80) title = 'Victory!';
    const stars = mode === 'level' ? '<div class="stars huge" id="res-stars" role="img" aria-label="' + (r.lvlRes ? r.lvlRes.stars : 0) + ' of 3 stars">' + [0, 1, 2].map((i) => '<span class="st" data-i="' + i + '">★</span>').join('') + '</div>' : '';
    const wrong = []; (s.log || []).forEach((l) => { if (!l.ok && !wrong.includes(l.code)) wrong.push(l.code); });
    const review = wrong.length ? '<section class="review"><h3>Flags to review</h3><div class="review-grid">' + wrong.slice(0, 8).map((c) => '<button class="rev glass" data-act="country" data-code="' + c + '" data-quiet>' + UI.flagImg(c, 'flag-thumb') + '<span>' + esc(FD.byCode[c].name) + '</span></button>').join('') + '</div></section>' : '';
    const D = FD.Modes.Daily;
    let btns = '';
    if (mode === 'level') { const nxt = FD.Levels.next(lvl.id), can = r.lvlRes && r.lvlRes.stars && nxt && FD.Levels.isUnlocked(nxt.id); btns = (can ? '<button class="btn primary" data-act="rNextLevel" data-id="' + nxt.id + '">Next level ▶</button>' : '') + '<button class="btn" data-act="rRetryLevel" data-id="' + lvl.id + '">Retry</button><button class="btn" data-go="levels">Level map</button>'; }
    else if (mode === 'daily') btns = (r.official ? '<button class="btn primary" data-act="dailyShare">Share result</button>' : '') + '<button class="btn" data-go="daily">Daily hub</button><button class="btn" data-go="menu">Menu</button>';
    else btns = (L.restart ? '<button class="btn primary" data-act="rRestart">Play again</button>' : '') + '<button class="btn" data-go="modes">Modes</button><button class="btn" data-go="menu">Menu</button>';
    const li = FD.Storage.levelInfo();
    return '<div class="results"><div class="res-head"><div class="trophy" aria-hidden="true">' + (mode === 'level' ? '🗺️' : mode === 'survival' || mode === 'speed' ? '🏁' : s.perfect ? '💎' : acc >= 80 ? '🏆' : '🎯') + '</div><h1>' + title + '</h1><p class="muted">' + esc(sub) + '</p>' + stars +
      '<div class="big-score"><span class="countup" data-to="' + s.score + '">0</span><small>points</small></div>' + (r.pb ? '<div class="badge-pb">🏅 New personal best!</div>' : '') + (!r.official ? '<p class="note">Practice run — official score, XP and streak unchanged.</p>' : '') + '</div>' +
      '<div class="stat-grid sm"><div class="glass stat"><b>' + s.correct + (s.total ? ' / ' + s.total : '') + '</b><small>Correct</small></div><div class="glass stat"><b>' + acc + '%</b><small>Accuracy</small></div><div class="glass stat"><b>' + (s.bestStreak || 0) + '</b><small>Best streak</small></div>' + (s.seconds != null ? '<div class="glass stat"><b>' + Math.floor(s.seconds / 60) + ':' + String(s.seconds % 60).padStart(2, '0') + '</b><small>Time</small></div>' : '') + '</div>' +
      (r.official ? '<div class="glass xp-card"><div class="xp-row"><b>+<span class="countup" data-to="' + r.xp + '">0</span> XP</b><span class="muted">Level ' + li.level + '</span></div>' + UI.xpBar() + (r.levelUp ? '<p class="level-up">⬆ Level up! You are now level ' + r.newLevel + '</p>' : '') + '</div>' : '') +
      (r.lvlRes && r.lvlRes.unlocked ? '<div class="glass unlock">🔓 New level unlocked: <b>' + esc(r.lvlRes.unlocked.title) + '</b></div>' : '') +
      (r.newAch && r.newAch.length ? '<section class="new-ach"><h3>Achievements unlocked</h3>' + r.newAch.map((a) => '<div class="ach glass on"><span class="a-ico">' + a.icon + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div></div>').join('') + '</section>' : '') +
      review + '<div class="row wrap sticky-actions">' + btns + '</div></div>';
  };
  Play.resultsAfter = () => {
    const L = Play.last; if (!L) return; const r = L.result;
    $$('.countup').forEach((el, i) => setTimeout(() => UI.countTo(el, +el.dataset.to, 900), 150 + i * 120));
    if (r.kind === 'match') { snd('victory'); return; }
    const good = r.mode === 'level' ? r.lvlRes && r.lvlRes.stars > 0 : r.summary.answered && r.summary.correct / r.summary.answered >= 0.6;
    snd(good ? 'victory' : 'gameover');
    const n = r.lvlRes ? r.lvlRes.stars : 0;
    $$('#res-stars .st').forEach((st, i) => { if (i < n) setTimeout(() => { st.classList.add('on'); snd('xp'); }, 700 + i * 350); });
    if (r.official && r.xp) setTimeout(() => snd('xp'), 900);
    if (r.levelUp) setTimeout(() => { snd('unlock'); UI.toast('⬆ Level ' + r.newLevel + '!', 'good'); }, 1300);
    if (r.lvlRes && r.lvlRes.unlocked) setTimeout(() => snd('unlock'), 1600);
    (r.newAch || []).forEach((a, i) => setTimeout(() => { snd('achievement'); UI.toast(a.icon + ' ' + esc(a.name), 'gold'); }, 1500 + i * 1100));
  };
})();
