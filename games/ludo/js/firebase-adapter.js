/**
 * Firebase Realtime Database adapter for net.js (the real online backend).
 *
 * Online modes need a free Firebase project. Fill in online-config.js (see README steps there),
 * and paste firebase.rules.json into the console. Until then `LudoFirebase.configured()` is false
 * and the game says plainly that online play is not set up - it never pretends.
 *
 * The Firebase SDK is loaded from Google's CDN only when a player opens an online mode.
 */
(function (root) {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var cfg = function () { return (root.LUDO_ONLINE_CONFIG && root.LUDO_ONLINE_CONFIG.firebase) || null; };

  function configured() {
    var c = cfg();
    return !!(c && c.apiKey && c.databaseURL && c.projectId && c.appId && !/YOUR_|REPLACE/i.test(c.apiKey + c.databaseURL));
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true; s.onload = resolve; s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  var sdkPromise;
  function loadSdk() {
    if (root.firebase && root.firebase.database && root.firebase.auth) return Promise.resolve();
    if (!sdkPromise) sdkPromise = loadScript(SDK + 'firebase-app-compat.js')
      .then(function () { return Promise.all([loadScript(SDK + 'firebase-auth-compat.js'), loadScript(SDK + 'firebase-database-compat.js')]); });
    return sdkPromise;
  }

  /** Resolves to an adapter once the SDK is loaded and the player is signed in anonymously. */
  function connect() {
    if (!configured()) return Promise.reject(Object.assign(new Error('Online play is not configured'), { code: 'not-configured' }));
    return loadSdk().then(function () {
      var app = root.firebase.apps.length ? root.firebase.app() : root.firebase.initializeApp(cfg());
      var db = app.database(), auth = app.auth();
      var offset = 0;
      db.ref('.info/serverTimeOffset').on('value', function (s) { offset = s.val() || 0; });
      return auth.signInAnonymously().then(function (cred) {
        var a = {
          uid: cred.user.uid,
          now: function () { return Date.now() + offset; },
          get: function (p) { return db.ref(p).once('value').then(function (s) { return s.val(); }); },
          set: function (p, v) { return db.ref(p).set(v === undefined ? null : v); },
          remove: function (p) { return db.ref(p).remove(); },
          // read once first so the transaction never starts from an empty local cache
          transaction: function (p, fn) {
            var ref = db.ref(p);
            return ref.once('value').then(function () {
              return ref.transaction(function (cur) { return fn(cur === undefined ? null : cur); }, undefined, false);
            }).then(function (r) { return { committed: r.committed, value: r.snapshot.val() }; });
          },
          listen: function (p, cb) {
            var ref = db.ref(p), h = ref.on('value', function (s) { cb(s.val()); });
            return function () { ref.off('value', h); };
          },
          listenChildren: function (p, cb) {
            var ref = db.ref(p), h = ref.on('child_added', function (s) { cb(s.key, s.val()); });
            return function () { ref.off('child_added', h); };
          },
          onDisconnectSet: function (p, v) { var d = db.ref(p).onDisconnect(); d.set(v); return function () { d.cancel(); }; },
          onDisconnectRemove: function (p) { var d = db.ref(p).onDisconnect(); d.remove(); return function () { d.cancel(); }; }
        };
        return a;
      });
    });
  }

  root.LudoFirebase = { configured: configured, connect: connect };
})(typeof self !== 'undefined' ? self : this);
