/**
 * Computer players for Ludo. Pure logic: given a state in the 'move' phase it returns a
 * token index that is guaranteed to be legal.
 *   easy   - random legal token
 *   medium - capture > finish > leave yard > land on safe square > advance, with a little noise
 *   hard   - scores every move (captures, finishing, home column, safety, danger from opponents
 *            right behind the token, progress) and plays the best one
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./ludo-engine.js'));
  else root.LudoAI = factory(root.LudoEngine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  /** How many opposing tokens could land on this track cell with one roll (0 on safe cells). */
  function threat(state, seat, cell) {
    if (E.SAFE[cell]) return 0;
    var t = 0;
    state.colors.forEach(function (c2, s2) {
      if (s2 === seat || state.dropped[s2]) return;
      state.tokens[s2].forEach(function (p) {
        if (p < 0 || p > E.LAST_TRACK) return;
        var d = (cell - E.absIndex(c2, p) + 52) % 52;
        if (d >= 1 && d <= 6 && d <= E.LAST_TRACK - p) t++;
      });
    });
    return t;
  }

  /** What would this move do? */
  function describe(state, k) {
    var seat = state.turn, color = state.colors[seat], p = state.tokens[seat][k];
    var q = E.targetProgress(p, state.dice), cell = E.absIndex(color, q);
    var captured = 0;
    if (q <= E.LAST_TRACK && !E.SAFE[cell]) {
      state.colors.forEach(function (c2, s2) {
        if (s2 === seat || state.dropped[s2]) return;
        state.tokens[s2].forEach(function (t) { if (t >= 0 && t <= E.LAST_TRACK && E.absIndex(c2, t) === cell) captured += 10 + t; });
      });
    }
    return {
      k: k, p: p, q: q, captured: captured, finish: q === E.HOME, leave: p === -1,
      column: q >= E.COLUMN_START && p < E.COLUMN_START, safe: q <= E.LAST_TRACK && !!E.SAFE[cell],
      dangerNow: p >= 0 && p <= E.LAST_TRACK ? threat(state, seat, E.absIndex(color, p)) : 0,
      dangerAfter: q <= E.LAST_TRACK ? threat(state, seat, cell) : 0
    };
  }

  function choose(state, level, rnd) {
    rnd = rnd || Math.random;
    var moves = E.distinctMoves(state);
    if (!moves.length) return -1;
    if (moves.length === 1 || level === 'easy') return moves[Math.floor(rnd() * moves.length)];
    var best = -1, bestScore = -Infinity;
    moves.forEach(function (k) {
      var m = describe(state, k), s;
      if (level === 'medium') {
        s = m.captured ? 100 + m.captured : m.finish ? 80 : m.leave ? 60 : m.column ? 50 : m.safe ? 40 : m.q;
        s += rnd() * 12;
      } else {
        s = m.captured ? 50 + m.captured : 0;
        if (m.finish) s += 60;
        if (m.column) s += 25;
        if (m.safe) s += 14;
        if (m.leave) s += 22;
        s += state.dice * 1.2 + m.q * 0.15;
        s += (m.dangerNow - m.dangerAfter) * 24 - m.dangerAfter * 6;
        s += rnd() * 1.5;
      }
      if (s > bestScore) { bestScore = s; best = k; }
    });
    return best;
  }

  return { choose: choose, describe: describe, threat: threat };
});
