/* Super Hop – original characters: hero "Hop" (a bunny adventurer), enemies, bosses. */
(function () {
  const A = SHArt, TAU = Math.PI * 2, lin = A.lin, rad = A.rad, ell = A.ell, rr = A.rr;
  const SK = [
    ['#a55ad8', '#d6a8f4', '#5c2a8a', '#ffd24a'], ['#5ac85a', '#a8f09a', '#2a7a3a', '#ff8a4a'], ['#e8a84a', '#ffd890', '#9a6a1e', '#4ac8e8'],
    ['#e8f4ff', '#ffffff', '#8ab0d8', '#ff8a2a'], ['#6a6ad8', '#a8a8f8', '#34348a', '#60f0e0'], ['#e0502a', '#ff9a60', '#7a1a10', '#ffe060'],
    ['#f0b0d8', '#ffe0f0', '#b86a9a', '#58b8ff'], ['#6a4a98', '#a888d8', '#2a1a48', '#ff4a8a']
  ];
  const OUT = 'rgba(30,10,40,.85)';
  function eye(g, x, y, r, look, angry, X) {
    if (X) { g.strokeStyle = '#2a1a30'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); return; }
    g.fillStyle = '#fff'; ell(g, x, y, r, r * 1.15); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = '#2a1a30'; ell(g, x + look * r * 0.35, y + r * 0.1, r * 0.55, r * 0.75); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + look * r * 0.35 - r * 0.15, y - r * 0.2, r * 0.2, 0, TAU); g.fill();
    if (angry) { g.strokeStyle = '#2a1a30'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - r * 1.2 * -angry, y - r * 1.5 - 1 * 0); g.lineTo(x + r * 1.1 * -angry, y - r * 0.7); g.stroke(); }
  }

  /* ============ HERO ============ */
  const SPR = { ok: false, img: new Image() };
  SPR.img.onload = () => { SPR.ok = true; }; SPR.img.src = 'assets/hero.png';
  function hero(g, p, t) {
    const big = p.big, S = big ? 1 : 0.56, fire = p.fire;
    const cx = p.x + p.w / 2, by = p.y + p.h, f = p.face;
    const moving = Math.abs(p.vx) > 20, run = Math.abs(p.vx) > 300;
    const an = p.anim, ph = p.animT * (run ? 20 : 12);
    const fur = '#fff3df', furS = '#e8cfa8', vest = fire ? '#ff6a2a' : '#17b8a6', vestD = fire ? '#c8401a' : '#0e8478', scarf = fire ? '#ffe040' : '#ff8a2a';
    g.save(); g.translate(cx, by);
    if (p.hurtT > 0 && !p.dead && ((p.hurtT * 14) | 0) % 2 === 0) g.globalAlpha = 0.35;
    if (p.starT > 0) { g.shadowColor = 'hsl(' + ((t * 500) % 360) + ',100%,60%)'; g.shadowBlur = 18; }
    g.scale(f * S, S);
    let sx = 1, sy = 1, rot = 0, bob = 0;
    if (an === 'idle') { sy = 1 + Math.sin(t * 3) * 0.018; sx = 2 - sy; }
    if (an === 'walk' || an === 'run') { bob = -Math.abs(Math.sin(ph)) * 3; rot = an === 'run' ? 0.14 : 0.04; }
    if (an === 'land') { sy = 0.84; sx = 1.14; }
    if (an === 'slide') { rot = -0.55; bob = 6; }
    if (an === 'attack') rot = (p.spinT > 0 ? (1 - p.spinT / 0.35) * TAU * f : 0);
    if (an === 'hurt') rot = -0.3;
    if (an === 'dead') rot = t * 6;
    if (an === 'celebrate') { bob = -Math.abs(Math.sin(t * 9)) * 10; }
    if (p.ducking) { sy = 0.72; sx = 1.1; }
    g.translate(0, bob); g.rotate(rot); g.scale(sx, sy);
    if (an === 'attack' || an === 'dead') g.translate(0, -40);
    const oy = (an === 'attack' || an === 'dead') ? 40 : 0;
    if (oy) g.translate(0, oy);
    if (SPR.ok) {
      const hh = p.h / S * 1.08, ww = hh * SPR.img.width / SPR.img.height;
      if (p.fire) { g.shadowColor = '#ff8a2a'; g.shadowBlur = 14; }
      if (p.speedT > 0 && moving) { g.globalAlpha *= 0.35; g.drawImage(SPR.img, -ww / 2 - 22, -hh + 3, ww, hh); g.globalAlpha /= 0.35; }
      g.imageSmoothingEnabled = false; g.drawImage(SPR.img, -ww / 2, -hh + 3, ww, hh);
    } else {
    // speed afterimage handled by engine; trail marks
    if (p.speedT > 0 && moving) { g.strokeStyle = 'rgba(255,230,60,.7)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-26 - i * 6, -20 - i * 14); g.lineTo(-44 - i * 10, -20 - i * 14); g.stroke(); } }
    // legs / boots
    const sw = (an === 'walk' || an === 'run') ? Math.sin(ph) * (run ? 12 : 8) : 0;
    const airUp = an === 'jump', airDn = an === 'fall' || an === 'dead';
    const boot = (x, dy, rotB) => {
      g.save(); g.translate(x, -7 + dy); g.rotate(rotB || 0);
      g.fillStyle = p.jumpT > 0 ? '#3a9aff' : '#e0453a'; rr(g, -9, -4, 20, 13, 6); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = '#fff6e0'; g.fillRect(-9, 4, 20, 5); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(-9, 4, 20, 5);
      if (p.jumpT > 0) { g.strokeStyle = '#d8e8ff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(i % 2 ? -4 : 6, 9 + i * 1.5); g.stroke(); }
      g.restore();
    };
    if (airUp) { boot(-8, -4, -0.3); boot(11, 0, 0.3); } else if (airDn) { boot(-9, -2, 0.1); boot(10, -4, -0.1); } else if (an === 'slide') { boot(-4, 0, 0); boot(14, 0, 0); } else if (an === 'climb') { boot(-8, Math.sin(ph) * 4, 0); boot(10, -Math.sin(ph) * 4, 0); } else { boot(-8 + sw, -Math.max(0, -sw) * 0.5, 0); boot(10 - sw, -Math.max(0, sw) * 0.5, 0); }
    // tail
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-16, -22, 6 + Math.sin(t * 6) * 0.6, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke();
    // body (vest)
    g.fillStyle = lin(g, -16, -48, 16, -12, [[0, vest], [1, vestD]]); rr(g, -17, -46, 34, 36, 13); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    g.fillStyle = fur; ell(g, 5, -28, 8, 13); g.fill();
    g.fillStyle = '#c8a040'; g.fillRect(-17, -22, 34, 5); g.fillStyle = '#ffe070'; rr(g, -4, -23, 9, 7, 2); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
    // scarf + tail wave
    const wv = Math.sin(t * 8) * 3 + (moving ? 4 : 0), lag = Math.max(-1, Math.min(1, p.vx / 400)) * 10, up = Math.max(-12, Math.min(12, p.vy / 80));
    g.fillStyle = scarf; g.beginPath(); g.moveTo(-8, -50); g.quadraticCurveTo(-22 - lag, -44 + wv - up, -40 - lag * 2, -36 + wv * 1.4 - up * 1.5); g.lineTo(-36 - lag * 2, -28 + wv - up); g.quadraticCurveTo(-18 - lag, -38, -4, -42); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = scarf; rr(g, -16, -52, 34, 9, 4); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-12, -50, 26, 2);
    // arms
    const arm = (x, a) => { g.save(); g.translate(x, -38); g.rotate(a); g.fillStyle = vest; rr(g, -4, 0, 8, 17, 4); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); g.fillStyle = fur; g.beginPath(); g.arc(0, 18, 5.5, 0, TAU); g.fill(); g.stroke(); g.restore(); };
    let a1 = -sw * 0.05, a2 = sw * 0.05;
    if (airUp || an === 'celebrate') { a1 = 2.5; a2 = 2.9; } else if (airDn) { a1 = 2.2; a2 = 2.6; } else if (an === 'climb') { a1 = Math.sin(ph) * 1.2 + 2.4; a2 = -Math.sin(ph) * 1.2 + 2.4; } else if (an === 'attack') { a1 = -1.6; a2 = -1.4; } else if (an === 'hurt') { a1 = 2.8; a2 = 2.4; }
    if (p.shooting > 0) { a1 = -1.6; }
    arm(-12, a1); arm(14, a2);
    // head
    const hy = -60;
    // ears (behind head)
    const bk = Math.max(-0.2, Math.min(1.4, (moving ? Math.abs(p.vx) / 330 * 0.8 : 0) + (p.vy < -50 ? 0.5 : p.vy > 150 ? -0.35 : 0) + Math.sin(t * 2.3) * 0.05));
    const ear = (x, bs, near) => {
      g.save(); g.translate(x, hy - 12); g.rotate(bs); const ln = 34;
      g.fillStyle = near ? fur : furS; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-9, -ln * 0.8, 0, -ln); g.quadraticCurveTo(10, -ln * 0.8, 7, 0); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#ffa8c0'; g.beginPath(); g.moveTo(-3.5, -2); g.quadraticCurveTo(-5, -ln * 0.7, 0, -ln * 0.86); g.quadraticCurveTo(5, -ln * 0.7, 3.5, -2); g.fill();
      if (fire) { const fl = Math.sin(t * 16 + x) * 2; g.fillStyle = '#ff7a20'; g.beginPath(); g.moveTo(-5, -ln + 2); g.quadraticCurveTo(-6, -ln - 10, fl, -ln - 18); g.quadraticCurveTo(6, -ln - 10, 5, -ln + 2); g.fill(); g.fillStyle = '#ffe060'; g.beginPath(); g.moveTo(-2.5, -ln + 2); g.quadraticCurveTo(-3, -ln - 6, fl * 0.5, -ln - 11); g.quadraticCurveTo(3, -ln - 6, 2.5, -ln + 2); g.fill(); }
      g.restore();
    };
    ear(-8, 0.1 + bk * 0.9 + 0.05 * Math.sin(t * 3), false); ear(5, -0.05 + bk * 0.85, true);
    g.fillStyle = lin(g, 0, hy - 18, 0, hy + 18, [[0, '#ffffff'], [1, fur]]); ell(g, 0, hy, 21, 18); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    // goggles on forehead
    g.fillStyle = '#6a4a2a'; g.fillRect(-21, hy - 14, 42, 5); g.fillStyle = '#e8b830'; g.beginPath(); g.arc(-3, hy - 14, 8, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(120,230,255,.95)'; g.beginPath(); g.arc(-3, hy - 14, 5.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(-5, hy - 16, 1.8, 0, TAU); g.fill();
    // face
    const blink = (t % 3.4) < 0.12, happy = an === 'celebrate', X = an === 'dead' || an === 'hurt';
    const ey = hy + 1;
    if (X) { eye(g, 4, ey, 5, 0, 0, true); eye(g, 14, ey, 4, 0, 0, true); }
    else if (happy) { g.strokeStyle = '#2a1a30'; g.lineWidth = 2.6; for (const x of [4, 14]) { g.beginPath(); g.arc(x, ey + 2, 4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
    else if (blink) { g.strokeStyle = '#2a1a30'; g.lineWidth = 2.2; for (const x of [4, 14]) { g.beginPath(); g.moveTo(x - 4, ey + 1); g.lineTo(x + 4, ey + 1); g.stroke(); } }
    else { eye(g, 3, ey, 6, 0.9, 0); eye(g, 15, ey, 5, 0.9, 0); }
    g.fillStyle = 'rgba(255,120,150,.55)'; ell(g, -2, ey + 9, 5, 3); g.fill(); ell(g, 18, ey + 8, 3.6, 2.4); g.fill();
    g.fillStyle = '#ff7a9a'; ell(g, 20, ey + 4, 3.4, 2.6); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.2; g.stroke();
    g.strokeStyle = '#2a1a30'; g.lineWidth = 1.8; g.beginPath();
    if (an === 'hurt' || an === 'dead') { g.arc(11, ey + 14, 3.5, Math.PI * 1.1, Math.PI * 1.9); } else if (an === 'jump' || an === 'celebrate' || an === 'attack') { g.fillStyle = '#7a2038'; ell(g, 11, ey + 12, 4, 4.4); g.fill(); g.stroke(); g.beginPath(); } else { g.arc(11, ey + 8.5, 4, 0.25, Math.PI - 0.25); } g.stroke();
    }
    g.restore();
    // spin attack ring
    if (p.spinT > 0) { g.save(); g.translate(cx, p.y + p.h / 2); const k = 1 - p.spinT / 0.35; g.strokeStyle = 'rgba(255,255,255,' + (0.8 - k * 0.6) + ')'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 34 + k * 22, -1 + k * 8, 1.6 + k * 8); g.stroke(); g.strokeStyle = 'rgba(120,230,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 44 + k * 22, 2 + k * 8, 4.6 + k * 8); g.stroke(); g.restore(); }
    if (p.shield) { g.save(); g.translate(cx, p.y + p.h / 2); g.fillStyle = rad(g, 0, 0, 10, 46, [[0.5, 'rgba(120,230,255,.08)'], [1, 'rgba(120,230,255,.45)']]); g.beginPath(); g.arc(0, 0, Math.max(p.w, p.h) * 0.8 + 6 + Math.sin(t * 5) * 1.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke(); g.restore(); }
  }

  /* ============ ENEMIES ============ */
  function enemy(g, e, t) {
    const c = SK[e.skin | 0], cx = e.x + e.w / 2, by = e.y + e.h, d = e.dir || 1, tt = t + (e.ph || 0);
    g.save(); g.translate(cx, by);
    if (e.state === 'dying') { g.rotate(e.t * 8 * d); g.globalAlpha = Math.max(0, 1 - e.t * 0.8); }
    switch (e.type) {
      case 'blob': {
        const sq = e.state === 'squash' ? 0.3 : 1; g.scale(1, sq); const wob = Math.sin(tt * 9) * 0.06;
        g.fillStyle = lin(g, 0, -40, 0, 0, [[0, c[1]], [0.5, c[0]], [1, c[2]]]); g.beginPath(); g.moveTo(-20, 0); g.bezierCurveTo(-26, -30, -14, -42 * (1 + wob), 0, -42 * (1 + wob)); g.bezierCurveTo(14, -42 * (1 + wob), 26, -30, 20, 0); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, -8, -30, 6, 3.4, -0.5); g.fill();
        if (e.skin === 3) { g.fillStyle = '#334'; rr(g, -13, -50, 26, 12, 3); g.fill(); g.fillRect(-18, -40, 36, 4); }
        if (e.skin === 5) { g.fillStyle = c[3]; for (const x of [-12, 12]) { g.beginPath(); g.moveTo(x - 4, -34); g.lineTo(x, -48); g.lineTo(x + 4, -34); g.fill(); } }
        if (e.skin === 1) { g.fillStyle = '#2a9a3a'; g.beginPath(); g.ellipse(0, -44, 14, 5, 0, 0, TAU); g.fill(); }
        if (e.skin === 2) { g.fillStyle = c[3]; for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(x - 3, -38); g.lineTo(x, -48); g.lineTo(x + 3, -38); g.fill(); } }
        eye(g, -7, -24, 6, d, 1); eye(g, 8, -24, 6, d, -1);
        g.fillStyle = c[2]; const st = Math.sin(tt * 10) * 3; ell(g, -10 + st, -1, 8, 4); g.fill(); ell(g, 10 - st, -1, 8, 4); g.fill(); break;
      }
      case 'bat': {
        g.translate(0, -e.h / 2); const fl = Math.sin(tt * 14);
        g.fillStyle = c[2]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -2); g.quadraticCurveTo(s * 26, -22 * fl - 8, s * 40, -2 + fl * 6); g.quadraticCurveTo(s * 30, 4, s * 26, 2); g.quadraticCurveTo(s * 18, 8, s * 8, 6); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.8; g.stroke(); }
        g.fillStyle = lin(g, 0, -14, 0, 14, [[0, c[1]], [1, c[0]]]); ell(g, 0, 0, 13, 13); g.fill(); g.stroke();
        g.fillStyle = c[0]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6, -10); g.lineTo(s * 9, -20); g.lineTo(s * 12, -8); g.fill(); }
        eye(g, -5, -2, 4.4, d, 1); eye(g, 5, -2, 4.4, d, -1); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-3, 6); g.lineTo(-1.5, 11); g.lineTo(0, 6); g.moveTo(0, 6); g.lineTo(1.5, 11); g.lineTo(3, 6); g.fill(); break;
      }
      case 'frog': {
        const air = !e.onGround, sq = e.crouch ? 0.8 : air ? 1.12 : 1; g.scale(d, sq);
        g.fillStyle = c[2]; ell(g, -14, -4, 11, 5); g.fill(); ell(g, 14, -4, 11, 5); g.fill();
        g.fillStyle = lin(g, 0, -34, 0, 0, [[0, c[1]], [1, c[0]]]); ell(g, 0, -17, 20, 16); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
        g.fillStyle = c[1]; ell(g, 0, -10, 12, 8); g.fill();
        eye(g, -9, -30, 6, 0.6, 0); eye(g, 9, -30, 6, 0.6, 0); g.strokeStyle = '#2a1a30'; g.lineWidth = 2; g.beginPath(); g.arc(0, -17, 9, 0.3, Math.PI - 0.3); g.stroke();
        if (e.skin === 3) { g.fillStyle = '#9ad8ff'; for (const x of [-8, 0, 8]) { g.beginPath(); g.moveTo(x - 3, -30); g.lineTo(x, -40); g.lineTo(x + 3, -30); g.fill(); } } break;
      }
      case 'beetle': {
        g.scale(d, 1);
        if (e.state === 'shell' || e.state === 'slide') {
          const sp = e.state === 'slide' ? t * 18 : 0; g.translate(0, -17); g.rotate(sp);
          g.fillStyle = lin(g, 0, -18, 0, 18, [[0, c[1]], [1, c[2]]]); g.beginPath(); g.arc(0, 0, 19, Math.PI, 0); g.fill(); g.fillStyle = '#e8e0c8'; g.beginPath(); g.arc(0, 0, 19, 0, Math.PI); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.stroke(); g.fillStyle = c[3]; for (const p of [[-8, -8], [8, -8], [0, -13]]) { g.beginPath(); g.arc(p[0], p[1], 3.2, 0, TAU); g.fill(); }
          if (e.state === 'shell' && e.t > 4) { g.fillStyle = '#2a1a30'; g.fillRect(-4, 8, 3, 6); g.fillRect(2, 8, 3, 6); } break;
        }
        const lg = Math.sin(tt * 10) * 3; g.strokeStyle = '#2a1a30'; g.lineWidth = 3; for (const x of [-12, 0, 12]) { g.beginPath(); g.moveTo(x, -8); g.lineTo(x + lg * (x > 0 ? 1 : -1), 0); g.stroke(); }
        g.fillStyle = '#f4d8a8'; ell(g, 16, -14, 9, 9); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); eye(g, 18, -17, 4.4, 1, 1);
        g.fillStyle = lin(g, 0, -34, 0, -6, [[0, c[1]], [0.6, c[0]], [1, c[2]]]); g.beginPath(); g.arc(-2, -10, 22, Math.PI, 0); g.lineTo(20, -10); g.lineTo(-24, -10); g.fill(); g.stroke();
        g.fillStyle = c[3]; for (const p of [[-12, -18], [0, -26], [8, -16]]) { g.beginPath(); g.arc(p[0], p[1], 3.4, 0, TAU); g.fill(); }
        g.fillStyle = '#666'; rr(g, -26, -13, 50, 5, 2); g.fill(); break;
      }
      case 'spiky': {
        g.translate(0, -20); g.rotate(tt * 2 * d); g.fillStyle = c[2];
        for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.beginPath(); g.moveTo(Math.cos(a - 0.2) * 14, Math.sin(a - 0.2) * 14); g.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); g.lineTo(Math.cos(a + 0.2) * 14, Math.sin(a + 0.2) * 14); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke(); }
        g.rotate(-tt * 2 * d); g.fillStyle = lin(g, 0, -16, 0, 16, [[0, c[1]], [1, c[0]]]); g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); g.stroke(); eye(g, -6, -2, 4.6, d, 1); eye(g, 6, -2, 4.6, d, -1); break;
      }
      case 'spider': {
        g.translate(0, -e.h / 2); g.strokeStyle = 'rgba(230,230,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -(e.y - e.y0) - e.h / 2); g.lineTo(0, -6); g.stroke();
        g.strokeStyle = '#1a1226'; g.lineWidth = 3; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const w = Math.sin(tt * 8 + i) * 3; g.beginPath(); g.moveTo(s * 6, i * 3 - 4); g.quadraticCurveTo(s * 20, -10 + i * 6 + w, s * 24, 8 + i * 4); g.stroke(); }
        g.fillStyle = lin(g, 0, -14, 0, 14, [[0, c[0]], [1, c[2]]]); ell(g, 0, 2, 14, 14); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.fillStyle = c[3]; ell(g, 0, 8, 5, 4); g.fill();
        g.fillStyle = '#ff4040'; for (const x of [-5, 0, 5]) { g.beginPath(); g.arc(x, -4, 2.4, 0, TAU); g.fill(); } break;
      }
      case 'fish': {
        g.translate(0, -e.h / 2); g.rotate(Math.atan2(e.vy, 200) * 0.7 * (e.vy > 0 ? 1 : 1));
        if (e.lava) { g.fillStyle = rad(g, 0, 0, 2, 30, [[0, 'rgba(255,200,60,.8)'], [1, 'rgba(255,60,0,0)']]); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.fillStyle = '#ff5a10'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); g.fillStyle = '#ffcf40'; g.beginPath(); g.arc(0, 2, 10, 0, TAU); g.fill(); g.fillStyle = '#ff7a20'; g.beginPath(); g.moveTo(-8, -10); g.quadraticCurveTo(-4, -26 - Math.sin(t * 20) * 4, 2, -12); g.fill(); eye(g, -4, -2, 3.6, 0, 1); eye(g, 5, -2, 3.6, 0, -1); break; }
        const tail = Math.sin(t * 20) * 4; g.fillStyle = '#ff6a4a'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-24, -9 + tail); g.lineTo(-24, 9 + tail); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.8; g.stroke();
        g.fillStyle = lin(g, 0, -12, 0, 12, [[0, '#ff9a7a'], [1, '#e8402a']]); ell(g, 0, 0, 16, 11); g.fill(); g.stroke(); g.fillStyle = '#ffe0d0'; ell(g, 2, 5, 11, 4); g.fill(); eye(g, 7, -3, 3.8, 1, 0);
        g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(11 + i * 2, 3); g.lineTo(12 + i * 2, 7); g.lineTo(14 + i * 2, 3); g.fill(); } break;
      }
      case 'plant': {
        const open = e.open || 0; g.scale(1, 1);
        g.strokeStyle = '#2a8a34'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -34); g.stroke();
        g.fillStyle = '#3ab04a'; g.beginPath(); g.ellipse(-12, -14, 10, 4, -0.5, 0, TAU); g.fill();
        g.translate(0, -44); const jaw = 4 + open * 14;
        g.fillStyle = '#d82828'; g.beginPath(); g.arc(0, 0, 21, Math.PI + 0.15 + (0), TAU - 0.15 - 0); g.lineTo(0, -jaw * 0); g.fill();
        g.save(); g.rotate(-open * 0.5); g.fillStyle = lin(g, 0, -22, 0, 4, [[0, '#ff6a5a'], [1, '#c81818']]); g.beginPath(); g.arc(0, -2, 22, Math.PI, 0); g.lineTo(22, -2); g.lineTo(-22, -2); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; for (const p of [[-10, -14], [8, -16], [0, -8]]) { g.beginPath(); g.arc(p[0], p[1], 3.4, 0, TAU); g.fill(); } g.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 8 - 3, -2); g.lineTo(i * 8, 4); g.lineTo(i * 8 + 3, -2); g.fill(); } g.restore();
        g.save(); g.rotate(open * 0.5); g.fillStyle = '#a81010'; g.beginPath(); g.arc(0, 2, 22, 0, Math.PI); g.fill(); g.stroke(); g.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 8 - 3, 2); g.lineTo(i * 8, -4); g.lineTo(i * 8 + 3, 2); g.fill(); } g.restore(); break;
      }
      case 'rock': {
        g.translate(0, -e.h / 2); g.rotate(e.t * 3); const ice = e.skin === 3;
        if (ice) { g.fillStyle = lin(g, 0, -22, 0, 22, [[0, '#e8fbff'], [1, '#5aa8e8']]); g.beginPath(); g.moveTo(0, 24); g.lineTo(-12, -14); g.lineTo(-4, -22); g.lineTo(6, -18); g.lineTo(12, -12); g.closePath(); g.fill(); }
        else { g.fillStyle = lin(g, 0, -20, 0, 20, [[0, e.skin === 5 ? '#7a5a5a' : '#a8a8b8'], [1, e.skin === 5 ? '#3a2424' : '#5a5a6e']]); g.beginPath(); g.moveTo(-16, 8); g.lineTo(-12, -14); g.lineTo(2, -20); g.lineTo(16, -8); g.lineTo(12, 14); g.lineTo(-4, 20); g.closePath(); g.fill(); if (e.skin === 5) { g.strokeStyle = '#ff7a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -6); g.lineTo(2, 2); g.lineTo(-2, 12); g.stroke(); } }
        g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); break;
      }
      case 'crusher': {
        g.translate(0, -e.h / 2); const w2 = e.w / 2;
        g.fillStyle = lin(g, 0, -w2, 0, w2, [[0, '#8a88a8'], [1, '#42405c']]); rr(g, -w2, -w2, e.w, e.w, 10); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#c8c6e0'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-w2 + 6 + i * 18, w2 - 2); g.lineTo(-w2 + 15 + i * 18, w2 + 14); g.lineTo(-w2 + 24 + i * 18, w2 - 2); g.fill(); }
        const ang = e.state === 'fall' ? 1 : 0; g.fillStyle = ang ? '#ff4040' : '#ffe060'; ell(g, -18, -8, 8, 8 - ang * 3); g.fill(); ell(g, 18, -8, 8, 8 - ang * 3); g.fill(); g.strokeStyle = '#1a1226'; g.lineWidth = 4; g.beginPath(); g.moveTo(-28, -22); g.lineTo(-8, -14); g.moveTo(28, -22); g.lineTo(8, -14); g.stroke(); g.beginPath(); g.moveTo(-14, 20); g.lineTo(-6, 14); g.lineTo(2, 20); g.lineTo(10, 14); g.lineTo(18, 20); g.stroke(); break;
      }
    }
    g.restore();
  }
  function firebar(g, e, t) {
    const cx = e.x, cy = e.y;
    g.fillStyle = 'rgba(255,120,0,.18)'; g.beginPath(); g.arc(cx, cy, e.len + 16, 0, TAU); g.fill();
    for (let i = 1; i <= e.n; i++) { const a = e.ang, r = i * 36, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; g.fillStyle = rad(g, x, y, 1, 18, [[0, 'rgba(255,255,200,1)'], [0.35, 'rgba(255,170,40,1)'], [1, 'rgba(255,60,0,0)']]); g.beginPath(); g.arc(x, y, 18, 0, TAU); g.fill(); }
  }

  /* ============ BOSSES (origin bottom-center) ============ */
  function boss(g, b, t) {
    const cx = b.x + b.w / 2, by = b.y + b.h, d = b.dir || 1, k = b.kind;
    g.save(); g.translate(cx, by);
    if (b.dying) { g.translate((Math.random() - 0.5) * 6, 0); g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 40); }
    if (b.hurtT > 0 && ((b.hurtT * 20) | 0) % 2 === 0) g.filter = 'brightness(2.4) saturate(.4)';
    g.scale(d, 1); const tt = t + 1, an = b.pose || b.state;
    const sqy = b.squash || 1; g.scale(1 / sqy, sqy);
    if (k === 'gumblob') {
      const bw = 66, bh = 100; g.fillStyle = lin(g, 0, -bh, 0, 0, [[0, '#d6a8f4'], [0.5, '#a55ad8'], [1, '#5c2a8a']]); g.beginPath(); g.moveTo(-bw, 0); g.bezierCurveTo(-bw - 12, -bh * 0.7, -bw * 0.6, -bh - 4 + Math.sin(tt * 4) * 3, 0, -bh); g.bezierCurveTo(bw * 0.6, -bh - 4 + Math.sin(tt * 4) * 3, bw + 12, -bh * 0.7, bw, 0); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.3)'; ell(g, -28, -72, 16, 8, -0.5); g.fill();
      g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(-34, -bh + 4); g.lineTo(-38, -bh - 28); g.lineTo(-18, -bh - 10); g.lineTo(0, -bh - 34); g.lineTo(18, -bh - 10); g.lineTo(38, -bh - 28); g.lineTo(34, -bh + 4); g.closePath(); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ff3a5a'; g.beginPath(); g.arc(0, -bh - 12, 5, 0, TAU); g.fill();
      eye(g, -18, -58, 12, 1, 1); eye(g, 20, -58, 12, 1, -1); g.strokeStyle = '#2a1a30'; g.lineWidth = 4; g.beginPath(); g.arc(2, -30, 16, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 6 - 3, -26); g.lineTo(i * 6, -20); g.lineTo(i * 6 + 3, -26); g.fill(); }
      g.fillStyle = '#5c2a8a'; ell(g, -40, -2, 22, 9); g.fill(); ell(g, 40, -2, 22, 9); g.fill();
    } else if (k === 'barkus') {
      g.fillStyle = lin(g, -50, 0, 50, 0, [[0, '#4a2c14'], [0.45, '#8a5a2c'], [1, '#3a2010']]); g.beginPath(); g.moveTo(-60, 0); g.bezierCurveTo(-40, -30, -46, -80, -40, -126); g.lineTo(40, -126); g.bezierCurveTo(46, -80, 40, -30, 60, 0); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2.5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 12, -10); g.quadraticCurveTo(i * 12 + 6, -60, i * 10, -120); g.stroke(); }
      const sw = Math.sin(tt * 3) * 0.15; for (const s of [-1, 1]) { g.save(); g.translate(s * 42, -90); g.rotate(s * (0.8 + sw) + (an === 'slam' ? -s * 1.2 : 0)); g.fillStyle = '#6a4220'; rr(g, -9, 0, 18, 70, 8); g.fill(); g.stroke(); g.fillStyle = '#2f9a44'; g.beginPath(); g.arc(0, 74, 14, 0, TAU); g.arc(8, 64, 11, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = '#1f7a3a'; for (const p of [[0, -150, 56], [-46, -132, 38], [46, -132, 38], [0, -178, 34]]) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); } g.fillStyle = 'rgba(160,255,140,.3)'; g.beginPath(); g.arc(-16, -170, 20, 0, TAU); g.fill();
      g.fillStyle = '#1a0e08'; ell(g, -18, -90, 11, 14); g.fill(); ell(g, 20, -90, 11, 14); g.fill(); g.fillStyle = '#ffe040'; g.shadowColor = '#ffe040'; g.shadowBlur = 14; ell(g, -18, -90, 5, 8); g.fill(); ell(g, 20, -90, 5, 8); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#1a0e08'; g.beginPath(); g.moveTo(-16, -56); g.quadraticCurveTo(2, -40, 20, -56); g.quadraticCurveTo(2, -66, -16, -56); g.fill();
    } else if (k === 'scarab') {
      const fl = Math.sin(tt * 16) * (an === 'dash' ? 0.2 : 0.08); g.strokeStyle = '#1a1226'; g.lineWidth = 6; for (const x of [-40, -10, 24]) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x - 10 + Math.sin(tt * 12 + x) * 5, 0); g.stroke(); }
      g.fillStyle = lin(g, 0, -90, 0, -20, [[0, '#4ac8e8'], [0.5, '#1c6aa8'], [1, '#12386a']]); g.beginPath(); g.ellipse(-8, -52, 62, 40, 0, Math.PI, 0); g.lineTo(54, -30); g.lineTo(-70, -30); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.strokeStyle = '#ffd24a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-8, -92); g.lineTo(-8, -30); g.stroke(); g.beginPath(); g.arc(-8, -64, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-22, -48); g.lineTo(6, -48); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.3)'; ell(g, -34, -76, 14, 6, -0.5); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(40, -92); g.lineTo(78, -78); g.lineTo(82, -32); g.lineTo(46, -34); g.closePath(); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#3a8ad8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(50 + i * 10, -84 + i * 4); g.lineTo(54 + i * 10, -38); g.stroke(); }
      eye(g, 62, -64, 8, 1, 1); g.strokeStyle = '#1a1226'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, -34); g.quadraticCurveTo(96, -34, 98, -50); g.moveTo(80, -28); g.quadraticCurveTo(100, -22, 104, -40); g.stroke(); g.fillStyle = 'rgba(180,240,255,.5)'; g.save(); g.translate(-26, -76); g.rotate(-1 - fl * 6); ell(g, -26, 0, 36, 12); g.fill(); g.restore();
    } else if (k === 'yeti') {
      g.fillStyle = lin(g, 0, -140, 0, 0, [[0, '#ffffff'], [0.6, '#d8ecff'], [1, '#8ab0d8']]); g.beginPath(); g.moveTo(-60, 0); g.bezierCurveTo(-84, -60, -64, -130, -22, -136); g.lineTo(22, -136); g.bezierCurveTo(64, -130, 84, -60, 60, 0); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(120,160,210,.6)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-40 + i * 16, -30 - (i % 2) * 20); g.quadraticCurveTo(-36 + i * 16, -50, -44 + i * 16, -70); g.stroke(); }
      const pa = an === 'slam' ? -1.4 : Math.sin(tt * 3) * 0.2; for (const s of [-1, 1]) { g.save(); g.translate(s * 66, -92); g.rotate(s * (0.5 + pa)); g.fillStyle = '#e8f4ff'; rr(g, -16, 0, 32, 74, 16); g.fill(); g.stroke(); g.fillStyle = '#8ad0ff'; g.beginPath(); g.arc(0, 78, 18, 0, TAU); g.fill(); g.stroke(); g.restore(); }
      g.fillStyle = '#9ad8ff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 14 - 6, -134); g.lineTo(i * 14, -158 - (2 - Math.abs(i)) * 6); g.lineTo(i * 14 + 6, -134); g.fill(); g.strokeStyle = '#2a68a8'; g.lineWidth = 2; g.stroke(); }
      g.fillStyle = '#6a8ab8'; ell(g, 0, -96, 28, 22); g.fill(); eye(g, -12, -102, 8, 1, 1); eye(g, 14, -102, 8, 1, -1); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-14, -84); g.lineTo(-10, -66); g.lineTo(-4, -84); g.moveTo(14, -84); g.lineTo(10, -66); g.lineTo(4, -84); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    } else if (k === 'gemhorn') {
      g.fillStyle = lin(g, 0, -100, 0, 0, [[0, '#8a88a8'], [1, '#42405c']]); ell(g, 0, -48, 64, 48); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      for (let i = 0; i < 5; i++) { const x = -40 + i * 20, c = ['#c070ff', '#40e0e0', '#ff70c0', '#c070ff', '#40e0e0'][i]; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.beginPath(); g.moveTo(x - 9, -76 + Math.abs(i - 2) * 6); g.lineTo(x, -122 + Math.abs(i - 2) * 12); g.lineTo(x + 9, -76 + Math.abs(i - 2) * 6); g.fill(); } g.shadowBlur = 0;
      g.fillStyle = '#a8a6c8'; g.beginPath(); g.moveTo(56, -46); g.lineTo(106, -38); g.lineTo(56, -26); g.closePath(); g.fill(); g.strokeStyle = OUT; g.stroke(); g.strokeStyle = '#6a6888'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(66 + i * 12, -44 + i); g.lineTo(76 + i * 12, -28); g.stroke(); }
      eye(g, 36, -60, 8, 1, 1); g.fillStyle = '#6a6888'; for (const x of [-44, -14, 20]) { const w = Math.sin(tt * 10 + x) * 4; ell(g, x + w, -2, 18, 8); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#d8d6f0'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + w + 14 + i * 4, -2 + i * 3); g.lineTo(x + w + 24, i * 4); g.stroke(); } }
    } else if (k === 'drake') {
      const wf = Math.sin(tt * 5) * 0.15; g.fillStyle = '#7a1a10'; g.beginPath(); g.moveTo(-10, -96); g.quadraticCurveTo(-70, -170 - wf * 80, -96, -90); g.quadraticCurveTo(-60, -100, -30, -70); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke();
      g.fillStyle = lin(g, 0, -130, 0, 0, [[0, '#ff9a60'], [0.5, '#e0502a'], [1, '#7a1a10']]); g.beginPath(); g.moveTo(-70, -20); g.quadraticCurveTo(-110, -30, -112, -6); g.quadraticCurveTo(-60, 0, -40, 0); g.lineTo(46, 0); g.quadraticCurveTo(70, -20, 56, -80); g.quadraticCurveTo(52, -112, 40, -120); g.lineTo(-30, -96); g.quadraticCurveTo(-76, -76, -70, -20); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ffe0a0'; ell(g, 0, -34, 36, 28); g.fill(); g.strokeStyle = '#c87a30'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-30, -48 + i * 12); g.lineTo(30, -48 + i * 12); g.stroke(); }
      g.strokeStyle = '#ffb030'; g.lineWidth = 3; g.beginPath(); g.moveTo(-50, -52); g.lineTo(-30, -66); g.lineTo(-36, -32); g.moveTo(10, -92); g.lineTo(34, -96); g.stroke();
      g.fillStyle = '#e0502a'; g.beginPath(); g.moveTo(34, -120); g.lineTo(98, -116); g.quadraticCurveTo(112, -108, 96, -94); g.lineTo(46, -90); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ffd24a'; for (const x of [40, 54]) { g.beginPath(); g.moveTo(x, -124); g.lineTo(x - 6, -150); g.lineTo(x + 10, -126); g.fill(); g.stroke(); } eye(g, 52, -108, 7, 1, 1);
      if (an === 'breath') { g.fillStyle = rad(g, 108, -100, 2, 40, [[0, 'rgba(255,240,140,1)'], [1, 'rgba(255,80,0,0)']]); g.beginPath(); g.arc(112, -100, 40 + Math.sin(tt * 30) * 6, 0, TAU); g.fill(); }
      g.strokeStyle = '#e0502a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(-70, -20); g.quadraticCurveTo(-112, -30 + Math.sin(tt * 4) * 10, -140, -6); g.stroke(); g.lineCap = 'butt';
    } else if (k === 'roc') {
      const fl = Math.sin(tt * (an === 'dive' ? 6 : 9)); g.translate(0, -b.h / 2);
      for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(-0.1 * fl); g.fillStyle = lin(g, 0, -20, 90, 40, [[0, '#2a3a78'], [1, '#12183a']]); g.beginPath(); g.moveTo(10, -8); g.quadraticCurveTo(60, -80 - fl * 40, 120, -30 - fl * 50); g.lineTo(100, -10 - fl * 30); g.lineTo(104, 4 - fl * 26); g.lineTo(78, 6 - fl * 14); g.lineTo(70, 22); g.quadraticCurveTo(30, 28, 10, 26); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3.5; g.stroke(); g.strokeStyle = '#ffe040'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, -14); g.lineTo(52, -4); g.lineTo(46, -4); g.lineTo(62, 14); g.stroke(); g.restore(); }
      g.fillStyle = lin(g, 0, -34, 0, 34, [[0, '#3a4a9a'], [1, '#1a2050']]); ell(g, 0, 0, 36, 38); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke(); g.fillStyle = '#c8d4ff'; ell(g, 6, 12, 22, 18); g.fill();
      g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(26, -14); g.lineTo(62, -2); g.lineTo(26, 8); g.closePath(); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.stroke(); eye(g, 16, -18, 8, 1, 1);
      g.fillStyle = '#ffe040'; g.beginPath(); g.moveTo(-8, -36); g.lineTo(-4, -62); g.lineTo(4, -40); g.lineTo(12, -58); g.lineTo(14, -34); g.fill();
      if (an === 'zap') { g.strokeStyle = '#fff6a0'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); let x = -20 + i * 14, y = 40; g.moveTo(x, y); for (let k2 = 0; k2 < 4; k2++) { x += (Math.random() - 0.5) * 22; y += 14; g.lineTo(x, y); } g.stroke(); } }
    } else { // nocturne
      g.translate(0, Math.sin(tt * 3) * 6); const open = an === 'cast' ? 1 : 0;
      g.fillStyle = lin(g, 0, -140, 0, 0, [[0, '#4a2a78'], [1, '#0e0820']]); g.beginPath(); g.moveTo(-54, 0); for (let i = 0; i <= 6; i++) g.lineTo(-54 + i * 18, (i % 2 ? -6 : 8) + Math.sin(tt * 6 + i) * 4); g.quadraticCurveTo(58, -70, 24, -118); g.quadraticCurveTo(0, -150, -24, -118); g.quadraticCurveTo(-58, -70, -54, 0); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#05030c'; ell(g, 0, -102, 22, 26); g.fill(); g.fillStyle = '#ff4a8a'; g.shadowColor = '#ff4a8a'; g.shadowBlur = 16; ell(g, -9, -104, 5, 7 - open * 2); g.fill(); ell(g, 9, -104, 5, 7 - open * 2); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#b070ff'; for (let i = -2; i <= 2; i++) { const f2 = Math.sin(tt * 10 + i) * 3; g.beginPath(); g.moveTo(i * 9 - 5, -124); g.quadraticCurveTo(i * 9 + f2, -142 - (2 - Math.abs(i)) * 6, i * 9 + 5, -124); g.fill(); }
      for (const s of [-1, 1]) { g.save(); g.translate(s * 46, -66); g.rotate(s * (0.5 + open * 0.8)); g.fillStyle = '#2a1a48'; rr(g, -9, 0, 18, 50, 9); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 54, 7, 0, TAU); g.fill(); g.restore(); }
      for (let i = 0; i < 3; i++) { const a = tt * 2 + i * TAU / 3; g.fillStyle = 'rgba(190,100,255,.85)'; g.beginPath(); g.arc(Math.cos(a) * 80, -70 + Math.sin(a) * 30, 8, 0, TAU); g.fill(); }
    }
    g.restore();
  }

  function healthBar(g, b, W) {
    const x = W / 2 - 220, y = 74, w = 440, h = 20, p = Math.max(0, b.hp / b.maxHp);
    g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, x - 4, y - 4, w + 8, h + 8, 12); g.fill();
    g.fillStyle = lin(g, 0, y, 0, y + h, [[0, '#ff7a7a'], [0.5, '#e02a3a'], [1, '#8a0e1e']]); rr(g, x, y, w * p, h, 8); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; rr(g, x, y, w, h, 8); g.stroke();
    g.font = 'bold 15px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeText(b.title, W / 2, y - 8); g.fillText(b.title, W / 2, y - 8);
  }

  window.SHChars = { hero, enemy, firebar, boss, healthBar, SK };
})();
