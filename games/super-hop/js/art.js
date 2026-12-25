/* Super Hop – procedural cartoon art: tiles, backgrounds, items, decor. All original, drawn in code. */
(function () {
  const T = 48, TAU = Math.PI * 2, W = 1024, H = 576;
  const TH = () => SHLevels.THEMES;
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const mk = (w, h, fn) => { const c = cv(w, h), g = c.getContext('2d'); fn(g, c); return c; };
  const lin = (g, x0, y0, x1, y1, s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach(a => q.addColorStop(a[0], a[1])); return q; };
  const rad = (g, x, y, r0, r1, s) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); s.forEach(a => q.addColorStop(a[0], a[1])); return q; };
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function shade(h, a) { const c = hex(h).map(v => Math.max(0, Math.min(255, Math.round(a >= 0 ? v + (255 - v) * a : v * (1 + a))))); return 'rgb(' + c.join(',') + ')'; }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }

  /* ---------------- tiles ---------------- */
  const tileCache = {};
  function dirt(g, th, R) {
    const p = th.g;
    g.fillStyle = lin(g, 0, 0, 0, T, [[0, p.fill], [1, p.fd]]); g.fillRect(0, 0, T, T);
    for (let i = 0; i < 8; i++) { g.globalAlpha = 0.5; g.fillStyle = p.peb; ell(g, R() * T, R() * T, 2 + R() * 3.5, 1.5 + R() * 2.5, R()); g.fill(); }
    g.globalAlpha = 0.25; g.fillStyle = '#000'; for (let i = 0; i < 4; i++) { ell(g, R() * T, R() * T, 2 + R() * 4, 1 + R() * 2, R()); g.fill(); }
    g.globalAlpha = 1;
    if (th.style === 'lava') { g.strokeStyle = '#ff7a20'; g.lineWidth = 1.5; g.globalAlpha = 0.8; for (let i = 0; i < 2; i++) { g.beginPath(); let x = R() * T, y = R() * T; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 18; y += 5 + R() * 6; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  }
  function tileTop(th, v, ice) {
    const R = mul(77 + v * 13), p = th.g;
    return mk(T, T, g => {
      dirt(g, th, R);
      const st = th.style;
      let h = 13;
      if (st === 'snow') h = 16; if (st === 'sand') h = 11; if (st === 'rock' || st === 'castle' || st === 'lava') h = 11;
      g.fillStyle = lin(g, 0, 0, 0, h + 8, [[0, p.lt], [0.5, p.top], [1, p.dk]]);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(T, 0); g.lineTo(T, h);
      if (st === 'snow') { for (let x = T; x >= 0; x -= 12) g.quadraticCurveTo(x - 6, h + 9 + R() * 5, x - 12, h); }
      else if (st === 'rock' || st === 'castle' || st === 'lava') { g.lineTo(0, h); }
      else { for (let x = T; x > 0; x -= 6) g.lineTo(x - 3, h + 3 + R() * 7), g.lineTo(x - 6, h); }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, T, 2);
      if (st === 'grass' || st === 'moss' || st === 'sky') { g.fillStyle = p.lt; for (let i = 0; i < 6; i++) { const x = R() * T; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 2, 1 + R() * 3); g.lineTo(x + 4, 4); g.fill(); } if (st === 'moss') { g.fillStyle = 'rgba(20,70,30,.5)'; for (let i = 0; i < 4; i++) { ell(g, R() * T, 5 + R() * 6, 3, 1.5); g.fill(); } } }
      if (st === 'sand') { g.strokeStyle = 'rgba(180,120,40,.45)'; g.lineWidth = 1.3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(R() * 20, 3 + i * 3); g.quadraticCurveTo(24, i * 3 + (R() * 3), 30 + R() * 18, 3 + i * 3); g.stroke(); } }
      if (st === 'rock' || st === 'castle') { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, h); g.lineTo(T, h); g.stroke(); g.beginPath(); g.moveTo(v * 12 + 10, 0); g.lineTo(v * 12 + 10, h); g.stroke(); if (st === 'rock') { g.fillStyle = th.g.lt; g.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { ell(g, R() * T, 4 + R() * 4, 2, 1.2); g.fill(); } g.globalAlpha = 1; } }
      if (st === 'lava') { g.strokeStyle = '#ff9a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h + 1); g.lineTo(T, h + 1); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10 + v * 9, 0); g.lineTo(14 + v * 9, h); g.stroke(); }
      if (ice) { g.fillStyle = 'rgba(160,230,255,.55)'; g.fillRect(0, 0, T, 16); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(4, 3, 14, 2); g.fillRect(26, 8, 10, 2); }
      g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, T - 1, T - 1);
    });
  }
  function tileFill(th, v) { const R = mul(300 + v * 17); return mk(T, T, g => { dirt(g, th, R); g.strokeStyle = 'rgba(0,0,0,.12)'; g.strokeRect(0.5, 0.5, T - 1, T - 1); }); }
  function bevel(g, c1, c2) {
    g.fillStyle = lin(g, 0, 0, T, T, [[0, c1], [1, c2]]); g.fillRect(0, 0, T, T);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, T, 3); g.fillRect(0, 0, 3, T);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, T - 3, T, 3); g.fillRect(T - 3, 0, 3, T);
  }
  function tBrick(th) {
    return mk(T, T, g => {
      bevel(g, th.brick[0], th.brick[1]);
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(3, T / 2); g.lineTo(T - 3, T / 2); g.moveTo(T / 2, 3); g.lineTo(T / 2, T / 2); g.moveTo(T / 4, T / 2); g.lineTo(T / 4, T - 3); g.moveTo(T * 0.75, T / 2); g.lineTo(T * 0.75, T - 3); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(5, T / 2 + 2); g.lineTo(T - 5, T / 2 + 2); g.stroke();
    });
  }
  function tHard(th) {
    return mk(T, T, g => {
      bevel(g, th.hard[0], th.hard[1]); g.fillStyle = 'rgba(0,0,0,.25)';
      [[8, 8], [T - 8, 8], [8, T - 8], [T - 8, T - 8]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 2.5, 0, TAU); g.fill(); });
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(10.5, 10.5, T - 21, T - 21);
    });
  }
  function tQ(f) {
    return mk(T, T, g => {
      bevel(g, '#ffd24a', '#e48a12');
      g.strokeStyle = '#8a4a08'; g.lineWidth = 2; g.strokeRect(1, 1, T - 2, T - 2);
      g.fillStyle = '#8a4a08';
      [[7, 7], [T - 7, 7], [7, T - 7], [T - 7, T - 7]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 2.4, 0, TAU); g.fill(); });
      g.font = 'bold 30px "Trebuchet MS",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#7a3a00'; g.fillText('?', T / 2 + 1.5, T / 2 + 3); g.fillStyle = '#fff6c8'; g.fillText('?', T / 2, T / 2 + 1.5);
      g.save(); g.beginPath(); g.rect(2, 2, T - 4, T - 4); g.clip();
      const sx = -20 + f * 22; g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(sx, T); g.lineTo(sx + 10, T); g.lineTo(sx + 36, 0); g.lineTo(sx + 26, 0); g.fill(); g.restore();
    });
  }
  function tUsed() { return mk(T, T, g => { bevel(g, '#b49a78', '#7a6448'); g.strokeStyle = '#4a3a28'; g.lineWidth = 2; g.strokeRect(1, 1, T - 2, T - 2); g.fillStyle = '#5a4630'; [[8, 8], [T - 8, 8], [8, T - 8], [T - 8, T - 8]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 2.4, 0, TAU); g.fill(); }); g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, 12, 12, T - 24, T - 24, 4); g.fill(); }); }
  function tTreasure(f) {
    return mk(T, T, g => {
      bevel(g, '#b070ff', '#5a1ab0'); g.strokeStyle = '#2a0a60'; g.lineWidth = 2; g.strokeRect(1, 1, T - 2, T - 2);
      g.fillStyle = '#ffd24a'; g.strokeStyle = '#8a5a00'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(T / 2, 9); g.lineTo(T - 11, T / 2); g.lineTo(T / 2, T - 9); g.lineTo(11, T / 2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(T / 2, 12); g.lineTo(T / 2 + 5, T / 2 - 2); g.lineTo(T / 2 - 6, T / 2 - 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,' + (0.3 + f * 0.2) + ')'; g.fillRect(4 + f * 10, 4, 4, 4);
    });
  }
  function tSpikes() { return mk(T, T, g => { for (let i = 0; i < 3; i++) { const x = i * 16; g.fillStyle = lin(g, x, 8, x + 16, T, [[0, '#f4f4fa'], [0.5, '#a8acc0'], [1, '#6a6e84']]); g.beginPath(); g.moveTo(x + 1, T); g.lineTo(x + 8, 10); g.lineTo(x + 15, T); g.closePath(); g.fill(); g.strokeStyle = '#3a3e54'; g.lineWidth = 1.5; g.stroke(); } g.fillStyle = '#3a3e54'; g.fillRect(0, T - 6, T, 6); }); }
  function tIsland() { return mk(T, T, g => { const dd = TH()[6]; g.fillStyle = lin(g, 0, 0, 0, T, [[0, dd.g.fill], [1, dd.g.fd]]); g.beginPath(); g.moveTo(0, 0); g.lineTo(T, 0); g.lineTo(T * 0.8, T * 0.7); g.lineTo(T * 0.5, T); g.lineTo(T * 0.2, T * 0.7); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 0, T, 4); }); }
  function tOne(th) { return mk(T, T, g => { const isSky = th.style === 'sky'; if (isSky) { g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, 0, 4, T, 20, 10); g.fill(); g.fillStyle = 'rgba(190,220,255,.8)'; rr(g, 2, 14, T - 4, 9, 6); g.fill(); } else { g.fillStyle = lin(g, 0, 4, 0, 24, [[0, shade(th.brick[0], 0.2)], [1, th.brick[1]]]); rr(g, 0, 4, T, 18, 4); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(3, 6, T - 6, 3); } }); }
  function tiles(wi) {
    if (tileCache[wi]) return tileCache[wi];
    const th = TH()[wi], o = {};
    o[1] = [0, 1, 2].map(v => tileTop(th, v, false)); o[17] = [0, 1, 2].map(v => tileTop(th, v, true));
    o[2] = [0, 1, 2].map(v => tileFill(th, v));
    o[3] = [tHard(th)]; o[4] = [tBrick(th)]; o[5] = [0, 1, 2, 3].map(tQ); o[6] = [tUsed()]; o[13] = [tOne(th)];
    o[14] = [tSpikes()]; o[19] = [0, 1, 2].map(tTreasure); o[21] = [tIsland()]; o[7] = [tUsed()];
    return tileCache[wi] = o;
  }

  /* ---------------- pipes, coins, items, objects ---------------- */
  const PIPE = [['#44c43c', '#1c7a22'], ['#2ab8c8', '#106a7e'], ['#f0903a', '#a24c10'], ['#b070e8', '#5a2a98']];
  function pipe(g, x, y, h, col) {
    const c = PIPE[col % 4], w = 2 * T, hh = h * T;
    g.fillStyle = lin(g, x, 0, x + w, 0, [[0, c[1]], [0.25, c[0]], [0.45, shade(c[0], 0.5)], [0.7, c[0]], [1, c[1]]]); g.fillRect(x + 5, y + 26, w - 10, hh - 26);
    g.fillStyle = lin(g, x, 0, x + w, 0, [[0, c[1]], [0.25, c[0]], [0.45, shade(c[0], 0.55)], [0.7, c[0]], [1, c[1]]]); rr(g, x, y, w, 30, 6); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; rr(g, x + 1, y + 1, w - 2, 28, 6); g.stroke(); g.strokeRect(x + 5.5, y + 30, w - 11, hh - 31);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 5, y + 30, w - 10, 6);
  }
  function coin(g, x, y, t, ph, big) {
    const r = big ? 17 : 11, a = Math.cos(t * 5 + ph), wd = Math.max(0.12, Math.abs(a)) * r;
    if (big) { g.fillStyle = rad(g, x, y, 4, 34, [[0, 'rgba(190,120,255,.55)'], [1, 'rgba(190,120,255,0)']]); g.beginPath(); g.arc(x, y, 34, 0, TAU); g.fill(); }
    g.fillStyle = big ? '#b46aff' : '#ffb800'; ell(g, x, y, wd, r); g.fill();
    g.fillStyle = big ? '#ffd84a' : '#ffe35a'; ell(g, x, y, Math.max(0.1, wd - 2.5), r - 2.5); g.fill();
    if (wd > 5) { g.fillStyle = big ? '#a040e8' : '#f09800'; if (big) { g.save(); g.translate(x, y); g.scale(Math.sign(a) || 1, 1); star(g, 0, 0, wd * 0.62, wd * 0.28, 5); g.fill(); g.restore(); } else { ell(g, x, y, wd * 0.28, r * 0.55); g.fill(); } g.fillStyle = 'rgba(255,255,255,.85)'; ell(g, x - wd * 0.35, y - r * 0.4, wd * 0.2, r * 0.22); g.fill(); }
    g.strokeStyle = big ? '#6a20b0' : '#a86400'; g.lineWidth = 1.5; ell(g, x, y, wd, r); g.stroke();
  }
  function star(g, x, y, R, r, n, rot) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (rot || -Math.PI / 2) + i * Math.PI / n, d = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); }
  const IC = { grow: '#ff4a4a', fire: '#ff9a20', jump: '#3a9aff', speed: '#ffe040', shield: '#40e0ff', life: '#ff6aa8', star: '#ffd84a' };
  function item(g, k, x, y, t, s) {
    s = s || 1; g.save(); g.translate(x, y); g.scale(s, s);
    const c = IC[k]; g.fillStyle = rad(g, 0, 0, 2, 30, [[0, c + 'aa'], [1, c + '00']]); g.beginPath(); g.arc(0, 0, 30 + Math.sin(t * 5) * 2, 0, TAU); g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.55)';
    if (k === 'grow') { g.fillStyle = lin(g, 0, -16, 0, 16, [[0, '#ff7a6a'], [1, '#c81e2a']]); ell(g, 0, 2, 16, 15); g.fill(); g.stroke(); g.fillStyle = '#fff'; [[-7, -2, 4], [7, -4, 3.4], [0, 8, 3.4]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); }); g.fillStyle = '#3ab04a'; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(10, -26, 18, -18); g.quadraticCurveTo(8, -12, 0, -12); g.fill(); g.stroke(); }
    else if (k === 'fire') { g.fillStyle = '#3aa040'; g.fillRect(-2, 2, 4, 14); g.fillStyle = '#ffb030'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + Math.sin(t * 3) * 0.1); ell(g, 0, -11, 5.5, 9); g.fill(); g.stroke(); g.restore(); } g.fillStyle = '#ff4a10'; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); const fl = Math.sin(t * 14) * 2; g.fillStyle = '#ffe060'; g.beginPath(); g.moveTo(-4, 3); g.quadraticCurveTo(-5, -6, 0, -9 + fl); g.quadraticCurveTo(5, -6, 4, 3); g.fill(); }
    else if (k === 'jump') { g.fillStyle = lin(g, 0, -14, 0, 10, [[0, '#7ac0ff'], [1, '#1e6ad8']]); g.beginPath(); g.moveTo(-9, -16); g.lineTo(7, -16); g.lineTo(8, 0); g.quadraticCurveTo(20, 2, 18, 11); g.lineTo(-10, 11); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#d8e8ff'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 4; i++) { g.lineTo(i % 2 ? -8 : 8, 12 + i * 3); } g.stroke(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.fillStyle = '#fff'; g.fillRect(-9, -16, 16, 4); }
    else if (k === 'speed') { g.fillStyle = lin(g, -14, -14, 14, 14, [[0, '#fff6a0'], [1, '#ffb800']]); g.beginPath(); g.moveTo(-14, 14); g.quadraticCurveTo(-14, -14, 14, -16); g.quadraticCurveTo(8, -2, 14, 6); g.quadraticCurveTo(0, 6, -14, 14); g.fill(); g.stroke(); g.strokeStyle = '#d88a00'; g.beginPath(); g.moveTo(-10, 10); g.lineTo(8, -10); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, -4); g.lineTo(-4, 4); g.lineTo(0, 4); g.lineTo(-2, 11); g.lineTo(6, 1); g.lineTo(2, 1); g.closePath(); g.fill(); }
    else if (k === 'shield') { g.fillStyle = rad(g, -4, -6, 2, 18, [[0, 'rgba(255,255,255,.9)'], [0.4, 'rgba(120,230,255,.65)'], [1, 'rgba(30,150,230,.75)']]); g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#1e90ff'; g.beginPath(); g.moveTo(0, -9); g.lineTo(8, -5); g.quadraticCurveTo(8, 6, 0, 10); g.quadraticCurveTo(-8, 6, -8, -5); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    else if (k === 'life') { g.fillStyle = lin(g, 0, -14, 0, 14, [[0, '#ff9ac8'], [1, '#e01c70']]); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-26, -2, -12, -22, 0, -8); g.bezierCurveTo(12, -22, 26, -2, 0, 14); g.fill(); g.stroke(); g.fillStyle = '#ffe36a'; g.fillRect(-2.5, -6, 5, 12); g.fillRect(-6, -2.5, 12, 5); }
    else if (k === 'star') { g.rotate(Math.sin(t * 3) * 0.2); g.fillStyle = lin(g, 0, -18, 0, 18, [[0, '#fff4a0'], [1, '#ffb000']]); star(g, 0, 1, 19, 9, 5); g.fill(); g.stroke(); g.fillStyle = '#5a3000'; ell(g, -5, 0, 2.2, 3.6); g.fill(); ell(g, 5, 0, 2.2, 3.6); g.fill(); g.strokeStyle = '#5a3000'; g.beginPath(); g.arc(0, 4, 4, 0.2, Math.PI - 0.2); g.stroke(); }
    g.restore();
  }
  function flagObj(g, x, y, active, t) { // checkpoint
    g.fillStyle = '#6a6a7a'; g.fillRect(x + 22, y - 90, 5, 90); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x + 24.5, y - 92, 6, 0, TAU); g.fill();
    const py = active ? y - 88 : y - 28, wv = Math.sin(t * 6) * 3;
    g.fillStyle = active ? '#3ae060' : '#c8c8d8'; g.beginPath(); g.moveTo(x + 27, py); g.quadraticCurveTo(x + 44, py + 4 + wv, x + 62, py + 8 + wv); g.quadraticCurveTo(x + 44, py + 16 + wv, x + 27, py + 24); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.stroke();
    if (active) { g.fillStyle = '#fff'; star(g, x + 38, py + 12 + wv / 2, 6, 2.6, 5); g.fill(); }
    g.fillStyle = '#4a4a5a'; rr(g, x + 14, y - 8, 22, 8, 3); g.fill();
  }
  function goal(g, x, y, t, prog, col) { // pole: x=pole x, y=ground, banner slides with prog (0 top ..1 bottom)
    const hgt = 6 * T;
    g.fillStyle = lin(g, x, 0, x + 8, 0, [[0, '#9aa0b4'], [0.5, '#f4f6ff'], [1, '#7a8098']]); g.fillRect(x, y - hgt, 8, hgt);
    g.fillStyle = rad(g, x + 4, y - hgt - 4, 1, 12, [[0, '#fff6a8'], [1, '#e8a800']]); g.beginPath(); g.arc(x + 4, y - hgt - 2, 11, 0, TAU); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 1.5; g.stroke();
    const by = y - hgt + 14 + prog * (hgt - 80), wv = Math.sin(t * 5) * 3;
    g.fillStyle = col; g.beginPath(); g.moveTo(x, by); g.lineTo(x - 56, by + 4 + wv); g.lineTo(x - 44, by + 22); g.lineTo(x - 56, by + 40 - wv); g.lineTo(x, by + 44); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
    g.fillStyle = '#fff'; star(g, x - 26, by + 22, 11, 4.6, 5); g.fill();
    g.fillStyle = '#5a5a6a'; rr(g, x - 8, y - 12, 24, 12, 3); g.fill();
  }
  function spring(g, x, y, c) { // c compress 0..1; x center, y bottom
    const h = 30 - c * 14; g.fillStyle = '#4a4a5a'; rr(g, x - 17, y - 8, 34, 8, 3); g.fill();
    g.strokeStyle = '#c8cce0'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 5; i++) g.lineTo(x + (i % 2 ? 11 : -11), y - 8 - i * (h - 6) / 5); g.stroke(); g.strokeStyle = '#7a7e98'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = lin(g, x - 20, 0, x + 20, 0, [[0, '#ff5a4a'], [0.5, '#ff9a8a'], [1, '#c8281c']]); rr(g, x - 20, y - h - 8, 40, 9, 4); g.fill(); g.strokeStyle = '#6a1008'; g.lineWidth = 1.5; g.stroke();
  }
  function platform(g, x, y, w, kind, wi, t) {
    const sty = TH()[wi].style;
    if (sty === 'sky' || sty === 'snow') { g.fillStyle = sty === 'sky' ? '#fff' : '#d8f0ff'; for (let i = 0; i < w / 24; i++) { g.beginPath(); g.arc(x + 12 + i * 24, y + 9, 13, 0, TAU); g.fill(); } g.fillStyle = 'rgba(120,170,230,.35)'; rr(g, x, y + 12, w, 8, 4); g.fill(); return; }
    g.fillStyle = lin(g, 0, y, 0, y + 22, [[0, sty === 'castle' ? '#9a88c0' : '#d89a58'], [1, sty === 'castle' ? '#3a2e56' : '#7a4a20']]); rr(g, x, y, w, 22, 6); g.fill(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#9aa0b4'; for (const px of [x + 7, x + w - 7]) { g.beginPath(); g.arc(px, y + 11, 3.5, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let i = 1; i < w / 24; i++) { g.beginPath(); g.moveTo(x + i * 24, y + 3); g.lineTo(x + i * 24, y + 19); g.stroke(); }
    if (kind === 'fall') { g.fillStyle = 'rgba(255,200,60,.55)'; g.fillRect(x + w / 2 - 6, y + 4, 12, 4); }
    if (kind === 'circ') { g.fillStyle = 'rgba(255,255,255,.5)'; star(g, x + w / 2, y + 11, 6, 2.6, 5, t); g.fill(); }
  }
  function vine(g, x, y, h, wi, t) { // x center, y top, h px
    const castle = wi === 7;
    if (castle) { g.strokeStyle = '#8a8aa0'; g.lineWidth = 3; for (let yy = y; yy < y + h; yy += 12) { g.beginPath(); ell(g, x + Math.sin(yy * 0.1) * 1, yy + 6, 5, 6.5); g.stroke(); } return; }
    g.strokeStyle = '#2a8a34'; g.lineWidth = 5; g.beginPath(); for (let yy = 0; yy <= h; yy += 8) g.lineTo(x + Math.sin(yy * 0.06 + t) * 3, y + yy); g.stroke();
    g.fillStyle = '#4ac85a'; for (let yy = 16; yy < h; yy += 26) { const s = (yy / 26 | 0) % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, y + yy); g.quadraticCurveTo(x + s * 16, y + yy - 12, x + s * 22, y + yy + 2); g.quadraticCurveTo(x + s * 10, y + yy + 6, x, y + yy); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke(); }
  }
  function door(g, x, y, t, near) { // x center, y bottom
    g.save(); g.globalAlpha = near ? 1 : 0.55 + Math.sin(t * 3) * 0.12;
    g.fillStyle = '#3a2a4a'; g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 22, y - 50); g.arc(x, y - 50, 22, Math.PI, 0); g.lineTo(x + 22, y); g.closePath(); g.fill();
    g.fillStyle = lin(g, x - 18, 0, x + 18, 0, [[0, '#b06a30'], [1, '#6a3a14']]); g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x - 17, y - 50); g.arc(x, y - 50, 17, Math.PI, 0); g.lineTo(x + 17, y); g.closePath(); g.fill();
    g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x + 9, y - 28, 3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,160,' + (0.25 + Math.sin(t * 4) * 0.15) + ')'; star(g, x, y - 52, 8, 3, 4, t); g.fill(); g.restore();
  }

  /* ---------------- scenery ---------------- */
  function decor(g, k, x, y, v, t) {
    switch (k) {
      case 'bush': g.fillStyle = '#2fa83a'; for (const p of [[-14, 0, 14], [0, -6, 17], [14, 0, 13]]) { g.beginPath(); g.arc(x + p[0], y - 8 + p[1], p[2], Math.PI, 0); g.fill(); } g.fillStyle = 'rgba(255,255,255,.25)'; ell(g, x - 4, y - 20, 8, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 28, y - 6, 56, 6); break;
      case 'tree': { const s = 0.8 + v * 0.5; g.fillStyle = '#7a4a22'; g.fillRect(x - 6 * s, y - 50 * s, 12 * s, 50 * s); g.fillStyle = '#3aaa40'; for (const p of [[0, -72, 30], [-20, -54, 22], [20, -54, 22]]) { g.beginPath(); g.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x - 8 * s, y - 80 * s, 10 * s, 0, TAU); g.fill(); break; }
      case 'bigtree': { const s = 1.4 + v * 0.8; g.fillStyle = lin(g, x - 16 * s, 0, x + 16 * s, 0, [[0, '#4a2c14'], [0.5, '#7a4a24'], [1, '#3a2010']]); g.beginPath(); g.moveTo(x - 20 * s, y); g.quadraticCurveTo(x - 10 * s, y - 40 * s, x - 9 * s, y - 100 * s); g.lineTo(x + 9 * s, y - 100 * s); g.quadraticCurveTo(x + 10 * s, y - 40 * s, x + 20 * s, y); g.fill(); g.fillStyle = '#1f7a3a'; for (const p of [[0, -110, 40], [-30, -96, 30], [30, -96, 30], [0, -130, 28]]) { g.beginPath(); g.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, TAU); g.fill(); } g.fillStyle = 'rgba(160,255,140,.25)'; g.beginPath(); g.arc(x - 10 * s, y - 128 * s, 18 * s, 0, TAU); g.fill(); break; }
      case 'flower': for (let i = 0; i < 3; i++) { const fx = x - 14 + i * 14, c = ['#ff6a8a', '#ffe040', '#fff'][(i + (v * 3 | 0)) % 3]; g.strokeStyle = '#2a9a34'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(fx, y); g.lineTo(fx, y - 16 - i % 2 * 5); g.stroke(); g.fillStyle = c; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(fx + Math.cos(p * 1.256) * 5, y - 18 - i % 2 * 5 + Math.sin(p * 1.256) * 5, 3.5, 0, TAU); g.fill(); } g.fillStyle = '#ffb000'; g.beginPath(); g.arc(fx, y - 18 - i % 2 * 5, 3, 0, TAU); g.fill(); } break;
      case 'rock': g.fillStyle = lin(g, 0, y - 24, 0, y, [[0, '#b4b4c0'], [1, '#6e6e80']]); g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 18, y - 24, x - 4, y - 24); g.quadraticCurveTo(x + 18, y - 22, x + 22, y); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke(); break;
      case 'mushroom': { const c = ['#ff6a6a', '#b070ff', '#40d0e0'][(v * 3) | 0]; g.fillStyle = '#f4ecd8'; g.fillRect(x - 5, y - 18, 10, 18); g.fillStyle = c; g.beginPath(); g.arc(x, y - 18, 18, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; for (const p of [[-8, -24], [6, -28], [10, -20]]) { g.beginPath(); g.arc(x + p[0], y + p[1], 3, 0, TAU); g.fill(); } if (SHLevels) { g.fillStyle = 'rgba(255,255,255,.15)'; } break; }
      case 'fern': g.strokeStyle = '#2a9a44'; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + i * 10, y - 22, x + i * 18, y - 14 + Math.abs(i) * 4); g.stroke(); } break;
      case 'cactus': { const s = 0.8 + v * 0.5; g.fillStyle = lin(g, x - 10, 0, x + 10, 0, [[0, '#3a9a4a'], [0.5, '#5ac86a'], [1, '#2a7a3a']]); rr(g, x - 8 * s, y - 56 * s, 16 * s, 56 * s, 8 * s); g.fill(); rr(g, x - 24 * s, y - 40 * s, 10 * s, 24 * s, 5 * s); g.fill(); g.fillRect(x - 24 * s, y - 22 * s, 18 * s, 8 * s); rr(g, x + 14 * s, y - 46 * s, 10 * s, 24 * s, 5 * s); g.fill(); g.fillRect(x + 6 * s, y - 28 * s, 16 * s, 8 * s); g.strokeStyle = '#1a5a2a'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#ff7aa8'; g.beginPath(); g.arc(x, y - 58 * s, 4, 0, TAU); g.fill(); break; }
      case 'ruin': g.fillStyle = lin(g, x - 14, 0, x + 14, 0, [[0, '#a8864e'], [0.5, '#e0c088'], [1, '#8a6a38']]); g.fillRect(x - 14, y - 60 - v * 20, 28, 60 + v * 20); g.fillRect(x - 18, y - 66 - v * 20, 36, 8); g.fillRect(x - 18, y - 8, 36, 8); g.strokeStyle = 'rgba(80,50,10,.5)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 5 + i * 5, y - 56); g.lineTo(x - 5 + i * 5, y - 12); g.stroke(); } break;
      case 'palm': g.strokeStyle = '#8a5a2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 40, x + 4, y - 80); g.stroke(); g.fillStyle = '#2ea84a'; for (let i = 0; i < 6; i++) { g.save(); g.translate(x + 4, y - 80); g.rotate(-1.2 + i * 0.5); g.beginPath(); g.ellipse(24, 0, 28, 6, 0, 0, TAU); g.fill(); g.restore(); } break;
      case 'pine': { const s = 0.8 + v * 0.6; g.fillStyle = '#6a4a2a'; g.fillRect(x - 4, y - 14, 8, 14); for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#2a7a58' : '#339a68'; g.beginPath(); g.moveTo(x, y - 90 * s + i * 4); g.lineTo(x + (26 + i * 8) * s, y - 14 - (2 - i) * 6 * s * 0 - (1 - i) * 18 * s * 0 - i * 0); g.lineTo(x - (26 + i * 8) * s, y - 14); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(x, y - 90 * s + i * 4); g.lineTo(x + 12 * s, y - 62 * s + i * 4); g.quadraticCurveTo(x, y - 56 * s + i * 4, x - 12 * s, y - 62 * s + i * 4); g.closePath(); g.fill(); } break; }
      case 'snowman': g.fillStyle = '#fff'; g.strokeStyle = 'rgba(80,120,170,.5)'; g.lineWidth = 1.5; for (const p of [[0, -14, 16], [0, -38, 12], [0, -56, 9]]) { g.beginPath(); g.arc(x, y + p[1], p[2], 0, TAU); g.fill(); g.stroke(); } g.fillStyle = '#222'; g.beginPath(); g.arc(x - 3, y - 58, 1.4, 0, TAU); g.arc(x + 3, y - 58, 1.4, 0, TAU); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(x, y - 55); g.lineTo(x + 9, y - 53); g.lineTo(x, y - 52); g.fill(); g.fillStyle = '#e04040'; g.fillRect(x - 10, y - 48, 20, 4); break;
      case 'crystal': { const c = ['#c070ff', '#40e0e0', '#ff70c0'][(v * 3) | 0]; g.fillStyle = rad(g, x, y - 20, 2, 44, [[0, c + '66'], [1, c + '00']]); g.beginPath(); g.arc(x, y - 20, 44, 0, TAU); g.fill(); for (const p of [[-10, 26, -0.25], [0, 40, 0], [10, 22, 0.3]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + p[0] - 7, y); g.lineTo(x + p[0] - 3 + p[2] * 20, y - p[1]); g.lineTo(x + p[0] + 7, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(x + p[0] - 4, y); g.lineTo(x + p[0] - 3 + p[2] * 20, y - p[1]); g.lineTo(x + p[0] + 1, y); g.fill(); } break; }
      case 'stalag': g.fillStyle = '#58587a'; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x - 2, y - 40 - v * 20); g.lineTo(x + 12, y); g.fill(); g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 2, y - 40 - v * 20); g.lineTo(x + 2, y); g.fill(); break;
      case 'vent': g.fillStyle = '#3a2a2a'; g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 10, y - 22); g.lineTo(x + 10, y - 22); g.lineTo(x + 22, y); g.fill(); g.fillStyle = rad(g, x, y - 24, 1, 22, [[0, 'rgba(255,200,60,.9)'], [1, 'rgba(255,80,0,0)']]); g.beginPath(); g.arc(x, y - 24 - Math.sin(t * 5 + v * 9) * 3, 18, 0, TAU); g.fill(); break;
      case 'cloudpuff': g.fillStyle = 'rgba(255,255,255,.95)'; for (const p of [[-16, 0, 13], [0, -7, 17], [16, 0, 13]]) { g.beginPath(); g.arc(x + p[0], y - 12 + p[1], p[2], 0, TAU); g.fill(); } break;
      case 'torch': g.fillStyle = '#5a4a6a'; g.fillRect(x - 3, y - 48, 6, 48); g.fillStyle = '#8a7a9a'; rr(g, x - 9, y - 56, 18, 10, 3); g.fill(); { const f = Math.sin(t * 12 + x) * 2; g.fillStyle = rad(g, x, y - 66, 2, 44, [[0, 'rgba(255,190,80,.4)'], [1, 'rgba(255,120,0,0)']]); g.beginPath(); g.arc(x, y - 66, 44, 0, TAU); g.fill(); g.fillStyle = '#ff7a20'; g.beginPath(); g.moveTo(x - 7, y - 56); g.quadraticCurveTo(x - 9, y - 70, x + f, y - 82); g.quadraticCurveTo(x + 9, y - 70, x + 7, y - 56); g.fill(); g.fillStyle = '#ffe060'; g.beginPath(); g.moveTo(x - 3, y - 56); g.quadraticCurveTo(x - 4, y - 64, x + f * 0.5, y - 72); g.quadraticCurveTo(x + 4, y - 64, x + 3, y - 56); g.fill(); } break;
      case 'banner': g.fillStyle = '#4a3a6a'; g.fillRect(x - 14, y - 96, 28, 4); g.fillStyle = '#8a2a4a'; g.beginPath(); g.moveTo(x - 12, y - 92); g.lineTo(x + 12, y - 92); g.lineTo(x + 12, y - 40); g.lineTo(x, y - 52); g.lineTo(x - 12, y - 40); g.fill(); g.fillStyle = '#ffd24a'; star(g, x, y - 72, 7, 3, 5); g.fill(); break;
      case 'pillar': g.fillStyle = lin(g, x - 14, 0, x + 14, 0, [[0, '#3a3254'], [0.5, '#6a5c8c'], [1, '#2a2444']]); g.fillRect(x - 12, y - 90, 24, 90); g.fillRect(x - 18, y - 96, 36, 8); g.fillRect(x - 18, y - 8, 36, 8); break;
    }
  }

  /* ---------------- backgrounds ---------------- */
  const bgCache = {}, WL = 1536;
  function wrap(g, fn) { for (const o of [-WL, 0, WL]) { g.save(); g.translate(o, 0); fn(); g.restore(); } }
  function ridge(g, base, amps, ks, ph, stops, hiCol, y0) {
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= WL; x += 8) { let y = base; for (let i = 0; i < amps.length; i++) y -= amps[i] * Math.sin(TAU * ks[i] * x / WL + ph[i]); g.lineTo(x, y); }
    g.lineTo(WL, H); g.closePath(); g.fillStyle = lin(g, 0, y0, 0, H, stops); g.fill();
    if (hiCol) { g.strokeStyle = hiCol; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= WL; x += 8) { let y = base; for (let i = 0; i < amps.length; i++) y -= amps[i] * Math.sin(TAU * ks[i] * x / WL + ph[i]); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  function layersFor(wi) {
    const R = mul(900 + wi), L = [];
    const layer = (f, y, fn) => L.push({ f, y: y || 0, cv: mk(WL, H, g => fn(g)) });
    if (wi === 0) {
      layer(0.1, 0, g => { ridge(g, 340, [60, 36, 16], [1, 2, 5], [0.4, 1.3, 2.2], [[0, '#d4e8ff'], [0.25, '#9ec0ec'], [1, '#86aadc']], 'rgba(255,255,255,.6)', 200); });
      layer(0.25, 0, g => { ridge(g, 400, [34, 20, 10], [2, 3, 7], [1.1, 0.2, 2.4], [[0, '#7fdc7a'], [1, '#4aa84a']], 'rgba(255,255,255,.35)', 340); });
      layer(0.45, 0, g => { ridge(g, 450, [22, 14], [3, 8], [0.5, 1.7], [[0, '#58c456'], [1, '#2f8a34']], 'rgba(200,255,160,.5)', 400); wrap(g, () => { for (let i = 0; i < 9; i++) { const x = (i + R() * 0.7) * WL / 9, y = 470 - R() * 10; g.fillStyle = '#7a4a22'; g.fillRect(x - 4, y - 36, 8, 36); g.fillStyle = '#2a9a3a'; g.beginPath(); g.arc(x, y - 48, 24, 0, TAU); g.arc(x - 14, y - 38, 16, 0, TAU); g.arc(x + 14, y - 38, 16, 0, TAU); g.fill(); } }); });
    } else if (wi === 1) {
      layer(0.12, 0, g => { wrap(g, () => { for (let i = 0; i < 8; i++) { const x = (i + 0.3 + R() * 0.4) * WL / 8, w = 34 + R() * 20; g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, '#0f3a2c'], [1, '#1c5a40']]); g.fillRect(x - w / 2, 0, w, H); g.fillStyle = '#134a34'; g.beginPath(); g.arc(x, 60 + R() * 60, 70, 0, TAU); g.fill(); } }); });
      layer(0.3, 0, g => { wrap(g, () => { for (let i = 0; i < 6; i++) { const x = (i + 0.4 + R() * 0.3) * WL / 6, w = 46 + R() * 24; g.fillStyle = lin(g, x - w, 0, x + w, 0, [[0, '#1c4a30'], [0.5, '#2c6a40'], [1, '#143a26']]); g.fillRect(x - w / 2, 0, w, 470); g.fillStyle = '#2a8a48'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (R() - 0.5) * 120, 40 + R() * 100, 40 + R() * 30, 0, TAU); g.fill(); } } }); ridge(g, 470, [16, 9], [3, 7], [0.2, 1.4], [[0, '#2f9a48'], [1, '#175a2c']], 'rgba(180,255,150,.3)', 440); });
    } else if (wi === 2) {
      layer(0.08, 0, g => { wrap(g, () => { for (const [x, s] of [[300, 1.2], [760, 0.8], [1180, 1]]) { g.fillStyle = lin(g, x - 100 * s, 0, x + 100 * s, 0, [[0, '#e0a050'], [0.5, '#f4cf88'], [1, '#c08038']]); g.beginPath(); g.moveTo(x - 130 * s, 380); g.lineTo(x, 380 - 170 * s); g.lineTo(x + 130 * s, 380); g.fill(); g.fillStyle = 'rgba(120,60,10,.25)'; g.beginPath(); g.moveTo(x, 380 - 170 * s); g.lineTo(x + 130 * s, 380); g.lineTo(x + 20 * s, 380); g.fill(); } }); ridge(g, 400, [18, 8], [2, 5], [0.3, 1.1], [[0, '#f0c070'], [1, '#d89a40']], 'rgba(255,240,180,.6)', 360); });
      layer(0.3, 0, g => { ridge(g, 450, [26, 12], [2, 4], [1.9, 0.5], [[0, '#f2cf80'], [1, '#d4973c']], 'rgba(255,245,200,.6)', 400); wrap(g, () => { for (let i = 0; i < 6; i++) { const x = (i + R() * 0.5) * WL / 6, y = 470; g.fillStyle = '#c89a58'; g.fillRect(x - 10, y - 40 - R() * 30, 20, 60); g.fillRect(x - 15, y - 48 - 0, 30, 8); } }); });
    } else if (wi === 3) {
      layer(0.1, 0, g => { ridge(g, 330, [80, 40, 18], [1, 2, 4], [0.9, 0.2, 1.8], [[0, '#ffffff'], [0.22, '#dcecff'], [0.5, '#9ab8e8'], [1, '#7a98d0']], 'rgba(255,255,255,.9)', 200); });
      layer(0.28, 0, g => { ridge(g, 420, [40, 22, 10], [2, 3, 6], [0.3, 1.5, 0.7], [[0, '#f4faff'], [0.3, '#b8d4f4'], [1, '#6a8ac8']], 'rgba(255,255,255,.8)', 340); });
      layer(0.5, 0, g => { wrap(g, () => { for (let i = 0; i < 14; i++) { const x = (i + R() * 0.7) * WL / 14, s = 0.7 + R() * 0.6, y = 480; g.fillStyle = '#1e5a4a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - 80 * s + k * 18 * s); g.lineTo(x + (20 + k * 9) * s, y - 20 * s + k * 0); g.lineTo(x - (20 + k * 9) * s, y - 20 * s); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 80 * s); g.lineTo(x + 12 * s, y - 56 * s); g.lineTo(x - 12 * s, y - 56 * s); g.fill(); } }); });
    } else if (wi === 4) {
      layer(0.12, 0, g => { ridge(g, 380, [50, 30, 12], [1, 3, 5], [0.7, 0.2, 1.4], [[0, '#2c2442'], [1, '#14101e']], 'rgba(150,130,220,.25)', 260); wrap(g, () => { for (let i = 0; i < 16; i++) { const x = (i + R() * 0.8) * WL / 16, h = 40 + R() * 100; g.fillStyle = '#1a1428'; g.beginPath(); g.moveTo(x - 16, 0); g.lineTo(x, h); g.lineTo(x + 16, 0); g.fill(); } }); });
      layer(0.3, 0, g => { wrap(g, () => { for (let i = 0; i < 10; i++) { const x = (i + R() * 0.8) * WL / 10, y = 380 + R() * 120, c = ['#b060ff', '#40d8e0', '#ff60c0'][i % 3]; g.fillStyle = rad(g, x, y, 4, 70, [[0, c + '55'], [1, c + '00']]); g.beginPath(); g.arc(x, y, 70, 0, TAU); g.fill(); g.fillStyle = c; for (const d of [-12, 0, 12]) { g.beginPath(); g.moveTo(x + d - 8, y + 40); g.lineTo(x + d, y - 20 - R() * 30); g.lineTo(x + d + 8, y + 40); g.fill(); } } }); ridge(g, 500, [20, 10], [3, 6], [0, 1], [[0, '#34304a'], [1, '#1a1628']], null, 460); });
    } else if (wi === 5) {
      layer(0.08, 0, g => { g.fillStyle = lin(g, 0, 150, 0, 440, [[0, '#4a1a14'], [1, '#2a0c0a']]); g.beginPath(); g.moveTo(330, 440); g.lineTo(560, 160); g.lineTo(600, 160); g.lineTo(830, 440); g.fill(); g.fillStyle = rad(g, 580, 160, 4, 90, [[0, 'rgba(255,220,100,1)'], [0.4, 'rgba(255,90,20,.7)'], [1, 'rgba(255,60,0,0)']]); g.beginPath(); g.arc(580, 160, 90, 0, TAU); g.fill(); g.strokeStyle = '#ff7a20'; g.lineWidth = 5; g.beginPath(); g.moveTo(570, 166); g.quadraticCurveTo(540, 260, 470, 420); g.moveTo(590, 166); g.quadraticCurveTo(630, 280, 700, 420); g.stroke(); });
      layer(0.25, 0, g => { ridge(g, 420, [40, 20, 10], [2, 3, 7], [0.4, 1.2, 2.2], [[0, '#4a2020'], [1, '#1a0a0a']], 'rgba(255,120,40,.5)', 340); });
      layer(0.5, 0, g => { ridge(g, 490, [20, 10], [3, 8], [0.2, 0.9], [[0, '#2a1414'], [1, '#100606']], 'rgba(255,110,30,.5)', 440); });
    } else if (wi === 6) {
      layer(0.1, 0, g => { wrap(g, () => { for (let i = 0; i < 6; i++) { const x = (i + 0.3 + R() * 0.4) * WL / 6, y = 200 + R() * 180, w = 60 + R() * 50; g.fillStyle = '#8ad870'; ell(g, x, y, w, 12); g.fill(); g.fillStyle = '#b8946a'; g.beginPath(); g.moveTo(x - w, y + 4); g.lineTo(x + w, y + 4); g.lineTo(x + w * 0.2, y + 50 + R() * 30); g.lineTo(x - w * 0.2, y + 44); g.fill(); g.fillStyle = '#2a9a3a'; g.beginPath(); g.arc(x - w * 0.4, y - 16, 14, 0, TAU); g.arc(x - w * 0.2, y - 20, 12, 0, TAU); g.fill(); } }); });
      layer(0.3, 0, g => { wrap(g, () => { for (let i = 0; i < 8; i++) { const x = (i + R() * 0.8) * WL / 8, y = 470 + R() * 80; g.fillStyle = 'rgba(255,255,255,.9)'; for (const p of [[-40, 0, 36], [0, -14, 46], [44, 0, 34], [80, 8, 28]]) { g.beginPath(); g.arc(x + p[0], y + p[1], p[2], 0, TAU); g.fill(); } } }); });
    } else {
      layer(0.06, 0, g => { g.fillStyle = rad(g, 760, 140, 20, 220, [[0, 'rgba(230,210,255,.55)'], [1, 'rgba(230,210,255,0)']]); g.beginPath(); g.arc(760, 140, 220, 0, TAU); g.fill(); g.fillStyle = lin(g, 700, 80, 820, 200, [[0, '#f4eeff'], [1, '#b8a8e0']]); g.beginPath(); g.arc(760, 140, 74, 0, TAU); g.fill(); g.fillStyle = 'rgba(100,80,160,.3)'; for (const p of [[740, 120, 14], [786, 156, 10], [752, 170, 8]]) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); } });
      layer(0.2, 0, g => { wrap(g, () => { for (const x of [120, 520, 900, 1300]) { g.fillStyle = '#1c1234'; g.fillRect(x - 60, 280, 120, 260); g.fillRect(x - 80, 250, 30, 290); g.fillRect(x + 50, 250, 30, 290); for (const tx of [x - 65, x + 65]) { g.beginPath(); g.moveTo(tx - 24, 250); g.lineTo(tx, 190); g.lineTo(tx + 24, 250); g.fill(); } g.beginPath(); g.moveTo(x - 40, 280); g.lineTo(x, 200); g.lineTo(x + 40, 280); g.fill(); g.fillStyle = '#ffcc60'; g.fillRect(x - 6, 320, 12, 20); g.fillRect(x - 70, 290, 8, 14); g.fillRect(x + 62, 290, 8, 14); } }); });
      layer(0.4, 0, g => { ridge(g, 480, [30, 16, 8], [2, 4, 8], [0.7, 1.9, 0.1], [[0, '#2a1c48'], [1, '#0e0820']], 'rgba(160,120,230,.3)', 400); });
    }
    return L;
  }
  const skyCache = {};
  function sky(wi) {
    if (skyCache[wi]) return skyCache[wi];
    const th = TH()[wi];
    return skyCache[wi] = mk(W, H, g => {
      g.fillStyle = lin(g, 0, 0, 0, H, [[0, th.sky[0]], [1, th.sky[1]]]); g.fillRect(0, 0, W, H);
      if (wi === 0 || wi === 6) { g.fillStyle = rad(g, 860, 90, 4, 150, [[0, 'rgba(255,255,220,.9)'], [1, 'rgba(255,255,200,0)']]); g.beginPath(); g.arc(860, 90, 150, 0, TAU); g.fill(); g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(860, 90, 34, 0, TAU); g.fill(); }
      if (wi === 2) { g.fillStyle = rad(g, 740, 150, 10, 260, [[0, 'rgba(255,250,200,.95)'], [0.3, 'rgba(255,200,90,.55)'], [1, 'rgba(255,150,40,0)']]); g.beginPath(); g.arc(740, 150, 260, 0, TAU); g.fill(); g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(740, 150, 54, 0, TAU); g.fill(); }
      if (wi === 1) { g.globalAlpha = 0.18; g.fillStyle = '#fff6b0'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(180 + i * 190, 0); g.lineTo(240 + i * 190, 0); g.lineTo(60 + i * 190, H); g.lineTo(-30 + i * 190, H); g.fill(); } g.globalAlpha = 1; }
      if (wi === 7 || wi === 4 || wi === 5) { const R = mul(5 + wi); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.2 + R() * 0.7; g.fillRect(R() * W, R() * H * 0.6, 1.5 + R() * 1.2, 1.5 + R() * 1.2); } g.globalAlpha = 1; }
      if (wi === 5) { g.fillStyle = rad(g, 512, H + 40, 30, 520, [[0, 'rgba(255,120,30,.6)'], [1, 'rgba(255,60,0,0)']]); g.fillRect(0, 0, W, H); }
    });
  }
  const cloudCv = {};
  function cloudImg(tint) {
    if (cloudCv[tint]) return cloudCv[tint];
    return cloudCv[tint] = mk(220, 110, g => {
      const puffs = [[40, 74, 30], [80, 54, 40], [124, 60, 36], [164, 76, 28], [100, 78, 34]];
      g.fillStyle = tint; puffs.forEach(p => { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); });
      g.fillRect(40, 74, 124, 30);
      g.fillStyle = 'rgba(120,150,200,.25)'; g.beginPath(); g.moveTo(20, 104); g.lineTo(190, 104); g.lineTo(190, 92); g.lineTo(20, 92); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(70, 46, 14, 0, TAU); g.fill();
    });
  }
  const CL = [];
  { const R = mul(4242); for (let i = 0; i < 9; i++) CL.push({ x: R() * 2400, y: 30 + R() * 230, s: 0.5 + R() * 0.8, sp: 4 + R() * 10 }); }
  function bg(g, wi, camX, t) {
    const th = TH()[wi];
    g.drawImage(sky(wi), 0, 0);
    if (wi === 3) { g.globalAlpha = 0.35; for (let i = 0; i < 3; i++) { g.fillStyle = lin(g, 0, 40, 0, 220, [[0, 'rgba(80,255,190,0)'], [0.5, i % 2 ? 'rgba(120,200,255,.8)' : 'rgba(90,255,180,.8)'], [1, 'rgba(80,255,190,0)']]); g.beginPath(); g.moveTo(0, 90 + i * 34); for (let x = 0; x <= W; x += 32) g.lineTo(x, 90 + i * 34 + Math.sin(x * 0.01 + t * 0.6 + i) * 28); g.lineTo(W, 190 + i * 34); g.lineTo(0, 190 + i * 34); g.fill(); } g.globalAlpha = 1; }
    if (wi !== 4 && wi !== 5 && wi !== 7) {
      const tint = wi === 2 ? 'rgba(255,240,210,.9)' : wi === 1 ? 'rgba(220,255,230,.55)' : '#ffffff';
      for (const c of CL) { const x = ((c.x + t * c.sp - camX * 0.05) % 2400 + 2400) % 2400 - 200, im = cloudImg(tint); g.globalAlpha = wi === 1 ? 0.6 : 1; g.drawImage(im, x, c.y, 220 * c.s, 110 * c.s); }
      g.globalAlpha = 1;
    } else if (wi === 5 || wi === 7) {
      for (let i = 0; i < 5; i++) { const x = ((i * 520 + t * (6 + i * 2) - camX * 0.05) % 2400 + 2400) % 2400 - 300; g.globalAlpha = 0.35; g.drawImage(cloudImg(wi === 5 ? '#3a1c1a' : '#3a2a58'), x, 50 + i * 40, 320, 150); } g.globalAlpha = 1;
    }
    if (!bgCache[wi]) bgCache[wi] = layersFor(wi);
    for (const L of bgCache[wi]) { const ox = -(((camX * L.f) % WL) + WL) % WL; g.drawImage(L.cv, ox, L.y); g.drawImage(L.cv, ox + WL, L.y); if (ox + 2 * WL < W) g.drawImage(L.cv, ox + 2 * WL, L.y); }
    if (wi === 0) { const wx = 640 - ((camX * 0.1) % WL); for (const o of [0, WL]) { const x = wx + o; if (x < -60 || x > W + 60) continue; g.fillStyle = 'rgba(210,240,255,.85)'; g.fillRect(x - 14, 300, 28, 90); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 6; i++) g.fillRect(x - 12 + i * 5, 300 + ((t * 80 + i * 17) % 90), 2, 14); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x, 392, 18 + Math.sin(t * 6) * 3, 0, TAU); g.fill(); } }
    if (wi === 1) { g.fillStyle = lin(g, 0, 380, 0, 560, [[0, 'rgba(180,255,200,0)'], [1, 'rgba(180,255,210,.35)']]); g.fillRect(0, 380, W, 196); }
    if (wi === 5) { g.fillStyle = lin(g, 0, 400, 0, H, [[0, 'rgba(255,90,20,0)'], [1, 'rgba(255,110,30,.35)']]); g.fillRect(0, 400, W, 176); }
  }

  function ambient(g, wi, camX, t) {
    const k = TH()[wi].parts; if (k === 'none') return;
    const R = mul(11);
    for (let i = 0; i < 46; i++) {
      const a = R(), b = R(), c = R();
      if (k === 'snow') { const x = ((a * 1200 + Math.sin(t + i) * 20 - camX * 0.3 + t * 18) % 1100 + 1100) % 1100 - 40, y = (b * 700 + t * (50 + c * 60)) % 620 - 20; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, 1.5 + c * 2.2, 0, TAU); g.fill(); }
      else if (k === 'ember') { const x = (a * 1100 - camX * 0.4 + Math.sin(t * 2 + i) * 14) % 1100, y = 600 - (b * 700 + t * (40 + c * 50)) % 700; g.fillStyle = 'rgba(255,' + (120 + c * 100 | 0) + ',40,' + (0.4 + c * 0.5) + ')'; g.beginPath(); g.arc((x + 1100) % 1100, y, 1.2 + c * 2, 0, TAU); g.fill(); }
      else if (k === 'firefly' && i < 22) { const x = ((a * 1100 - camX * 0.25 + Math.sin(t * 0.7 + i * 3) * 40) % 1100 + 1100) % 1100, y = 120 + b * 380 + Math.cos(t * 0.9 + i) * 24, al = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.6 + i)); g.fillStyle = 'rgba(255,255,120,' + al * 0.3 + ')'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,160,' + al + ')'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
      else if (k === 'dust' && i < 28) { const x = ((a * 1300 + t * (60 + c * 60) - camX * 0.5) % 1300 + 1300) % 1300 - 100, y = 280 + b * 280; g.fillStyle = 'rgba(255,230,170,.35)'; g.fillRect(x, y, 14 + c * 24, 1.6); }
      else if (k === 'drip' && i < 8) { const x = ((a * 1100 - camX * 0.5) % 1100 + 1100) % 1100, y = ((t * (160 + c * 100) + b * 600) % 700) - 40; g.fillStyle = 'rgba(160,230,255,.6)'; g.beginPath(); g.ellipse(x, y, 1.6, 4, 0, 0, TAU); g.fill(); }
      else if (k === 'bat' && i < 5) { const x = ((a * 1300 + t * (40 + c * 40) - camX * 0.3) % 1300) - 100, y = 60 + b * 220 + Math.sin(t * 3 + i) * 20, f = Math.sin(t * 14 + i); g.fillStyle = 'rgba(10,6,20,.8)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 10, y - 10 * f - 4, x - 20, y); g.quadraticCurveTo(x - 10, y + 2, x, y + 4); g.quadraticCurveTo(x + 10, y + 2, x + 20, y); g.quadraticCurveTo(x + 10, y - 10 * f - 4, x, y); g.fill(); }
    }
  }

  function liquid(g, th, wx0, wx1, topY, t, camX) { // draws animated liquid across [wx0,wx1] screen x
    const q = th.liquid; if (!q) return;
    g.fillStyle = lin(g, 0, topY, 0, H, [[0, q.a], [1, q.b]]); g.fillRect(wx0, topY, wx1 - wx0, H - topY);
    g.fillStyle = q.a; g.beginPath(); g.moveTo(wx0, H); g.lineTo(wx0, topY);
    for (let x = wx0; x <= wx1; x += 8) g.lineTo(x, topY + Math.sin((x + camX) * 0.045 + t * 3) * 3);
    g.lineTo(wx1, H); g.fill();
    g.fillStyle = 'rgba(255,255,255,' + (q.type === 'lava' ? 0.4 : 0.35) + ')';
    for (let x = wx0; x < wx1; x += 36) g.fillRect(x + ((camX * 0.2 + t * 20) % 36), topY + 6 + (x % 3) * 5, 14, 2);
  }

  window.SHArt = { T, W, H, TAU, cv, mk, lin, rad, rr, ell, shade, mix, star, mul, tiles, pipe, coin, item, flagObj, goal, spring, platform, vine, door, decor, bg, ambient, liquid, IC };
})();
