/* Engine: seeded RNG, question generation and the Session state machine (no DOM here). */
(function () {
  const FD = (window.FD = window.FD || {});

  const Rng = {
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    shuffle(arr, rng = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    pick: (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)]
  };
  FD.Rng = Rng;

  // diff 0 = random, 1 = prefer same continent, 2 = prefer look-alike flags then same continent
  function distractors(ans, n, rng, diff, pool) {
    const base = (pool || FD.COUNTRIES).filter((c) => c.code !== ans.code && c.name !== ans.name);
    const sim = diff >= 2 ? FD.simGroup(ans.code) : new Set();
    const a = Rng.shuffle(base.filter((c) => sim.has(c.code)), rng);
    const b = diff >= 1 ? Rng.shuffle(base.filter((c) => !sim.has(c.code) && c.continent === ans.continent), rng) : [];
    const rest = Rng.shuffle(base.filter((c) => !a.includes(c) && !b.includes(c)), rng);
    let out;
    if (diff >= 2) out = a.slice(0, 2).concat(b, rest);
    else if (diff === 1) out = b.slice(0, 2).concat(rest, b.slice(2));
    else out = rest;
    out = out.slice(0, n);
    if (out.length < n) out = out.concat(Rng.shuffle(FD.COUNTRIES.filter((c) => c.code !== ans.code && !out.includes(c)), rng).slice(0, n - out.length));
    return out;
  }

  // Question types: flag2name, name2flag, capital2country, capital2flag, landmark2country
  const Engine = {
    TYPES: ['flag2name', 'name2flag', 'capital2country', 'capital2flag', 'landmark2country'],
    make(type, country, rng = Math.random, diff = 0, pool) {
      const opts = Rng.shuffle([country].concat(distractors(country, 3, rng, diff, pool)), rng);
      const flagOpts = type === 'name2flag' || type === 'capital2flag';
      const prompt = type === 'flag2name' ? { kind: 'flag', code: country.code, text: 'Which country does this flag belong to?' }
        : type === 'name2flag' ? { kind: 'text', big: country.name, text: 'Which of these is the flag of…' }
        : type === 'capital2country' ? { kind: 'text', big: country.capital, text: 'is the capital of which country?' }
        : type === 'capital2flag' ? { kind: 'text', big: country.capital, text: 'is the capital of the country with which flag?' }
        : { kind: 'landmark', code: country.code, big: country.landmark, text: 'In which country can you find this landmark?' };
      return { type, answer: country.code, options: opts.map((c) => c.code), correctIndex: opts.indexOf(country), flagOptions: flagOpts, prompt, country };
    },
    // Pool filter so a type only uses countries that suit it
    suits(type, c) { return type === 'capital2country' || type === 'capital2flag' ? FD.capitalOk(c) : true; },
    // Deterministic questions for a level
    levelQuestions(level) {
      const rng = Rng.mulberry(Rng.hash(level.seed + '-q'));
      const diff = level.tier >= 4 ? 2 : level.tier >= 2 ? 1 : 0;
      return FD.Levels.countries(level).map((c, i) => {
        let type = 'flag2name';
        if (level.index >= 2 && i % 3 === 2) type = 'name2flag';
        if (level.index >= 6 && i % 5 === 4 && FD.capitalOk(c)) type = 'capital2country';
        return Engine.make(type, c, rng, diff);
      });
    },
    // Daily: deterministic from the UTC date
    dateKey: (d = new Date()) => d.toISOString().slice(0, 10),
    weekKey(d = new Date()) {
      const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
      const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
      return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, '0');
    },
    dailyQuestions(key) {
      const rng = Rng.mulberry(Rng.hash('FD-DAILY-' + key));
      const picks = Rng.shuffle(FD.COUNTRIES.filter((c) => c.status === 'un'), rng).slice(0, 10);
      return picks.map((c, i) => Engine.make(i % 4 === 3 ? 'name2flag' : 'flag2name', c, rng, i < 3 ? 0 : i < 7 ? 1 : 2));
    },
    // Weighted random question stream by tier window
    stream(opts = {}) {
      const types = opts.types || ['flag2name'];
      const used = new Set();
      return function next(index, ctx) {
        const maxTier = opts.maxTier ? opts.maxTier(index) : 5;
        const minTier = opts.minTier ? opts.minTier(index) : 1;
        const type = types[index % types.length];
        let pool = (opts.pool || FD.COUNTRIES).filter((c) => c.tier >= minTier && c.tier <= maxTier && Engine.suits(type, c) && !used.has(c.code));
        if (!pool.length) { used.clear(); pool = (opts.pool || FD.COUNTRIES).filter((c) => c.tier >= minTier && c.tier <= maxTier && Engine.suits(type, c)); }
        if (!pool.length) pool = FD.COUNTRIES.filter((c) => Engine.suits(type, c));
        const c = Rng.pick(pool);
        used.add(c.code);
        const diff = opts.diff ? opts.diff(index) : (maxTier >= 4 ? 2 : maxTier >= 2 ? 1 : 0);
        return Engine.make(type, c, Math.random, diff);
      };
    }
  };
  FD.Engine = Engine;

  /* Session: holds score/lives/streak for any multiple-choice mode. */
  class Session {
    constructor(cfg) {
      this.cfg = cfg; this.mode = cfg.mode; this.score = 0; this.correct = 0; this.answered = 0; this.streak = 0; this.bestStreak = 0;
      this.lives = cfg.lives || 0; this.maxLives = cfg.lives || 0; this.index = 0; this.log = []; this.combo = 0; this.over = false; this.startedAt = Date.now();
      this.total = cfg.questions ? cfg.questions.length : cfg.total || 0;
      this.q = this._get(0);
    }
    _get(i) { return this.cfg.questions ? this.cfg.questions[i] || null : this.cfg.next(i, this); }
    timeLimit() { return typeof this.cfg.timePerQ === 'function' ? this.cfg.timePerQ(this.index) : this.cfg.timePerQ || 0; }
    /* choice: option index, or -1 for timeout. timeFrac: remaining/limit. */
    answer(choice, timeFrac = 0) {
      if (this.over || !this.q) return null;
      const q = this.q, ok = choice === q.correctIndex;
      let pts, extra = {};
      if (this.mode === 'speed') {
        const r = FD.Scoring.speedAnswer({ correct: ok, combo: this.combo });
        pts = r.points; extra.mult = r.mult;
        this.combo = ok ? this.combo + 1 : 0;
        this.score = Math.max(0, this.score + pts);
      } else {
        const r = FD.Scoring.answer({ correct: ok, timeFrac: this.timeLimit() ? timeFrac : 0, streakBefore: this.streak });
        pts = r.points; extra = r;
        this.score += pts;
      }
      this.answered++;
      if (ok) { this.correct++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); }
      else { this.streak = 0; if (this.lives) this.lives--; }
      this.log.push({ code: q.answer, ok, choice });
      const res = Object.assign({ correct: ok, points: pts, correctIndex: q.correctIndex, q, timedOut: choice === -1, streak: this.streak, lives: this.lives }, extra);
      this.index++;
      const outOfLives = this.maxLives && this.lives <= 0;
      const done = this.total ? this.index >= this.total : false;
      this.nextQ = outOfLives || done ? null : this._get(this.index);
      if (outOfLives || done || !this.nextQ) this.over = true;
      res.over = this.over;
      return res;
    }
    advance() { this.q = this.nextQ; return this.q; }
    finish() {
      this.over = true;
      const perfect = this.cfg.perfectBonus && this.answered >= 10 && this.correct === this.answered && !this.maxLives;
      if (perfect) this.score += FD.Scoring.PERFECT_BONUS;
      return { score: this.score, correct: this.correct, answered: this.answered, total: this.total, bestStreak: this.bestStreak, perfect, seconds: Math.round((Date.now() - this.startedAt) / 1000), log: this.log };
    }
  }
  FD.Session = Session;
})();
