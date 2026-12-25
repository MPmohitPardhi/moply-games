/* Canvas art, drawn in code. Board and planks are cached as sprites. */
(function (root) {
  'use strict';
  var Core = root.WLCore, W = 600, H = 720;
  var COLORS = [['#249A36','#176A24','#4BB85A'], ['#A85D2D','#743D1B','#C47E4C'], ['#D68A3D','#99591F','#ECAD66'], ['#279AC0','#186A87','#52B9DA']];
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function grain(g, rand, x, y, w, h, color, alpha, count) {
    g.strokeStyle = color; g.lineCap = 'round';
    for (var i = 0; i < count; i++) {
      var py = y + rand() * h, amp = 1 + rand() * 5, phase = rand() * 6, freq = 0.008 + rand() * 0.018;
      g.globalAlpha = alpha * (0.35 + rand() * 0.65); g.lineWidth = 0.5 + rand() * 1.8; g.beginPath();
      for (var px = x; px <= x + w; px += 12) {
        var yy = py + Math.sin(px * freq + phase) * amp;
        if (px === x) g.moveTo(px, yy); else g.lineTo(px, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function socket(g, x, y) {
    var r = Core.HOLE_R;
    g.fillStyle = 'rgba(255,240,200,.65)'; g.beginPath(); g.arc(x, y + 2, r + 3, 0, 7); g.fill();
    var gr = g.createRadialGradient(x, y - 5, 2, x, y, r + 2);
    gr.addColorStop(0, '#2c1807'); gr.addColorStop(0.7, '#4a2b10'); gr.addColorStop(1, '#95602E');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function board(scale) {
    var c = canvas(W * scale, H * scale), g = c.getContext('2d'), rand = root.WLGen.rng(42);
    g.scale(scale, scale);
    rr(g, 4, 8, W - 8, H - 10, 40); g.fillStyle = '#95602E'; g.fill();
    var gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#E9C682'); gr.addColorStop(0.5, '#DDB66F'); gr.addColorStop(1, '#C99752');
    rr(g, 4, 2, W - 8, H - 14, 40); g.fillStyle = gr; g.fill();
    g.save(); g.clip(); grain(g, rand, 0, 0, W, H, '#95602E', 0.35, 170); grain(g, rand, 0, 0, W, H, '#fff0cc', 0.4, 60);
    g.restore();
    rr(g, 15, 13, W - 30, H - 36, 31); g.lineWidth = 3; g.strokeStyle = 'rgba(149,96,46,.45)'; g.stroke();
    rr(g, 18, 16, W - 36, H - 42, 29); g.lineWidth = 2; g.strokeStyle = 'rgba(255,240,205,.7)'; g.stroke();
    /* blue metal corner supports */
    [[30, 30], [W - 30, 30], [30, H - 36], [W - 30, H - 36]].forEach(function (p) {
      var m = g.createRadialGradient(p[0] - 4, p[1] - 4, 1, p[0], p[1], 14);
      m.addColorStop(0, '#9fe0f5'); m.addColorStop(0.45, '#238CB5'); m.addColorStop(1, '#125570');
      g.fillStyle = m; g.beginPath(); g.arc(p[0], p[1], 13, 0, 7); g.fill();
      g.fillStyle = '#d8f3ff'; g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill();
    });
    return c;
  }
  function bounds(p) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    p.segs.forEach(function (s) { s.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); });
    var m = p.w / 2 + 12; return { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  }
  function plank(p, holes, scale, seed) {
    var b = bounds(p), c = canvas(b.w * scale, b.h * scale), g = c.getContext('2d'), col = COLORS[p.c], rand = root.WLGen.rng(seed + 5);
    g.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale); g.lineCap = 'round'; g.lineJoin = 'round';
    function stroke(width, style, dy, only) {
      g.lineWidth = width; g.strokeStyle = style;
      (only ? [only] : p.segs).forEach(function (s) { g.beginPath(); g.moveTo(s[0][0], s[0][1] + (dy || 0)); g.lineTo(s[1][0], s[1][1] + (dy || 0)); g.stroke(); });
    }
    stroke(p.w, col[1], 3); stroke(p.w - 3, col[2], -1); stroke(p.w - 9, col[0], 1);
    /* grain follows each arm and stays inside it */
    p.segs.forEach(function (s) {
      var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], len = Math.hypot(dx, dy);
      g.save(); g.translate(s[0][0], s[0][1]); g.rotate(Math.atan2(dy, dx));
      rr(g, -p.w / 2 + 5, -p.w / 2 + 5, len + p.w - 10, p.w - 10, (p.w - 10) / 2); g.clip();
      grain(g, rand, -p.w, -p.w / 2, len + 2 * p.w, p.w, col[1], 0.7, 13);
      grain(g, rand, -p.w, -p.w / 2, len + 2 * p.w, p.w, '#fff2d0', 0.28, 5);
      g.restore();
    });
    p.pins.forEach(function (h) {
      var x = holes[h][0], y = holes[h][1];
      g.fillStyle = col[1]; g.beginPath(); g.arc(x, y, Core.HOLE_R + 4, 0, 7); g.fill();
      socket(g, x, y);
    });
    return { img: c, x: b.x, y: b.y, w: b.w, h: b.h };
  }
  /* brass screw head; lift 0..1 raises it, angle spins the slot */
  function screw(g, x, y, angle, lift, selected) {
    var r = 20 * (1 + lift * 0.18), yy = y - lift * 17;
    g.fillStyle = 'rgba(50,25,5,' + (0.38 - lift * 0.18) + ')'; g.beginPath(); g.ellipse(x + 2 + lift * 6, y + 5 + lift * 4, 21, 20, 0, 0, 7); g.fill();
    if (lift > 0.05) {
      g.fillStyle = '#81501E'; g.fillRect(x - 7, yy, 14, lift * 22);
      g.strokeStyle = '#E5A947'; g.lineWidth = 2;
      for (var t = 4; t < lift * 22; t += 5) { g.beginPath(); g.moveTo(x - 7, yy + t + 8); g.lineTo(x + 7, yy + t + 5); g.stroke(); }
    }
    g.fillStyle = '#81501E'; g.beginPath(); g.arc(x, yy + 2, r, 0, 7); g.fill();
    var gr = g.createRadialGradient(x - 7, yy - 8, 2, x, yy, r);
    gr.addColorStop(0, '#fff4c4'); gr.addColorStop(0.4, '#F1C15C'); gr.addColorStop(0.8, '#E5A947'); gr.addColorStop(1, '#a96f27');
    g.fillStyle = gr; g.beginPath(); g.arc(x, yy, r - 0.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(129,80,30,.75)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, yy, r - 5, 0, 7); g.stroke();
    g.save(); g.translate(x, yy); g.rotate(angle);
    g.fillStyle = '#81501E'; rr(g, -11, -3.5, 22, 7, 2); g.fill(); rr(g, -3.5, -11, 7, 22, 2); g.fill();
    g.fillStyle = 'rgba(255,235,170,.55)'; g.fillRect(-9, 2.5, 5, 1.5); g.fillRect(4, 2.5, 5, 1.5);
    g.restore();
    if (selected) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, yy, r + 5, 0, 7); g.stroke(); }
  }
  root.WLRender = { W: W, H: H, board: board, plank: plank, socket: socket, screw: screw };
})(this);
