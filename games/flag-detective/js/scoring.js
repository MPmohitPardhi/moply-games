/* Scoring rules. Rewards are progression/cosmetic only. */
(function () {
  const FD = (window.FD = window.FD || {});
  const Sc = {
    BASE: 100,
    MAX_SPEED_BONUS: 50,
    PERFECT_BONUS: 200,
    MYSTERY_POINTS: [300, 250, 200, 150, 100, 50],
    comboBonus: (streakBefore) => Math.min(streakBefore, 10) * 10,
    // Standard modes. timeFrac = remaining time / limit (0..1), 0 when untimed.
    answer({ correct, timeFrac = 0, streakBefore = 0 }) {
      if (!correct) return { points: 0, speed: 0, combo: 0 };
      const speed = Math.round(Sc.MAX_SPEED_BONUS * Math.max(0, Math.min(1, timeFrac)));
      const combo = Sc.comboBonus(streakBefore);
      return { points: Sc.BASE + speed + combo, speed, combo };
    },
    // Speed quiz: combo multiplier rises every 3 correct answers, capped at x4; wrong answers cost points and the combo.
    speedMultiplier: (combo) => Math.min(4, 1 + Math.floor(combo / 3) * 0.5),
    speedAnswer({ correct, combo }) {
      if (!correct) return { points: -25, mult: 1 };
      const mult = Sc.speedMultiplier(combo);
      return { points: Math.round(Sc.BASE * mult), mult };
    },
    mystery: (guessNumber) => Sc.MYSTERY_POINTS[guessNumber - 1] || 0,
    memoryRound: (hits, misses) => Math.max(0, hits * 100 - misses * 50),
    stars(correct, total) {
      const p = total ? correct / total : 0;
      return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0;
    },
    levelXp: (stars, tier) => 40 + stars * 20 + tier * 10,
    sessionXp: (score, completed) => Math.max(0, Math.round(score / 10)) + (completed ? 20 : 0)
  };
  FD.Scoring = Sc;
})();
