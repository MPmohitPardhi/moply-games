/* Super Hop – game engine: loop, physics, entities, rendering, HUD. */
(function () {
  'use strict';
  const A = SHArt, C = SHChars, Au = SHAudio, Sv = SHSave, LV = SHLevels;
  const T = 48, W = 1024, H = 576, ROWS = 12, DT = 1 / 120, TAU = Math.PI * 2;
  const SOL = new Uint8Array(32); [1, 2, 3, 4, 5, 6, 8, 17, 19, 21].forEach(i => SOL[i] = 1);
  const cvs = document.getElementById('game'), g = cvs.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const SH = window.SH = {};
  const G = SH.G = { state: 'menu', t: 0, P: null, cur: null, main: null, cam: { x: 0 }, parts: [], hooks: {}, w: 0, l: 0, score: 0, coins: 0, lives: 5, timeLeft: 300, demo: false, god: /[?&]god=1/.test(location.search), shake: 0, trans: null, checkpoint: null, rooms: {}, combo: 0, chain: 0, chainT: -9, mult: 1 };
  const THEMES = LV.THEMES;

  /* ---------------- input ---------------- */
  const keys = {}, virt = {}, act = {}, prev = {}, latch = {};
  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyZ: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyX: 'special', KeyK: 'special', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up' };
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.code !== 'Escape') return;
    const m = MAP[e.code]; if (m) { keys[m] = 1; latch[m] = 1; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (Au) Au.init(); }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) G.togglePause();
  });
  window.addEventListener('keyup', e => { const m = MAP[e.code]; if (m) keys[m] = 0; });
  /* mouse click / left button = jump too */
  window.addEventListener('mousedown', e => { if (e.button !== 0 || (e.target.closest && e.target.closest('button,.btn,.card,.tb,input,select'))) return; keys.mouse = 1; latch.mouse = 1; if (Au) Au.init(); });
  window.addEventListener('mouseup', () => { keys.mouse = 0; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (G.state === 'play') G.togglePause(); });
  SH.setVirt = (k, v) => { virt[k] = v ? 1 : 0; if (v) { latch[k] = 1; if (Au) Au.init(); } };
  const NAMES = ['left', 'right', 'jump', 'run', 'special', 'down', 'up'];
  function sample(src) {
    for (const n of NAMES) prev[n] = act[n];
    const altJ = !src && !!(keys.up || latch.up || keys.mouse || latch.mouse); if (!src) latch.mouse = 0;
    for (const n of NAMES) { act[n] = src ? !!src[n] : !!(keys[n] || virt[n] || latch[n]); if (!src) latch[n] = 0; }
    act.jumpReal = act.jump; act.jumpRealP = act.jump && !prev.jumpReal; prev.jumpReal = act.jumpReal;
    if (altJ) act.jump = true;
    act.jumpP = act.jump && !prev.jump; act.specialP = act.special && !prev.special; act.downP = act.down && !prev.down; act.upP = act.up && !prev.up;
    return act;
  }

  /* ---------------- runtime level ---------------- */
  function mkRT(spec) {
    const rt = {
      spec, cols: spec.cols, g: spec.g.map(r => Uint8Array.from(r)), items: Object.assign({}, spec.items), wi: spec.themeIdx, room: !!spec.room,
      pipes: spec.pipes.map(p => Object.assign({}, p)), coins: spec.coins.map(c => ({ x: c.c * T + T / 2, y: c.r * T + T / 2, got: false, ph: Math.random() * 6 })),
      specials: spec.specials.map(c => ({ x: c.c * T + T / 2, y: c.r * T + T / 2, got: false, ph: Math.random() * 6 })), decor: spec.decor, vines: spec.vines.map(v => ({ x: v.c * T + T / 2, y: v.r * T, h: v.h * T })),
      doors: spec.doors.map(d => ({ x: d.c * T + T / 2, y: d.r * T, dest: d.dest })), ents: [], bumps: {}, base: THEMES[spec.themeIdx].base * T, th: THEMES[spec.themeIdx], liquidRun: null
    };
    for (const s of spec.ents) { const e = mkEnt(s, rt); if (e) rt.ents.push(e); }
    for (const p of rt.pipes) if (p.plant) rt.ents.push({ k: 'enemy', type: 'plant', skin: rt.wi, x: p.c * T + T - 22, baseY: p.r * T + 10, y: p.r * T + 10, w: 44, h: 56, ph: Math.random() * 3, open: 0, state: 'walk', t: 0, active: false, pipe: p });
    // liquid runs: columns with nothing at bottom row
    const runs = []; let s0 = -1;
    for (let c = 0; c <= rt.cols; c++) { const empty = c < rt.cols && !rt.g[ROWS - 1][c]; if (empty && s0 < 0) s0 = c; if (!empty && s0 >= 0) { runs.push([s0, c]); s0 = -1; } }
    rt.liquidRun = runs;
    return rt;
  }
  const DIM = { blob: [40, 38, 78], bat: [42, 30, 85], frog: [38, 36, 0], beetle: [42, 38, 70], spiky: [40, 40, 62], spider: [34, 34, 0], fish: [30, 34, 0] };
  function mkEnt(s, rt) {
    const t = s.t, wi = rt.wi;
    if (DIM[t]) {
      const d = DIM[t], e = { k: 'enemy', type: t, skin: wi, w: d[0], h: d[1], sp: d[2], x: s.c * T + (T - d[0]) / 2, y: s.r * T - d[1], vx: 0, vy: 0, dir: -1, state: 'walk', t: 0, ph: Math.random() * 6, active: false, onGround: false };
      if (t === 'bat') { e.y = s.r * T; e.x0 = s.c * T; e.range = (s.range || 4) * T; e.y0 = e.y; e.amp = 22 + Math.random() * 16; }
      if (t === 'spider') { e.y0 = rt.base - 6 * T; e.len = (s.len > 4 ? 4 : s.len || 3) * T; e.y = e.y0; }
      if (t === 'fish') { e.y = H + 70; e.lava = s.lava; e.timer = Math.random() * 2; e.state = 'wait'; e.x = s.c * T + (T - 30) / 2; }
      return e;
    }
    if (t === 'check') return { k: 'check', x: s.c * T, y: s.r * T, active: false };
    if (t === 'spring') return { k: 'spring', x: s.c * T + T / 2, y: s.r * T, comp: 0 };
    if (t === 'plat') {
      const w = (s.w || 2) * T, e = { k: 'plat', kind: s.kind, x: s.c * T, y: s.r * T, w, h: 20, x0: s.c * T, y0: s.r * T, range: (s.range || 0) * T, sp: s.sp || 90, dx: 0, dy: 0, t: 0, state: 'idle', timer: 0, vy: 0, rad: (s.rad || 2) * T, cx: s.c * T + w / 2, cy: s.r * T, wi, active: true };
      if (s.kind === 'circ') { e.cy = s.r * T + 48; e.t = Math.random() * 6; }
      return e;
    }
    if (t === 'rockfall') return { k: 'spawner', x: s.c * T + T / 2, timer: (s.ph || 0) * 1.4, ph: s.ph };
    if (t === 'crusher') return { k: 'enemy', type: 'crusher', skin: wi, x: s.c * T, y: 0, y0: 0, w: 96, h: 96, state: 'idle', t: 0, vy: 0, floorY: rt.base - 96, active: false, cd: 0 };
    if (t === 'firebar') return { k: 'firebar', x: s.c * T + T / 2, y: s.r * T + T / 2, n: s.n || 4, ang: Math.random() * TAU, len: (s.n || 4) * 36, active: false, w: 0, h: 0 };
    return null;
  }

  /* ---------------- physics ---------------- */
  const solid = (rt, c, r) => { if (c < 0 || c >= rt.cols) return true; if (r < 0 || r >= ROWS) return false; return SOL[rt.g[r][c]] === 1; };
  const tileAt = (rt, c, r) => (c < 0 || c >= rt.cols || r < 0 || r >= ROWS) ? 0 : rt.g[r][c];
  function moveX(b, dx, rt) {
    b.x += dx; const r0 = Math.floor(b.y / T), r1 = Math.floor((b.y + b.h - 0.01) / T);
    if (dx > 0) { const c = Math.floor((b.x + b.w - 1e-4) / T); for (let r = r0; r <= r1; r++) if (solid(rt, c, r)) { b.x = c * T - b.w; return true; } }
    else if (dx < 0) { const c = Math.floor(b.x / T); for (let r = r0; r <= r1; r++) if (solid(rt, c, r)) { b.x = (c + 1) * T; return true; } }
    return false;
  }
  function moveY(b, dy, rt, isP) {
    const pb = b.y + b.h; b.y += dy; b.onGround = false; b.headHit = null;
    const c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 1e-4) / T);
    if (dy >= 0) {
      const bot = b.y + b.h, r = Math.floor(bot / T);
      for (let c = c0; c <= c1; c++) { const t = tileAt(rt, c, r); if (SOL[t] || (t === 13 && pb <= r * T + 0.5 && !b.dropT)) { b.y = r * T - b.h; b.vy = 0; b.onGround = true; return; } }
    } else {
      const r = Math.floor(b.y / T), cand = [];
      for (let c = c0; c <= c1; c++) { const t = tileAt(rt, c, r); if (SOL[t] || (isP && t === 7)) cand.push(c); }
      if (cand.length) {
        if (isP && cand.length === 1 && c0 !== c1) { // corner nudge
          const c = cand[0], ov = c === c0 ? (c0 + 1) * T - b.x : b.x + b.w - c1 * T, oc = c === c0 ? c1 : c0;
          if (ov <= 11 && !solid(rt, oc, r) && tileAt(rt, oc, r) !== 7) { b.x += c === c0 ? ov + 0.1 : -ov - 0.1; return; }
        }
        const cx = (b.x + b.w / 2) / T; let best = cand[0]; for (const c of cand) if (Math.abs(c + 0.5 - cx) < Math.abs(best + 0.5 - cx)) best = c;
        b.y = (r + 1) * T; b.vy = 0; b.headHit = { c: best, r };
      }
    }
  }
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /* ---------------- particles ---------------- */
  function part(o) { if (G.parts.length > 500) G.parts.shift(); o.max = o.life; G.parts.push(o); return o; }
  function burst(x, y, n, col, sp, o) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rnd(0.3, 1) * sp; part(Object.assign({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.3, g: 600, life: rnd(0.3, 0.7), sz: rnd(2, 5), col }, o || {})); } }
  function dust(x, y, n, dir) { for (let i = 0; i < n; i++) part({ type: 'dust', x: x + rnd(-8, 8), y, vx: (dir || 0) * rnd(10, 60) + rnd(-30, 30), vy: rnd(-40, -10), g: 0, life: rnd(0.25, 0.5), sz: rnd(3, 7), col: '#e8e0d0' }); }
  function popText(x, y, txt, col) { part({ type: 'text', x, y, vx: 0, vy: -60, g: 0, life: 0.9, txt, col: col || '#fff' }); }
  function updParts(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; } p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot = (p.rot || 0) + p.vr * dt; }
  }
  function drawParts() {
    for (const p of G.parts) {
      const k = p.life / p.max; g.globalAlpha = Math.min(1, k * 1.6);
      if (p.type === 'spark') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.sz * (0.4 + k * 0.6), 0, TAU); g.fill(); }
      else if (p.type === 'dust') { g.fillStyle = p.col; g.globalAlpha = k * 0.7; g.beginPath(); g.arc(p.x, p.y, p.sz * (1.6 - k), 0, TAU); g.fill(); }
      else if (p.type === 'debris') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.fillStyle = p.col; g.fillRect(-9, -9, 18, 18); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect(-9, -9, 18, 18); g.restore(); }
      else if (p.type === 'coin') { A.coin(g, p.x, p.y, G.t * 1.4, p.ph || 0, false); }
      else if (p.type === 'star') { g.fillStyle = p.col; A.star(g, p.x, p.y, p.sz, p.sz * 0.45, 4, G.t * 4); g.fill(); }
      else if (p.type === 'ring') { g.strokeStyle = p.col; g.lineWidth = 4 * k + 1; g.beginPath(); g.arc(p.x, p.y, (1 - k) * p.sz + 6, 0, TAU); g.stroke(); }
      else if (p.type === 'text') { g.font = 'bold 20px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y); }
      else if (p.type === 'flame') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.sz * k + 1, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  /* ---------------- score / coins ---------------- */
  function addScore(n, x, y, show) { G.score += n * (G.mult > 1 && show !== 'nomult' ? 1 : 1); if (x !== undefined && show) popText(x, y, '' + n, '#fff'); }
  function addCoin(x, y, special) {
    const p = G.P;
    if (G.t - G.chainT < 1.6) G.chain++; else G.chain = 1; G.chainT = G.t; G.mult = 1 + Math.min(4, Math.floor(G.chain / 8));
    G.coins++; G.levelCoins++; Sv.data.coins++;
    addScore(100 * G.mult); Au.sfx('coin'); if (x !== undefined) burst(x, y, 5, '#ffe35a', 120);
    if (G.coins % 100 === 0) { G.lives++; Au.sfx('life'); popText(p.x + p.w / 2, p.y - 20, '1UP', '#7aff7a'); }
  }
  G.levelCoinTotal = () => G.cur ? G.main.spec.coins.length : 0;

  /* ---------------- player ---------------- */
  const PW = 32, PH = 44, BW = 34, BH = 80, DH = 52;
  function mkPlayer(x, y) { return { x, y, w: PW, h: PH, vx: 0, vy: 0, face: 1, grounded: false, big: false, fire: false, shield: false, starT: 0, speedT: 0, jumpT: 0, hurtT: 0, spinT: 0, spinCd: 0, fireCd: 0, coyote: 0, buf: 0, landT: 0, anim: 'idle', animT: 0, dead: false, climbing: false, ducking: false, sliding: false, riding: null, jumping: false, pb: y + PH, stepT: 0, shooting: 0, vine: null, pipeT: 0 }; }
  function setSize(p, w, h) { const bot = p.y + p.h, cx = p.x + p.w / 2; p.w = w; p.h = h; p.x = cx - w / 2; p.y = bot - h; }
  function overlapsSolid(rt, x, y, w, h) { for (let r = Math.floor(y / T); r <= Math.floor((y + h - 0.01) / T); r++) for (let c = Math.floor(x / T); c <= Math.floor((x + w - 0.01) / T); c++) if (solid(rt, c, r)) return true; return false; }

  function hurtPlayer(src) {
    const p = G.P;
    if (G.demo || G.god || p.hurtT > 0 || p.starT > 0 || p.dead || G.state !== 'play' || p.pipeT) return;
    if (p.shield) { p.shield = false; p.hurtT = 1.2; Au.sfx('shieldBreak'); burst(p.x + p.w / 2, p.y + p.h / 2, 18, '#7ae6ff', 260); return; }
    if (p.big) { p.big = false; p.fire = false; setSize(p, PW, PH); p.hurtT = 1.8; p.vy = -380; p.vx = -p.face * 160; Au.sfx('hurt'); burst(p.x + p.w / 2, p.y + p.h / 2, 12, '#fff', 200); G.shake = 0.15; return; }
    die();
  }
  function die() {
    const p = G.P; if (p.dead) return; p.dead = true; p.vy = -820; p.vx = 0; p.animT = 0; G.state = 'dying'; G.deathT = 0; Au.stopMusic(); Au.sfx('die'); p.big = false;
  }
  SH.die = die;
  function collect(kind) {
    const p = G.P, cx = p.x + p.w / 2;
    addScore(1000, cx, p.y - 10, true); burst(cx, p.y + p.h / 2, 16, A.IC[kind], 260);
    const nm = { grow: 'MEGA!', fire: 'FIRE POWER!', jump: 'SUPER JUMP!', speed: 'SPEED!', shield: 'SHIELD!', life: '1UP', star: 'STAR POWER!' };
    popText(cx, p.y - 36, nm[kind], A.IC[kind]);
    if (kind === 'grow' || kind === 'fire') { if (!p.big) { p.big = true; setSize(p, BW, BH); Au.sfx('grow'); } else Au.sfx('powerup'); if (kind === 'fire') { p.fire = true; if (p.big) Au.sfx('powerup'); } }
    else if (kind === 'jump') { p.jumpT = 18; Au.sfx('powerup'); }
    else if (kind === 'speed') { p.speedT = 14; Au.sfx('powerup'); }
    else if (kind === 'shield') { p.shield = true; Au.sfx('powerup'); }
    else if (kind === 'life') { G.lives++; Au.sfx('life'); }
    else if (kind === 'star') { p.starT = 10; Au.sfx('star'); }
  }

  function groundIce(p, rt) { const t = tileAt(rt, Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h + 2) / T)); return t === 17; }

  function updPlayer(dt, inp) {
    const p = G.P, rt = G.cur;
    p.animT += dt; p.pb = p.y + p.h;
    p.hurtT = Math.max(0, p.hurtT - dt); p.starT = Math.max(0, p.starT - dt); p.speedT = Math.max(0, p.speedT - dt); p.jumpT = Math.max(0, p.jumpT - dt);
    p.spinT = Math.max(0, p.spinT - dt); p.spinCd = Math.max(0, p.spinCd - dt); p.fireCd = Math.max(0, p.fireCd - dt); p.landT = Math.max(0, p.landT - dt); p.shooting = Math.max(0, p.shooting - dt);
    if (p.pipeT) { return; }
    const wasGround = p.grounded, ice = p.grounded && groundIce(p, rt);
    let ax = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    // --- vines ---
    let vineNear = null;
    for (const v of rt.vines) if (Math.abs(p.x + p.w / 2 - v.x) < 22 && p.y + p.h > v.y - 4 && p.y < v.y + v.h) vineNear = v;
    if (vineNear || p.climbing) { inp.jump = inp.jumpReal; inp.jumpP = inp.jumpRealP; }
    if (!p.climbing && vineNear && (inp.up || (inp.jumpP && !p.grounded && false))) { p.climbing = true; p.vine = vineNear; p.vx = 0; p.vy = 0; p.x = vineNear.x - p.w / 2; }
    if (p.climbing) {
      const v = p.vine; p.vx = 0; p.vy = ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) * 150; p.face = ax || p.face;
      p.y += p.vy * dt; if (ax) { const nx = ax * 60 * dt; if (!solid(rt, Math.floor((p.x + (ax > 0 ? p.w : 0) + nx) / T), Math.floor((p.y + p.h / 2) / T))) p.x += nx; }
      if (inp.jumpP) { p.climbing = false; p.vy = -640; p.vx = (ax || p.face) * 220; p.jumping = true; Au.sfx('jump'); }
      else if (p.y + p.h < v.y + 6) { p.climbing = false; p.vy = -420; p.vx = 190; p.face = 1; }
      else if (p.y + p.h > v.y + v.h + 2 && inp.down) { p.climbing = false; }
      else if (Math.abs(p.x + p.w / 2 - v.x) > 40) p.climbing = false;
      p.anim = 'climb'; p.animT += dt * (p.vy ? 1 : 0) - dt * (p.vy ? 0 : 1) * 0; checkPlayerEntities(dt, inp); return;
    }
    // --- duck / slide ---
    const wantDuck = p.grounded && inp.down && !p.pipeT;
    if (wantDuck && !p.ducking) { p.ducking = true; if (p.big) setSize(p, BW, DH); if (Math.abs(p.vx) > 140) p.sliding = true; }
    else if (!wantDuck && p.ducking) { const nh = p.big ? BH : PH; if (!overlapsSolid(rt, p.x, p.y + p.h - nh, p.w, nh - 1)) { p.ducking = false; p.sliding = false; if (p.big) setSize(p, BW, BH); } }
    if (p.ducking && Math.abs(p.vx) < 60) p.sliding = false;
    if (p.ducking) ax = 0;
    // --- horizontal ---
    const maxSp = (inp.run ? 380 : 250) * (p.speedT > 0 ? 1.38 : 1);
    let acc = p.grounded ? (ice ? 520 : 2500) : 1800, fr = p.grounded ? (ice ? 240 : (p.sliding ? 500 : 2900)) : 220;
    if (ax) {
      p.face = ax; if (Math.sign(p.vx) === -ax && p.grounded && !ice) { acc *= 1.8; if (Math.abs(p.vx) > 200 && Math.random() < 0.3) dust(p.x + p.w / 2, p.y + p.h, 1, -ax); }
      if (Math.abs(p.vx) < maxSp || Math.sign(p.vx) !== ax) { p.vx += ax * acc * dt; if (Math.abs(p.vx) > maxSp && Math.sign(p.vx) === ax) p.vx = ax * maxSp; }
      else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx) - maxSp, 1600 * dt);
    } else { const d = fr * dt; p.vx = Math.abs(p.vx) <= d ? 0 : p.vx - Math.sign(p.vx) * d; }
    // --- jump ---
    if (inp.jumpP) p.buf = 0.13; else p.buf = Math.max(0, p.buf - dt);
    p.coyote = p.grounded ? 0.1 : p.coyote - dt;
    if (p.buf > 0 && p.coyote > 0 && !(p.ducking && !p.big)) {
      p.vy = -(780 + Math.abs(p.vx) * 0.07) * (p.jumpT > 0 ? 1.3 : 1); p.buf = 0; p.coyote = 0; p.grounded = false; p.jumping = true; p.riding = null;
      Au.sfx(p.jumpT > 0 ? 'superjump' : 'jump'); dust(p.x + p.w / 2, p.y + p.h, 4);
    }
    const gr = p.vy < 0 ? (inp.jump && p.jumping ? 1900 : 3600) : 2700;
    p.vy = Math.min(p.vy + gr * dt, 900); if (p.vy > 0) p.jumping = false;
    // --- special ---
    if (inp.specialP) {
      if (p.fire && p.fireCd <= 0) { const n = G.cur.ents.filter(e => e.k === 'fb').length; if (n < 3) { G.cur.ents.push({ k: 'fb', x: p.x + p.w / 2 + p.face * 18, y: p.y + p.h * (p.big ? 0.4 : 0.35), vx: p.face * 520, vy: 0, w: 16, h: 16, life: 3 }); p.fireCd = 0.28; p.shooting = 0.2; Au.sfx('fire'); } }
      else if (!p.fire && p.spinCd <= 0) { p.spinT = 0.35; p.spinCd = 0.6; Au.sfx('spin'); }
    }
    // --- move ---
    const ridingPlat = p.riding;
    p.riding = null;
    if (moveX(p, p.vx * dt, rt)) p.vx = 0;
    const wasVy = p.vy;
    moveY(p, p.vy * dt, rt, true);
    if (p.headHit) hitBlock(p.headHit.c, p.headHit.r);
    // platforms
    if (p.vy >= 0) for (const e of rt.ents) if (e.k === 'plat' && e.state !== 'gone') {
      if (p.x + p.w > e.x + 3 && p.x < e.x + e.w - 3) { const bot = p.y + p.h; if (bot >= e.y - 1 && p.pb <= e.y + Math.max(0, e.dy) + 9 && bot <= e.y + 30 + Math.abs(e.dy)) { p.y = e.y - p.h; p.vy = 0; p.onGround = true; p.riding = e; } }
    }
    const was = p.grounded; p.grounded = p.onGround;
    if (p.grounded) { if (!was && wasVy > 200) { p.landT = 0.12; Au.sfx('land'); dust(p.x + p.w / 2, p.y + p.h, 5); } if (!was) p.combo = 0; p.jumping = false; }
    // footsteps
    if (p.grounded && Math.abs(p.vx) > 40 && !p.ducking) { p.stepT -= dt; if (p.stepT <= 0) { const run = Math.abs(p.vx) > 300; p.stepT = run ? 0.17 : 0.27; Au.sfx('step', run); if (run && Math.random() < 0.5) dust(p.x + p.w / 2 - p.face * 8, p.y + p.h, 1, -p.face); } }
    // speed trail
    if (p.speedT > 0 && Math.abs(p.vx) > 200 && Math.random() < 0.5) part({ type: 'spark', x: p.x + p.w / 2 - p.face * 10, y: p.y + p.h * rnd(0.2, 0.9), vx: -p.face * 60, vy: 0, g: 0, life: 0.3, sz: 4, col: '#ffe040' });
    if (p.starT > 0 && Math.random() < 0.5) part({ type: 'star', x: p.x + rnd(0, p.w), y: p.y + rnd(0, p.h), vx: rnd(-40, 40), vy: rnd(-60, -10), g: 0, life: 0.5, sz: 6, col: 'hsl(' + (G.t * 500 % 360) + ',100%,65%)' });
    // animation state
    let an = 'idle';
    if (p.hurtT > 1.4 && p.hurtT > 0) an = 'hurt';
    else if (p.spinT > 0 || p.shooting > 0) an = 'attack';
    else if (!p.grounded) an = p.vy < 0 ? 'jump' : 'fall';
    else if (p.ducking && p.sliding) an = 'slide';
    else if (p.ducking) an = 'idle';
    else if (p.landT > 0) an = 'land';
    else if (Math.abs(p.vx) > 40) an = Math.abs(p.vx) > 300 ? 'run' : 'walk';
    p.anim = an;
    checkPlayerEntities(dt, inp);
    // pipes / doors
    if (p.grounded && inp.downP && !p.pipeT) tryPipe();
    if (inp.upP && !p.pipeT) tryDoor();
  }

  function tryPipe() {
    const p = G.P, rt = G.cur, cx = p.x + p.w / 2;
    for (const pp of rt.pipes) {
      if (!pp.dest) continue;
      if (cx > pp.c * T + 10 && cx < (pp.c + 2) * T - 10 && Math.abs(p.y + p.h - pp.r * T) < 4) { enterDest(pp.dest, { pipe: pp }); return; }
    }
  }
  function tryDoor() {
    const p = G.P, rt = G.cur;
    for (const d of rt.doors) if (Math.abs(p.x + p.w / 2 - d.x) < 26 && Math.abs(p.y + p.h - d.y) < 6) { enterDest(d.dest, { door: d }); return; }
  }
  function enterDest(dest, info) {
    const p = G.P; p.pipeT = 0.6; p.vx = 0; p.vy = 0; Au.sfx(info.pipe ? 'pipe' : 'door');
    G.pipeAnim = { t: 0, info, dest, pipe: info.pipe };
  }
  function doTransfer() {
    const pa = G.pipeAnim, p = G.P; G.pipeAnim = null;
    startTrans(() => {
      if (pa.dest === 'return') {
        const r = G.ret; G.cur = r.rt; const i = r.info;
        if (i.pipe) { p.x = (i.pipe.c + 1) * T - p.w / 2; p.y = i.pipe.r * T - p.h - 2; } else { p.x = i.door.x - p.w / 2; p.y = i.door.y - p.h; }
        G.ret = null; G.cam.x = clamp(p.x - W / 2, 0, G.cur.cols * T - W); Au.music(THEMES[G.cur.wi].music === 'w4' && false ? 'w4' : musicFor());
      } else {
        G.ret = { rt: G.cur, info: pa.info };
        const spec = G.main.spec.rooms[pa.dest]; if (!G.rooms[pa.dest]) G.rooms[pa.dest] = mkRT(spec);
        G.cur = G.rooms[pa.dest]; p.x = spec.spawn.c * T; p.y = spec.spawn.r * T - p.h - 2; G.cam.x = 0; Au.music('bonus');
      }
      p.pipeT = 0; p.vy = 0; p.hurtT = Math.max(p.hurtT, 0.3); G.parts.length = 0;
    });
  }
  function musicFor() { return G.main.spec.boss && G.bossActive ? 'boss' : G.main.spec.l === 3 ? 'bonus' : THEMES[G.w].music; }

  /* ---------------- blocks ---------------- */
  function bump(c, r) { G.cur.bumps[r + ',' + c] = 0.18; }
  function spawnItem(kind, c, r) {
    if (kind === 'fire' && !G.P.big) kind = 'grow';
    const mv = kind === 'grow' || kind === 'life' || kind === 'speed' || kind === 'star';
    G.cur.ents.push({ k: 'item', kind, x: c * T + (T - 34) / 2, y: r * T + (T - 34) / 2, w: 34, h: 34, vx: 0, vy: 0, emerge: 0.55, y0: r * T + (T - 34) / 2, mv, dir: G.P.x + G.P.w / 2 < c * T + T / 2 ? 1 : -1, t: 0 });
    Au.sfx('powerSpawn');
  }
  function hitBlock(c, r) {
    const rt = G.cur, t = rt.g[r][c], key = r + ',' + c, P = G.P; let item = rt.items[key];
    const cx = c * T + T / 2;
    // knock enemies standing on top
    for (const e of rt.ents) if (e.k === 'enemy' && e.state !== 'dying' && e.type !== 'plant' && e.type !== 'crusher' && Math.abs(e.x + e.w / 2 - cx) < T * 0.8 && Math.abs(e.y + e.h - r * T) < 10) killEnemy(e, 'flip');
    if (t === 5 || t === 19 || t === 7) {
      rt.g[r][c] = 6; bump(c, r); item = item || 'coin';
      if (item === 'coin') { Au.sfx('question'); coinPop(c, r); }
      else if (item === 'treasure') { Au.sfx('question'); for (let i = 0; i < 8; i++) part({ type: 'coin', x: cx + rnd(-30, 30), y: r * T - rnd(0, 40), vx: rnd(-90, 90), vy: rnd(-520, -300), g: 1500, life: 0.8, ph: i }); for (let i = 0; i < 8; i++) addCoin(); addScore(1000, cx, r * T - 40, true); }
      else if (item === 'special') { Au.sfx('special'); G.specialsGot++; addScore(1000, cx, r * T - 30, true); popText(cx, r * T - 56, 'STAR COIN!', '#d8a0ff'); }
      else { Au.sfx('question'); spawnItem(item, c, r - 1); }
      delete rt.items[key];
    } else if (t === 4) {
      if (item && item.indexOf('coins:') === 0) { let n = +item.split(':')[1]; n--; coinPop(c, r); bump(c, r); Au.sfx('question'); if (n <= 0) { rt.g[r][c] = 6; delete rt.items[key]; } else rt.items[key] = 'coins:' + n; }
      else if (item) { rt.g[r][c] = 6; bump(c, r); spawnItem(item, c, r - 1); delete rt.items[key]; Au.sfx('question'); }
      else if (P.big) {
        rt.g[r][c] = 0; Au.sfx('brick'); addScore(50, cx, r * T - 10, true); G.shake = 0.08;
        for (let i = 0; i < 4; i++) part({ type: 'debris', x: cx + (i % 2 ? 12 : -12), y: r * T + 12 + (i > 1 ? 24 : 0), vx: (i % 2 ? 1 : -1) * rnd(60, 170), vy: rnd(-520, -300), g: 1700, life: 1.2, col: rt.th.brick[0], rot: 0, vr: rnd(-9, 9) });
      } else { bump(c, r); Au.sfx('bump'); }
    } else if (t !== 0) { Au.sfx('bump'); }
  }
  function coinPop(c, r) { addCoin(); addScore(0); part({ type: 'coin', x: c * T + T / 2, y: r * T, vx: 0, vy: -560, g: 1900, life: 0.55 }); }

  /* ---------------- enemies ---------------- */
  const SC_COMBO = [200, 400, 800, 1000, 2000, 5000];
  function killEnemy(e, how, noScore) {
    if (e.state === 'dying') return; e.prevState = e.state; e.state = 'dying'; e.t = 0; e.vy = -420; e.vx = (how === 'flip' ? (Math.random() < 0.5 ? -1 : 1) * 120 : 0);
    if (how === 'squash') { e.state = 'squash'; e.vx = 0; e.vy = 0; }
    if (!noScore) addScore(200, e.x + e.w / 2, e.y - 10, true);
    Au.sfx(how === 'squash' ? 'stomp' : 'hit'); burst(e.x + e.w / 2, e.y + e.h / 2, 8, SHChars.SK[e.skin | 0][0], 220);
  }
  const STOMPABLE = { blob: 1, bat: 1, frog: 1, beetle: 1, spider: 1 };
  function updEnemy(e, dt, rt) {
    const P = G.P;
    if (e.state === 'dying') { e.t += dt; e.vy += 2200 * dt; e.y += e.vy * dt; e.x += e.vx * dt; if (e.y > H + 200 || e.t > 2) e.del = true; return; }
    if (e.state === 'squash') { e.t += dt; if (e.t > 0.5) e.del = true; return; }
    e.t += dt; const cx = e.x + e.w / 2;
    switch (e.type) {
      case 'blob': case 'spiky': {
        e.vx = e.dir * e.sp; e.vy = Math.min(e.vy + 2400 * dt, 900);
        if (moveX(e, e.vx * dt, rt)) e.dir *= -1;
        moveY(e, e.vy * dt, rt); if (e.onGround) e.vy = 0;
        if (e.onGround && (e.type === 'spiky' || e.cautious)) { const ac = Math.floor((e.x + (e.dir > 0 ? e.w + 2 : -2)) / T), ar = Math.floor((e.y + e.h + 4) / T); if (!solid(rt, ac, ar) && tileAt(rt, ac, ar) !== 13) e.dir *= -1; }
        if (e.y > H + 100) e.del = true; break;
      }
      case 'beetle': {
        e.vy = Math.min(e.vy + 2400 * dt, 900);
        if (e.state === 'walk') { e.vx = e.dir * e.sp; } else if (e.state === 'shell') { e.vx = 0; if (e.t > 6) { e.state = 'walk'; e.t = 0; } } else if (e.state === 'slide') { e.vx = e.dir * 440; if (moveX(e, e.vx * dt, rt)) { e.dir *= -1; Au.sfx('bump'); } }
        if (e.state !== 'slide' && moveX(e, e.vx * dt, rt)) e.dir *= -1;
        moveY(e, e.vy * dt, rt); if (e.onGround) e.vy = 0;
        if (e.state === 'slide') for (const o of rt.ents) if (o !== e && o.k === 'enemy' && o.state !== 'dying' && o.type !== 'plant' && o.type !== 'crusher' && ov(e, o)) killEnemy(o, 'flip');
        if (e.y > H + 100) e.del = true; break;
      }
      case 'frog': {
        e.vy = Math.min(e.vy + 2400 * dt, 900); e.crouch = false;
        if (e.onGround) { e.vx = 0; e.timer = (e.timer === undefined ? rnd(0.3, 1.2) : e.timer) - dt; if (e.timer < 0.25) e.crouch = true; if (e.timer <= 0) { e.dir = P.x > e.x ? 1 : -1; e.vy = -(560 + Math.random() * 160); e.vx = e.dir * 170; e.timer = rnd(1, 1.9); } }
        if (moveX(e, e.vx * dt, rt)) { e.vx = 0; } moveY(e, e.vy * dt, rt); if (e.onGround) e.vy = 0;
        if (e.y > H + 100) e.del = true; break;
      }
      case 'bat': {
        e.x += e.dir * e.sp * dt; if (e.x < e.x0 - e.range / 2) e.dir = 1; if (e.x > e.x0 + e.range / 2) e.dir = -1; e.y = e.y0 + Math.sin(e.t * 3 + e.ph) * e.amp; break;
      }
      case 'spider': { const k = 0.5 + 0.5 * Math.sin(e.t * 1.8 + e.ph); e.y = e.y0 + k * e.len; break; }
      case 'fish': {
        if (e.state === 'wait') { e.timer -= dt; if (e.timer <= 0) { e.state = 'leap'; e.vy = -(760 + Math.random() * 300); e.y = H - 30; Au.sfx('bump'); burst(e.x + 15, H - 56, 6, e.lava ? '#ffb040' : '#bfe8ff', 160); } }
        else { e.vy += 2000 * dt; e.y += e.vy * dt; if (e.vy > 0 && e.y > H - 20) { e.state = 'wait'; e.timer = rnd(1.2, 2.8); e.y = H + 70; burst(e.x + 15, H - 56, 5, e.lava ? '#ffb040' : '#bfe8ff', 120); } }
        break;
      }
      case 'plant': {
        const ph = (G.t + e.ph) % 3.6; let k = 0;
        if (ph < 1) k = 0; else if (ph < 1.5) k = (ph - 1) / 0.5; else if (ph < 2.7) k = 1; else if (ph < 3.2) k = 1 - (ph - 2.7) / 0.5;
        if (Math.abs(P.x + P.w / 2 - (e.pipe.c + 1) * T) < 64 && k < 1) k = Math.min(k, 0);
        e.k2 = k; e.y = e.baseY - 62 * k; e.open = k > 0.9 ? 0.5 + 0.5 * Math.sin(G.t * 8) : 0; e.hide = k <= 0.02; break;
      }
      case 'rock': { e.vy = Math.min(e.vy + 1700 * dt, 1000); e.y += e.vy * dt; const r = Math.floor((e.y + e.h) / T), c = Math.floor(cx / T); if (solid(rt, c, r) || e.y > H + 80) { dust(cx, e.y + e.h, 8); Au.sfx('bump'); e.del = true; } break; }
      case 'crusher': {
        e.cd -= dt;
        if (e.state === 'idle') { if (e.cd <= 0 && Math.abs(P.x + P.w / 2 - cx) < 70 && P.y + P.h > e.y + e.h) { e.state = 'fall'; e.vy = 0; } }
        else if (e.state === 'fall') { e.vy += 3800 * dt; e.y += e.vy * dt; if (e.y >= e.floorY) { e.y = e.floorY; e.state = 'rest'; e.t = 0; G.shake = 0.25; Au.sfx('slam'); dust(cx - 30, e.y + e.h, 6, -1); dust(cx + 30, e.y + e.h, 6, 1); } }
        else if (e.state === 'rest') { if (e.t > 0.6) e.state = 'rise'; }
        else if (e.state === 'rise') { e.y -= 140 * dt; if (e.y <= e.y0) { e.y = e.y0; e.state = 'idle'; e.cd = 0.8; } }
        if (e.state !== 'dying') e.t = e.state === 'rest' ? e.t : 0; if (e.state === 'rest') e.t += 0; break;
      }
    }
  }
  function playerVsEnemy(e, dt) {
    const P = G.P; if (e.state === 'dying' || e.state === 'squash' || e.hide || P.pipeT) return;
    const hb = e.type === 'plant' ? { x: e.x + 6, y: e.y + 4, w: e.w - 12, h: e.h - 8 } : e.type === 'rock' ? { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 8 } : e;
    // spin
    if (P.spinT > 0) { const cx = P.x + P.w / 2, cy = P.y + P.h / 2; const dx = Math.abs(cx - (e.x + e.w / 2)) - e.w / 2, dy = Math.abs(cy - (e.y + e.h / 2)) - e.h / 2; if (dx < 54 && dy < 54 && e.type !== 'crusher' && e.type !== 'rock') { if (e.type === 'beetle' && e.state === 'walk') { e.state = 'shell'; e.t = 0; Au.sfx('stomp'); } else if (e.state !== 'slide') { killEnemy(e, 'flip'); } return; } }
    if (!ov(P, hb)) return;
    if (P.starT > 0 && e.type !== 'crusher') { killEnemy(e, 'flip'); return; }
    if (e.type === 'beetle' && e.state === 'shell') { e.dir = (P.x + P.w / 2 < e.x + e.w / 2) ? 1 : -1; e.state = 'slide'; e.t = 0; e.kickT = 0.3; P.vy = Math.min(P.vy, -200); Au.sfx('kick'); addScore(400, e.x, e.y - 10, true); return; }
    const stomp = STOMPABLE[e.type] && P.vy > 40 && P.pb <= e.y + e.h * 0.55 + 6;
    if (stomp) {
      P.vy = (G.act && G.act.jump) ? -820 : -540; P.jumping = true; P.combo++;
      const sc = SC_COMBO[Math.min(P.combo - 1, 5)]; if (P.combo > 5) { G.lives++; Au.sfx('life'); popText(e.x, e.y - 20, '1UP', '#7aff7a'); } else addScore(sc, e.x + e.w / 2, e.y - 14, true);
      if (e.type === 'beetle') { if (e.state === 'slide') { e.state = 'shell'; e.t = 0; } else { e.state = 'shell'; e.t = 0; } Au.sfx('stomp'); burst(e.x + e.w / 2, e.y, 6, '#fff', 160); }
      else killEnemy(e, 'squash', true);
      return;
    }
    if (e.state === 'slide' && (e.kickT || 0) > 0) return;
    hurtPlayer(e);
  }

  /* ---------------- entity update ---------------- */
  function updPlat(e, dt) {
    const ox = e.x, oy = e.y; e.t += dt;
    if (e.kind === 'h') { const w = Math.PI * e.sp / Math.max(1, e.range); e.x = e.x0 + e.range * (0.5 - 0.5 * Math.cos(e.t * w)); }
    else if (e.kind === 'circ') { e.x = e.cx - e.w / 2 + Math.cos(e.t * 1.1) * e.rad; e.y = e.cy + Math.sin(e.t * 1.1) * e.rad; }
    else if (e.kind === 'fall') {
      if (e.state === 'idle') { if (G.P.riding === e) { e.state = 'shake'; e.timer = 0.5; } }
      else if (e.state === 'shake') { e.timer -= dt; e.x = e.x0 + Math.sin(e.t * 60) * 2; if (e.timer <= 0) { e.state = 'fall'; e.vy = 0; } }
      else if (e.state === 'fall') { e.vy += 1800 * dt; e.y += e.vy * dt; if (e.y > H + 80) { e.state = 'gone'; e.timer = 3; } }
      else if (e.state === 'gone') { e.timer -= dt; if (e.timer <= 0) { e.state = 'idle'; e.x = e.x0; e.y = e.y0; } }
    }
    e.dx = e.x - ox; e.dy = e.y - oy;
    if (G.P.riding === e) { moveX(G.P, e.dx, G.cur); G.P.y += e.dy; }
  }
  function checkPlayerEntities(dt, inp) {
    const P = G.P, rt = G.cur;
    // coins
    const pcx = P.x + P.w / 2, pcy = P.y + P.h / 2;
    for (const c of rt.coins) if (!c.got && Math.abs(c.x - pcx) < P.w / 2 + 14 && Math.abs(c.y - pcy) < P.h / 2 + 14) { c.got = true; addCoin(c.x, c.y); }
    for (const c of rt.specials) if (!c.got && Math.abs(c.x - pcx) < P.w / 2 + 20 && Math.abs(c.y - pcy) < P.h / 2 + 20) { c.got = true; G.specialsGot++; addScore(1000, c.x, c.y - 20, true); Au.sfx('special'); burst(c.x, c.y, 20, '#d8a0ff', 300); popText(c.x, c.y - 44, 'STAR COIN ' + G.specialsGot + '/3', '#d8a0ff'); }
    // spikes
    const r0 = Math.floor(P.y / T), r1 = Math.floor((P.y + P.h - 1) / T), c0 = Math.floor((P.x + 6) / T), c1 = Math.floor((P.x + P.w - 7) / T);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(rt, c, r) === 14 && P.y + P.h > r * T + 18) hurtPlayer('spike');
    // goal
    if (G.main === rt && G.goalRect && G.state === 'play' && !G.main.spec.boss && ov(P, G.goalRect)) startGoal();
  }
  function updEntities(dt) {
    const rt = G.cur, P = G.P, cam = G.cam.x;
    for (const e of rt.ents) {
      if (e.k === 'plat') updPlat(e, dt);
    }
  }
  function updOthers(dt) {
    const rt = G.cur, P = G.P, cam = G.cam.x;
    for (let i = 0; i < rt.ents.length; i++) {
      const e = rt.ents[i]; if (e.del) continue;
      switch (e.k) {
        case 'enemy': {
          if (!e.active) { if (e.x < cam + W + 100 && e.x > cam - 220) e.active = true; else break; }
          updEnemy(e, dt, rt); if (e.kickT) e.kickT -= dt; playerVsEnemy(e, dt); break;
        }
        case 'item': {
          e.t += dt;
          if (e.emerge > 0) { e.emerge -= dt; e.y = e.y0 - T * (1 - Math.max(0, e.emerge) / 0.55) * 0.92; if (e.emerge <= 0) { e.vx = e.mv ? e.dir * 120 : 0; if (e.kind === 'star') { e.vx = e.dir * 160; e.vy = -520; } } break; }
          if (e.mv) {
            e.vy = Math.min(e.vy + 2000 * dt, 800);
            if (moveX(e, e.vx * dt, rt)) e.vx = -e.vx; moveY(e, e.vy * dt, rt); if (e.onGround) e.vy = e.kind === 'star' ? -560 : 0; if (e.y > H + 80) e.del = true;
          }
          if (ov(P, e)) { collect(e.kind); e.del = true; } break;
        }
        case 'spring': {
          e.comp = Math.max(0, e.comp - dt * 4);
          if (P.vy > 0 && P.x + P.w > e.x - 16 && P.x < e.x + 16 && P.y + P.h >= e.y - 28 && P.pb <= e.y - 14) { P.y = e.y - 30 - P.h; P.vy = (G.act && G.act.jump) ? -1380 : -1130; P.jumping = true; e.comp = 1; Au.sfx('spring'); burst(e.x, e.y - 24, 6, '#fff', 140); }
          break;
        }
        case 'check': {
          if (!e.active && Math.abs(P.x + P.w / 2 - (e.x + 24)) < 40 && Math.abs(P.y + P.h - e.y) < 90) { e.active = true; G.checkpoint = { x: e.x + 8, y: e.y - PH - 2 }; Au.sfx('checkpoint'); burst(e.x + 24, e.y - 80, 14, '#6aff8a', 220); popText(e.x + 24, e.y - 110, 'CHECKPOINT', '#8affa0'); }
          break;
        }
        case 'spawner': {
          if (Math.abs(P.x - e.x) > 420) break; e.timer -= dt;
          if (e.timer <= 0) { e.timer = rnd(2.4, 3.4); rt.ents.push({ k: 'haz', kind: 'drop', x: e.x - 18, w: 36, y: 0, h: 0, warn: 0.7, act: 0, t: 0, drop: 'rock', skin: rt.wi }); }
          break;
        }
        case 'haz': {
          e.t += dt;
          if (e.warn > 0) { e.warn -= dt; if (e.warn <= 0) { if (e.kind === 'drop') { rt.ents.push({ k: 'enemy', type: 'rock', skin: e.skin, x: e.x, y: -40, w: 36, h: 40, vx: 0, vy: 0, state: 'walk', t: 0, active: true }); e.del = true; } else { e.act = e.dur || 0.5; Au.sfx(e.kind === 'bolt' ? 'slam' : 'bossHit'); } } }
          else { e.act -= dt; if (e.act <= 0) e.del = true; else if (ov(P, { x: e.x, y: e.y, w: e.w, h: e.h })) hurtPlayer('haz'); }
          break;
        }
        case 'firebar': {
          if (!e.active) { if (e.x < cam + W + 150 && e.x > cam - 300) e.active = true; else break; }
          e.ang += 1.9 * dt;
          for (let k = 1; k <= e.n; k++) { const fx = e.x + Math.cos(e.ang) * k * 36, fy = e.y + Math.sin(e.ang) * k * 36; if (fx > P.x - 8 && fx < P.x + P.w + 8 && fy > P.y - 8 && fy < P.y + P.h + 8) { hurtPlayer('fire'); break; } }
          break;
        }
        case 'fb': {
          e.life -= dt; e.vy += 1800 * dt; e.x += e.vx * dt; const o = { x: e.x - 8, y: e.y - 8, w: 16, h: 16, vy: e.vy };
          const wallHit = solid(rt, Math.floor((e.x + Math.sign(e.vx) * 9) / T), Math.floor(e.y / T));
          e.y += e.vy * dt; const gr = solid(rt, Math.floor(e.x / T), Math.floor((e.y + 8) / T));
          if (gr && e.vy > 0) { e.vy = -430; e.y = Math.floor((e.y + 8) / T) * T - 8; }
          if (wallHit || e.life <= 0) { e.del = true; burst(e.x, e.y, 6, '#ff9a30', 160); break; }
          if (Math.random() < 0.6) part({ type: 'flame', x: e.x, y: e.y, vx: rnd(-20, 20), vy: rnd(-20, 20), g: 0, life: 0.25, sz: 6, col: Math.random() < 0.5 ? '#ffb030' : '#ff5a10' });
          for (const o2 of rt.ents) if (o2.k === 'enemy' && o2.state !== 'dying' && o2.state !== 'squash' && o2.type !== 'crusher' && o2.type !== 'rock' && !o2.hide && ov({ x: e.x - 8, y: e.y - 8, w: 16, h: 16 }, o2)) { killEnemy(o2, 'flip'); e.del = true; burst(e.x, e.y, 8, '#ff7a20', 200); break; }
          if (!e.del && SH.bossHit) SH.bossHit(e, 'fire');
          break;
        }
        case 'proj': { SH.projUpdate && SH.projUpdate(e, dt); break; }
        case 'boss': { SH.bossUpdate && SH.bossUpdate(e, dt); break; }
        case 'portal': {
          e.t += dt; if (ov(P, { x: e.x - 40, y: e.y - 110, w: 80, h: 110 }) && G.state === 'play') startGoal(true);
          if (Math.random() < 0.4) part({ type: 'star', x: e.x + rnd(-30, 30), y: e.y - rnd(0, 100), vx: 0, vy: -40, g: 0, life: 0.7, sz: 5, col: '#c8a0ff' }); break;
        }
      }
    }
    // spin vs hostile projectiles
    // compact
    let j = 0; for (let i = 0; i < rt.ents.length; i++) if (!rt.ents[i].del) rt.ents[j++] = rt.ents[i]; rt.ents.length = j;
    for (const k in rt.bumps) { rt.bumps[k] -= dt; if (rt.bumps[k] <= 0) delete rt.bumps[k]; }
  }

  /* ---------------- goal / level flow ---------------- */
  function startGoal(portal) {
    const P = G.P; if (G.state !== 'play') return;
    G.state = 'goal'; G.goalT = 0; G.goalPortal = !!portal; P.vx = 0; P.vy = 0; P.climbing = false;
    Au.stopMusic(); Au.sfx('flag');
    if (!portal) { P.x = G.goalRect.x - P.w + 12; G.goalHeight = clamp(1 - (P.y - (G.goalBase - 6 * T)) / (6 * T), 0, 1); addScore(Math.round((500 + 4500 * G.goalHeight) / 100) * 100, P.x, P.y - 20, true); }
  }
  function updGoal(dt) {
    const P = G.P, rt = G.main; G.goalT += dt; P.animT += dt;
    if (G.goalPortal) { P.anim = 'celebrate'; P.vy = -60; P.y += P.vy * dt; if (G.goalT > 0.9) finishLevel(); return; }
    if (G.goalT < 1.0) { P.anim = 'climb'; const bot = G.goalBase - P.h; P.y = Math.min(bot, P.y + 280 * dt); P.x = G.goalRect.x - P.w + 14; P.face = 1; if (P.y >= bot) G.goalT = Math.max(G.goalT, 1.0); }
    else if (G.goalT < 1.5) { P.anim = 'idle'; }
    else { P.anim = 'celebrate'; P.vy += 2000 * dt; if (P.y + P.h < G.goalBase) { P.y += P.vy * dt; } if (G.goalT > 1.5 && P.vy > 0 && P.y + P.h >= G.goalBase) { P.y = G.goalBase - P.h; P.vy = -420; } if (G.goalT > 1.6 && !G.goalJingle) { G.goalJingle = true; Au.jingle('complete'); } if (Math.random() < 0.3) part({ type: 'star', x: P.x + rnd(-60, 80), y: P.y - rnd(0, 120), vx: rnd(-40, 40), vy: rnd(-60, 0), g: 100, life: 0.8, sz: 6, col: ['#ffd24a', '#ff7aa8', '#7ae6ff'][Math.random() * 3 | 0] }); if (G.goalT > 4.2) finishLevel(); }
  }
  function finishLevel() {
    if (G.state === 'complete') return; G.state = 'complete';
    const tl = Math.max(0, G.timeLeft), spec = G.main.spec, total = spec.coins.length || 1;
    const tb = tl * 10, lb = 2000 + (G.goalPortal ? 3000 : 0);
    const coinsGot = G.levelCoins;
    const stars = 1 + (G.levelCoins / total >= 0.6 ? 1 : 0) + (G.specialsGot >= 3 ? 1 : 0);
    G.score += tb + lb;
    const used = spec.time - tl;
    G.stats = { score: G.score, coins: coinsGot, coinTotal: total, time: Math.round(used), timeBonus: tb, levelBonus: lb, stars, specials: G.specialsGot, w: G.w, l: G.l };
    if (!G.demo) { Sv.data.score = G.score; Sv.data.lives = G.lives; Sv.complete(G.w, G.l, G.score, stars, used); const n = Sv.next(G.w, G.l); if (n) Sv.data.last = n; Sv.save(); }
    if (G.demo) { G.demoNext(); return; }
    G.hooks.complete && G.hooks.complete(G.stats);
  }

  G.load = function (w, l, opts) {
    opts = opts || {};
    G.w = w; G.l = l; const spec = LV.get(w, l);
    G.main = mkRT(spec); G.cur = G.main; G.rooms = {}; G.ret = null; G.pipeAnim = null;
    if (!opts.keepCheck) G.checkpoint = null;
    if (G.checkpoint) for (const e of G.main.ents) if (e.k === 'check' && e.x <= G.checkpoint.x) e.active = true;
    G.timeLeft = spec.time; G.timeAcc = 0; G.levelCoins = 0; G.specialsGot = 0; G.goalJingle = false;
    const sp = G.checkpoint || { x: spec.spawn.c * T + 8, y: spec.spawn.r * T - PH - 2 };
    G.P = mkPlayer(sp.x, sp.y); G.bossActive = false; G.parts.length = 0; G.shake = 0; G.boss = null;
    const gb = (THEMES[w].base) * T; G.goalBase = gb;
    G.goalRect = spec.boss ? null : { x: spec.goalC * T + 14, y: -600, w: 22, h: gb + 600 };
    G.cam.x = clamp(G.P.x - 300, 0, spec.cols * T - W);
    G.state = 'intro'; G.introT = 0; G.stats = null;
    G.arenaLocked = false; G.bossDone = false; G.boss = null;
    if (!G.demo) Au.music(spec.l === 3 ? 'bonus' : THEMES[w].music); else Au.stopMusic();
  };
  G.startLevel = function (w, l, o) { startTrans(() => { G.demo = false; G.load(w, l, o); }); };
  G.restart = function () { G.checkpoint = null; startTrans(() => G.load(G.w, G.l)); };
  G.togglePause = function () {
    if (G.state === 'play') { G.state = 'paused'; Au.duck(true); G.hooks.pause && G.hooks.pause(true); }
    else if (G.state === 'paused') { G.state = 'play'; Au.duck(false); G.hooks.pause && G.hooks.pause(false); }
  };
  G.resume = function () { if (G.state === 'paused') G.togglePause(); };
  G.toMenu = function () { Au.stopMusic(); G.demo = true; G.demoStart(); G.hooks.menu && G.hooks.menu(); };
  const DEMOS = [[0, 0], [0, 1], [1, 0], [2, 0], [3, 0], [0, 2], [5, 0], [6, 0]]; let demoI = 0;
  G.demoStart = function () { G.demo = true; G.load(DEMOS[demoI][0], DEMOS[demoI][1]); G.state = 'play'; G.introT = 9; };
  G.demoNext = function () { demoI = (demoI + 1) % DEMOS.length; startTrans(() => G.demoStart()); };
  function startTrans(cb) { if (G.trans) { cb(); return; } G.trans = { phase: 'close', t: 0, cb }; }
  function updTrans(dt) { const tr = G.trans; if (!tr) return; tr.t += dt; if (tr.phase === 'close' && tr.t >= 0.4) { tr.cb(); tr.phase = 'open'; tr.t = 0; } else if (tr.phase === 'open' && tr.t >= 0.5) G.trans = null; }

  function timeUp() { if (G.demo) return; G.P.hurtT = 0; G.P.starT = 0; die(); popText(G.P.x, G.P.y - 30, "TIME'S UP!", '#ff7a7a'); }
  function updDying(dt) {
    const P = G.P; G.deathT += dt; P.vy += 2300 * dt; P.y += P.vy * dt; P.animT += dt; P.anim = 'dead'; updParts(dt);
    if (G.deathT > 2.0 && !G.deathHandled) { G.deathHandled = true; G.lives--; Sv.data.lives = G.lives; Sv.save(); if (G.lives <= 0) { Au.jingle('gameover'); G.state = 'gameover'; G.hooks.gameover && G.hooks.gameover(); } else startTrans(() => { G.deathHandled = false; G.load(G.w, G.l, { keepCheck: true }); }); }
  }
  G.continueGame = function () { G.lives = 3; Sv.data.lives = 3; Sv.save(); G.deathHandled = false; startTrans(() => G.load(G.w, G.l, { keepCheck: true })); };
  G.newRun = function () { G.lives = 5; G.score = 0; G.coins = 0; Sv.data.lives = 5; Sv.data.score = 0; };

  /* ---------------- camera ---------------- */
  function updCam(dt, snap) {
    const P = G.P, rt = G.cur; let tx = P.x + P.w / 2 - W / 2 + P.face * 50;
    if (rt === G.main && G.main.spec.boss && G.arenaLocked) { const b = G.main.spec.boss; tx = b.a0 * T - (W - (b.a1 - b.a0) * T) / 2; }
    tx = clamp(tx, 0, Math.max(0, rt.cols * T - W)); G.cam.x = snap ? tx : G.cam.x + (tx - G.cam.x) * Math.min(1, dt * (G.arenaLocked ? 3 : 7));
  }

  /* ---------------- main update ---------------- */
  G.update = function (dt) {
    G.t += dt; updTrans(dt); G.shake = Math.max(0, G.shake - dt);
    const st = G.state;
    if (st === 'paused' || st === 'gameover') return;
    if (st === 'intro') { G.introT += dt; updCam(dt, true); updParts(dt); if (G.introT > 1.5) { G.state = 'play'; } return; }
    if (st === 'dying') { updDying(dt); updCam(dt); return; }
    if (st === 'goal') { updGoal(dt); updParts(dt); updCam(dt); updOthers(dt * 0.0001); return; }
    if (st === 'complete') { updParts(dt); return; }
    if (st !== 'play') return;
    const rt = G.cur, P = G.P;
    if (G.pipeAnim) {
      const pa = G.pipeAnim; pa.t += dt; P.y += 70 * dt; P.anim = 'idle'; P.animT += dt; if (pa.t > 0.55 && !pa.done) { pa.done = true; doTransfer(); } updCam(dt); return;
    }
    const bot = G.demo || G.botForce;
    const inp = bot ? sample(SH.botInput()) : (SH.fakeInput ? sample(SH.fakeInput) : sample());
    G.act = inp;
    G.timeAcc += dt; if (G.timeAcc >= 1) { G.timeAcc -= 1; if (!G.demo) { G.timeLeft--; if (G.timeLeft === 30 || G.timeLeft === 20 || (G.timeLeft <= 10 && G.timeLeft > 0)) Au.sfx('warn'); if (G.timeLeft <= 0) timeUp(); } }
    if (G.chain && G.t - G.chainT > 2.5) { G.chain = 0; G.mult = 1; }
    updEntities(dt); updPlayer(dt, inp); updOthers(dt); updParts(dt); updCam(dt);
    if (P.y > H + 150 && !P.dead) { if (G.demo) { G.demoStart(); } else die(); }
    if (G.main.spec.boss && SH.arenaCheck) SH.arenaCheck();
  };

  /* ---------------- rendering ---------------- */
  const lightCv = A.cv(W, H), lg = lightCv.getContext('2d');
  function drawHUD() {
    const P = G.P, rt = G.main, f = '"Trebuchet MS","Arial Rounded MT Bold",sans-serif';
    const tx = (s, x, y, sz, al, col) => { g.font = 'bold ' + (sz || 24) + 'px ' + f; g.textAlign = al || 'left'; g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,40,.85)'; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = col || '#fff'; g.fillText(s, x, y); };
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W, 50);
    // lives
    g.fillStyle = '#ff5a8a'; g.beginPath(); g.moveTo(26, 38); g.bezierCurveTo(6, 22, 16, 8, 26, 17); g.bezierCurveTo(36, 8, 46, 22, 26, 38); g.fill(); g.strokeStyle = '#4a1030'; g.lineWidth = 2; g.stroke();
    tx('×' + Math.max(0, G.lives), 52, 36, 24);
    tx(String(G.score).padStart(7, '0'), 128, 36, 24, 'left', '#ffe880');
    if (G.mult > 1) tx('x' + G.mult, 268, 36, 20, 'left', '#7affb0');
    A.coin(g, 342, 25, 0, 0, false); g.save(); g.restore(); tx('×' + String(G.coins).padStart(2, '0'), 360, 36, 24);
    tx('WORLD ' + (G.w + 1) + '-' + (G.l + 1), W / 2, 22, 20, 'center'); tx(rt ? rt.spec.type.toUpperCase() : '', W / 2, 44, 13, 'center', '#cfe');
    // special coins
    for (let i = 0; i < 3; i++) { g.fillStyle = i < G.specialsGot ? '#d8a0ff' : 'rgba(255,255,255,.25)'; A.star(g, 620 + i * 26, 26, 11, 5, 5); g.fill(); g.strokeStyle = '#2a0a50'; g.lineWidth = 1.5; g.stroke(); }
    const low = G.timeLeft <= 30; tx('TIME', 800, 20, 14, 'center', '#cde'); tx(String(Math.max(0, G.timeLeft)), 800, 44, 24, 'center', low && (G.t * 4 | 0) % 2 ? '#ff6a6a' : '#fff');
    // power-ups
    let x = 12; const y = 64;
    const ic = (k, frac) => { A.item(g, k, x + 18, y + 18, G.t, 0.62); if (frac != null) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + 4, y + 38, 28, 5); g.fillStyle = A.IC[k]; g.fillRect(x + 4, y + 38, 28 * frac, 5); } x += 42; };
    if (P) { if (P.big) ic('grow'); if (P.fire) ic('fire'); if (P.shield) ic('shield'); if (P.jumpT > 0) ic('jump', P.jumpT / 18); if (P.speedT > 0) ic('speed', P.speedT / 14); if (P.starT > 0) ic('star', P.starT / 10); }
    if (G.boss && !G.boss.dying) C.healthBar(g, G.boss, W);
  }
  function drawGoalObjects(rt) {
    if (rt !== G.main) return;
    if (G.goalRect) { const prog = G.state === 'goal' || G.state === 'complete' ? Math.min(1, G.goalT / 1.0) : 0; A.goal(g, G.goalRect.x + 6, G.goalBase, G.t, prog, rt.th.color || '#4fcf3a'); }
    const gc = rt.spec.goalC;
    if (G.goalRect) { // castle gate
      const x = (gc + 3) * T, y = G.goalBase; g.fillStyle = rt.th.hard[1]; g.fillRect(x, y - 150, 120, 150); g.fillStyle = rt.th.hard[0]; for (let i = 0; i < 5; i++) g.fillRect(x + i * 26 - 2, y - 168, 18, 20); g.fillStyle = '#1a1030'; g.beginPath(); g.moveTo(x + 40, y); g.lineTo(x + 40, y - 56); g.arc(x + 60, y - 56, 20, Math.PI, 0); g.lineTo(x + 80, y); g.fill(); g.fillStyle = rt.th.color; g.beginPath(); g.moveTo(x + 60, y - 150); g.lineTo(x + 60, y - 200); g.lineTo(x + 92, y - 188); g.lineTo(x + 60, y - 176); g.fill(); g.fillStyle = '#7a7a8a'; g.fillRect(x + 59, y - 204, 3, 60);
    }
  }
  G.render = function () {
    const rt = G.cur; if (!rt) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
    const wi = rt.wi, th = rt.th, ts = A.tiles(wi), cam = Math.round(G.cam.x), t = G.t;
    g.save();
    if (G.shake > 0) g.translate((Math.random() - 0.5) * 10 * Math.min(1, G.shake * 6), (Math.random() - 0.5) * 10 * Math.min(1, G.shake * 6));
    A.bg(g, wi, cam, t); A.ambient(g, wi, cam, t);
    g.save(); g.translate(-cam, 0);
    const c0 = Math.max(0, Math.floor(cam / T) - 1), c1 = Math.min(rt.cols - 1, c0 + Math.ceil(W / T) + 2);
    // decor
    for (const d of rt.decor) if (d.c >= c0 - 3 && d.c <= c1 + 3) A.decor(g, d.k, d.c * T + T / 2, d.r * T, d.v, t);
    // vines + doors (behind)
    for (const v of rt.vines) A.vine(g, v.x, v.y, v.h, wi, t);
    for (const d of rt.doors) A.door(g, d.x, d.y, t, Math.abs(G.P.x - d.x) < 120);
    drawGoalObjects(rt);
    // liquid
    for (const run of rt.liquidRun) if (run[1] >= c0 && run[0] <= c1) { if (th.liquid) A.liquid(g, th, run[0] * T, run[1] * T, H - 66, t, cam); else { g.fillStyle = A.lin(g, 0, H - 80, 0, H, [[0, 'rgba(0,0,0,0)'], [1, rt.room ? '#000' : 'rgba(10,0,20,.75)']]); g.fillRect(run[0] * T, H - 80, (run[1] - run[0]) * T, 80); } }
    // tiles
    for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
      const tt = rt.g[r][c]; if (!tt || tt === 8 || tt === 7) continue;
      const set = ts[tt]; if (!set) continue; let img;
      if (tt === 5) img = set[((t * 6 + c * 0.7 + r) | 0) % 4]; else if (tt === 19) img = set[((t * 4 + c) | 0) % 3]; else img = set.length > 1 ? set[(c * 7 + r * 13) % set.length] : set[0];
      let by = 0; const b = rt.bumps[r + ',' + c]; if (b) by = -Math.sin(Math.PI * (1 - b / 0.18)) * 11;
      g.drawImage(img, c * T, r * T + by);
    }
    // plants behind pipes
    for (const e of rt.ents) if (e.k === 'enemy' && e.type === 'plant' && !e.hide) C.enemy(g, e, t);
    for (const p of rt.pipes) if (p.c + 2 >= c0 && p.c <= c1) A.pipe(g, p.c * T, p.r * T, p.h, p.col);
    // coins
    for (const c of rt.coins) if (!c.got && c.x > cam - 40 && c.x < cam + W + 40) A.coin(g, c.x, c.y + Math.sin(t * 3 + c.ph) * 2, t, c.ph, false);
    for (const c of rt.specials) if (!c.got && c.x > cam - 60 && c.x < cam + W + 60) A.coin(g, c.x, c.y + Math.sin(t * 3 + c.ph) * 3, t, c.ph, true);
    // entities
    for (const e of rt.ents) {
      if (e.x !== undefined && (e.x > cam + W + 200 || e.x < cam - 400) && e.k !== 'boss') continue;
      switch (e.k) {
        case 'enemy': if (e.type !== 'plant' && !(e.type === 'fish' && e.y > H + 10)) C.enemy(g, e, t); break;
        case 'item': A.item(g, e.kind, e.x + e.w / 2, e.y + e.h / 2 + Math.sin(e.t * 6) * (e.emerge > 0 ? 0 : 2), t, 1); break;
        case 'spring': A.spring(g, e.x, e.y, e.comp); break;
        case 'check': A.flagObj(g, e.x, e.y, e.active, t); break;
        case 'plat': if (e.state !== 'gone') A.platform(g, e.x, e.y, e.w, e.kind, e.wi, t); break;
        case 'firebar': C.firebar(g, e, t); g.fillStyle = th.hard[1]; break;
        case 'fb': g.fillStyle = A.rad(g, e.x, e.y, 1, 14, [[0, '#fff6a0'], [0.4, '#ffa030'], [1, 'rgba(255,60,0,0)']]); g.beginPath(); g.arc(e.x, e.y, 14, 0, TAU); g.fill(); break;
        case 'haz': SH.drawHaz && SH.drawHaz(g, e, t, rt); break;
        case 'proj': SH.drawProj && SH.drawProj(g, e, t); break;
        case 'boss': g.globalAlpha = e.alpha == null ? 1 : e.alpha; C.boss(g, e, t); g.globalAlpha = 1; break;
        case 'portal': { const k = 0.8 + Math.sin(e.t * 4) * 0.1; g.fillStyle = A.rad(g, e.x, e.y - 50, 4, 70, [[0, 'rgba(255,255,255,.95)'], [0.4, 'rgba(190,130,255,.8)'], [1, 'rgba(120,60,255,0)']]); g.beginPath(); g.ellipse(e.x, e.y - 50, 40 * k, 62, 0, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x, e.y - 50, 30 * k, 52, 0, 0, TAU); g.stroke(); break; }
      }
    }
    // player
    const P = G.P;
    if (P) { if (G.pipeAnim) { C.hero(g, P, t); if (G.pipeAnim.pipe) { const pp = G.pipeAnim.pipe; A.pipe(g, pp.c * T, pp.r * T, pp.h, pp.col); } } else C.hero(g, P, t); }
    // tile top overlays: unrevealed hidden = none
    drawParts();
    g.restore();
    // darkness / lighting
    const dark = th.dark + (rt.spec.night ? 0.25 : 0) + (rt.room ? 0.35 : 0);
    if (dark > 0 && P) {
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, W, H); lg.fillStyle = 'rgba(4,2,14,' + Math.min(0.78, dark) + ')'; lg.fillRect(0, 0, W, H);
      lg.globalCompositeOperation = 'destination-out';
      const lx = P.x + P.w / 2 - cam, ly = P.y + P.h / 2, R = 270 + Math.sin(t * 3) * 6;
      lg.fillStyle = A.rad(lg, lx, ly, 20, R, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); lg.beginPath(); lg.arc(lx, ly, R, 0, TAU); lg.fill();
      for (const e of rt.ents) if (e.k === 'check' || e.k === 'item' || e.k === 'portal' || e.k === 'firebar') { const ex = (e.x || 0) - cam, ey = (e.y || 0); if (ex > -150 && ex < W + 150) { lg.fillStyle = A.rad(lg, ex, ey - 20, 4, 110, [[0, 'rgba(0,0,0,.9)'], [1, 'rgba(0,0,0,0)']]); lg.beginPath(); lg.arc(ex, ey - 20, 110, 0, TAU); lg.fill(); } }
      for (const c of rt.specials) if (!c.got) { const ex = c.x - cam; if (ex > -100 && ex < W + 100) { lg.fillStyle = A.rad(lg, ex, c.y, 2, 80, [[0, 'rgba(0,0,0,.8)'], [1, 'rgba(0,0,0,0)']]); lg.beginPath(); lg.arc(ex, c.y, 80, 0, TAU); lg.fill(); } }
      g.drawImage(lightCv, 0, 0);
    }
    // flash for star power
    if (P && P.starT > 0 && P.starT < 9.7) { g.fillStyle = 'hsla(' + (t * 300 % 360) + ',100%,60%,.06)'; g.fillRect(0, 0, W, H); }
    g.restore();
    if (G.state !== 'menu' && !G.demo) drawHUD();
    if (G.state === 'intro' && !G.demo) drawIntro();
    if (G.state === 'goal' && G.goalPortal) { g.fillStyle = 'rgba(255,255,255,' + Math.min(0.7, G.goalT * 0.8) + ')'; g.fillRect(0, 0, W, H); }
    if (G.trans) drawIris();
  };
  function drawIntro() {
    const k = G.introT, a = k < 0.25 ? k / 0.25 : k > 1.2 ? Math.max(0, (1.5 - k) / 0.3) : 1;
    g.globalAlpha = a; g.fillStyle = 'rgba(10,6,30,.55)'; g.fillRect(0, H / 2 - 70, W, 140);
    const sp = G.main.spec, th = THEMES[G.w];
    g.textAlign = 'center'; g.font = 'bold 44px "Trebuchet MS",sans-serif'; g.lineWidth = 7; g.strokeStyle = '#1a0a30'; g.strokeText('WORLD ' + (G.w + 1) + '-' + (G.l + 1), W / 2, H / 2 - 8); g.fillStyle = '#ffe070'; g.fillText('WORLD ' + (G.w + 1) + '-' + (G.l + 1), W / 2, H / 2 - 8);
    g.font = 'bold 26px "Trebuchet MS",sans-serif'; g.lineWidth = 5; g.strokeText(sp.name + '  •  ' + sp.type, W / 2, H / 2 + 30); g.fillStyle = '#fff'; g.fillText(sp.name + '  •  ' + sp.type, W / 2, H / 2 + 30);
    g.font = '16px "Trebuchet MS",sans-serif'; g.fillStyle = '#cfe'; g.fillText(th.name, W / 2, H / 2 + 56); g.globalAlpha = 1;
  }
  function drawIris() {
    const tr = G.trans, k = tr.phase === 'close' ? tr.t / 0.4 : 1 - tr.t / 0.5, P = G.P, cam = G.cam.x;
    const cx = P ? P.x + P.w / 2 - cam : W / 2, cy = P ? P.y + P.h / 2 : H / 2, R = Math.max(0, (1 - Math.min(1, Math.max(0, k))) * 1200);
    g.fillStyle = '#0b0618'; g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, R, 0, TAU, true); g.fill('evenodd');
  }

  /* ---------------- loop ---------------- */
  let last = 0, acc = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts; let d = (ts - last) / 1000; last = ts; if (d > 0.1) d = 0.1;
    if (document.hidden) return;
    acc += d; let n = 0; while (acc >= DT && n < 8) { G.update(DT); acc -= DT; n++; } if (n === 8) acc = 0;
    G.render();
  }
  SH.start = function () { requestAnimationFrame(frame); };
  SH.api = { G, T, W, H, ROWS, solid, tileAt, moveX, moveY, ov, part, burst, dust, popText, addScore, hurtPlayer, killEnemy, mkEnt, rnd, clamp, startTrans, setSize, collect, SOL, mkRT, sample, DT };
  SH.fit = function () { const s = Math.min(innerWidth / W, innerHeight / H); const stage = document.getElementById('stage'); stage.style.width = Math.floor(W * s) + 'px'; stage.style.height = Math.floor(H * s) + 'px'; };
  addEventListener('resize', SH.fit);
})();
