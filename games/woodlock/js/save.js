/* Versioned LocalStorage save with recovery. */
(function (root) {
  'use strict';
  var KEY = 'woodlock.save', VERSION = 1;
  function defaults() {
    return { v: VERSION, coins: 150, unlocked: 1, current: 1, levels: {}, challenge: {}, daily: { done: {} },
      endless: { stage: 1, best: 0, seed: 7 }, boosters: { hint: 3, undo: 5, extra: 2, hammer: 2 },
      settings: { master: 0.8, music: 0.5, sfx: 0.9, soundOn: true, musicOn: true, haptics: true },
      achievements: {}, lastGift: '', session: null };
  }
  function merge(base, got) {
    if (!got || typeof got !== 'object') return base;
    Object.keys(got).forEach(function (k) {
      var b = base[k], g = got[k];
      if (b && typeof b === 'object' && !Array.isArray(b)) base[k] = merge(b, g);
      else if (b === undefined || b === null || typeof b === typeof g) base[k] = g;
    });
    return base;
  }
  var data;
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); data = merge(defaults(), raw ? JSON.parse(raw) : null); }
    catch (e) {
      /* keep the unreadable copy so progress is never silently destroyed */
      try { if (raw) localStorage.setItem(KEY + '.backup', raw); } catch (_) {}
      data = defaults();
    }
    data.v = VERSION;
    return data;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  root.WLSave = { load: load, save: save };
})(this);
