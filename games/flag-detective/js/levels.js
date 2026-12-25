/* 100 structured levels: 10 regions x 10 levels. Level content is deterministic (seeded) so difficulty is consistent.
   To expand: add a region below (or raise LEVELS_PER_REGION) - everything else is derived. */
(function () {
  const FD = (window.FD = window.FD || {});
  const LEVELS_PER_REGION = 10;
  const all = () => FD.COUNTRIES;
  const REGIONS = [
    { id: 'asia', name: 'Asia', icon: '🏯', color: '#F472B6', pool: () => all().filter((c) => c.continent === 'Asia' && !c.me) },
    { id: 'europe', name: 'Europe', icon: '🏰', color: '#60A5FA', pool: () => all().filter((c) => c.continent === 'Europe') },
    { id: 'africa', name: 'Africa', icon: '🦁', color: '#FBBF24', pool: () => all().filter((c) => c.continent === 'Africa') },
    { id: 'namerica', name: 'North America', icon: '🗽', color: '#34D399', pool: () => all().filter((c) => c.continent === 'North America') },
    { id: 'samerica', name: 'South America', icon: '🦜', color: '#A3E635', pool: () => all().filter((c) => c.continent === 'South America') },
    { id: 'oceania', name: 'Oceania', icon: '🏝️', color: '#22D3EE', pool: () => all().filter((c) => c.continent === 'Oceania') },
    { id: 'mideast', name: 'Middle East', icon: '🕌', color: '#FB923C', pool: () => all().filter((c) => c.me) },
    { id: 'world', name: 'Mixed World', icon: '🌍', color: '#8B5CF6', pool: () => all() },
    { id: 'famous', name: 'Famous Flags', icon: '⭐', color: '#F59E0B', pool: () => all().filter((c) => c.tier <= 2) },
    { id: 'expert', name: 'Expert Challenge', icon: '🧠', color: '#EF4444', pool: () => all().filter((c) => c.tier >= 4) }
  ];
  const TITLES = ['First Steps', 'Getting Warmer', 'On the Trail', 'Sharp Eyes', 'Case Files', 'Hot Pursuit', 'Cold Case', 'Master Sleuth', 'Chief Inspector', 'Grand Finale'];

  const LEVELS = [];
  REGIONS.forEach((r, ri) => {
    for (let j = 0; j < LEVELS_PER_REGION; j++) {
      const tier = Math.min(5, Math.floor((j * 5) / LEVELS_PER_REGION) + 1);
      LEVELS.push({
        id: r.id + '-' + (j + 1), regionId: r.id, regionIndex: ri, index: j, number: ri * LEVELS_PER_REGION + j + 1,
        title: TITLES[j % TITLES.length], tier, count: 10 + 2 * Math.floor(j / 2) - (j >= 8 ? 0 : 0),
        seed: 'FD-LEVEL-' + r.id + '-' + j, time: Math.max(8, 16 - tier)
      });
    }
  });
  const byId = {};
  LEVELS.forEach((l) => (byId[l.id] = l));
  const region = (id) => REGIONS.find((r) => r.id === id);

  const L = {
    REGIONS, LEVELS, byId, region,
    progress: (id) => FD.Storage.data.levels[id] || { stars: 0, best: 0, done: false },
    isDone: (id) => !!(FD.Storage.data.levels[id] && FD.Storage.data.levels[id].done),
    regionDone: (rid) => LEVELS.filter((l) => l.regionId === rid && L.isDone(l.id)).length,
    isUnlocked(id) {
      const l = byId[id];
      if (!l) return false;
      if (l.index > 0) return L.isDone(l.regionId + '-' + l.index);
      if (l.regionIndex === 0) return true;
      return L.regionDone(REGIONS[l.regionIndex - 1].id) >= 3;
    },
    completionPct: () => Math.round((LEVELS.filter((l) => L.isDone(l.id)).length / LEVELS.length) * 100),
    totalStars: () => LEVELS.reduce((a, l) => a + L.progress(l.id).stars, 0),
    next(id) { const i = LEVELS.findIndex((l) => l.id === id); return LEVELS[i + 1] || null; },
    // Final deterministic selection: closest to the level's tier first, then seeded order.
    countries(level) {
      const rng = FD.Rng.mulberry(FD.Rng.hash(level.seed));
      const pool = FD.Rng.shuffle(region(level.regionId).pool(), rng);
      pool.sort((a, b) => Math.abs(a.tier - level.tier) - Math.abs(b.tier - level.tier));
      return FD.Rng.shuffle(pool.slice(0, Math.min(level.count, pool.length)), rng);
    },
    record(level, correct, total) {
      const st = FD.Scoring.stars(correct, total);
      const cur = FD.Storage.data.levels[level.id] || { stars: 0, best: 0, done: false };
      const wasDone = cur.done;
      cur.stars = Math.max(cur.stars, st);
      cur.best = Math.max(cur.best, correct);
      cur.done = cur.done || st >= 1;
      FD.Storage.data.levels[level.id] = cur;
      const nxt = L.next(level.id);
      const unlocked = !wasDone && cur.done && nxt && L.isUnlocked(nxt.id) ? nxt : null;
      return { stars: st, firstClear: !wasDone && cur.done, unlocked };
    }
  };
  FD.Levels = L;
})();
