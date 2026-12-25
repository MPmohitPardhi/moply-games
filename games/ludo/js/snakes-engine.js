/**
 * Snakes & Ladders rules engine (pure logic, no DOM). Same shape as the Ludo engine:
 * serialisable state + deterministic applyAction(), so computer, pass-n-play and online
 * games all run on the same code.
 *
 * Rules: 2-6 players, start off the board (0), land exactly on 100 to win (an overshoot
 * means you stay put), ladders climb, snakes slide down, a 6 gives another roll and a
 * third 6 in a row forfeits the move.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./ludo-engine.js'));
  else root.SnakesEngine = factory(root.LudoEngine);
})(typeof self !== 'undefined' ? self : this, function (L) {
  'use strict';

  var COLOR_NAMES = ['Red', 'Green', 'Yellow', 'Blue', 'Purple', 'Orange'];
  var LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
  var SNAKES = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };

  /** Cell number (1-100) -> board unit centre; 1 is bottom-left, rows zig-zag. 0 = just below cell 1. */
  function cellXY(n) {
    if (n <= 0) return { x: 0.5, y: 10.35 };
    var r = Math.floor((n - 1) / 10), c = (n - 1) % 10;
    if (r % 2 === 1) c = 9 - c;
    return { x: c + 0.5, y: 9 - r + 0.5 };
  }

  function createGame(opts) {
    var n = opts.players;
    return {
      game: 'snakes', seed: opts.seed | 0, rollCount: 0, n: n,
      pos: Array.apply(null, Array(n)).map(function () { return 0; }),
      dropped: Array.apply(null, Array(n)).map(function () { return false; }),
      turn: 0, phase: 'roll', dice: null, sixes: 0, over: false, winner: -1, reason: '', moves: 0
    };
  }
  function nextActive(state, from) {
    for (var i = 1; i <= state.n; i++) { var c = (from + i) % state.n; if (!state.dropped[c]) return c; }
    return from;
  }
  function passTurn(state, ev) {
    state.sixes = 0; state.dice = null; state.phase = 'roll';
    state.turn = nextActive(state, state.turn);
    ev.push({ type: 'turn', seat: state.turn });
  }

  function doRoll(state) {
    var seat = state.turn, v = L.rollValue(state.seed, state.rollCount++), ev = [{ type: 'roll', seat: seat, value: v }];
    state.dice = v;
    if (v === 6) {
      state.sixes++;
      if (state.sixes >= 3) { ev.push({ type: 'triple-six', seat: seat }); passTurn(state, ev); return ev; }
    } else state.sixes = 0;

    var from = state.pos[seat], target = from + v;
    if (target > 100) {                       // needs an exact roll
      ev.push({ type: 'bounce', seat: seat });
      if (v === 6) { state.dice = null; ev.push({ type: 'turn', seat: seat, bonus: true }); } else passTurn(state, ev);
      return ev;
    }
    var path = []; for (var i = from + 1; i <= target; i++) path.push(i);
    state.moves++;
    ev.push({ type: 'move', seat: seat, from: from, to: target, path: path });
    var end = target;
    if (LADDERS[target]) { end = LADDERS[target]; ev.push({ type: 'ladder', seat: seat, from: target, to: end }); }
    else if (SNAKES[target]) { end = SNAKES[target]; ev.push({ type: 'snake', seat: seat, from: target, to: end }); }
    state.pos[seat] = end;
    if (end === 100) {
      state.over = true; state.winner = seat; state.phase = 'over'; state.dice = null;
      ev.push({ type: 'win', seat: seat, reason: 'finish' });
      return ev;
    }
    if (v === 6) { state.dice = null; ev.push({ type: 'turn', seat: seat, bonus: true }); } else passTurn(state, ev);
    return ev;
  }

  function doDrop(state, seat) {
    if (state.over || state.dropped[seat]) return null;
    var ev = [{ type: 'drop', seat: seat }];
    state.dropped[seat] = true;
    var active = []; state.dropped.forEach(function (d, i) { if (!d) active.push(i); });
    if (active.length <= 1) {
      state.over = true; state.phase = 'over'; state.reason = 'forfeit'; state.winner = active.length ? active[0] : -1;
      if (state.winner >= 0) ev.push({ type: 'win', seat: state.winner, reason: 'forfeit' });
    } else if (state.turn === seat) passTurn(state, ev);
    return ev;
  }

  /** {t:'roll', s} | {t:'drop'|'leave', s}. Returns events or null when invalid. */
  function applyAction(state, a) {
    if (!a || typeof a.s !== 'number' || a.s < 0 || a.s >= state.n) return null;
    if (a.t === 'drop' || a.t === 'leave') return doDrop(state, a.s);
    if (a.t === 'roll' && !state.over && state.phase === 'roll' && a.s === state.turn) return doRoll(state);
    return null;
  }

  function standings(state) {
    var rows = state.pos.map(function (p, s) { return { seat: s, pos: p, dropped: state.dropped[s] }; });
    rows.sort(function (a, b) {
      if (a.seat === state.winner) return -1; if (b.seat === state.winner) return 1;
      if (a.dropped !== b.dropped) return a.dropped ? 1 : -1;
      return b.pos - a.pos;
    });
    return rows;
  }

  return { COLOR_NAMES: COLOR_NAMES, LADDERS: LADDERS, SNAKES: SNAKES, cellXY: cellXY, createGame: createGame,
    applyAction: applyAction, standings: standings, clone: L.clone };
});
