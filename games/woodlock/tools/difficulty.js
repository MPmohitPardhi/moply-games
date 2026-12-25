/* Difficulty estimate. "sensible" play mimics a person: always work on the plank
   closest to falling and park the screw where it holds nothing, without planning ahead. */
const Core = require('../js/core.js');
function sensibleFail(level, r, runs) {
  const m = new Core.Model(level); let stuck = 0;
  for (let i = 0; i < runs; i++) {
    const s = m.start(level);
    for (let n = 0; n < level.screws.length * 3 && !m.won(s); n++) {
      let best = [], top = 1e9;
      for (const [f, t] of m.moves(s)) {
        let left = 9, repin = 0;
        m.planks.forEach((p, j) => {
          if (!s.alive[j]) return;
          if (p.pins.includes(f)) left = Math.min(left, p.pins.filter(h => s.occ[h]).length);
          if (p.pins.includes(t)) repin++;
        });
        const score = repin * 10 + left;
        if (score < top) { top = score; best = [[f, t]]; } else if (score === top) best.push([f, t]);
      }
      if (!best.length) break;
      const mv = best[Math.floor(r() * best.length)]; m.move(s, mv[0], mv[1]);
    }
    if (!m.won(s)) stuck++;
  }
  return stuck / runs;
}
function rate(level, r) {
  const m = new Core.Model(level);
  const fail = sensibleFail(level, r, 60);
  const spare = m.holes.filter((_, h) => m.canPlace(m.start(level), h)).length;
  const extra = Math.max(0, level.par - level.screws.length);
  return { fail, spare, score: level.planks.length + level.par * 0.25 + fail * 8 + extra * 0.7 - spare * 0.8 };
}
module.exports = { rate, sensibleFail };
