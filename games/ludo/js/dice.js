/**
 * 3D CSS dice. `roll(value)` spins the cube and settles on the given face; the value always comes from
 * the game engine, the animation never decides anything.
 */
(function (root) {
  'use strict';
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // cube rotation (x, y) that brings face n to the front
  var FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };

  function Dice() {
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'dice'; el.setAttribute('aria-label', 'Dice');
    var html = '<span class="cube">';
    for (var f = 1; f <= 6; f++) {
      html += '<span class="face f' + f + '">';
      for (var i = 0; i < 9; i++) html += '<i class="' + (PIPS[f].indexOf(i) !== -1 ? 'pip' : '') + '"></i>';
      html += '</span>';
    }
    el.innerHTML = html + '</span>';
    this.el = el; this.cube = el.firstChild; this.ax = -20; this.ay = 25; this.value = null;
    this.apply(false);
  }
  Dice.prototype.apply = function (animate, ms) {
    this.cube.style.transition = animate ? 'transform ' + (ms || 800) + 'ms cubic-bezier(.2,.8,.25,1)' : 'none';
    this.cube.style.transform = 'rotateX(' + this.ax + 'deg) rotateY(' + this.ay + 'deg)';
  };
  /** Show a value instantly (no animation). */
  Dice.prototype.set = function (v) {
    this.value = v;
    if (v) { var f = FACE[v]; this.ax = f[0] - 12; this.ay = f[1] + 14; } else { this.ax = -20; this.ay = 25; }
    this.apply(false);
  };
  Dice.prototype.roll = function (v, speed) {
    var self = this, ms = Math.round(820 * (speed || 1));
    var f = FACE[v];
    var tx = f[0] + 360 * (2 + Math.floor(Math.random() * 2)), ty = f[1] + 360 * (2 + Math.floor(Math.random() * 2));
    this.ax = this.ax - (this.ax % 360) + tx; this.ay = this.ay - (this.ay % 360) + ty;
    this.value = v;
    this.el.classList.add('rolling');
    void this.cube.offsetWidth;
    this.apply(true, ms);
    return new Promise(function (resolve) {
      setTimeout(function () { self.el.classList.remove('rolling'); resolve(); }, ms + 60);
    });
  };
  root.LudoDice = Dice;
})(typeof self !== 'undefined' ? self : this);
