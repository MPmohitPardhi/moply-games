/**
 * Online multiplayer: rooms, matchmaking and an ordered action log.
 *
 * This module has no idea which database it talks to. It only needs an "adapter":
 *
 *   adapter.uid                                   string, unique per player
 *   adapter.now()                                 ms, (server) time
 *   adapter.get(path)                  -> Promise<value|null>
 *   adapter.set(path, value)           -> Promise
 *   adapter.remove(path)               -> Promise
 *   adapter.transaction(path, fn)      -> Promise<{committed, value}>   fn(current) returns new value or undefined to abort
 *   adapter.listen(path, cb)           -> unsubscribe   cb(value) on every change
 *   adapter.listenChildren(path, cb)   -> unsubscribe   cb(key, value) for each existing + new child
 *   adapter.onDisconnectSet(path, v)   -> cancel()      write v when this client drops off
 *   adapter.onDisconnectRemove(path)   -> cancel()
 *
 * firebase-adapter.js implements it on Firebase Realtime Database (the real backend).
 *
 * Data layout
 *   rooms/<CODE>/lobby     {game, host, max, public, status:'waiting'|'playing', seed, createdAt, players:{uid:{name,seat}}}
 *   rooms/<CODE>/presence  {uid:true|false}
 *   rooms/<CODE>/actions   {000000:{...}, 000001:{...}}   append-only, every client applies them in order
 *   matchmaking/<game>_<n>/<CODE> = createdAt             open public rooms for quick match
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LudoNet = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var CODE_LEN = 5;
  var HOST_GONE_MS = 6000;      // waiting-room host offline this long => room is abandoned
  var MERGE_POLL_MS = 3000;     // lonely public host looks for an older open room this often

  function randomCode(rnd) {
    var s = '';
    for (var i = 0; i < CODE_LEN; i++) s += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
    return s;
  }
  function normaliseCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function pad(n) { return ('000000' + n).slice(-6); }
  function fail(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  function count(o) { return o ? Object.keys(o).length : 0; }

  function createSession(adapter, opts) {
    opts = opts || {};
    var rnd = opts.random || Math.random;
    var uid = adapter.uid;
    var game = opts.game, myName = opts.name || 'Player';
    var handlers = {};
    var S = { uid: uid, code: null, lobby: null, presence: {}, started: false, closed: false };
    var unsubs = [], cancels = [], timers = [];
    var next = 0, buffer = {}, waiters = [];

    function emit(ev, a) { (handlers[ev] || []).slice().forEach(function (h) { try { h(a); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }); }
    S.on = function (ev, h) { (handlers[ev] = handlers[ev] || []).push(h); return S; };

    var lobbyPath = function (c) { return 'rooms/' + (c || S.code) + '/lobby'; };
    var presencePath = function (c) { return 'rooms/' + (c || S.code) + '/presence'; };
    var actionsPath = function (c) { return 'rooms/' + (c || S.code) + '/actions'; };
    var indexPath = function (g, n) { return 'matchmaking/' + g + '_' + n; };

    function players(lobby) {
      var o = (lobby && lobby.players) || {};
      return Object.keys(o).map(function (u) {
        return { uid: u, name: o[u].name, seat: o[u].seat, online: S.presence[u] !== false, you: u === uid, host: lobby.host === u };
      }).sort(function (a, b) { return a.seat - b.seat; });
    }
    S.players = function () { return players(S.lobby); };
    Object.defineProperty(S, 'isHost', { get: function () { return !!S.lobby && S.lobby.host === uid; } });
    Object.defineProperty(S, 'mySeat', { get: function () {
      var list = S.players();
      for (var i = 0; i < list.length; i++) if (list[i].you) return i;
      return -1; } });

    function clearTimers() { timers.forEach(clearInterval); timers = []; }
    function detach() {
      unsubs.forEach(function (u) { try { u(); } catch (e) { /* ignore */ } }); unsubs = [];
      cancels.forEach(function (c) { try { c(); } catch (e) { /* ignore */ } }); cancels = [];
      clearTimers();
    }

    /* ---------- lobby / presence listeners ---------- */
    var hostGoneSince = 0;
    function attach(code) {
      S.code = code; S.lobby = null; S.presence = {}; S.started = false; next = 0; buffer = {}; hostGoneSince = 0;
      adapter.set(presencePath(code) + '/' + uid, true);
      cancels.push(adapter.onDisconnectSet(presencePath(code) + '/' + uid, false));
      unsubs.push(adapter.listen(presencePath(code), function (v) { S.presence = v || {}; emit('lobby', snapshot()); checkHost(); }));
      unsubs.push(adapter.listen(lobbyPath(code), onLobby));
      timers.push(setInterval(checkHost, 1500));
    }
    function snapshot() {
      var l = S.lobby || {};
      return { code: S.code, game: l.game, max: l.max, status: l.status, isPublic: !!l.public, host: l.host, players: players(S.lobby), isHost: S.isHost };
    }
    function onLobby(v) {
      if (S.closed) return;
      if (v === null || v === undefined) {
        if (S.code) { var was = S.started; shutdown(); emit('closed', { reason: was ? 'room-removed' : 'room-closed' }); }
        return;
      }
      S.lobby = v;
      if (!v.players || !v.players[uid]) {                     // we were removed
        if (!S.started) { shutdown(); emit('closed', { reason: 'removed' }); }
        return;
      }
      emit('lobby', snapshot());
      if (v.status === 'waiting' && count(v.players) >= v.max) tryStart(false);
      if (v.status === 'playing' && !S.started) begin();
    }
    function checkHost() {
      var l = S.lobby;
      if (!l || S.started || l.status !== 'waiting' || l.host === uid) return;
      if (S.presence[l.host] === false) {
        hostGoneSince = hostGoneSince || Date.now();
        if (Date.now() - hostGoneSince > HOST_GONE_MS) { leaveRoom(false); emit('closed', { reason: 'host-left' }); }
      } else hostGoneSince = 0;
    }

    /* ---------- starting ---------- */
    function tryStart(force) {
      var code = S.code, max = S.lobby && S.lobby.max;
      return adapter.transaction(lobbyPath(code), function (cur) {
        if (!cur || cur.status !== 'waiting') return undefined;
        var n = count(cur.players);
        if (force ? n < 2 : n < cur.max) return undefined;
        cur.status = 'playing'; cur.seed = Math.floor(rnd() * 2147483647); cur.startedAt = adapter.now();
        return cur;
      }).then(function (r) {
        if (r.committed && S.lobby && S.lobby.public) adapter.remove(indexPath(S.lobby.game, max) + '/' + code);
        return r.committed;
      });
    }
    S.startNow = function () { return S.isHost ? tryStart(true) : Promise.resolve(false); };

    function begin() {
      S.started = true;
      clearTimers();
      var list = S.players();
      seatUid = list.map(function (p) { return p.uid; });
      var me = S.mySeat;
      unsubs.push(adapter.listenChildren(actionsPath(), function (key, val) {
        buffer[parseInt(key, 10)] = val; flush();
      }));
      emit('start', { code: S.code, seed: S.lobby.seed, players: list, mySeat: me, game: S.lobby.game });
    }
    // Actions carry the sender's uid. Everyone discards actions whose sender does not own the seat they claim,
    // so a player cannot roll or move for somebody else.
    var seatUid = [];
    function validSender(a) {
      if (!a || typeof a.s !== 'number' || !a.u) return false;
      if (a.t === 'roll' || a.t === 'move' || a.t === 'leave') return seatUid[a.s] === a.u;
      if (a.t === 'drop') return seatUid.indexOf(a.u) !== -1 && seatUid[a.s] !== a.u;
      return false;
    }
    function flush() {
      while (Object.prototype.hasOwnProperty.call(buffer, next)) {
        var a = buffer[next]; delete buffer[next];
        var seq = next++;
        if (validSender(a)) emit('action', { seq: seq, action: a });
        waiters = waiters.filter(function (w) { if (next > w.seq) { w.resolve(); return false; } return true; });
      }
    }
    function waitPast(seq) { return next > seq ? Promise.resolve() : new Promise(function (resolve) { waiters.push({ seq: seq, resolve: resolve }); }); }

    /** Append an action to the shared log. `stillValid()` is re-checked if another client wrote first. */
    S.send = function (action, stillValid) {
      action = JSON.parse(JSON.stringify(action)); action.u = uid;
      function attempt() {
        if (S.closed || !S.code) return Promise.resolve(false);
        if (stillValid && !stillValid()) return Promise.resolve(false);
        var seq = next;
        return adapter.transaction(actionsPath() + '/' + pad(seq), function (cur) { return cur === null || cur === undefined ? action : undefined; })
          .then(function (r) { return r.committed ? true : waitPast(seq).then(attempt); });
      }
      return attempt();
    };

    /* ---------- create / join ---------- */
    function joinTx(code) {
      return adapter.transaction(lobbyPath(code), function (cur) {
        if (!cur || cur.status !== 'waiting' || cur.game !== game) return undefined;
        var pl = cur.players || {};
        if (pl[uid]) return cur;
        if (count(pl) >= cur.max) return undefined;
        var used = {}; Object.keys(pl).forEach(function (u) { used[pl[u].seat] = true; });
        var seat = 0; while (used[seat]) seat++;
        pl[uid] = { name: myName, seat: seat }; cur.players = pl;
        return cur;
      });
    }
    S.joinRoom = function (raw) {
      var code = normaliseCode(raw);
      if (code.length !== CODE_LEN) return Promise.reject(fail('bad-code', 'Room codes have ' + CODE_LEN + ' characters'));
      return joinTx(code).then(function (r) {
        if (r.committed) { attach(code); return code; }
        return adapter.get(lobbyPath(code)).then(function (cur) {
          if (!cur) throw fail('not-found', 'No room with that code');
          if (cur.game !== game) throw fail('wrong-game', 'That room is for a different game');
          if (cur.status !== 'waiting') throw fail('started', 'That game has already started');
          throw fail('full', 'That room is full');
        });
      });
    };
    S.createRoom = function (o) {
      o = o || {};
      var max = o.max || 4, isPublic = !!o.isPublic;
      function tryCreate(tries) {
        var code = randomCode(rnd);
        return adapter.transaction(lobbyPath(code), function (cur) {
          if (cur) return undefined;
          var pl = {}; pl[uid] = { name: myName, seat: 0 };
          return { game: game, host: uid, max: max, public: isPublic, status: 'waiting', createdAt: adapter.now(), players: pl };
        }).then(function (r) {
          if (!r.committed) { if (tries > 8) throw fail('busy', 'Could not create a room'); return tryCreate(tries + 1); }
          attach(code);
          if (isPublic) {
            var ip = indexPath(game, max) + '/' + code;
            adapter.set(ip, r.value.createdAt);
            cancels.push(adapter.onDisconnectRemove(ip));
            timers.push(setInterval(function () { mergeIntoOlder(max); }, MERGE_POLL_MS));
          }
          return code;
        });
      }
      return tryCreate(0);
    };

    /** Random matchmaking: join the oldest open public room of this size, else open one. */
    S.quickMatch = function (o) {
      var max = o.max;
      return adapter.get(indexPath(game, max)).then(function (idx) {
        idx = idx || {};
        var codes = Object.keys(idx).sort(function (a, b) { return idx[a] - idx[b] || (a < b ? -1 : 1); });
        function step(i) {
          if (i >= codes.length) return S.createRoom({ max: max, isPublic: true });
          return joinTx(codes[i]).then(function (r) {
            if (r.committed) { attach(codes[i]); return codes[i]; }
            return adapter.get(lobbyPath(codes[i])).then(function (cur) {
              if (!cur || cur.status !== 'waiting') adapter.remove(indexPath(game, max) + '/' + codes[i]);
              return step(i + 1);
            });
          });
        }
        return step(0);
      });
    };
    // Two players who opened rooms at the same moment: the newer (lonely) host moves into the older room.
    function mergeIntoOlder(max) {
      var l = S.lobby;
      if (!l || S.started || !S.isHost || count(l.players) > 1 || l.status !== 'waiting') return;
      var mine = S.code;
      adapter.get(indexPath(game, max)).then(function (idx) {
        idx = idx || {};
        var older = Object.keys(idx).filter(function (c) { return c !== mine && (idx[c] < l.createdAt || (idx[c] === l.createdAt && c < mine)); })
          .sort(function (a, b) { return idx[a] - idx[b] || (a < b ? -1 : 1); });
        (function step(i) {
          if (i >= older.length || S.started || !S.code || S.code !== mine) return;
          joinTx(older[i]).then(function (r) {
            if (!r.committed) { adapter.get(lobbyPath(older[i])).then(function (cur) { if (!cur || cur.status !== 'waiting') adapter.remove(indexPath(game, max) + '/' + older[i]); }); return step(i + 1); }
            var target = older[i];
            detach();
            adapter.remove(lobbyPath(mine)); adapter.remove(indexPath(game, max) + '/' + mine); adapter.remove(presencePath(mine));
            attach(target);
          });
        })(0);
      });
    }

    /* ---------- leaving ---------- */
    function shutdown() { detach(); var c = S.code; S.code = null; S.lobby = null; S.started = false; return c; }
    function leaveRoom(announce) {
      var code = S.code, lobby = S.lobby;
      if (!code) return Promise.resolve();
      var wasStarted = S.started;
      detach(); S.code = null; S.lobby = null; S.started = false;
      var jobs = [adapter.set(presencePath(code) + '/' + uid, false)];
      if (!wasStarted && lobby) {
        if (lobby.host === uid) {              // host leaves a waiting room: dissolve it
          jobs.push(adapter.remove(lobbyPath(code)));
          if (lobby.public) jobs.push(adapter.remove(indexPath(lobby.game, lobby.max) + '/' + code));
        } else {
          jobs.push(adapter.transaction(lobbyPath(code), function (cur) {
            if (!cur || cur.status !== 'waiting' || !cur.players || !cur.players[uid]) return undefined;
            delete cur.players[uid]; if (!count(cur.players)) cur.players = null; return cur;
          }));
        }
      }
      return Promise.all(jobs).then(function () { /* done */ });
    }
    S.leave = function () { return leaveRoom(true); };
    S.destroy = function () { S.closed = true; return leaveRoom(false); };

    return S;
  }

  return { createSession: createSession, normaliseCode: normaliseCode, randomCode: randomCode, CODE_LEN: CODE_LEN, ALPHABET: ALPHABET };
});
