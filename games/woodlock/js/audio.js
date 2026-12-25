/* All sound is synthesised here with Web Audio: no sample files, nothing licensed. */
(function (root) {
  'use strict';
  var ctx, master, sfxBus, musicBus, noiseBuf, settings, timer, track = null, step = 0, nextTime = 0;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); sfxBus = ctx.createGain(); musicBus = ctx.createGain();
    sfxBus.connect(master); musicBus.connect(master); master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply(); timer = setInterval(schedule, 100);
  }
  function apply(s) {
    if (s) settings = s; if (!ctx || !settings) return;
    master.gain.value = settings.master;
    sfxBus.gain.value = settings.soundOn ? settings.sfx : 0;
    musicBus.gain.value = settings.musicOn ? settings.music * 0.5 : 0;
  }
  function env(bus, t, peak, dur) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus); return g;
  }
  function tone(f, dur, o) {
    o = o || {}; var t = o.at || ctx.currentTime + (o.d || 0), osc = ctx.createOscillator();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    osc.connect(env(o.bus || sfxBus, t, o.v || 0.2, dur)); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(freq, dur, o) {
    o = o || {}; var t = ctx.currentTime + (o.d || 0), src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = noiseBuf; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = o.q || 2;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    src.connect(f); f.connect(env(sfxBus, t, o.v || 0.3, dur)); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
  function metal(base, v, d) { [1, 2.76, 5.4].forEach(function (m, i) { tone(base * m, 0.16 - i * 0.04, { v: v / (i + 1), d: d }); }); }
  function wood(f, v, d) { tone(f, 0.12, { v: v, d: d, to: f * 0.6, type: 'triangle' }); noise(f * 4, 0.05, { v: v * 0.6, d: d }); }
  function ratchet(n, gap, f, d) { for (var i = 0; i < n; i++) noise(f + i * 130, 0.028, { v: 0.35, d: (d || 0) + i * gap, q: 8 }); }
  var FX = {
    button: function () { wood(420, 0.18); },
    select: function () { metal(880, 0.12); },
    click: function () { metal(1450, 0.14); noise(5000, 0.02, { v: 0.2 }); },
    unscrew: function () { ratchet(5, 0.045, 2200, 0.03); tone(300, 0.25, { type: 'sawtooth', to: 520, v: 0.025 }); },
    rotate: function () { ratchet(4, 0.06, 1800); },
    place: function () { ratchet(3, 0.04, 2600); metal(620, 0.12, 0.13); wood(190, 0.2, 0.13); },
    invalid: function () { tone(170, 0.13, { type: 'square', v: 0.07 }); tone(130, 0.18, { type: 'square', v: 0.07, d: 0.09 }); },
    creak: function () { tone(95, 0.28, { type: 'sawtooth', to: 140, v: 0.05 }); noise(600, 0.2, { v: 0.12, q: 12, to: 900 }); },
    slide: function () { noise(700, 0.2, { v: 0.12, to: 1500, q: 1 }); },
    fall: function () { noise(900, 0.45, { v: 0.18, to: 180, q: 1 }); },
    impact: function () { wood(120, 0.45); wood(240, 0.2, 0.07); wood(160, 0.12, 0.17); },
    reveal: function () { tone(740, 0.2, { v: 0.07 }); tone(1110, 0.3, { v: 0.05, d: 0.06 }); },
    hint: function () { [660, 880, 1320].forEach(function (f, i) { tone(f, 0.25, { v: 0.12, d: i * 0.08 }); }); },
    undo: function () { noise(2400, 0.22, { v: 0.15, to: 500 }); tone(500, 0.2, { to: 300, v: 0.1 }); },
    hammer: function () { noise(300, 0.08, { v: 0.6, type: 'lowpass' }); wood(90, 0.6); wood(310, 0.3, 0.03); noise(1800, 0.25, { v: 0.25, d: 0.04 }); },
    extra: function () { ratchet(6, 0.035, 1500); tone(990, 0.35, { v: 0.12, d: 0.22 }); },
    complete: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.35, { type: 'triangle', v: 0.16, d: i * 0.11 }); }); },
    star: function () { metal(1320, 0.14); tone(1980, 0.35, { v: 0.07 }); },
    victory: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.7, { type: 'triangle', v: 0.1, d: 0.35 + i * 0.07 }); }); }
  };
  function play(name) { if (ctx && settings && settings.soundOn) FX[name](); }

  /* Music: sparse marimba-like patterns on a pentatonic scale. 32 eighth-notes per loop. */
  var N = 0, TRACKS = {
    menu:    { bpm: 84, bass: [48,45,41,43], mel: [72,N,76,N,79,N,76,N, 69,N,72,N,76,N,N,N, 69,N,72,N,77,N,76,72, 74,N,71,N,67,N,N,N] },
    game:    { bpm: 72, bass: [45,41,48,43], mel: [69,N,N,72,N,N,76,N, N,69,N,N,72,N,N,N, 67,N,N,72,N,N,76,N, N,74,N,N,71,N,N,N] },
    daily:   { bpm: 90, bass: [50,43,48,45], mel: [74,N,77,81,N,N,79,N, 74,N,71,N,74,N,N,N, 72,N,76,79,N,N,76,N, 72,N,69,N,72,N,N,N] },
    victory: { bpm: 112, bass: [48,53,55,48], mel: [72,76,79,84,N,79,84,N, 77,81,84,89,N,84,N,N, 79,83,86,91,N,86,N,N, 84,N,79,N,84,N,N,N] }
  };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function schedule() {
    if (!ctx || !track || !settings.musicOn || document.hidden) return;
    var t = TRACKS[track], len = 30 / t.bpm;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.3) {
      var m = t.mel[step % 32];
      if (m) { tone(hz(m), 0.7, { at: nextTime, bus: musicBus, v: 0.13 }); tone(hz(m) * 4, 0.09, { at: nextTime, bus: musicBus, v: 0.02 }); }
      if (step % 8 === 0) tone(hz(t.bass[(step / 8) % 4]), len * 7, { at: nextTime, bus: musicBus, v: 0.12, type: 'triangle' });
      step++; nextTime += len;
    }
  }
  function music(name) { if (track !== name) { track = name; step = 0; } }
  root.WLAudio = { init: init, apply: apply, play: play, music: music,
    state: function () { return ctx ? ctx.state : 'none'; }, names: Object.keys(FX) };
})(this);
