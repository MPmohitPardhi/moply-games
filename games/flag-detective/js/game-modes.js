/* Game modes: session factories, Mystery Reveal & Memory logic, Daily challenge rules, results recording, achievements. */
(function () {
  const FD = (window.FD = window.FD || {});
  const E = () => FD.Engine, St = () => FD.Storage;

  /* ---------- Mode catalogue (shown in Mode Selection) ---------- */
  const LIST = [
    { id: 'classic', name: 'Classic Detective', icon: '🔎', desc: 'Name the country from its flag. 10, 20 or 30 rounds.', rounds: true, best: 'bestClassic' },
    { id: 'mystery', name: 'Mystery Flag', icon: '🧩', desc: 'A hidden flag, 6 guesses. Every miss reveals more.', best: 'bestMystery' },
    { id: 'name2flag', name: 'Country to Flag', icon: '🏳️', desc: 'Given a country, pick the correct flag.', rounds: true },
    { id: 'capital', name: 'Capital Challenge', icon: '🏛️', desc: 'Match capital cities to countries and flags.', rounds: true },
    { id: 'landmark', name: 'Landmark Challenge', icon: '🗺️', desc: 'Which country is home to this landmark?', rounds: true },
    { id: 'memory', name: 'Flag Memory', icon: '🧠', desc: 'Memorise a set of flags, then spot them again.', best: 'bestMemory' },
    { id: 'daily', name: 'Daily Challenge', icon: '📅', desc: 'Same 10 questions for everyone, once per day.' },
    { id: 'speed', name: 'Speed Quiz', icon: '⚡', desc: '60 seconds. Build combos for up to x4 points.', best: 'bestSpeed' },
    { id: 'survival', name: 'Survival', icon: '❤️', desc: '3 lives. Questions get harder as you go.', best: 'bestSurvival' },
    { id: 'practice', name: 'Practice', icon: '🎯', desc: 'No pressure. Pick region, difficulty and facts.' }
  ];

  const ramp = (a, b, c, d) => (i) => (i < a ? 1 : i < b ? 2 : i < c ? 3 : i < d ? 4 : 5);

  /* ---------- Multiple-choice session factories ---------- */
  function createSession(id, o = {}) {
    const E_ = E();
    const base = { mode: id, feedback: 'sheet', music: 'classic', perfectBonus: true };
    if (id === 'classic' || id === 'name2flag' || id === 'capital' || id === 'landmark') {
      const count = o.count || 10;
      const types = id === 'classic' ? ['flag2name'] : id === 'name2flag' ? ['name2flag'] : id === 'capital' ? ['capital2country', 'capital2flag'] : ['landmark2country'];
      const maxTier = (i) => (i < count * 0.3 ? 2 : i < count * 0.6 ? 3 : i < count * 0.85 ? 4 : 5);
      return new FD.Session(Object.assign(base, { total: count, label: LIST.find((m) => m.id === id).name, timePerQ: 15, next: E_.stream({ types, maxTier }), mode: id === 'classic' ? 'classic' : id, kind: id }));
    }
    if (id === 'speed') return new FD.Session(Object.assign(base, { totalTime: 60, timePerQ: 0, label: 'Speed Quiz', feedback: 'quick', music: 'speed', perfectBonus: false, next: E_.stream({ types: ['flag2name', 'name2flag'], maxTier: ramp(6, 14, 24, 34) }) }));
    if (id === 'survival') return new FD.Session(Object.assign(base, { lives: 3, label: 'Survival', music: 'survival', perfectBonus: false, timePerQ: (i) => Math.max(6, 14 - Math.floor(i / 5)),
      next: E_.stream({ types: ['flag2name', 'flag2name', 'name2flag'], maxTier: ramp(5, 10, 18, 26), minTier: (i) => Math.max(1, Math.floor(i / 10)) }) }));
    if (id === 'daily') {
      const key = E_.dateKey();
      return new FD.Session(Object.assign(base, { questions: E_.dailyQuestions(key), label: 'Daily ' + key, timePerQ: 15, dailyKey: key, official: o.official !== false }));
    }
    if (id === 'level') {
      const lv = o.level;
      return new FD.Session(Object.assign(base, { questions: E_.levelQuestions(lv), label: 'Level ' + lv.number + ' · ' + lv.title, timePerQ: lv.time, level: lv, perfectBonus: false }));
    }
    if (id === 'practice') {
      let pool = FD.COUNTRIES.filter((c) => (!o.continent || o.continent === 'all' || c.continent === o.continent) && (!o.tier || o.tier === 0 || c.tier === o.tier));
      const type = o.type || 'flag2name';
      pool = pool.filter((c) => E_.suits(type, c));
      if (pool.length < 4) pool = FD.COUNTRIES.filter((c) => E_.suits(type, c));
      return new FD.Session(Object.assign(base, { label: 'Practice', timePerQ: o.timer ? 15 : 0, perfectBonus: false, practice: true,
        next: E_.stream({ types: [type], pool, diff: () => (o.tier >= 4 ? 2 : 1), maxTier: () => 5 }) }));
    }
    throw new Error('Unknown mode ' + id);
  }

  /* ---------- Mystery Flag Reveal ---------- */
  const STEP = [1, 2, 1, 2, 1, 1]; // new tiles opened by each wrong guess (1 -> 2 -> 4 -> 5 -> 7 -> 8 -> 9)
  const Mystery = {
    MAX_GUESSES: 6, TILES: 9, MAX_HINTS: 3, HINT_COST: 40,
    createRun(rounds = 5) {
      const stream = E().stream({ types: ['flag2name'], maxTier: ramp(2, 3, 4, 5) });
      const countries = [];
      for (let i = 0; i < rounds; i++) { let c; do { c = stream(i).country; } while (countries.includes(c)); countries.push(c); }
      return { countries, i: 0, score: 0, wins: 0, log: [], oneGuess: false };
    },
    newRound(country) {
      const order = FD.Rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      return { country, order, guesses: [], open: new Set([order[0]]), hints: 0, over: false, won: false, points: 0 };
    },
    tilesOpen: (r) => (r.over ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : Array.from(r.open)),
    // Player peeks at one chosen closed tile. Costs points; limited per flag.
    hint(r, tile) {
      if (r.over || r.hints >= Mystery.MAX_HINTS || r.open.has(tile) || tile < 0 || tile > 8) return false;
      r.open.add(tile); r.hints++; return true;
    },
    pointsFor: (r, n) => Math.max(20, FD.Scoring.mystery(n) - r.hints * Mystery.HINT_COST),
    guess(r, code) {
      if (r.over || r.guesses.includes(code)) return { dup: true };
      r.guesses.push(code);
      if (code === r.country.code) { r.over = true; r.won = true; r.points = Mystery.pointsFor(r, r.guesses.length); return { correct: true, points: r.points, n: r.guesses.length }; }
      if (r.guesses.length >= Mystery.MAX_GUESSES) { r.over = true; return { correct: false, lost: true, n: r.guesses.length }; }
      let add = STEP[r.guesses.length - 1];
      for (const t of r.order) { if (!add) break; if (!r.open.has(t)) { r.open.add(t); add--; } }
      return { correct: false, n: r.guesses.length, revealed: r.open.size };
    }
  };

  /* ---------- Flag Memory ---------- */
  const Memory = {
    SIZES: [4, 5, 6],
    createRound(n, rng = Math.random) {
      const pool = FD.COUNTRIES.filter((c) => c.status === 'un' && c.tier <= 3);
      const shown = FD.Rng.shuffle(pool, rng).slice(0, n);
      const sim = new Set(); shown.forEach((c) => FD.simGroup(c.code).forEach((x) => sim.add(x)));
      const shownCodes = new Set(shown.map((c) => c.code));
      const decoyPool = FD.Rng.shuffle(FD.COUNTRIES.filter((c) => !shownCodes.has(c.code) && c.status === 'un'), rng);
      const decoys = decoyPool.filter((c) => sim.has(c.code)).slice(0, Math.ceil(n / 2)).concat(decoyPool.filter((c) => !sim.has(c.code))).slice(0, n);
      return { n, shown, grid: FD.Rng.shuffle(shown.concat(decoys), rng), seconds: Math.round(2.5 + n * 1.3) };
    },
    check(round, selectedCodes) {
      const want = new Set(round.shown.map((c) => c.code));
      let hits = 0, misses = 0;
      selectedCodes.forEach((c) => (want.has(c) ? hits++ : misses++));
      return { hits, misses, points: FD.Scoring.memoryRound(hits, misses), perfect: hits === round.n && misses === 0 };
    }
  };

  /* ---------- Daily challenge ---------- */
  const Daily = {
    key: () => E().dateKey(),
    yesterday() { const d = new Date(); d.setUTCDate(d.getUTCDate() - 1); return E().dateKey(d); },
    attempt: (key = Daily.key()) => St().data.daily.attempts[key] || null,
    streak() { const d = St().data.daily; return d.lastDone === Daily.key() || d.lastDone === Daily.yesterday() ? d.streak : 0; },
    resetText() {
      const n = new Date(); const next = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1));
      const local = next.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const ms = next - n, h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
      return 'New challenge at 00:00 UTC (' + local + ' your time) · in ' + h + 'h ' + m + 'm';
    },
    // First start of the day is the official attempt. Starting counts it (abandoning cannot be used to retry).
    begin() {
      const key = Daily.key(), d = St().data.daily;
      if (d.attempts[key]) return { official: false };
      d.attempts[key] = { done: false, score: 0, correct: 0, bits: '' };
      d.streak = d.lastDone === Daily.yesterday() ? d.streak + 1 : 1;
      d.lastDone = key;
      St().save();
      return { official: true };
    },
    progress(session) {
      const a = Daily.attempt(session.cfg.dailyKey);
      if (!a || a.done) return;
      a.score = session.score; a.correct = session.correct; a.bits = session.log.map((l) => (l.ok ? '🟩' : '🟥')).join(''); St().save();
    },
    share(a, key) {
      const bits = (a.bits || '').padEnd(20, '⬜').slice(0, 20);
      return 'Flag Detective Daily ' + key + '\n' + a.correct + '/10 · ' + a.score + ' pts · 🔥 ' + Daily.streak() + '\n' + bits + '\nCan you beat me?';
    }
  };

  /* ---------- Achievements ---------- */
  const doneLevels = () => FD.Levels.LEVELS.filter((l) => FD.Levels.isDone(l.id)).length;
  const seenCount = () => Object.keys(St().data.seen).length;
  const ACH = [
    { id: 'first', icon: '🔍', name: 'First Clue', desc: 'Identify your first flag.', test: () => St().data.stats.correct >= 1 },
    { id: 'streak5', icon: '🔥', name: 'Hot Streak', desc: 'Answer 5 in a row correctly.', test: () => St().data.stats.bestStreak >= 5 },
    { id: 'streak10', icon: '🌋', name: 'On Fire', desc: 'Answer 10 in a row correctly.', test: () => St().data.stats.bestStreak >= 10 },
    { id: 'streak20', icon: '☄️', name: 'Unstoppable', desc: 'Answer 20 in a row correctly.', test: () => St().data.stats.bestStreak >= 20 },
    { id: 'perfect', icon: '💎', name: 'Flawless', desc: 'Finish a 10+ question round with no mistakes.', test: (c) => c.summary && c.summary.perfect },
    { id: 'speed20', icon: '⚡', name: 'Lightning Eye', desc: 'Get 20 correct in one Speed Quiz.', test: (c) => c.mode === 'speed' && c.summary.correct >= 20 },
    { id: 'survive20', icon: '🛡️', name: 'Survivor', desc: 'Get 20 correct in one Survival run.', test: (c) => c.mode === 'survival' && c.summary.correct >= 20 },
    { id: 'mystery1', icon: '🎩', name: 'One Glance', desc: 'Solve a Mystery Flag on the first guess.', test: (c) => c.extra && c.extra.oneGuess },
    { id: 'memory', icon: '🐘', name: 'Elephant Memory', desc: 'Recall every flag in a Memory round.', test: (c) => c.extra && c.extra.memoryPerfect },
    { id: 'seen50', icon: '🧭', name: 'Globetrotter', desc: 'Identify 50 different flags.', test: () => seenCount() >= 50 },
    { id: 'seen100', icon: '🗺️', name: 'Cartographer', desc: 'Identify 100 different flags.', test: () => seenCount() >= 100 },
    { id: 'seen150', icon: '🌍', name: 'World Expert', desc: 'Identify 150 different flags.', test: () => seenCount() >= 150 },
    { id: 'daily3', icon: '📅', name: 'Regular', desc: 'Reach a 3-day daily streak.', test: () => Daily.streak() >= 3 },
    { id: 'daily7', icon: '🏅', name: 'Weekly Detective', desc: 'Reach a 7-day daily streak.', test: () => Daily.streak() >= 7 },
    { id: 'lvl10', icon: '📁', name: 'Case Closer', desc: 'Complete 10 levels.', test: () => doneLevels() >= 10 },
    { id: 'lvl50', icon: '🗂️', name: 'Veteran', desc: 'Complete 50 levels.', test: () => doneLevels() >= 50 },
    { id: 'stars30', icon: '🌟', name: 'Star Collector', desc: 'Earn 30 stars across levels.', test: () => FD.Levels.totalStars() >= 30 },
    { id: 'player5', icon: '🎖️', name: 'Rising Star', desc: 'Reach player level 5.', test: () => St().levelInfo().level >= 5 }
  ];
  function checkAchievements(ctx) {
    const got = [];
    ACH.forEach((a) => { if (!St().data.ach[a.id] && a.test(ctx || {})) { St().data.ach[a.id] = Date.now(); got.push(a); } });
    return got;
  }

  /* ---------- Recording a finished session ---------- */
  const BEST = { classic: 'bestClassic', name2flag: 'bestClassic', capital: 'bestClassic', landmark: 'bestClassic', speed: 'bestSpeed', survival: 'bestSurvival', mystery: 'bestMystery', memory: 'bestMemory' };
  function record({ mode, summary, extra = {} }) {
    const d = St().data, s = d.stats;
    const official = extra.official !== false;
    s.games++; s.answered += summary.answered; s.correct += summary.correct;
    s.bestStreak = Math.max(s.bestStreak, summary.bestStreak || 0);
    (summary.log || []).forEach((l) => { if (l.ok) d.seen[l.code] = (d.seen[l.code] || 0) + 1; });
    let pb = false, xp = 0, lvlRes = null;
    if (official) {
      if (summary.score > s.bestScore) s.bestScore = summary.score;
      const k = BEST[mode];
      if (k && summary.score > s[k]) { s[k] = summary.score; pb = summary.score > 0; }
      xp = FD.Scoring.sessionXp(summary.score, summary.answered > 0);
      if (mode === 'level') {
        const before = FD.Levels.progress(extra.level.id).stars;
        lvlRes = FD.Levels.record(extra.level, summary.correct, summary.total);
        if (lvlRes.firstClear || lvlRes.stars > before) xp += FD.Scoring.levelXp(lvlRes.stars, extra.level.tier);
      }
      if (mode === 'daily') {
        const a = Daily.attempt(extra.dailyKey);
        if (a) { a.done = true; a.score = summary.score; a.correct = summary.correct; a.bits = summary.log.map((l) => (l.ok ? '🟩' : '🟥')).join(''); }
      }
      if (mode !== 'practice') {
        d.runs.push({ ts: Date.now(), mode: mode, score: summary.score, correct: summary.correct, date: E().dateKey(), week: E().weekKey() });
        if (d.runs.length > 200) d.runs.splice(0, d.runs.length - 200);
      }
    }
    const lv = St().addXp(xp);
    const newAch = checkAchievements({ mode, summary, extra });
    newAch.forEach((a) => St().addXp(25));
    St().save();
    return { mode, summary, extra, xp, pb, levelUp: lv.levelUp, newLevel: lv.level, newAch, lvlRes, official };
  }

  FD.Modes = { LIST, createSession, Mystery, Memory, Daily, ACH, record, checkAchievements };
})();
