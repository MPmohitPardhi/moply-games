/**
 * Snakes & Ladders board view (SVG): numbered cells, drawn snakes and ladders, animated pawns.
 */
(function (root) {
  'use strict';
  var S = root.SnakesEngine;
  var NS = 'http://www.w3.org/2000/svg';
  var COL = ['#ee3b3b', '#27b34a', '#ffc61a', '#2b87f0', '#9b5de5', '#ff8a1f'];
  var DARK = ['#a31616', '#146b2b', '#b88700', '#124f9e', '#5e2fa8', '#b35300'];
  var SNAKE_COL = [['#2fa84f', '#0f5f26'], ['#e8504a', '#8c1d18'], ['#7a5af8', '#3b23a3'], ['#f59e0b', '#9a5b00'], ['#14b8a6', '#0b6b60']];
  var STEP_MS = 170;
  function el(name, attrs, parent) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function SnakesBoard(host, players, opts) {
    opts = opts || {};
    this.n = players; this.speed = opts.speed || 1; this.pawns = [];
    this.svg = el('svg', { viewBox: '0 0 10 10.8', class: 'snakes-svg', role: 'img', 'aria-label': 'Snakes and Ladders board' });
    host.innerHTML = ''; host.appendChild(this.svg);
    this.draw();
    this.layer = el('g', { class: 'pawns' }, this.svg);
    for (var i = 0; i < players; i++) {
      var g = el('g', { class: 'pawn', 'data-seat': i }, this.layer), sc = el('g', { class: 'tok-scale' }, g), hop = el('g', { class: 'tok-hop' }, sc);
      el('ellipse', { cx: 0, cy: 0.24, rx: 0.24, ry: 0.09, fill: 'rgba(0,0,0,.3)' }, hop);
      el('circle', { cx: 0, cy: -0.05, r: 0.26, fill: COL[i], stroke: DARK[i], 'stroke-width': 0.07 }, hop);
      el('circle', { cx: 0, cy: -0.08, r: 0.1, fill: 'rgba(255,255,255,.9)' }, hop);
      this.pawns.push(g);
    }
  }

  SnakesBoard.prototype.draw = function () {
    var svg = this.svg;
    el('rect', { x: 0, y: 0, width: 10, height: 10, fill: '#fff8e5' }, svg);
    for (var n = 1; n <= 100; n++) {
      var c = S.cellXY(n), alt = (Math.floor((n - 1) / 10) + (n - 1)) % 2;
      var special = n === 100 ? '#ffd54a' : alt ? '#bfe3ff' : '#fff1c9';
      el('rect', { x: c.x - 0.5, y: c.y - 0.5, width: 1, height: 1, fill: special, stroke: 'rgba(40,60,110,.25)', 'stroke-width': 0.03 }, svg);
      var t = el('text', { x: c.x - 0.43, y: c.y - 0.3, 'font-size': 0.27, 'font-weight': 800, fill: 'rgba(30,45,90,.7)', 'font-family': 'system-ui, sans-serif' }, svg);
      t.textContent = n === 100 ? '100 ★' : n;
    }
    var t0 = el('text', { x: 0.1, y: 10.6, 'font-size': 0.4, 'font-weight': 900, fill: '#fff', 'font-family': 'system-ui, sans-serif' }, svg);
    t0.textContent = 'START';
    // ladders then snakes
    var self = this;
    Object.keys(S.LADDERS).forEach(function (a) { self.ladder(+a, S.LADDERS[a]); });
    Object.keys(S.SNAKES).forEach(function (a, i) { self.snake(+a, S.SNAKES[a], i); });
  };

  SnakesBoard.prototype.ladder = function (from, to) {
    var a = S.cellXY(from), b = S.cellXY(to), g = el('g', { class: 'ladder' }, this.svg);
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, px = -uy * 0.17, py = ux * 0.17;
    [-1, 1].forEach(function (s) {
      el('line', { x1: a.x + px * s, y1: a.y + py * s, x2: b.x + px * s, y2: b.y + py * s, stroke: '#7a4310', 'stroke-width': 0.12, 'stroke-linecap': 'round' }, g);
      el('line', { x1: a.x + px * s, y1: a.y + py * s, x2: b.x + px * s, y2: b.y + py * s, stroke: '#d98a2b', 'stroke-width': 0.07, 'stroke-linecap': 'round' }, g);
    });
    var rungs = Math.max(2, Math.floor(len / 0.42));
    for (var i = 1; i < rungs; i++) {
      var t = i / rungs, cx = a.x + dx * t, cy = a.y + dy * t;
      el('line', { x1: cx - px, y1: cy - py, x2: cx + px, y2: cy + py, stroke: '#a85f17', 'stroke-width': 0.07, 'stroke-linecap': 'round' }, g);
    }
  };

  SnakesBoard.prototype.snake = function (from, to, idx) {
    var head = S.cellXY(from), tail = S.cellXY(to), g = el('g', { class: 'snake' }, this.svg), pal = SNAKE_COL[idx % SNAKE_COL.length];
    var dx = tail.x - head.x, dy = tail.y - head.y, len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    var waves = Math.max(2, Math.round(len / 1.5)), pts = [], N = 36;
    for (var i = 0; i <= N; i++) {
      var t = i / N, amp = 0.38 * Math.sin(Math.PI * t) + 0.1 * (1 - t), off = Math.sin(t * waves * Math.PI * 2 + idx) * amp;
      pts.push([head.x + dx * t + nx * off, head.y + dy * t + ny * off]);
    }
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(3) + ' ' + p[1].toFixed(3); }).join(' L');
    el('path', { d: d, fill: 'none', stroke: pal[1], 'stroke-width': 0.34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d: d, fill: 'none', stroke: pal[0], 'stroke-width': 0.24, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d: d, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 0.08, 'stroke-dasharray': '0.12 0.3', 'stroke-linecap': 'round' }, g);
    // head with eyes and tongue
    var ang = Math.atan2(-dy, -dx) * 180 / Math.PI, hg = el('g', { transform: 'translate(' + head.x + ' ' + head.y + ') rotate(' + ang + ')' }, g);
    el('path', { d: 'M0.18 0 L0.5 -0.07 M0.18 0 L0.5 0.07', stroke: '#e11d48', 'stroke-width': 0.04, fill: 'none', 'stroke-linecap': 'round' }, hg);
    el('ellipse', { cx: 0, cy: 0, rx: 0.27, ry: 0.22, fill: pal[0], stroke: pal[1], 'stroke-width': 0.05 }, hg);
    [-1, 1].forEach(function (s) { el('circle', { cx: 0.06, cy: s * 0.1, r: 0.07, fill: '#fff' }, hg); el('circle', { cx: 0.08, cy: s * 0.1, r: 0.035, fill: '#111' }, hg); });
  };

  SnakesBoard.prototype.place = function (seat, n, ms) {
    var g = this.pawns[seat], c = S.cellXY(n);
    g.style.transitionDuration = ((ms == null ? 0.17 : ms) / this.speed) + 's';
    g.style.transform = 'translate(' + c.x + 'px,' + c.y + 'px)';
  };
  /** Spread pawns that share a cell. */
  SnakesBoard.prototype.layout = function (state) {
    var self = this, groups = {};
    state.pos.forEach(function (p, s) { (groups[p] = groups[p] || []).push(s); });
    this.pawns.forEach(function (g, s) { g.style.display = state.dropped[s] ? 'none' : ''; });
    Object.keys(groups).forEach(function (p) {
      var list = groups[p], n = list.length;
      list.forEach(function (s, i) {
        var c = S.cellXY(+p), ang = (i / n) * Math.PI * 2 - Math.PI / 2, r = n > 1 ? 0.24 : 0;
        var g = self.pawns[s]; g.style.transitionDuration = (0.17 / self.speed) + 's';
        g.style.transform = 'translate(' + (c.x + Math.cos(ang) * r) + 'px,' + (c.y + 0.05 + Math.sin(ang) * r) + 'px)';
        g.firstChild.style.transform = 'scale(' + (n > 2 ? 0.72 : n > 1 ? 0.82 : 1) + ')';
      });
    });
  };
  SnakesBoard.prototype.hop = function (g) { var h = g.querySelector('.tok-hop'); h.classList.remove('hop'); void h.getBoundingClientRect(); h.classList.add('hop'); };
  SnakesBoard.prototype.animateMove = async function (ev, sound) {
    var g = this.pawns[ev.seat]; g.parentNode.appendChild(g); g.firstChild.style.transform = 'scale(1)';
    for (var i = 0; i < ev.path.length; i++) { this.place(ev.seat, ev.path[i]); this.hop(g); if (sound) sound('step'); await wait(STEP_MS / this.speed); }
  };
  SnakesBoard.prototype.animateSlide = async function (ev, sound) {
    if (sound) sound(ev.type);
    var g = this.pawns[ev.seat]; this.place(ev.seat, ev.to, 0.9);
    await wait(950 / this.speed); void g;
  };
  SnakesBoard.COL = COL; SnakesBoard.DARK = DARK;
  root.SnakesBoard = SnakesBoard;
})(typeof self !== 'undefined' ? self : this);
