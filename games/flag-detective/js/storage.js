/* Local persistence (localStorage with in-memory fallback). Backend-ready: swap load/save for an API later. */
(function () {
  const FD = (window.FD = window.FD || {});
  const KEY = 'flagDetective.save.v1';
  const defaults = () => ({
    name: 'Detective',
    xp: 0,
    levels: {},
    stats: { games: 0, answered: 0, correct: 0, bestScore: 0, bestStreak: 0, bestSurvival: 0, bestSpeed: 0, bestClassic: 0, bestMystery: 0, bestMemory: 0, mysteryWins: 0 },
    seen: {},
    daily: { streak: 0, lastDone: '', attempts: {} },
    runs: [],
    ach: {},
    settings: { music: true, sfx: true, musicVol: 0.5, sfxVol: 0.8, reduceMotion: false, lowPerf: false, hints: true }
  });
  let mem = null;
  const merge = (base, over) => {
    Object.keys(over || {}).forEach((k) => {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') merge(base[k], over[k]);
      else base[k] = over[k];
    });
    return base;
  };
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return merge(defaults(), raw ? JSON.parse(raw) : {});
    } catch (e) {
      return merge(defaults(), mem || {});
    }
  }
  const S = { data: null };
  S.init = () => { S.data = load(); return S.data; };
  S.save = () => {
    mem = S.data;
    try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { /* storage unavailable: keep in memory */ }
  };
  S.reset = () => { S.data = defaults(); S.save(); };
  // Player level from XP: level n needs 100 * (n-1)^2 XP.
  S.levelInfo = (xp = S.data.xp) => {
    const lvl = Math.floor(Math.sqrt(xp / 100)) + 1;
    const lo = 100 * (lvl - 1) ** 2, hi = 100 * lvl ** 2;
    return { level: lvl, into: xp - lo, need: hi - lo, pct: (xp - lo) / (hi - lo) };
  };
  S.addXp = (n) => {
    const before = S.levelInfo().level;
    S.data.xp += Math.max(0, Math.round(n));
    const after = S.levelInfo().level;
    return { levelUp: after > before, level: after };
  };
  FD.Storage = S;
})();
