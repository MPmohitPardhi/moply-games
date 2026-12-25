/**
 * Ludo board view (SVG). Draws the board, owns the token elements and animates them.
 * It never changes game state - it only shows what the engine says.
 */
(function (root) {
  'use strict';
  var E = root.LudoEngine;
  var NS = 'http://www.w3.org/2000/svg';
  var COL = ['#ee3b3b', '#27b34a', '#ffc61a', '#2b87f0'];
  var DARK = ['#a31616', '#146b2b', '#b88700', '#124f9e'];
  var LIGHT = ['#ff9a9a', '#8be59f', '#ffe48a', '#9dcbff'];
  var GREY = '#c4cad4';
  var STEP_MS = 190;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function starPoints(cx, cy, r) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; p.push((cx + Math.cos(a) * rr).toFixed(3) + ',' + (cy + Math.sin(a) * rr).toFixed(3)); }
    return p.join(' ');
  }

  function LudoBoard(host, colors, opts) {
    opts = opts || {};
    this.colors = colors;                    // colour index of each seat
    this.speed = opts.speed || 1;
    this.host = host; this.tokens = {};
    this.onToken = null;
    this.svg = el('svg', { viewBox: '0 0 15 15', class: 'ludo-svg', role: 'img', 'aria-label': 'Ludo board' });
    host.innerHTML = ''; host.appendChild(this.svg);
    this.drawBoard();
    this.layer = el('g', { class: 'tokens' }, this.svg);
    this.makeTokens();
  }

  LudoBoard.prototype.used = function (c) { return this.colors.indexOf(c) !== -1; };

  LudoBoard.prototype.drawBoard = function () {
    var svg = this.svg, self = this;
    el('rect', { x: 0, y: 0, width: 15, height: 15, fill: '#fffdf6' }, svg);
    // yards
    for (var c = 0; c < 4; c++) {
      var o = E.YARD_ORIGIN[c], on = this.used(c), fill = on ? COL[c] : GREY;
      el('rect', { x: o[0], y: o[1], width: 6, height: 6, fill: fill }, svg);
      el('rect', { x: o[0] + 0.9, y: o[1] + 0.9, width: 4.2, height: 4.2, rx: 0.55, fill: '#fffdf6', stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.06 }, svg);
      for (var k = 0; k < 4; k++) {
        var p = E.position(c, -1, k);
        el('circle', { cx: p.x, cy: p.y, r: 0.62, fill: on ? LIGHT[c] : '#e4e8ee', stroke: on ? DARK[c] : '#aab2bf', 'stroke-width': 0.09 }, svg);
      }
    }
    // track cells
    var track = el('g', { class: 'track' }, svg);
    E.TRACK.forEach(function (rc, i) {
      var startOf = E.START.indexOf(i), fill = startOf !== -1 && self.used(startOf) ? COL[startOf] : '#fff';
      if (startOf !== -1 && !self.used(startOf)) fill = '#e4e8ee';
      el('rect', { x: rc[1], y: rc[0], width: 1, height: 1, fill: fill, stroke: '#7a8294', 'stroke-width': 0.05 }, track);
    });
    E.HOME_COLUMN.forEach(function (cells, c) {
      cells.forEach(function (rc) { el('rect', { x: rc[1], y: rc[0], width: 1, height: 1, fill: self.used(c) ? COL[c] : '#e4e8ee', stroke: '#7a8294', 'stroke-width': 0.05 }, track); });
    });
    // stars on safe squares (start cells get a white one)
    Object.keys(E.SAFE).forEach(function (a) {
      a = +a; var rc = E.TRACK[a], isStart = E.START.indexOf(a) !== -1;
      el('polygon', { points: starPoints(rc[1] + 0.5, rc[0] + 0.5, 0.34), fill: isStart && self.used(E.START.indexOf(a)) ? '#fff' : '#9aa3b4', opacity: isStart ? 0.95 : 0.85 }, track);
    });
    // arrows showing where each colour turns into its home column
    [[7, 0, 0], [0, 7, 1], [7, 14, 2], [14, 7, 3]].forEach(function (a) {
      var cx = a[1] + 0.5, cy = a[0] + 0.5, c = a[2], pts;
      if (c === 0) pts = [[cx - .25, cy - .28], [cx - .25, cy + .28], [cx + .3, cy]];
      else if (c === 1) pts = [[cx - .28, cy - .25], [cx + .28, cy - .25], [cx, cy + .3]];
      else if (c === 2) pts = [[cx + .25, cy - .28], [cx + .25, cy + .28], [cx - .3, cy]];
      else pts = [[cx - .28, cy + .25], [cx + .28, cy + .25], [cx, cy - .3]];
      el('polygon', { points: pts.map(function (p) { return p.join(','); }).join(' '), fill: self.used(c) ? COL[c] : '#aab2bf' }, track);
    });
    // centre
    var tri = [['6,6 6,9 7.5,7.5', 0], ['6,6 9,6 7.5,7.5', 1], ['9,6 9,9 7.5,7.5', 2], ['6,9 9,9 7.5,7.5', 3]];
    tri.forEach(function (t) { el('polygon', { points: t[0], fill: self.used(t[1]) ? COL[t[1]] : '#d5dae2', stroke: '#fff', 'stroke-width': 0.07, 'stroke-linejoin': 'round' }, svg); });
    el('circle', { cx: 7.5, cy: 7.5, r: 0.28, fill: '#fff', opacity: 0.9 }, svg);
    el('rect', { x: 0.03, y: 0.03, width: 14.94, height: 14.94, fill: 'none', stroke: '#27304a', 'stroke-width': 0.08 }, svg);
  };

  LudoBoard.prototype.makeTokens = function () {
    var self = this;
    this.colors.forEach(function (c, seat) {
      for (var k = 0; k < 4; k++) {
        var g = el('g', { class: 'tok', 'data-seat': seat, 'data-k': k }, self.layer);
        var sc = el('g', { class: 'tok-scale' }, g), hop = el('g', { class: 'tok-hop' }, sc);
        el('circle', { class: 'halo', cx: 0, cy: -0.02, r: 0.62, fill: 'rgba(255,255,255,.25)', stroke: '#fff', 'stroke-width': 0.09 }, hop);
        el('ellipse', { cx: 0, cy: 0.33, rx: 0.34, ry: 0.13, fill: 'rgba(0,0,0,.3)' }, hop);
        el('rect', { x: -0.31, y: 0.02, width: 0.62, height: 0.3, rx: 0.15, fill: DARK[c] }, hop);
        el('circle', { cx: 0, cy: -0.12, r: 0.33, fill: COL[c], stroke: DARK[c], 'stroke-width': 0.08 }, hop);
        el('circle', { cx: 0, cy: -0.14, r: 0.14, fill: 'rgba(255,255,255,.9)' }, hop);
        el('circle', { cx: -0.13, cy: -0.28, r: 0.06, fill: 'rgba(255,255,255,.85)' }, hop);
        (function (g, seat, k) { g.addEventListener('click', function () { if (g.classList.contains('can') && self.onToken) self.onToken(seat, k); }); })(g, seat, k);
        self.tokens[seat + ':' + k] = g;
      }
    });
  };

  LudoBoard.prototype.place = function (seat, k, x, y, scale) {
    var g = this.tokens[seat + ':' + k];
    g.style.transitionDuration = (0.19 / this.speed) + 's';
    g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    g.firstChild.style.transform = 'scale(' + (scale || 0.92) + ')';
  };

  /** Put every token where the state says it is, spreading tokens that share a square. */
  LudoBoard.prototype.layout = function (state) {
    var self = this, groups = {};
    state.tokens.forEach(function (list, seat) {
      list.forEach(function (p, k) {
        var g = self.tokens[seat + ':' + k], pos = E.position(state.colors[seat], p, k);
        if (!pos) { g.style.display = 'none'; return; }
        g.style.display = ''; g.classList.toggle('home', p === 56);
        var key = pos.x + ',' + pos.y;
        (groups[key] = groups[key] || []).push({ seat: seat, k: k, pos: pos });
      });
    });
    var OFF = { 1: [[0, 0]], 2: [[-0.2, 0.02], [0.2, -0.02]], 3: [[0, -0.2], [-0.22, 0.16], [0.22, 0.16]], 4: [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] };
    Object.keys(groups).forEach(function (key) {
      var list = groups[key], n = Math.min(list.length, 4);
      list.forEach(function (t, i) {
        var o = (OFF[n] || OFF[4])[i % 4], sc = t.pos.home ? 0.6 : (n > 1 ? 0.68 : 0.92);
        self.place(t.seat, t.k, t.pos.x + o[0], t.pos.y + o[1] - (n > 1 ? 0 : 0.0), sc);
      });
    });
  };

  LudoBoard.prototype.setCan = function (seat, ks, enabled) {
    var self = this;
    Object.keys(this.tokens).forEach(function (key) { self.tokens[key].classList.remove('can'); });
    this.svg.classList.toggle('picking', !!enabled);
    if (enabled) ks.forEach(function (k) { self.tokens[seat + ':' + k].classList.add('can'); });
  };
  /** Highlight tokens of other players that cannot be picked (nothing) - kept for symmetry */
  LudoBoard.prototype.clearCan = function () { this.setCan(0, [], false); };

  LudoBoard.prototype.hop = function (g) {
    var h = g.querySelector('.tok-hop');
    h.classList.remove('hop'); void h.getBoundingClientRect(); h.classList.add('hop');
  };

  /** Walk a token along its path one square at a time. */
  LudoBoard.prototype.animateMove = async function (ev, state, sound) {
    var color = state.colors[ev.seat], g = this.tokens[ev.seat + ':' + ev.k], self = this;
    g.parentNode.appendChild(g);                               // draw on top
    g.classList.remove('home');
    for (var i = 0; i < ev.path.length; i++) {
      var pos = E.position(color, ev.path[i], ev.k);
      this.place(ev.seat, ev.k, pos.x, pos.y, pos.home ? 0.6 : 0.95);
      this.hop(g); if (sound) sound(ev.path[i] === 56 ? 'land' : 'step');
      await wait(STEP_MS / this.speed);
    }
  };

  /** Captured tokens fly back to their yard. */
  LudoBoard.prototype.animateCapture = async function (ev, state) {
    var self = this;
    ev.victims.forEach(function (v) {
      var g = self.tokens[v.seat + ':' + v.k], pos = E.position(state.colors[v.seat], -1, v.k);
      g.style.transitionDuration = (0.55 / self.speed) + 's';
      g.classList.add('hit');
      g.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px)';
      g.firstChild.style.transform = 'scale(.92)';
    });
    await wait(620 / this.speed);
    ev.victims.forEach(function (v) { self.tokens[v.seat + ':' + v.k].classList.remove('hit'); });
  };

  /** Colour-coded glow on the active player's yard (also shows whose turn it is on the board). */
  LudoBoard.prototype.setTurn = function (color) {
    this.svg.setAttribute('data-turn', color == null ? '' : color);
  };

  LudoBoard.COL = COL; LudoBoard.DARK = DARK; LudoBoard.LIGHT = LIGHT;
  root.LudoBoard = LudoBoard;
})(typeof self !== 'undefined' ? self : this);
