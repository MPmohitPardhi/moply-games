/* Super Hop – save system (localStorage) */
(function () {
  const KEY = 'pixo_super_hop_v1';
  const UNLOCK_ALL = /[?&]unlock=1/.test(location.search);
  const def = () => ({
    v: 1, lives: 5, coins: 0, score: 0, best: 0, completed: {}, last: { w: 0, l: 0 },
    settings: { sfx: true, music: true, vol: 0.8, musicVol: 0.5, touch: 'auto' }
  });
  let D;
  try { D = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { D = def(); }
  D.settings = Object.assign(def().settings, D.settings || {});
  const Save = {
    data: D,
    save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} },
    reset() { const n = def(); Object.keys(D).forEach(k => delete D[k]); Object.assign(D, n); Save.save(); },
    isDone(w, l) { return !!D.completed[w + '-' + l]; },
    unlocked(w, l) {
      if (UNLOCK_ALL) return true;
      if (w === 0 && l === 0) return true;
      if (l > 0) return Save.isDone(w, l - 1);
      return w > 0 && Save.isDone(w - 1, 5);
    },
    worldUnlocked(w) { return Save.unlocked(w, 0); },
    hasProgress() { return Object.keys(D.completed).length > 0 || D.last.w > 0 || D.last.l > 0; },
    complete(w, l, score, stars, time) {
      const k = w + '-' + l, o = D.completed[k] || { stars: 0, score: 0, time: 9999 };
      o.stars = Math.max(o.stars, stars); o.score = Math.max(o.score, score); o.time = Math.min(o.time, Math.round(time));
      D.completed[k] = o; D.best = Math.max(D.best, D.score); Save.save();
    },
    totalStars() { let n = 0; for (const k in D.completed) n += D.completed[k].stars; return n; },
    next(w, l) { if (l < 5) return { w, l: l + 1 }; if (w < 7) return { w: w + 1, l: 0 }; return null; }
  };
  window.SHSave = Save;
})();
