/**
 * Moply Games - central recommendation engine
 * --------------------------------------------
 * One engine feeds the left rail, the right mosaic and the bottom strip.
 *
 * Priority for the ranking of games shown for the current game:
 *   1. game.json "recommendedGames" (manual picks, in the order you list them)
 *   2. other games from the same category (popular, then featured, then newest first)
 *   3. popular / featured games
 *   4. every other game
 * Rules: the current game is never shown, a game is never listed twice in one area,
 * unknown ids are ignored, and thumbnails/urls always come from games.json.
 */
(function () {
  'use strict';
  var NS = (window.MOPLY_PLAYER = window.MOPLY_PLAYER || {});

  function byStrength(a, b) {
    return (b.popularity - a.popularity) || ((b.featured ? 1 : 0) - (a.featured ? 1 : 0)) || (b.time - a.time) || a.name.localeCompare(b.name);
  }

  /** Full ranking of every other game for `me`. */
  function rank(me, all) {
    var byId = {};
    all.forEach(function (g) { byId[g.id] = g; });
    var seen = {};
    if (me) seen[me.id] = true;
    var out = [];
    function add(g) { if (g && !seen[g.id]) { seen[g.id] = true; out.push(g); } }

    // 1. manual picks (ignore ids that do not exist)
    ((me && Array.isArray(me.recommendedGames)) ? me.recommendedGames : []).forEach(function (id) { add(byId[id]); });
    // 2. same category
    var rest = all.filter(function (g) { return !seen[g.id]; }).sort(byStrength);
    if (me) rest.filter(function (g) { return g.category === me.category; }).forEach(add);
    // 3. popular / featured
    rest.filter(function (g) { return g.featured || g.popularity > 0; }).forEach(add);
    // 4. everything else
    rest.forEach(add);
    return out;
  }

  /**
   * Splits the ranking between the three areas so the same game is not shown twice on screen
   * when there are enough games:  right mosaic (best picks) -> left rail -> bottom strip.
   */
  function plan(me, all, limits, opts) {
    var ranked = rank(me, all);
    var used = {};
    function take(n, pool) {
      var res = [];
      for (var i = 0; i < pool.length && res.length < n; i++) {
        if (!used[pool[i].id]) { used[pool[i].id] = true; res.push(pool[i]); }
      }
      return res;
    }
    var mosaic = take(limits.mosaic, ranked);
    // the rail leans on same-category/popular games a little further down the ranking
    var rail = take(limits.rail, ranked);
    var strip = take(limits.strip, ranked);
    if (opts && opts.stripMayRepeat !== false && strip.length < Math.min(limits.strip, ranked.length)) {
      // catalogue is small: top up the strip with games that are not in the mosaic first
      var inMosaic = {};
      mosaic.forEach(function (g) { inMosaic[g.id] = true; });
      var have = {};
      strip.forEach(function (g) { have[g.id] = true; });
      ranked.slice().reverse().concat(ranked).forEach(function (g) {
        if (strip.length < limits.strip && !have[g.id] && !inMosaic[g.id]) { have[g.id] = true; strip.push(g); }
      });
    }
    return { mosaic: mosaic, rail: rail, strip: strip, ranked: ranked };
  }

  NS.recs = { rank: rank, plan: plan };
})();
