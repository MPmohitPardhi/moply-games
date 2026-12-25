/**
 * Ludo rules engine (pure logic, no DOM).
 *
 * The whole game is a plain, JSON-serialisable state object plus a deterministic
 * `applyAction(state, action)` function. That is what makes online play simple and
 * honest: every client applies the same ordered action list and ends with the same state.
 * Dice values come from a seeded function of (seed, rollCount), so nobody can pick a roll.
 *
 * Board model
 *   colours (corner / turn order, clockwise): 0 red (top-left), 1 green (top-right),
 *                                             2 yellow (bottom-right), 3 blue (bottom-left)
 *   main track: 52 cells, index 0 = red start cell
 *   token progress:  -2 removed (player left)   -1 in yard
 *                    0..50 main track (0 = own start cell, 50 = last cell before home column)
 *                    51..55 home column          56 home
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LudoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLOR_NAMES = ['Red', 'Green', 'Yellow', 'Blue'];
  var START = [0, 13, 26, 39];
  var HOME = 56, COLUMN_START = 51, LAST_TRACK = 50;

  // [row, col] of the 52 shared cells, clockwise, starting at red's start cell.
  var TRACK = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0]
  ];
  var HOME_COLUMN = [
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
  ];
  // start cells and the star cell 8 steps after each start are safe
  var SAFE = {};
  START.forEach(function (s) { SAFE[s] = true; SAFE[(s + 8) % 52] = true; });

  var YARD_ORIGIN = [[0, 0], [9, 0], [9, 9], [0, 9]];            // [x, y] in cell units
  var YARD_SPOTS = [[2, 2], [4, 2], [2, 4], [4, 4]];
  var HOME_BASE = [[6.62, 7.5], [7.5, 6.62], [8.38, 7.5], [7.5, 8.38]];
  var HOME_OFFS = [[-0.16, -0.2], [-0.16, 0.2], [0.16, -0.2], [0.16, 0.2]];
  // which corners are used for N players
  var SEATING = { 1: [0], 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };

  /* ---------------- deterministic dice ---------------- */
  // 32-bit integer mixer (mulberry32 finaliser). Kept integer end-to-end so every bit of the seed matters.
  function hash32(a) {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }
  function rollValue(seed, n) {
    var h = hash32(hash32(seed | 0) + Math.imul(n + 1, 0x9E3779B1));
    return 1 + Math.floor(h / 4294967296 * 6);
  }

  /* ---------------- geometry helpers ---------------- */
  function absIndex(color, progress) {
    return progress >= 0 && progress <= LAST_TRACK ? (START[color] + progress) % 52 : -1;
  }
  /** Position of a token in board units (cell centre = col + .5, row + .5). null = not drawn. */
  function position(color, progress, k) {
    if (progress === -2) return null;
    if (progress === -1) return { x: YARD_ORIGIN[color][0] + YARD_SPOTS[k][0], y: YARD_ORIGIN[color][1] + YARD_SPOTS[k][1], yard: true };
    if (progress <= LAST_TRACK) { var c = TRACK[absIndex(color, progress)]; return { x: c[1] + 0.5, y: c[0] + 0.5 }; }
    if (progress < HOME) { var h = HOME_COLUMN[color][progress - COLUMN_START]; return { x: h[1] + 0.5, y: h[0] + 0.5 }; }
    return { x: HOME_BASE[color][0] + HOME_OFFS[k][0], y: HOME_BASE[color][1] + HOME_OFFS[k][1], home: true };
  }

  /* ---------------- state ---------------- */
  function createGame(opts) {
    var colors = opts.colors.slice().sort(function (a, b) { return a - b; });
    return {
      game: 'ludo', seed: opts.seed | 0, rollCount: 0, colors: colors,
      tokens: colors.map(function () { return [-1, -1, -1, -1]; }),
      dropped: colors.map(function () { return false; }),
      turn: 0, phase: 'roll', dice: null, sixes: 0,
      over: false, winner: -1, reason: '', moves: 0
    };
  }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }

  function nextActive(state, from) {
    var n = state.colors.length;
    for (var i = 1; i <= n; i++) { var c = (from + i) % n; if (!state.dropped[c]) return c; }
    return from;
  }
  function passTurn(state, ev) {
    state.sixes = 0; state.dice = null; state.phase = 'roll';
    state.turn = nextActive(state, state.turn);
    ev.push({ type: 'turn', seat: state.turn });
  }

  /* ---------------- moves ---------------- */
  function targetProgress(p, dice) {
    if (p === -2 || p === HOME) return null;
    if (p === -1) return dice === 6 ? 0 : null;
    return p + dice <= HOME ? p + dice : null;
  }
  /** Every token index that may legally move with the current dice. */
  function legalMoves(state) {
    if (state.phase !== 'move' || state.dice == null) return [];
    var out = [], t = state.tokens[state.turn];
    for (var k = 0; k < 4; k++) if (targetProgress(t[k], state.dice) != null) out.push(k);
    return out;
  }
  /** Same as legalMoves but tokens on identical squares count once (they are interchangeable). */
  function distinctMoves(state) {
    var seen = {}, out = [], t = state.tokens[state.turn];
    legalMoves(state).forEach(function (k) { if (!seen[t[k]]) { seen[t[k]] = 1; out.push(k); } });
    return out;
  }

  function doRoll(state) {
    var seat = state.turn, v = rollValue(state.seed, state.rollCount++), ev = [{ type: 'roll', seat: seat, value: v }];
    state.dice = v;
    if (v === 6) {
      state.sixes++;
      if (state.sixes >= 3) { ev.push({ type: 'triple-six', seat: seat }); passTurn(state, ev); return ev; }
    } else state.sixes = 0;
    state.phase = 'move';
    var moves = distinctMoves(state);
    if (!moves.length) {
      ev.push({ type: 'no-move', seat: seat });
      if (v === 6) { state.phase = 'roll'; state.dice = null; ev.push({ type: 'turn', seat: seat }); }
      else passTurn(state, ev);
      return ev;
    }
    ev.push({ type: 'await-move', seat: seat, moves: moves });
    return ev;
  }

  function doMove(state, k) {
    var seat = state.turn, color = state.colors[seat], d = state.dice;
    var p = state.tokens[seat][k], q = targetProgress(p, d), ev = [];
    var path = [];
    if (p === -1) path.push(0); else for (var i = p + 1; i <= q; i++) path.push(i);
    state.tokens[seat][k] = q; state.moves++;
    ev.push({ type: 'move', seat: seat, k: k, from: p, to: q, path: path });

    var victims = [];
    if (q <= LAST_TRACK) {
      var a = absIndex(color, q);
      if (!SAFE[a]) {
        state.colors.forEach(function (c2, s2) {
          if (s2 === seat || state.dropped[s2]) return;
          for (var j = 0; j < 4; j++) {
            var t = state.tokens[s2][j];
            if (t >= 0 && t <= LAST_TRACK && absIndex(c2, t) === a) { victims.push({ seat: s2, k: j, from: t }); state.tokens[s2][j] = -1; }
          }
        });
      }
    }
    if (victims.length) ev.push({ type: 'capture', seat: seat, victims: victims });
    if (q === HOME) ev.push({ type: 'home', seat: seat, k: k });

    if (state.tokens[seat].every(function (t) { return t === HOME; })) {
      state.over = true; state.winner = seat; state.phase = 'over'; state.dice = null;
      ev.push({ type: 'win', seat: seat, reason: 'home' });
      return ev;
    }
    var bonus = d === 6 || victims.length > 0 || q === HOME;
    if (bonus) {
      if (d !== 6) state.sixes = 0;
      state.phase = 'roll'; state.dice = null;
      ev.push({ type: 'turn', seat: seat, bonus: true });
    } else passTurn(state, ev);
    return ev;
  }

  function doDrop(state, seat) {
    if (state.over || state.dropped[seat]) return null;
    var ev = [{ type: 'drop', seat: seat }];
    state.dropped[seat] = true; state.tokens[seat] = [-2, -2, -2, -2];
    var active = [];
    state.dropped.forEach(function (d, i) { if (!d) active.push(i); });
    if (active.length <= 1) {
      state.over = true; state.phase = 'over'; state.dice = null; state.reason = 'forfeit';
      state.winner = active.length ? active[0] : -1;
      if (state.winner >= 0) ev.push({ type: 'win', seat: state.winner, reason: 'forfeit' });
    } else if (state.turn === seat) passTurn(state, ev);
    return ev;
  }

  /**
   * Apply one action. Returns an event list, or null if the action is not valid right now
   * (wrong player, wrong phase, illegal token...). Invalid actions never change the state.
   *   {t:'roll', s:seat}   {t:'move', s:seat, k:token}   {t:'drop'|'leave', s:seat}
   */
  function applyAction(state, a) {
    if (!a || typeof a.s !== 'number' || a.s < 0 || a.s >= state.colors.length) return null;
    if (a.t === 'drop' || a.t === 'leave') return doDrop(state, a.s);
    if (state.over || a.s !== state.turn) return null;
    if (a.t === 'roll') return state.phase === 'roll' ? doRoll(state) : null;
    if (a.t === 'move') return state.phase === 'move' && legalMoves(state).indexOf(a.k) !== -1 ? doMove(state, a.k) : null;
    return null;
  }

  /** Final standings: winner first, then by tokens home and total progress. */
  function standings(state) {
    var rows = state.colors.map(function (c, s) {
      var t = state.tokens[s];
      return { seat: s, color: c, home: t.filter(function (x) { return x === HOME; }).length,
        progress: t.reduce(function (a, x) { return a + Math.max(0, x); }, 0), dropped: state.dropped[s] };
    });
    rows.sort(function (a, b) {
      if (a.seat === state.winner) return -1; if (b.seat === state.winner) return 1;
      if (a.dropped !== b.dropped) return a.dropped ? 1 : -1;
      return b.home - a.home || b.progress - a.progress;
    });
    return rows;
  }

  return {
    COLOR_NAMES: COLOR_NAMES, START: START, TRACK: TRACK, HOME_COLUMN: HOME_COLUMN, SAFE: SAFE, SEATING: SEATING,
    YARD_ORIGIN: YARD_ORIGIN, YARD_SPOTS: YARD_SPOTS, HOME: HOME, LAST_TRACK: LAST_TRACK, COLUMN_START: COLUMN_START,
    rollValue: rollValue, absIndex: absIndex, position: position, createGame: createGame, clone: clone,
    legalMoves: legalMoves, distinctMoves: distinctMoves, targetProgress: targetProgress,
    applyAction: applyAction, standings: standings
  };
});
