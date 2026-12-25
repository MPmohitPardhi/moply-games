/* Super Hop – original procedural audio (Web Audio API). No audio files, no autoplay. */
(function () {
  let ctx = null, master, sfxG, musG, noiseBuf, comp;
  const A = { settings: { sfx: true, music: true, vol: 0.8, musicVol: 0.5 } };
  const S = A.settings;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = ctx.createGain(); master.connect(comp);
    sfxG = ctx.createGain(); sfxG.connect(master);
    musG = ctx.createGain(); musG.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.apply();
    if (pendingTrack) { const p = pendingTrack; pendingTrack = null; A.music(p); }
  };
  A.apply = function () {
    if (!ctx) return;
    master.gain.value = S.vol; sfxG.gain.value = S.sfx ? 1 : 0; musG.gain.value = S.music ? S.musicVol : 0;
  };
  A.ready = () => !!ctx;

  function tone(f, d, type, v, delay, slide, dest) {
    if (!ctx || !S.sfx && dest !== musG) return;
    const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, v, f, type, delay, slide, dest) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    s.buffer = noiseBuf; fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f || 1000, t);
    if (slide) fl.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + d);
    g.gain.setValueAtTime(v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest || sfxG); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  const arp = (notes, step, type, v) => notes.forEach((m, i) => tone(mtof(m), step * 1.6, type || 'square', v || 0.16, i * step));

  const SFX = {
    jump() { tone(300, 0.2, 'square', 0.11, 0, 720); tone(450, 0.18, 'triangle', 0.1, 0, 900); },
    superjump() { tone(260, 0.3, 'square', 0.12, 0, 1100); tone(520, 0.3, 'sine', 0.12, 0.03, 1500); },
    land() { noise(0.09, 0.22, 500, 'lowpass', 0, 120); tone(90, 0.08, 'sine', 0.2, 0, 50); },
    step(run) { noise(0.04, run ? 0.07 : 0.045, run ? 1800 : 1200, 'bandpass'); },
    coin() { tone(988, 0.07, 'square', 0.13); tone(1319, 0.22, 'square', 0.13, 0.065); },
    special() { arp([76, 80, 83, 88, 92], 0.07, 'triangle', 0.17); },
    question() { tone(130, 0.12, 'square', 0.18, 0, 70); noise(0.06, 0.15, 3000, 'highpass'); },
    bump() { tone(110, 0.09, 'square', 0.14, 0, 70); noise(0.05, 0.1, 400); },
    brick() { noise(0.28, 0.35, 3500, 'bandpass', 0, 500); tone(180, 0.15, 'sawtooth', 0.08, 0, 60); },
    pipe() { tone(420, 0.45, 'sawtooth', 0.1, 0, 90); noise(0.4, 0.1, 900, 'lowpass', 0, 200); },
    powerSpawn() { tone(200, 0.35, 'triangle', 0.18, 0, 800); },
    powerup() { arp([60, 64, 67, 72, 76, 79], 0.05, 'square', 0.14); },
    grow() { arp([55, 59, 62, 67, 71, 74, 79], 0.045, 'triangle', 0.2); },
    fire() { noise(0.25, 0.3, 4000, 'bandpass', 0, 600); tone(600, 0.15, 'sawtooth', 0.06, 0, 200); },
    spin() { noise(0.22, 0.2, 2500, 'bandpass', 0, 900); tone(500, 0.2, 'triangle', 0.08, 0, 250); },
    stomp() { tone(260, 0.12, 'square', 0.2, 0, 70); noise(0.08, 0.2, 1500); },
    kick() { tone(200, 0.1, 'square', 0.16, 0, 500); },
    hit() { tone(180, 0.18, 'sawtooth', 0.18, 0, 60); noise(0.12, 0.3, 1200); },
    hurt() { tone(500, 0.35, 'sawtooth', 0.2, 0, 90); tone(380, 0.4, 'square', 0.12, 0.05, 70); },
    shieldBreak() { noise(0.3, 0.2, 5000, 'highpass'); tone(900, 0.25, 'sine', 0.15, 0, 200); },
    die() { arp([67, 66, 65, 64, 60, 55, 48], 0.1, 'triangle', 0.2); },
    life() { arp([72, 76, 79, 84, 79, 84, 88, 91], 0.07, 'square', 0.15); },
    checkpoint() { tone(1046, 0.5, 'sine', 0.2); tone(1568, 0.6, 'sine', 0.15, 0.12); tone(2093, 0.7, 'sine', 0.1, 0.24); },
    spring() { tone(180, 0.28, 'triangle', 0.22, 0, 900); },
    star() { arp([72, 76, 79, 84, 72, 76, 79, 84, 76, 79, 84, 88], 0.06, 'square', 0.12); },
    flag() { tone(400, 1.1, 'triangle', 0.18, 0, 1600); },
    bossHit() { noise(0.35, 0.4, 900, 'lowpass', 0, 120); tone(130, 0.35, 'sawtooth', 0.22, 0, 40); },
    roar() { noise(0.7, 0.35, 700, 'lowpass', 0, 150); tone(90, 0.7, 'sawtooth', 0.2, 0, 50); },
    slam() { noise(0.4, 0.5, 300, 'lowpass', 0, 60); tone(60, 0.4, 'sine', 0.4, 0, 30); },
    shoot() { tone(700, 0.2, 'sawtooth', 0.08, 0, 200); },
    bossDie() { noise(1.4, 0.45, 2500, 'lowpass', 0, 80); arp([48, 52, 55, 60, 64, 67, 72, 76, 79, 84], 0.1, 'sawtooth', 0.12); },
    warn() { tone(880, 0.1, 'square', 0.1); tone(880, 0.1, 'square', 0.1, 0.15); },
    click() { tone(660, 0.06, 'square', 0.08); },
    select() { tone(520, 0.05, 'square', 0.08); tone(780, 0.09, 'square', 0.08, 0.05); },
    door() { tone(300, 0.3, 'triangle', 0.12, 0, 600); noise(0.2, 0.1, 600); }
  };
  A.sfx = function (n, a) { if (!ctx || !S.sfx) return; const f = SFX[n]; if (f) try { f(a); } catch (e) {} };

  A.jingle = function (name) {
    if (!ctx) return;
    A.stopMusic();
    if (name === 'complete') { arp([72, 76, 79, 84, 79, 84, 88, 91, 88, 91, 96], 0.11, 'square', 0.15); arp([60, 64, 67, 72], 0.44, 'triangle', 0.14); }
    else if (name === 'gameover') arp([67, 64, 60, 55, 53, 52, 48], 0.22, 'triangle', 0.22);
    else if (name === 'bossdie') SFX.bossDie();
    else if (name === 'win') { arp([60, 64, 67, 72, 76, 79, 84, 79, 76, 84, 88, 91, 96], 0.13, 'square', 0.14); }
  };

  /* ---------------- music sequencer ---------------- */
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 4, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9], lyd: [0, 2, 4, 6, 7, 9, 11] };
  const TR = {
    menu: { bpm: 104, root: 60, scale: 'major', prog: [0, 4, 5, 3], lead: 'triangle', seed: 11, bass: 0, drums: 1 },
    w0: { bpm: 126, root: 60, scale: 'major', prog: [0, 5, 3, 4], lead: 'square', seed: 21, bass: 1, drums: 1 },
    w1: { bpm: 108, root: 57, scale: 'dorian', prog: [0, 3, 6, 4], lead: 'triangle', seed: 22, bass: 0, drums: 1 },
    w2: { bpm: 118, root: 62, scale: 'phryg', prog: [0, 1, 0, 6], lead: 'sawtooth', seed: 23, bass: 1, drums: 1 },
    w3: { bpm: 100, root: 64, scale: 'penta', prog: [0, 2, 4, 1], lead: 'sine', seed: 24, bass: 0, drums: 0 },
    w4: { bpm: 92, root: 55, scale: 'minor', prog: [0, 5, 3, 6], lead: 'triangle', seed: 25, bass: 0, drums: 0 },
    w5: { bpm: 136, root: 52, scale: 'minor', prog: [0, 5, 6, 4], lead: 'sawtooth', seed: 26, bass: 1, drums: 2 },
    w6: { bpm: 122, root: 67, scale: 'lyd', prog: [0, 1, 4, 0], lead: 'triangle', seed: 27, bass: 1, drums: 1 },
    w7: { bpm: 116, root: 50, scale: 'minor', prog: [0, 6, 5, 4], lead: 'sawtooth', seed: 28, bass: 1, drums: 2 },
    bonus: { bpm: 144, root: 64, scale: 'major', prog: [0, 3, 4, 0], lead: 'square', seed: 31, bass: 1, drums: 1 },
    boss: { bpm: 158, root: 45, scale: 'phryg', prog: [0, 1, 5, 0], lead: 'sawtooth', seed: 41, bass: 1, drums: 2 }
  };
  let cur = null, pendingTrack = null;
  function build(def) {
    const R = mulberry(def.seed), sc = SC[def.scale], n = sc.length;
    const deg = d => def.root + sc[((d % n) + n) % n] + 12 * Math.floor(d / n);
    const bars = [];
    let prev = def.prog[0] + n;
    const mk = (b, vary) => {
      const ch = def.prog[b % def.prog.length], tones = [ch, ch + 2, ch + 4, ch + 7], lead = [];
      const P = [0.9, 0.3, 0.65, 0.3, 0.85, 0.3, 0.65, 0.4];
      for (let s = 0; s < 8; s++) {
        if (R() < P[s]) {
          let best = tones[0] + n, bd = 99;
          for (const t of tones) for (const o of [0, n, 2 * n]) { const x = t + o, dd = Math.abs(x - prev) + (R() < 0.3 ? R() * 3 : 0); if (dd < bd && dd > 0) { bd = dd; best = x; } }
          lead.push({ s, m: deg(best), l: R() < 0.35 ? 2 : 1 }); prev = best;
        }
      }
      const bass = [];
      const pat = def.bass ? [0, 3, 4, 6] : [0, 4];
      pat.forEach(s => bass.push({ s, m: deg(ch) - 12 + (s === 6 ? 7 : 0) }));
      return { lead, bass, ch, arp: [0, 1, 2, 3, 2, 1, 2, 3].map(i => deg(tones[i % 3] + n)) };
    };
    for (let b = 0; b < 4; b++) bars.push(mk(b));
    for (let b = 0; b < 3; b++) bars.push(bars[b]);
    bars.push(mk(3));
    return bars;
  }
  let timer = null, step = 0, nextT = 0, bars = null, tg = null, def = null;
  function sched() {
    if (!ctx || !cur) return;
    const sd = 60 / def.bpm / 2;
    while (nextT < ctx.currentTime + 0.18) {
      const bar = bars[Math.floor(step / 8) % bars.length], s = step % 8, dt = nextT - ctx.currentTime;
      const lv = def.lead === 'sawtooth' ? 0.06 : 0.1;
      bar.lead.forEach(n => { if (n.s === s) tone(mtof(n.m), sd * n.l * 0.95, def.lead, lv, dt, 0, tg); });
      bar.bass.forEach(n => { if (n.s === s) tone(mtof(n.m), sd * 1.6, 'triangle', 0.2, dt, 0, tg); });
      if (def.drums !== 0 || def.scale === 'penta') tone(mtof(bar.arp[s]), sd * 0.8, 'sine', 0.035, dt, 0, tg);
      if (def.drums >= 1) {
        if (s === 0 || s === 4) { tone(140, 0.12, 'sine', 0.3, dt, 40, tg); }
        if (s === 2 || s === 6) noise(0.1, 0.1, 2500, 'highpass', dt, 0, tg);
        if (def.drums === 2 && s % 2 === 1) noise(0.04, 0.05, 7000, 'highpass', dt, 0, tg);
      }
      nextT += sd; step++;
    }
  }
  A.music = function (id) {
    if (!ctx) { pendingTrack = id; return; }
    if (cur === id) return;
    A.stopMusic();
    cur = id; def = TR[id] || TR.w0; bars = build(def);
    tg = ctx.createGain(); tg.gain.value = 1; tg.connect(musG);
    step = 0; nextT = ctx.currentTime + 0.08;
    timer = setInterval(sched, 30);
  };
  A.stopMusic = function () {
    pendingTrack = null;
    if (timer) clearInterval(timer); timer = null; cur = null;
    if (tg && ctx) { const g = tg; try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); } catch (e) {} setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 600); }
    tg = null;
  };
  A.duck = function (on) { if (!ctx) return; musG.gain.setTargetAtTime(S.music ? S.musicVol * (on ? 0.35 : 1) : 0, ctx.currentTime, 0.05); };
  A.current = () => cur;
  window.SHAudio = A;
})();
