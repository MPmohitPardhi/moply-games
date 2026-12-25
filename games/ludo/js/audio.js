/**
 * Sound effects + background music, synthesised with the Web Audio API (no audio files).
 * Browsers only allow sound after a user gesture, so everything starts lazily on the first click/tap.
 */
(function (root) {
  'use strict';
  var ctx = null, master, sfxBus, musicBus;
  var on = { sfx: true, music: true };
  var musicTimer = null, nextNote = 0, step = 0;

  function ensure() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.11; musicBus.connect(master);
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
    return ctx;
  }

  function tone(freq, dur, type, vol, at, slideTo, bus) {
    var c = ensure(); if (!c) return;
    var t = (at || c.currentTime), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, at, freq) {
    var c = ensure(); if (!c) return;
    var t = at || c.currentTime, len = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 1.2;
    var g = c.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
  }

  var SFX = {
    click: function () { tone(660, 0.07, 'triangle', 0.18); },
    dice: function () { var c = ensure(); if (!c) return; for (var i = 0; i < 7; i++) noise(0.06, 0.28, c.currentTime + i * 0.085, 1200 + Math.random() * 2200); tone(180, 0.55, 'sine', 0.05, c.currentTime, 90); },
    land: function () { tone(300, 0.1, 'triangle', 0.25, 0, 180); },
    step: function () { tone(520 + Math.random() * 40, 0.06, 'square', 0.07); },
    capture: function () { var c = ensure(); if (!c) return; tone(520, 0.4, 'sawtooth', 0.2, c.currentTime, 80); noise(0.25, 0.3, c.currentTime, 600); },
    home: function () { var c = ensure(); if (!c) return; [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.22, c.currentTime + i * 0.09); }); },
    turn: function () { var c = ensure(); if (!c) return; tone(740, 0.08, 'sine', 0.12, c.currentTime); tone(988, 0.1, 'sine', 0.12, c.currentTime + 0.08); },
    six: function () { var c = ensure(); if (!c) return; [660, 880].forEach(function (f, i) { tone(f, 0.12, 'square', 0.1, c.currentTime + i * 0.07); }); },
    snake: function () { tone(700, 0.7, 'sawtooth', 0.16, 0, 90); },
    ladder: function () { var c = ensure(); if (!c) return; for (var i = 0; i < 6; i++) tone(330 * Math.pow(1.122, i * 2), 0.09, 'triangle', 0.2, c.currentTime + i * 0.07); },
    win: function () {
      var c = ensure(); if (!c) return;
      var seq = [523, 659, 784, 1047, 784, 1047, 1319];
      seq.forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.26, c.currentTime + i * 0.13); tone(f / 2, 0.28, 'sine', 0.12, c.currentTime + i * 0.13); });
    }
  };
  function play(name) { if (on.sfx && SFX[name]) { try { SFX[name](); } catch (e) { /* audio is optional */ } } }

  /* ---- background music: a gentle looping pentatonic tune, scheduled a little ahead of time ---- */
  var SCALE = [0, 2, 4, 7, 9];
  var CHORDS = [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [-7, -3, 0]];
  var MELODY = [4, 2, 3, 1, 4, 3, 2, 0, 3, 2, 1, 2, 4, 3, 1, 0];
  var BEAT = 0.3;
  function midi(n) { return 261.63 * Math.pow(2, n / 12); }
  function scheduleMusic() {
    var c = ctx; if (!c) return;
    while (nextNote < c.currentTime + 0.35) {
      var bar = Math.floor(step / 8) % 4, within = step % 8, chord = CHORDS[bar];
      if (within % 4 === 0) { chord.forEach(function (n) { tone(midi(n - 12), BEAT * 3.6, 'sine', 0.55, nextNote, 0, musicBus); }); }
      if (within % 2 === 0) { var d = SCALE[MELODY[(step / 2) % MELODY.length | 0] % SCALE.length]; tone(midi(d + 12), BEAT * 1.6, 'triangle', 0.7, nextNote, 0, musicBus); }
      nextNote += BEAT; step++;
    }
  }
  function startMusic() {
    if (!on.music || musicTimer) return;
    var c = ensure(); if (!c) return;
    nextNote = c.currentTime + 0.05;
    musicTimer = setInterval(scheduleMusic, 120); scheduleMusic();
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }

  var Audio = {
    play: play,
    unlock: function () { ensure(); if (on.music) startMusic(); },
    setSfx: function (v) { on.sfx = !!v; },
    setMusic: function (v) { on.music = !!v; if (on.music && ctx) startMusic(); else stopMusic(); },
    get sfx() { return on.sfx; }, get music() { return on.music; },
    pauseMusic: stopMusic, resumeMusic: function () { if (on.music && ctx) startMusic(); }
  };
  root.LudoAudio = Audio;
})(typeof self !== 'undefined' ? self : this);
