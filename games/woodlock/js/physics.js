/* Released planks fall under gravity with spin. Fixed 120 Hz step. Visual only:
   the rules engine removes them from play the moment they are released. */
(function (root) {
  'use strict';
  var STEP = 1 / 120, G = 2200, FLOOR = 735;
  function Physics() { this.bodies = []; this.acc = 0; }
  Physics.prototype.add = function (sprite, push, delay) {
    this.bodies.push({ s: sprite, x: sprite.x + sprite.w / 2, y: sprite.y + sprite.h / 2, vx: push * 70, vy: -140,
      a: 0, va: push * 1.6, delay: delay || 0, hit: false });
  };
  Physics.prototype.update = function (dt, onImpact) {
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.bodies.forEach(function (b) {
        if (b.delay > 0) { b.delay -= STEP; return; }
        b.vy += G * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.a += b.va * STEP;
        /* side walls of the board */
        if (b.x < 30 || b.x > 570) { b.vx *= -0.5; b.x = Math.max(30, Math.min(570, b.x)); }
        var half = Math.abs(Math.sin(b.a)) * b.s.w / 2 + Math.abs(Math.cos(b.a)) * b.s.h / 2;
        if (!b.hit && b.y + half >= FLOOR) { b.hit = true; b.vy = -Math.min(420, b.vy * 0.28); b.va *= 1.8; onImpact(); }
      });
      this.bodies = this.bodies.filter(function (b) { return b.y - b.s.h < 820; });
    }
  };
  Physics.prototype.clear = function () { this.bodies = []; this.acc = 0; };
  root.WLPhysics = Physics;
})(this);
