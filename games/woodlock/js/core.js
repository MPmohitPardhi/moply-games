/* WOODLOCK rules: board, screws, planks, solver and validator. No DOM. */
(function (root) {
  'use strict';
  var BOARD = { w: 600, h: 720 }, HOLE_R = 17, COVER_PAD = 11;

  function segDist(px, py, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    var t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0;
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  /* Collision geometry: a plank is a union of capsules (segments with a width). */
  function covers(plank, x, y, pad) {
    var r = plank.w / 2 + (pad === undefined ? COVER_PAD : pad);
    return plank.segs.some(function (s) { return segDist(x, y, s[0], s[1]) < r; });
  }

  /* level = {holes:[[x,y]], planks:[{segs,w,c,pins:[holeIndex]}] (bottom first), screws:[holeIndex]} */
  function Model(level) {
    this.holes = level.holes.map(function (h) { return h.slice(); });
    this.planks = level.planks;
    var self = this;
    this.cover = this.holes.map(function (h) { return self.coverList(h); });
  }
  Model.prototype.coverList = function (h) {
    var out = [];
    this.planks.forEach(function (p, i) { if (covers(p, h[0], h[1])) out.push(i); });
    return out;
  };
  Model.prototype.addHole = function (h) {
    this.holes.push(h.slice()); this.cover.push(this.coverList(h)); return this.holes.length - 1;
  };
  /* A hole is clear when every remaining plank over it is drilled there. */
  Model.prototype.clear = function (s, h) {
    var c = this.cover[h];
    for (var i = 0; i < c.length; i++)
      if (s.alive[c[i]] && this.planks[c[i]].pins.indexOf(h) < 0) return false;
    return true;
  };
  Model.prototype.supported = function (s, p) {
    return this.planks[p].pins.some(function (h) { return s.occ[h]; });
  };
  Model.prototype.start = function (level) {
    var s = { occ: this.holes.map(function () { return 0; }), alive: this.planks.map(function () { return 1; }) };
    level.screws.forEach(function (h) { s.occ[h] = 1; });
    return s;
  };
  Model.prototype.copy = function (s) { return { occ: s.occ.slice(), alive: s.alive.slice() }; };
  Model.prototype.release = function (s) {
    var fell = [];
    for (var p = 0; p < this.planks.length; p++)
      if (s.alive[p] && !this.supported(s, p)) { s.alive[p] = 0; fell.push(p); }
    return fell;
  };
  Model.prototype.canSelect = function (s, h) { return !!s.occ[h] && this.clear(s, h); };
  Model.prototype.canPlace = function (s, h) { return !s.occ[h] && this.clear(s, h); };
  /* Applies a move in place; returns released plank indices, or null if illegal. */
  Model.prototype.move = function (s, from, to) {
    if (from === to || !this.canSelect(s, from) || !this.canPlace(s, to)) return null;
    s.occ[from] = 0; s.occ[to] = 1;
    return this.release(s);
  };
  Model.prototype.won = function (s) { return s.alive.every(function (a) { return !a; }); };
  Model.prototype.moves = function (s) {
    var from = [], to = [], out = [];
    for (var h = 0; h < this.holes.length; h++) {
      if (!this.clear(s, h)) continue;
      (s.occ[h] ? from : to).push(h);
    }
    from.forEach(function (f) { to.forEach(function (t) { out.push([f, t]); }); });
    return out;
  };
  /* Lower bound: every screw still holding a plank has to move at least once. */
  Model.prototype.bound = function (s) {
    var used = {}, n = 0, alive = 0;
    for (var p = 0; p < this.planks.length; p++) {
      if (!s.alive[p]) continue;
      alive++;
      this.planks[p].pins.forEach(function (h) { if (s.occ[h] && !used[h]) { used[h] = 1; n++; } });
    }
    return { screws: n, planks: alive };
  };

  /* Weighted A* search. Returns {solution:[[from,to]]|null, exhausted:bool, nodes}.
     exhausted=true with no solution proves the position cannot be solved. */
  Model.prototype.solve = function (state, limit, weight) {
    var self = this; limit = limit || 6000; weight = weight || 2.5;
    var heap = [], seen = new Set(), nodes = 0;
    function key(s) { return s.occ.join('') + s.alive.join(''); }
    function push(n) {
      heap.push(n); var i = heap.length - 1;
      while (i > 0) { var p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; }
      heap[i] = n;
    }
    function pop() {
      var top = heap[0], last = heap.pop();
      if (heap.length) {
        var i = 0;
        for (;;) {
          var c = i * 2 + 1; if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
          if (heap[c].f >= last.f) break; heap[i] = heap[c]; i = c;
        }
        heap[i] = last;
      }
      return top;
    }
    function path(n) { var out = []; while (n.m) { out.unshift(n.m); n = n.up; } return out; }
    if (self.won(state)) return { solution: [], exhausted: false, nodes: 0 };
    push({ s: self.copy(state), g: 0, f: 0 });
    seen.add(key(state));
    while (heap.length) {
      if (nodes++ >= limit) return { solution: null, exhausted: false, nodes: nodes };
      var n = pop(), ms = self.moves(n.s);
      for (var i = 0; i < ms.length; i++) {
        var s = self.copy(n.s); self.move(s, ms[i][0], ms[i][1]);
        var k = key(s); if (seen.has(k)) continue; seen.add(k);
        var c = { s: s, g: n.g + 1, m: ms[i], up: n };
        if (self.won(s)) return { solution: path(c), exhausted: false, nodes: nodes };
        var b = self.bound(s);
        c.f = c.g + weight * (b.screws + 0.6 * b.planks) + i * 1e-5;
        push(c);
      }
    }
    return { solution: null, exhausted: true, nodes: nodes };
  };

  /* Structural checks plus a full replay of the stored solution. */
  function validate(level) {
    var errs = [], m = new Model(level), n = m.holes.length;
    if (!level.planks.length) errs.push('no planks');
    m.holes.forEach(function (h, i) {
      if (h[0] < 20 || h[1] < 20 || h[0] > BOARD.w - 20 || h[1] > BOARD.h - 20) errs.push('hole ' + i + ' off board');
      for (var j = 0; j < i; j++)
        if (Math.hypot(h[0] - m.holes[j][0], h[1] - m.holes[j][1]) < HOLE_R * 2.2) errs.push('holes overlap ' + j + '/' + i);
    });
    var occ = {};
    level.screws.forEach(function (h) {
      if (h < 0 || h >= n) errs.push('screw hole missing');
      if (occ[h]) errs.push('two screws in hole ' + h); occ[h] = 1;
    });
    level.planks.forEach(function (p, i) {
      p.pins.forEach(function (h) {
        if (!m.holes[h] || !covers(p, m.holes[h][0], m.holes[h][1], 0)) errs.push('pin outside plank ' + i);
      });
      if (!p.pins.some(function (h) { return occ[h]; })) errs.push('plank ' + i + ' starts unsupported');
    });
    /* a screw cannot pass through an undrilled plank lower than a plank it holds */
    level.screws.forEach(function (h) {
      var top = -1;
      level.planks.forEach(function (p, i) { if (p.pins.indexOf(h) >= 0) top = i; });
      m.cover[h].forEach(function (i) {
        if (level.planks[i].pins.indexOf(h) < 0 && i < top) errs.push('screw ' + h + ' pierces plank ' + i);
      });
    });
    if (!errs.length) {
      var s = m.start(level);
      (level.solution || []).forEach(function (mv, i) {
        if (m.move(s, mv[0], mv[1]) === null) errs.push('illegal solution step ' + i);
      });
      if (!m.won(s)) errs.push('stored solution does not clear the board');
    }
    return errs;
  }

  var api = { BOARD: BOARD, HOLE_R: HOLE_R, Model: Model, covers: covers, validate: validate };
  if (typeof module !== 'undefined') module.exports = api; else root.WLCore = api;
})(this);
