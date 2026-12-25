/* Original synthesized audio (Web Audio API) - no external audio files, nothing autoplays before a user gesture. */
(function () {
  const FD = (window.FD = window.FD || {});
  let ctx = null, master, musicG, sfxG, timer = null, theme = null, pending = null, step = 0, nextT = 0;
  const st = () => FD.Storage.data.settings;
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); musicG = ctx.createGain(); sfxG = ctx.createGain();
      musicG.connect(master); sfxG.connect(master); master.connect(ctx.destination);
      applySettings();
      return true;
    } catch (e) { ctx = null; return false; }
  }
  function applySettings() {
    if (!ctx) return;
    const s = st();
    musicG.gain.value = s.music ? s.musicVol * 0.5 : 0;
    sfxG.gain.value = s.sfx ? s.sfxVol : 0;
  }
  function tone(f, t, d, type = 'sine', vol = 0.2, dest, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + d + 0.05);
  }
  const seq = (notes, gap, type, vol, d) => { const t = ctx.currentTime; notes.forEach((n, i) => tone(hz(n), t + i * gap, d || gap * 1.6, type, vol)); };

  const SFX = {
    click: () => tone(hz(84), ctx.currentTime, 0.06, 'triangle', 0.15),
    correct: () => seq([72, 76, 79, 84], 0.07, 'triangle', 0.22, 0.22),
    wrong: () => { const t = ctx.currentTime; tone(180, t, 0.3, 'sawtooth', 0.13, null, 90); tone(150, t + 0.08, 0.3, 'square', 0.07, null, 70); },
    reveal: () => { const t = ctx.currentTime; tone(400, t, 0.35, 'sine', 0.15, null, 1200); tone(hz(88), t + 0.2, 0.2, 'triangle', 0.1); },
    tick: () => tone(hz(90), ctx.currentTime, 0.05, 'square', 0.08),
    unlock: () => seq([67, 71, 74, 79, 83], 0.08, 'triangle', 0.2, 0.3),
    achievement: () => seq([76, 79, 83, 88, 83, 88], 0.09, 'sine', 0.22, 0.3),
    xp: () => seq([84, 88, 91], 0.05, 'sine', 0.14, 0.15),
    start: () => seq([60, 64, 67, 72], 0.09, 'sawtooth', 0.1, 0.22),
    gameover: () => seq([67, 64, 60, 55], 0.18, 'triangle', 0.22, 0.4),
    victory: () => seq([72, 72, 72, 76, 79, 84, 79, 84], 0.1, 'square', 0.1, 0.25),
    match: () => { seq([55, 62, 67], 0.1, 'sawtooth', 0.1, 0.3); setTimeout(() => ctx && seq([72, 79, 84], 0.08, 'triangle', 0.18, 0.3), 350); }
  };

  // Procedural looping music: [bpm, wave, chord progression (midi roots), arp pattern, volume]
  const THEMES = {
    menu: { bpm: 84, wave: 'sine', prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], arp: [0, 1, 2, 1, 2, 1, 0, 2], vol: 0.16, lead: [76, 0, 79, 0, 81, 0, 79, 0] },
    classic: { bpm: 96, wave: 'triangle', prog: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], arp: [0, 2, 1, 2, 0, 2, 1, 2], vol: 0.08 },
    speed: { bpm: 146, wave: 'square', prog: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], arp: [0, 1, 2, 1, 0, 1, 2, 2], vol: 0.05, kick: true },
    survival: { bpm: 112, wave: 'sawtooth', prog: [[52, 55, 59], [50, 53, 57], [48, 52, 55], [47, 50, 54]], arp: [0, 0, 2, 0, 1, 0, 2, 1], vol: 0.05, kick: true }
  };
  function schedule() {
    if (!ctx || !theme) return;
    const T = THEMES[theme], spb = 60 / T.bpm / 2; // eighth notes
    while (nextT < ctx.currentTime + 0.25) {
      const chord = T.prog[Math.floor(step / 8) % T.prog.length], i = step % 8;
      const n = chord[T.arp[i]] + 12;
      tone(hz(n), nextT, spb * 1.4, T.wave, T.vol, musicG);
      if (i % 4 === 0) tone(hz(chord[0] - 12), nextT, spb * 3.2, 'sine', T.vol * 2.2, musicG);
      if (T.kick && i % 2 === 0) tone(110, nextT, 0.1, 'sine', T.vol * 3, musicG, 45);
      if (T.lead && T.lead[i]) tone(hz(T.lead[i] + (Math.floor(step / 8) % 2 ? -2 : 0)), nextT, spb * 2.2, 'sine', T.vol * 0.9, musicG);
      nextT += spb; step++;
    }
  }
  const A = {
    // Called from the first user gesture. Starts any music that was requested earlier.
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (pending) { const p = pending; pending = null; A.music(p); }
    },
    sfx(name) { if (!ctx || !st().sfx || ctx.state !== 'running') return; try { SFX[name] && SFX[name](); } catch (e) { /* ignore */ } },
    music(name) {
      if (!ctx || ctx.state !== 'running') { pending = name; return; }
      if (theme === name && timer) return;
      A.stopMusic();
      theme = name; step = 0; nextT = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 100);
    },
    stopMusic() { if (timer) clearInterval(timer); timer = null; theme = null; },
    pauseAll() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resumeAll() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    apply: applySettings,
    get ready() { return !!ctx && ctx.state === 'running'; }
  };
  document.addEventListener('visibilitychange', () => { document.hidden ? A.pauseAll() : ctx && A.resumeAll(); });
  FD.Audio = A;
})();
