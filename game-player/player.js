/**
 * Moply Games - central game player
 * ----------------------------------
 * Used by EVERY games/<id>/index.html. Handles:
 *   - fullscreen / windowed mode (the iframe is never reloaded when switching)
 *   - restart, keyboard focus, favourites
 *   - ad placements on/off (AdSense itself is started by assets/js/common.js)
 *   - the left rail, right mosaic, bottom strip, categories and developer games
 *     (all built from games.json through game-player/recommendations.js)
 * Only the selected game is loaded in an iframe.
 */
(function () {
  'use strict';
  var NS = window.MOPLY_PLAYER || {};
  var CFG = NS.config || {};
  var P = window.PIXO;
  var $ = function (id) { return document.getElementById(id); };
  var esc = P.esc;
  var qs = new URLSearchParams(location.search);
  var gameId = P.safeId(qs.get('id') || qs.get('game') || document.documentElement.getAttribute('data-game-id') || '');
  document.documentElement.setAttribute('data-game-id', gameId);

  /* ---------- Ad placements (central on/off switch) ---------- */
  (function ads() {
    var cfg = CFG.ads || {};
    document.querySelectorAll('.gp-ad[data-placement]').forEach(function (el) {
      var on = cfg.enabled !== false && (cfg.placements || {})[el.getAttribute('data-placement')] !== false;
      if (!on) el.remove();
    });
  })();

  /* ---------- Fullscreen / windowed (same iframe, no reload) ---------- */
  var stage = $('player'), frame = $('gameFrame');
  var fsBtn = $('fullscreenBtn'), winBtn = $('windowedBtn'), exitBtn = $('exitFs'), restartBtn = $('restartBtn');
  var fake = false;
  var nativeEl = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
  var canNative = !!(stage.requestFullscreen || stage.webkitRequestFullscreen);

  function setUi(on) {
    document.body.classList.toggle('gp-fullscreen', on);
    stage.classList.toggle('is-fake', on && fake);
    exitBtn.hidden = !on;
    fsBtn.classList.toggle('is-on', on); fsBtn.setAttribute('aria-pressed', on);
    winBtn.classList.toggle('is-on', !on); winBtn.setAttribute('aria-pressed', !on);
    try { frame.focus(); } catch (e) { /* ignore */ }
  }
  function enterFs() {
    if (nativeEl() || fake) return;
    if (canNative) {
      var r = (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
      if (r && r.catch) r.catch(function () { fake = true; setUi(true); });
    } else { fake = true; setUi(true); }
  }
  function exitFs() {
    if (nativeEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    if (fake) { fake = false; setUi(false); }
  }
  fsBtn.addEventListener('click', function () { (nativeEl() || fake) ? exitFs() : enterFs(); });
  winBtn.addEventListener('click', exitFs);
  exitBtn.addEventListener('click', exitFs);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fake) setUi(!!nativeEl()); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fake) exitFs(); });

  /* ---------- Restart / focus ---------- */
  restartBtn.addEventListener('click', function () {
    var src = frame.getAttribute('src');
    try { frame.contentWindow.location.replace(src); } catch (e) { frame.setAttribute('src', src); }
    frame.focus();
  });
  frame.addEventListener('load', function () { try { frame.focus(); } catch (e) { /* ignore */ } });
  stage.addEventListener('pointerdown', function () { frame.focus(); });

  /* ---------- Thumbnails (square icons: games/<id>/icon.png, falls back to thumbnail.png) ---------- */
  function iconOf(g) { return String(g.thumb).replace(/thumbnail\.(png|jpe?g|webp)$/i, 'icon.png'); }
  function thumb(g, cls, pos) {
    var st = pos ? ' style="--c:' + pos[0] + ';--r:' + pos[1] + ';--cs:' + (pos[2] || 1) + ';--rs:' + (pos[3] || 1) + '"' : '';
    return '<a class="gp-thumb ' + cls + (pos ? ' gp-pl' : '') + '" href="' + esc(g.href) + '" aria-label="Play ' + esc(g.name) + '"' +
      (CFG.showNamesOnHover === false ? '' : ' title="' + esc(g.name) + '"') + ' data-id="' + esc(g.id) + '"' + st + '>' +
      '<img src="' + esc(iconOf(g)) + '" data-fb="' + esc(g.thumb) + '" alt="" loading="lazy" decoding="async" width="240" height="240">' +
      '<span class="gp-name">' + esc(g.name) + '</span></a>';
  }
  // a missing image never leaves a hole: try the wide thumbnail, then a coloured tile with the first letter
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.closest('.gp-thumb')) return;
    var fb = img.getAttribute('data-fb');
    if (fb) { img.removeAttribute('data-fb'); img.src = fb; return; }
    var a = img.closest('.gp-thumb');
    a.classList.add('is-broken');
    a.setAttribute('data-letter', (a.getAttribute('aria-label') || 'G').replace('Play ', '').charAt(0));
    img.remove();
  }, true);

  function renderTags(me, games) {
    var names = [me.category].concat(me.categories || []);
    var seen = {}, html = '';
    names.forEach(function (n) {
      if (!n || seen[n.toLowerCase()]) return;
      seen[n.toLowerCase()] = true;
      var count = games.filter(function (g) { return g.category === n || (g.categories || []).indexOf(n) !== -1; }).length;
      html += '<a class="gp-tag" href="' + P.ROOT + 'index.html?cat=' + encodeURIComponent(n) + '">' + esc(n) + (count ? ' <b>' + count + '</b>' : '') + '</a>';
    });
    (me.tags || []).forEach(function (t) {
      if (seen[t.toLowerCase()]) return;
      seen[t.toLowerCase()] = true;
      html += '<a class="gp-tag" href="' + P.ROOT + 'index.html?q=' + encodeURIComponent(t) + '">' + esc(t) + '</a>';
    });
    if (html) { $('gpTags').innerHTML = html; $('gpTagsWrap').hidden = false; }
  }

  function renderDeveloper(me, games) {
    if (!me.developer) return;
    var mine = games.filter(function (g) { return g.id !== me.id && g.developer === me.developer; }).slice(0, (CFG.limits || {}).developer || 6);
    if (!mine.length) return;
    $('gpDevGames').innerHTML = mine.map(function (g) { return thumb(g, 'gp-dev'); }).join('');
    $('gpDevWrap').hidden = false;
  }

  function renderStats(me) {
    var parts = [];
    if (me.rating) parts.push('<div class="gp-stat"><b>' + esc(me.rating) + '</b><span>Rating</span></div>');
    if (me.rank) parts.push('<div class="gp-stat"><b>#' + esc(me.rank) + '</b><span>Ranking</span></div>');
    if (me.popularity > 0) parts.push('<div class="gp-stat"><b>' + esc(P.compact ? P.compact(me.popularity) : me.popularity) + '</b><span>Plays</span></div>');
    if (parts.length) { var s = $('gpStats'); s.innerHTML = parts.join(''); s.hidden = false; }
  }

  /* ---------- ONE square grid (desktop/tablet) ----------
     columns: 1 = rail | 2..C-3 = player | C-2..C = ad + mosaic.  Everything is placed from the data:
     right mosaic = best picks, rail = next picks, 2 tiles under the player, then every other game and category cards. */
  var GAP = 14, BAR = 76, MIN_COLS = 9;
  var state = { games: null, me: null, key: '' };

  function place(el, c, r, cs, rs) {
    if (!el) return;
    el.classList.add('gp-pl');
    el.style.setProperty('--c', c); el.style.setProperty('--r', r);
    el.style.setProperty('--cs', cs || 1); el.style.setProperty('--rs', rs || 1);
  }
  function catCards(games) {
    var counts = P.countByCategory ? P.countByCategory(games) : {};
    return P.CATEGORIES.filter(function (c) { return !c.all && counts[c.name] > 0; }).map(function (c) {
      return '<a class="gp-cat" href="' + P.ROOT + 'index.html?cat=' + encodeURIComponent(c.name) + '"><span class="gp-cat-ico">' + P.icon(c.icon, 24) + '</span><span>' + esc(c.name) + ' Games<small>' + counts[c.name] + ' game' + (counts[c.name] > 1 ? 's' : '') + '</small></span></a>';
    }).join('');
  }
  function build() {
    var games = state.games, me = state.me;
    if (!games) return;
    var grid = $('gpGrid'), ranked = NS.recs.rank(me, games);
    var desktop = window.matchMedia('(min-width: 900px)').matches;
    var lim = CFG.limits || {};
    var box = document.querySelector('.gp-box'), adSide = document.querySelector('.gp-ad--rect'), adMid = document.querySelector('.gp-main > .gp-ad');
    var idx = 0;
    function take(n) { var r = ranked.slice(idx, idx + n); idx += r.length; return r; }
    var rail, mosaic, under = [], key;

    if (desktop) {
      var cs = getComputedStyle(grid.parentNode);
      var W = grid.parentNode.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var target = lim.cell || 112;
      var C = Math.max(MIN_COLS, Math.floor((W + GAP) / (target + GAP)));
      var cell = Math.min(target + 14, (W - (C - 1) * GAP) / C);
      var ar = parseFloat(getComputedStyle(document.querySelector('.gp')).getPropertyValue('--gp-ar')) || 16 / 9;
      var pc = C - 4;                                           // player columns (col 2 .. C-3)
      var pw = pc * cell + (pc - 1) * GAP;
      var maxH = (window.innerHeight / 0.9) - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 68) - 36;   // layout px (html zoom .9)
      var rowsFor = function (h) { return Math.round((h + GAP) / (cell + GAP)); };
      var Rp = Math.max(4, rowsFor(pw / ar + BAR));
      while (Rp > 4 && Rp * (cell + GAP) - GAP > maxH) Rp--;   // never taller than the screen
      var nb = Math.max(0, Math.floor((Rp + 1 - 3) / 2));      // mosaic blocks (2 rows each) under the right-hand ad
      mosaic = take(nb * 3); rail = take(Rp + 1); under = take(2);
      key = [C, Rp, Math.round(cell)].join('/');
      grid.style.setProperty('--cols', C);
      document.querySelector('.gp').style.setProperty('--cell', cell + 'px');
      place(box, 2, 1, pc, Rp);
      place(adSide, C - 2, 1, 3, 3);
      place(adMid, 4, Rp + 1, C - 6, 1);
      $('gpRail').innerHTML = rail.map(function (g, i) { return thumb(g, 'gp-tile', [1, i + 1]); }).join('');
      $('gpMosaic').innerHTML = mosaic.map(function (g, i) {
        var k = Math.floor(i / 3), j = i % 3, r0 = 4 + k * 2, flip = k % 2 === 1;
        var pos = j === 0 ? [flip ? C - 1 : C - 2, r0, 2, 2] : (flip ? [C - 2, r0 + j - 1] : [C, r0 + j - 1]);
        return thumb(g, j === 0 ? 'gp-tile gp-tile--big' : 'gp-tile', pos);
      }).join('');
      var underHtml = under.map(function (g, i) { return thumb(g, 'gp-tile', [2 + i, Rp + 1]); }).join('');
      var rest = ranked.slice(idx);
      $('gpStrip').innerHTML = underHtml + rest.map(function (g) { return thumb(g, 'gp-tile'); }).join('') + catCards(games);
    } else {
      key = 'mobile';
      mosaic = take(lim.mosaic || 6); rail = take(lim.rail || 8);
      [box, adSide, adMid].forEach(function (el) { if (el) { el.classList.remove('gp-pl'); } });
      $('gpRail').innerHTML = rail.map(function (g) { return thumb(g, 'gp-sq'); }).join('');
      $('gpMosaic').innerHTML = mosaic.map(function (g, i) {
        var big = i % 3 === 0, flip = Math.floor(i / 3) % 2 === 1;
        return thumb(g, (big ? 'gp-tile gp-tile--big' : 'gp-tile') + (big && flip ? ' gp-tile--right' : ''));
      }).join('');
      $('gpStrip').innerHTML = ranked.slice(idx).map(function (g) { return thumb(g, 'gp-tile'); }).join('') + catCards(games);
    }
    ['gpRail', 'gpStrip', 'gpMosaic'].forEach(function (id) { $(id).hidden = !$(id).children.length; });
    state.key = key;
  }
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (!document.body.classList.contains('gp-fullscreen')) build(); }, 150);
  });

  /* ---------- Fill the page from games.json + games/<id>/game.json ---------- */
  var ICO = {
    pad: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>',
    dev: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'
  };
  var DEVICE_LABELS = { desktop: 'Desktop', laptop: 'Desktop', tablet: 'Tablet', mobile: 'Phone', phone: 'Phone' };
  function row(icon, label, value) {
    if (value == null || value === '') return '';
    return '<div class="gp-row"><dt><svg class="gp-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[icon] + '</svg>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }
  function niceDate(s) {
    var t = Date.parse(s);
    return t ? new Date(t).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
  }
  function ratioNumber(r) {
    var m = String(r || CFG.defaultAspect || '16/9').match(/^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/);
    return m ? +(m[1] / m[2]).toFixed(4) : 1.7778;
  }
  /** games.json entry + the game's own game.json (game.json wins for the descriptive fields). */
  function mergeMeta(me, meta) {
    meta = meta || {};
    var out = Object.assign({}, me);
    ['name', 'category', 'description', 'entry', 'aspectRatio', 'developer', 'devices', 'categories', 'tags', 'releaseDate', 'updated',
      'rating', 'ratingCount', 'rank', 'recommendedGames', 'supportsRestart', 'controls', 'dateAdded'].forEach(function (k) {
      if (meta[k] != null && meta[k] !== '') out[k] = meta[k];
    });
    if (!out.name && meta.title) out.name = meta.title;
    if (!out.developer && meta.publisher) out.developer = meta.publisher;
    if (out.controls && typeof out.controls === 'object') {
      out.controls = Object.keys(out.controls).map(function (k) { return (k.charAt(0).toUpperCase() + k.slice(1)) + ': ' + out.controls[k]; }).join('. ');
    }
    if (Array.isArray(out.devices)) {
      out.devices = out.devices.map(function (d) { return DEVICE_LABELS[String(d).toLowerCase()] || d; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).join(', ');
    }
    if (out.aspectRatio) out.aspectRatio = String(out.aspectRatio).replace(':', '/');
    return out;
  }
  function setMeta(sel, attr, val) { var el = document.querySelector(sel); if (el) el.setAttribute(attr, val); }
  function fillPage(me) {
    var id = me.id, name = me.name || id;
    var entry = P.safePath(me.entry) || 'game.html';
    var gOrigin = (function () {
      var o = String(CFG.gameOrigin || '').replace(/\/+$/, '');
      return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o) || /^http:\/\/localhost(:\d+)?$/i.test(o) ? o : '';
    })();
    var base = (gOrigin ? gOrigin + '/' : P.ROOT) + 'games/' + encodeURIComponent(id) + '/';
    frame.title = name + ' game';
    var gameSrc = base + entry.split('/').map(encodeURIComponent).join('/').replace(/%3F/gi, '?');
    // static play/<id>.html pages already carry the right src (the game starts loading before this script runs);
    // setting an identical src again would reload the game, so only set it when it differs.
    if (frame.getAttribute('src') !== gameSrc) frame.setAttribute('src', gameSrc);
    var gp = document.querySelector('.gp');
    var ar = me.aspectRatio || CFG.defaultAspect || '16/9';
    gp.style.setProperty('--gp-ar', ratioNumber(ar)); gp.setAttribute('data-aspect', ar);
    gp.setAttribute('aria-label', name);

    // play/<id>.html pages are pre-rendered with title, meta tags and JSON-LD (tools/sync-site.js): leave them alone.
    if (!document.documentElement.hasAttribute('data-static-page')) {
      document.title = 'Play ' + name + ' Online Free | Moply Games';
      var short = String(me.description || '').slice(0, 155);
      setMeta('meta[name="description"]', 'content', short);
      setMeta('meta[property="og:title"]', 'content', document.title);
      setMeta('meta[property="og:description"]', 'content', short);
      setMeta('meta[property="og:image"]', 'content', me.thumb);
      try {
        var ld = document.createElement('script'); ld.type = 'application/ld+json';
        ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: name, description: me.description, genre: me.category, image: me.thumb, gamePlatform: 'Web browser', applicationCategory: 'Game', url: location.href });
        document.head.appendChild(ld);
      } catch (e) { /* ignore */ }
    }

    // player bar + information card
    ['gpBarIcon', 'gpInfoIcon'].forEach(function (k) {
      var img = $(k); img.src = iconOf(me); img.alt = k === 'gpInfoIcon' ? name + ' icon' : '';
      img.onerror = function () { img.onerror = null; img.src = me.thumb; };
    });
    $('gpTitle').textContent = name; $('gpInfoTitle').textContent = name;
    if (me.developer) {
      $('gpDeveloper').textContent = me.developer; $('gpBy').hidden = false;
      $('gpInfoBy').textContent = 'by ' + me.developer; $('gpInfoBy').hidden = false;
    }
    var fav = $('gameFav'); fav.setAttribute('data-fav', id); fav.setAttribute('data-name', name);
    if (me.supportsRestart === false) restartBtn.hidden = true;
    $('gpDesc').textContent = me.description || '';
    $('gpCrumbs').innerHTML = '<a href="' + P.ROOT + 'index.html">Games</a><span aria-hidden="true">&rsaquo;</span><a href="' + P.ROOT + 'index.html?cat=' + encodeURIComponent(me.category) + '">' + esc(me.category) + '</a>';
    $('gpRows').innerHTML =
      row('pad', 'Controls', me.controls || 'Mouse / keyboard / touch') +
      row('dev', 'Supported devices', me.devices || 'Desktop, phone and tablet') +
      row('code', 'Developer', me.developer) +
      row('grid', 'Genre', me.category) +
      row('cal', 'Release date', me.releaseDate) +
      row('cal', 'Added to Moply', niceDate(me.dateAdded)) +
      row('cal', 'Latest update', me.updated) +
      row('star', 'Rating', me.rating ? me.rating + (me.ratingCount ? ' (' + Number(me.ratingCount).toLocaleString('en-US') + ' votes)' : '') : '') +
      row('star', 'Ranking', me.rank ? '#' + me.rank : '');
  }
  function notFound() {
    document.title = 'Game not found | Moply Games';
    document.querySelector('.gp').innerHTML = '<section class="gp-info"><h2 class="gp-info-title">Game not found</h2><p class="gp-desc">We could not find this game. Pick another one from the <a href="' + P.ROOT + 'index.html" style="color:var(--accent);font-weight:800">home page</a>.</p></section>';
  }

  /* ---------- Load the catalogue once and fill every area ---------- */
  P.loadGames().then(function (games) {
    var base = games.filter(function (g) { return g.id === gameId; })[0];
    if (!base) { notFound(); return; }
    return fetch(P.ROOT + 'games/' + encodeURIComponent(gameId) + '/game.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
      .then(function (meta) {
        var me = mergeMeta(base, meta);
        games = games.map(function (g) { return g.id === me.id ? me : g; });
        state.games = games; state.me = me;
        fillPage(me);
        build();
        renderTags(me, games); renderDeveloper(me, games); renderStats(me);
        P.renderCategoryLinks(document.querySelector('[data-cat-links]'), games);
        P.syncFavButtons(); P.hydrateIcons();
      });
  }).catch(function (err) {
    console.error('[Moply Games] game list failed', err);
    ['gpRail', 'gpMosaic', 'gpStrip'].forEach(function (id) { var el = $(id); if (el) el.hidden = true; });
  });
})();
