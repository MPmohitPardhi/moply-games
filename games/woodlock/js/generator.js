/* Seeded layout generator. Every layout it returns has been solved and replayed. */
(function (root) {
  'use strict';
  var Core = typeof module !== 'undefined' ? require('./core.js') : root.WLCore;
  var XS = [80, 190, 300, 410, 520], YS = [80, 173, 266, 360, 453, 546, 640];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  /* Shapes in grid cells: segments and drilled points. */
  var SHAPES = {
    short: { s: [[0,0,1,0]], p: [[0,0],[1,0]] },
    long:  { s: [[0,0,3,0]], p: [[0,0],[3,0],[1,0],[2,0]] },
    mid:   { s: [[0,0,2,0]], p: [[0,0],[2,0],[1,0]] },
    vert:  { s: [[0,0,0,2]], p: [[0,0],[0,2],[0,1]] },
    tall:  { s: [[0,0,0,3]], p: [[0,0],[0,3],[0,1],[0,2]] },
    diag:  { s: [[0,0,2,2]], p: [[0,0],[2,2],[1,1]] },
    diag2: { s: [[2,0,0,2]], p: [[2,0],[0,2],[1,1]] },
    cross: { s: [[0,1,2,1],[1,0,1,2]], p: [[0,1],[2,1],[1,0],[1,2],[1,1]] },
    ell:   { s: [[0,0,0,2],[0,2,2,2]], p: [[0,0],[2,2],[0,2]] },
    ell2:  { s: [[2,0,2,2],[0,2,2,2]], p: [[2,0],[0,2],[2,2]] },
    tee:   { s: [[0,0,2,0],[1,0,1,2]], p: [[0,0],[2,0],[1,2],[1,0]] }
  };
  var ALL = Object.keys(SHAPES);
  /* n planks, screws per plank [min,max], spare holes, allowed shapes */
  var TIERS = [
    { name: 'Beginner', n: [1,2],  k: [1,2], spare: [4,6], shapes: ['short','mid','vert'] },
    { name: 'Easy',     n: [3,5],  k: [2,2], spare: [4,5], shapes: ['short','mid','vert','long','tall'] },
    { name: 'Normal',   n: [4,6],  k: [2,3], spare: [3,4], shapes: ALL.slice(0, 8) },
    { name: 'Medium',   n: [6,7],  k: [2,3], spare: [3,3], shapes: ALL },
    { name: 'Hard',     n: [7,9],  k: [2,3], spare: [2,3], shapes: ALL },
    { name: 'Expert',   n: [8,10], k: [2,3], spare: [2,2], shapes: ALL },
    { name: 'Master',   n: [10,12],k: [2,3], spare: [2,2], shapes: ALL }
  ];
  function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function shuffle(r, a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function attempt(r, tier, planksWanted, spareWanted) {
    var holes = [], index = {}, planks = [], screws = {};
    function hole(x, y) {
      var key = x + ',' + y;
      if (index[key] === undefined) { index[key] = holes.length; holes.push([x, y]); }
      return index[key];
    }
    var used = {};
    for (var tries = 0; planks.length < planksWanted && tries < 250; tries++) {
      var name = tier.shapes[int(r, 0, tier.shapes.length - 1)], sh = SHAPES[name];
      var mw = 0, mh = 0;
      sh.s.forEach(function (s) { mw = Math.max(mw, s[0], s[2]); mh = Math.max(mh, s[1], s[3]); });
      var ox = int(r, 0, XS.length - 1 - mw), oy = int(r, 0, YS.length - 1 - mh);
      var plank = {
        shape: name, w: 58, c: int(r, 0, 3),
        segs: sh.s.map(function (s) { return [[XS[ox + s[0]], YS[oy + s[1]]], [XS[ox + s[2]], YS[oy + s[3]]]]; })
      };
      var sig = JSON.stringify(plank.segs);
      if (used[sig]) continue;
      var k = Math.min(int(r, tier.k[0], tier.k[1]), sh.p.length);
      /* ends first, so planks look naturally fastened */
      var pts = sh.p.slice(0, Math.max(k, 2));
      if (k === 1) pts = [shuffle(r, sh.p.slice(0, 2))[0]];
      if (k > 2 && r() < 0.5) pts = shuffle(r, sh.p.slice()).slice(0, k);
      var pins = pts.map(function (p) { return [XS[ox + p[0]], YS[oy + p[1]]]; });
      /* new plank goes on top: it must not bury every screw of earlier planks forever (checked by solver) */
      plank.pins = pins.map(function (p) { return hole(p[0], p[1]); });
      plank.pins.forEach(function (h) { screws[h] = 1; });
      planks.push(plank); used[sig] = 1;
    }
    if (planks.length < planksWanted) return null;
    /* drop screws that would have to pierce a lower, undrilled plank */
    var bad = Object.keys(screws).map(Number).some(function (h) {
      var top = -1;
      planks.forEach(function (p, i) { if (p.pins.indexOf(h) >= 0) top = i; });
      return planks.some(function (p, i) { return i < top && p.pins.indexOf(h) < 0 && Core.covers(p, holes[h][0], holes[h][1]); });
    });
    if (bad) return null;
    /* spare holes: mostly open, some hidden under planks and revealed later */
    var open = [], hidden = [];
    XS.forEach(function (x) { YS.forEach(function (y) {
      if (index[x + ',' + y] !== undefined) return;
      (planks.some(function (p) { return Core.covers(p, x, y); }) ? hidden : open).push([x, y]);
    }); });
    shuffle(r, open); shuffle(r, hidden);
    if (open.length < spareWanted) return null;
    open.slice(0, spareWanted).concat(hidden.slice(0, planksWanted > 2 ? int(r, 1, 3) : 0))
      .forEach(function (p) { hole(p[0], p[1]); });
    return { holes: holes, planks: planks, screws: Object.keys(screws).map(Number) };
  }

  /* How often does careless play get stuck? Used to rank difficulty. */
  function trapRate(level, r, runs) {
    var m = new Core.Model(level), stuck = 0;
    for (var i = 0; i < runs; i++) {
      var s = m.start(level), n = 0;
      while (!m.won(s) && n++ < level.screws.length * 3) {
        var ms = m.moves(s); if (!ms.length) break;
        var mv = ms[int(r, 0, ms.length - 1)]; m.move(s, mv[0], mv[1]);
      }
      if (!m.won(s)) stuck++;
    }
    return stuck / runs;
  }

  function signature(level) {
    function sig(mirror) {
      return level.planks.map(function (p) {
        return p.segs.map(function (s) {
          return s.map(function (q) { return (mirror ? 600 - q[0] : q[0]) + ':' + q[1]; }).sort().join('-');
        }).sort().join('+');
      }).sort().join('|');
    }
    var a = sig(false), b = sig(true); return a < b ? a : b;
  }

  /* Build one verified level for a tier (0..6). progress 0..1 scales within the tier. */
  function generate(seed, tierIndex, progress, nodeLimit) {
    var r = rng(seed), tier = TIERS[tierIndex];
    var n = Math.round(tier.n[0] + (tier.n[1] - tier.n[0]) * progress);
    var spare = progress < 0.5 ? tier.spare[1] : tier.spare[0];
    for (var i = 0; i < 4000; i++) {
      /* relax gently if a dense layout keeps failing */
      var lvl = attempt(r, tier, Math.max(1, n - Math.floor(i / 900)), spare + Math.floor(i / 600));
      if (!lvl) continue;
      var m = new Core.Model(lvl), s = m.start(lvl);
      if (m.release(m.copy(s)).length || !m.moves(s).length) continue;
      var res = m.solve(s, nodeLimit || 2500);
      if (!res.solution) continue;
      lvl.solution = res.solution;
      if (Core.validate(lvl).length) continue;
      lvl.par = res.solution.length;
      lvl.difficulty = tier.name;
      return lvl;
    }
    return null;
  }

  var api = { TIERS: TIERS, generate: generate, trapRate: trapRate, signature: signature, rng: rng };
  if (typeof module !== 'undefined') module.exports = api; else root.WLGen = api;
})(this);
