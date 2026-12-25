/* ================================================================
 * Moply Games popularity (naam + play count card ke andar)
 * Ye hissa assets/js/popularity.js jaisa hi hai. Agar wo file alag se
 * load ho rahi hai to ye apne aap chhod diya jata hai.
 * Server ka address: neeche DEFAULT_API me likho.
 * ================================================================ */
if (!window.PixoPopularity) {
  /**
   * Moply Games - Popularity (browser side)
   * --------------------------------
   * Ek hi file do kaam karti hai:
   *  1. Game page khulne par (html tag me data-game-id ho): agar ye NAYA device hai to us game ki
   *     ginti +1. Ek device se ek game sirf ek baar ginta hai.
   *  2. Har game card me, thumbnail ke ANDAR neeche: pehle game ka naam, uske neeche gamepad icon
   *     + kitne alag devices ne khela.
   *
   * Server alag chalta hai (pixo-popularity.js). Uska address neeche DEFAULT_API me likho, ya
   * script tag me:  <script src="assets/js/popularity.js" data-api="https://aapka-server.com"></script>
   */
  (function () {
    'use strict';

    // Apne server ka address yahan likh do (jaise 'https://api.pixo.com'). Ek hi domain ho to khaali chhod do.
    var DEFAULT_API = '';

    var script = document.currentScript;
    var API = String((script && script.getAttribute('data-api')) || window.PIXO_API || (window.PIXO_CONFIG && window.PIXO_CONFIG.popularityApi) || DEFAULT_API).replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(API)) API = '';

    /* ---------- helpers ---------- */
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

    function deviceId() {
      var id = lsGet('pixo_device_id');
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : 'd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
        lsSet('pixo_device_id', id);
      }
      return id;
    }

    /* ---------- 1: game page par naya device ginna ---------- */
    function track(gameId) {
      if (!gameId || !API) return;
      var key = 'pixo_seen_' + gameId;
      if (lsGet(key) === '1') return; // is device se ye game pehle hi gin chuka hai

      fetch(API + '/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ gameId: gameId, deviceId: deviceId() })
      }).then(function (r) {
        if (r.ok) lsSet(key, '1');
      }).catch(function () { /* agli baar dobara koshish hogi */ });
    }

    /* ---------- server se counts laana ---------- */
    var data = null; // { games: { id: { plays, devices } } }

    var ready = (!API ? Promise.reject(new Error('no api')) : fetch(API + '/api/popularity'))
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { data = d && d.games ? d : null; return data; })
      .catch(function () { data = null; return null; });

    // games list me count jodo (Popular sorting ke liye). Fail ho to list jaisi hai waisi rehti hai.
    function apply(games) {
      return ready.then(function () {
        if (!data) return games;
        games.forEach(function (g) {
          var s = data.games[g.id] || { plays: 0, devices: 0 };
          g.visits = s.devices;
          g.popularity = s.devices; // kitne alag devices ne khela
        });
        return games;
      });
    }

    /* ---------- 2: card ke neeche naam + play count ---------- */
    // 0 -> 0, 950 -> 950, 12400 -> 12.4K, 3900000 -> 39 lakh, 17000000 -> 1.7 crore
    function fmt(n) {
      n = Math.max(0, Math.floor(n || 0));
      function s(x) { return (Math.round(x * 10) / 10).toString().replace(/\.0$/, ''); }
      if (n < 1000) return String(n);
      if (n < 100000) return s(n / 1000) + 'K';
      if (n < 10000000) return s(n / 100000) + ' lakh';
      return s(n / 10000000) + ' crore';
    }

    var PAD_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><path d="M15 13h.01M18 11h.01"/></svg>';

    function idFor(card) {
      var fav = card.querySelector('[data-fav]');
      if (fav && fav.getAttribute('data-fav')) return fav.getAttribute('data-fav');
      var links = card.querySelectorAll('a[href]');
      for (var i = 0; i < links.length; i++) {
        var m = /games\/([^\/?#]+)\//.exec(links[i].getAttribute('href'));
        if (m) { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
      }
      return card.getAttribute('data-id') || null;
    }

    function decorate(card) {
      if (card.getAttribute('data-pop')) return;
      var title = card.querySelector('.card-title');
      if (!title) return;
      var id = idFor(card); // id na mile to count ki jagah "-" dikhega

      var n = (data && id) ? (data.games[id] ? data.games[id].devices : 0) : null; // null = count nahi mila

      // Naam wali jagah (card-info) thumbnail ke andar hi hai: uske neeche count wali line banao
      var info = title.parentNode;
      info.classList.add('pop-info');
      var meta = info.querySelector('.card-meta');
      if (!meta) { meta = document.createElement('div'); meta.className = 'card-meta'; info.appendChild(meta); }
      meta.innerHTML = ''; // purana category / chhote counters / Play hatao

      var count = document.createElement('span');
      count.className = 'pop-plays';
      count.title = n === null ? 'Play count not available' : n + (n === 1 ? ' player' : ' players');
      count.innerHTML = PAD_ICON + '<span class="pop-num"></span>';
      count.lastChild.textContent = n === null ? '\u2013' : fmt(n);
      meta.appendChild(count);

      // hover popup: show the player count ONLY when the server really returned one
      var slot = card.querySelector('.cp-players');
      if (slot && n !== null && n > 0) {
        slot.innerHTML = PAD_ICON + '<span></span>';
        slot.lastChild.textContent = fmt(n) + (n === 1 ? ' player' : ' players');
        slot.hidden = false;
      }

      card.setAttribute('data-pop', '1');
    }

    var settled = false; // server ka jawab (ya fail) aane ke baad hi likho
    function scan() {
      if (!settled) return;
      var cards = document.querySelectorAll('.game-card:not([data-pop])');
      for (var i = 0; i < cards.length; i++) decorate(cards[i]);
    }

    // Cards JS se bante hain (filter, load more, related games), isliye naye card aate hi lagao
    var queued = false;
    function queueScan() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; scan(); });
    }
    new MutationObserver(queueScan).observe(document.documentElement, { childList: true, subtree: true });
    ready.then(function () { settled = true; scan(); });

    /* ---------- game page par apne aap track ---------- */
    function autoTrack() {
      var id = document.documentElement.getAttribute('data-game-id');
      if (id) track(id);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoTrack);
    else autoTrack();

    window.PixoPopularity = { track: track, apply: apply, scan: scan };
  })();
}
/* ================= Moply Games homepage logic ================= */
/**
 * Moply Games homepage logic (catalog layout, Yandex-Games style)
 * ---------------------------------------------------------
 * Reads the game registry (games.json via PIXO.loadGames) and renders ONE thing:
 * the filterable catalog grid. Sidebar categories, search, favorites and "Load more"
 * all update the page in place - nothing reloads.
 *
 * Shared helpers (icons, cards, favorites, header, ads) live in assets/js/common.js.
 */
(function () {
  'use strict';

  var P = window.PIXO;
  var PAGE_SIZE = 20;    // games per "Load more" step
  var ALL = 'All Games';
  var DEFAULT_SORT = 'newest';

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    catList: $('catList'), allGrid: $('allGrid'), loadMore: $('loadMore'),
    empty: $('emptyState'), emptyTitle: $('emptyTitle'), emptyText: $('emptyText'), title: $('all-h'),
    info: $('resultInfo'), chips: $('activeFilters'), tiles: $('catTiles'), search: $('searchInput'), form: $('searchForm'), error: $('loadError')
  };

  var games = [];
  var newest = 0;
  var state = { cat: ALL, q: '', sort: DEFAULT_SORT, fav: false, view: 'home', page: 1 };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /* Categories: your existing ones + more (Yandex-style list)            */
  /* Categories with no games yet simply show an empty page.              */
  /* ------------------------------------------------------------------ */
  function svg(inner) {
    return '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }
  var EXTRA_ICONS = {
    'For Boys': svg('<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1zM12 15l-3-3a22 22 0 0 1 2-3.95A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/>'),
    'Two Players': svg('<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85"/>'),
    'Midcore': svg('<path d="m12 2 3 7 7 .8-5.3 4.7 1.6 7.5L12 18l-6.3 4 1.6-7.5L2 9.8 9 9z"/>'),
    'Horror': svg('<path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>'),
    'For Girls': svg('<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>'),
    'Economy': svg('<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>'),
    'RPG': svg('<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>'),
    '.io Games': svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>'),
    'Platformer': svg('<path d="m12 2 10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5"/>'),
    'Educational': svg('<path d="M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z"/>'),
    'Cooking': svg('<path d="M3 2v7a3 3 0 0 0 6 0V2M6 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2zm0 0v7"/>')
  };
  // Sidebar order (names already defined in common.js keep their own icon)
  var ORDER = [ALL, 'Arcade', 'Casual', 'Puzzle', 'Action', 'For Boys', 'Two Players', 'Adventure', 'Racing',
    'Simulation', 'Sports', 'Midcore', 'Horror', 'For Girls', 'Economy', 'RPG', 'Strategy', '.io Games',
    'Shooting', 'Multiplayer', 'Platformer', 'Educational', 'Cooking', 'IQ'];
  EXTRA_ICONS.IQ = EXTRA_ICONS.Educational;
  var ALLCATS = [];
  function buildCategories() {
    var base = {};
    (P.CATEGORIES || []).forEach(function (c) { base[c.name] = c; });
    ALLCATS = ORDER.map(function (n) { return base[n] || { name: n, svg: EXTRA_ICONS[n] }; });
    // keep any category defined in common.js that is not in ORDER
    (P.CATEGORIES || []).forEach(function (c) {
      if (!ALLCATS.some(function (x) { return x.name === c.name; })) ALLCATS.push(c);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  P.ready(function () {
    buildCategories();
    showSkeletons();
    readUrl();
    bindStaticEvents();
    initSidebar();

    P.loadGames().then(function (list) {
      games = list;
      // popularity (0-100) server se aati hai; fail ho to site waise hi chalti hai
      var pop = window.PixoPopularity ? window.PixoPopularity.apply(games) : Promise.resolve();
      return pop.then(function () {
        newest = games.reduce(function (m, g) { return Math.max(m, g.time); }, 0);
        if (state.cat !== ALL && !ALLCATS.some(function (c) { return c.name === state.cat; })) state.cat = ALL;
        renderSidebar();
        syncControls();
        render();
        if (/^#(trending|popular)-row$/.test(location.hash)) {
          var tgt = document.querySelector(location.hash);
          if (tgt) setTimeout(function () { tgt.scrollIntoView(); }, 50);
        }
      });
    }).catch(function (err) {
      console.error('[Moply Games] Could not load games:', err);
      el.allGrid.innerHTML = '';
      el.error.hidden = false;
      el.error.innerHTML = '<strong>We could not load the game list.</strong> Please refresh the page. If you opened this file directly from your computer, run a local web server instead (for example <code>npx serve</code> or <code>python3 -m http.server</code>) because browsers block <code>fetch()</code> on <code>file://</code> pages.';
    });
  });

  function showSkeletons() {
    el.allGrid.innerHTML = new Array(10 + 1).join('<div class="skeleton card-skeleton"></div>');
  }

  /* ------------------------------------------------------------------ */
  /* URL <-> state                                                        */
  /* ------------------------------------------------------------------ */
  function readUrl() {
    var p = new URLSearchParams(location.search);
    if (p.get('cat')) state.cat = p.get('cat');
    if (p.get('q')) state.q = p.get('q').trim();
    if (p.get('view') === 'favorites') state.fav = true;
    if (p.get('view') === 'catalog') state.view = 'catalog';
    if (['popular', 'newest', 'name'].indexOf(p.get('sort')) !== -1) state.sort = p.get('sort');
    // old links from other pages / footer
    if (location.hash === '#popular') state.sort = 'popular';
    if (location.hash === '#recent') state.sort = 'newest';
  }
  function writeUrl() {
    var p = new URLSearchParams();
    if (state.cat !== ALL) p.set('cat', state.cat);
    if (state.q) p.set('q', state.q);
    if (state.fav) p.set('view', 'favorites'); else if (state.view === 'catalog') p.set('view', 'catalog');
    if (state.sort !== DEFAULT_SORT) p.set('sort', state.sort);
    var qs = p.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) { /* file:// etc. */ }
  }

  /* ------------------------------------------------------------------ */
  /* Filtering / sorting                                                  */
  /* ------------------------------------------------------------------ */
  function sorted(list, mode) {
    var out = list.slice();
    if (mode === 'newest') out.sort(function (a, b) { return b.time - a.time || a.name.localeCompare(b.name); });
    else if (mode === 'name') out.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else out.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0) || (b.visits || 0) - (a.visits || 0) || a.name.localeCompare(b.name); });
    return out;
  }

  function filtered() {
    var q = state.q.toLowerCase();
    var favs = P.getFavs();
    var list = games.filter(function (g) {
      if (state.cat !== ALL && [g.category].concat(g.categories || []).indexOf(state.cat) === -1) return false;
      if (state.fav && favs.indexOf(g.id) === -1) return false;
      if (q && (g.name + ' ' + g.category).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    return sorted(list, state.sort);
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                            */
  /* ------------------------------------------------------------------ */
  function cards(list) { return list.map(function (g) { return P.cardHTML(g, { newest: newest }); }).join(''); }

  function render(append) {
    var list = filtered();

    var plain = !state.fav && !state.q && state.cat === ALL;
    var catalog = plain && state.view === 'catalog';
    el.title.textContent = state.fav ? 'My Favorites'
      : state.q ? 'Results for “' + state.q + '”'
        : state.cat !== ALL ? state.cat
          : catalog ? 'Catalog'
            : state.sort === 'popular' ? 'Popular' : 'All Games';
    el.tiles.hidden = !catalog;
    document.querySelectorAll('.main-nav a[data-view], .bottom-nav a[data-view]').forEach(function (a) {
      var on = a.getAttribute('data-view') === (catalog ? 'catalog' : 'home') && (catalog || plain);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var home = plain && !catalog && state.sort === DEFAULT_SORT;
    var allSec = $('all-games');
    if (allSec) allSec.hidden = home;
    var extras = $('homeExtras');
    if (extras) { extras.hidden = !home; if (home) renderRows(); }
    el.info.textContent = list.length + (list.length === 1 ? ' game' : ' games');

    renderChips();
    syncControls();
    renderSidebarState();

    var shown = list.slice(0, state.page * PAGE_SIZE);
    if (append) {
      var from = (state.page - 1) * PAGE_SIZE;
      el.allGrid.insertAdjacentHTML('beforeend', cards(list.slice(from, shown.length)));
    } else {
      el.allGrid.innerHTML = cards(shown);
    }
    P.syncFavButtons(el.allGrid);
    P.hydrateIcons();

    el.loadMore.hidden = shown.length >= list.length;
    el.loadMore.textContent = 'Load more games (' + (list.length - shown.length) + ' left)';

    el.empty.hidden = list.length > 0;
    if (!list.length) {
      if (state.fav && !P.getFavs().length) {
        el.emptyTitle.textContent = 'No favorites yet';
        el.emptyText.textContent = 'Tap the heart on any game to save it here.';
      } else if (state.cat !== ALL && !state.q) {
        el.emptyTitle.textContent = 'Games coming soon';
        el.emptyText.textContent = 'There are no games in ' + state.cat + ' yet. Check back soon!';
      } else {
        el.emptyTitle.textContent = 'No games found';
        el.emptyText.textContent = 'Try a different search or category.';
      }
    }
    writeUrl();
  }

  function renderChips() {
    var chips = [];
    if (state.cat !== ALL) chips.push(['cat', 'Category: ' + state.cat]);
    if (state.q) chips.push(['q', 'Search: ' + state.q]);
    if (state.fav) chips.push(['fav', 'Favorites only']);
    el.chips.hidden = !chips.length;
    el.chips.innerHTML = chips.map(function (c) {
      return '<button type="button" class="chip chip-active" data-clear="' + c[0] + '" aria-label="Remove filter ' + P.esc(c[1]) + '">' + P.esc(c[1]) + ' ' + P.icon('x', 14) + '</button>';
    }).join('') + '<button type="button" class="link-btn" data-clear="all">Clear all</button>';
  }

  function syncControls() {
    if (el.search && document.activeElement !== el.search) el.search.value = state.q;
  }

  /* ------------------------------------------------------------------ */
  /* Sidebar                                                              */
  /* ------------------------------------------------------------------ */
  function renderSidebar() {
    var counts = P.countByCategory(games);
    // Categories without any game are hidden (an empty "Horror 0" entry only leads to an empty page);
    // the one currently selected through the URL stays visible so the page never looks broken.
    var CATS = ALLCATS.filter(function (c) { return c.name === ALL || (counts[c.name] || 0) > 0 || c.name === state.cat; });
    el.catList.innerHTML = CATS.map(function (c) {
      var count = c.name === ALL ? games.length : (counts[c.name] || 0);
      return '<button type="button" class="cat-btn" data-cat="' + P.esc(c.name) + '" title="' + P.esc(c.name) + '">' + (c.svg || P.icon(c.icon, 20)) +
        '<span class="cat-name">' + P.esc(c.name) + '</span><span class="cat-count">' + count + '</span></button>';
    }).join('');
    el.tiles.innerHTML = CATS.filter(function (c) { return c.name !== ALL; }).map(function (c) {
      var count = counts[c.name] || 0;
      return '<button type="button" class="cat-tile" data-cat="' + P.esc(c.name) + '"><span class="tile-ico">' + (c.svg || P.icon(c.icon, 22)) + '</span>' +
        '<span class="tile-txt">' + P.esc(c.name) + '<small>' + count + (count === 1 ? ' game' : ' games') + '</small></span></button>';
    }).join('');
    P.hydrateIcons();
  }
  function renderSidebarState() {
    el.catList.querySelectorAll('.cat-btn').forEach(function (b) {
      var on = b.getAttribute('data-cat') === state.cat;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  /* ---- home rows (Trending / Popular) + hero carousel ---- */
  var ROW_DEFS = [
    { id: 'leaderboard', type: 'leader', title: 'Leaderboard', limit: 10, see: '#popular' },
    {
      id: 'trending-row', title: 'Trending Games', icon: 'bolt', tone: 'orange', limit: 12, see: '#recent',
      pick: function (l) { var f = l.filter(function (g) { return g.featured; }); return sorted(f.length >= 4 ? f : l, 'newest'); }
    },
    { id: 'new-row', title: 'New Games', icon: 'star', tone: 'green', limit: 12, see: '#recent', pick: function (l) { return sorted(l, 'newest'); } },
    {
      id: 'originals', title: 'Moply Games Originals', sub: 'Made for Moply - you will only find these here', icon: 'gamepad', band: 'violet', limit: 12, min: 2,
      pick: function (l) { return sorted(l.filter(function (g) { return g.original; }), 'newest'); }
    },
    { id: 'popular-row', title: 'Popular Games', icon: 'star', tone: 'blue', limit: 12, see: '#popular', pick: function (l) { return sorted(l, 'popular'); } },
    {
      id: 'cant-stop', title: "Can't Stop Playing", sub: 'One more round... and another one', icon: 'heart', band: 'pink', limit: 12, min: 3,
      pick: function (l) { return sorted(l.filter(function (g) { return ['Arcade', 'Action', 'Casual', 'Platformer', 'Shooting', 'Racing'].indexOf(g.category) !== -1; }), 'popular'); }
    },
    {
      id: 'brain', title: 'Train your brain', sub: 'Puzzles and challenges that keep you thinking', icon: 'puzzle', band: 'teal', limit: 12, min: 3,
      pick: function (l) { return sorted(l.filter(function (g) { return ['Puzzle', 'Strategy'].indexOf(g.category) !== -1 || g.id === 'memory-match'; }), 'popular'); }
    },
    {
      id: 'friends', title: 'With Friends', sub: 'Pass the device or challenge a pal', icon: 'users', band: 'blue', limit: 12, min: 3,
      pick: function (l) { return l.filter(function (g) { return g.category === 'Multiplayer' || ['chess-master', 'connect-four', 'pong', 'tic-tac-toe', 'ludo'].indexOf(g.id) !== -1; }); }
    },
    {
      id: 'five-min', title: '5 Minute Fun', sub: 'Quick rounds, big smiles', icon: 'bolt', band: 'amber', limit: 12, min: 3,
      pick: function (l) { return l.filter(function (g) { return ['snake', 'pong', 'memory-match', 'tic-tac-toe', 'block-blast', 'puzzle', 'water-sort', 'arrow-puzzle', 'ninja-dash', 'watermelon-drop'].indexOf(g.id) !== -1; }); }
    },
    { id: 'cat-racing', title: 'Driving Games', cat: 'Racing' },
    { id: 'cat-adventure', title: 'Travel Games', cat: ['Adventure', 'Platformer'], see: 'Adventure' },
    { id: 'cat-sports', title: 'Sports Games', cat: 'Sports' },
    { id: 'cat-simulation', title: 'Simulation Games', cat: 'Simulation' },
    { id: 'cat-shooting', title: 'Shooting Games', cat: 'Shooting' },
    { id: 'cat-archery', title: 'Archery Games', cat: 'Archery' },
    { id: 'cat-word', title: 'Word Games', cat: 'Word' },
    { id: 'cat-meme', title: 'Meme Games', cat: 'Meme' },
    { id: 'cat-action', title: 'Action Games', cat: 'Action' },
    { id: 'cat-strategy', title: 'Strategy Games', cat: 'Strategy' },
    { id: 'cat-arcade', title: 'Arcade Games', cat: 'Arcade' },
    { id: 'cat-casual', title: 'Casual Games', cat: 'Casual' },
    { id: 'cat-puzzle', title: 'Puzzle Games', cat: 'Puzzle' }
  ];
  var TROPHY = '<svg class="lb-trophy" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 8h24v14a12 12 0 0 1-24 0z" fill="#FBBF24"/><path d="M20 12h-8c0 10 4 15 10 16M44 12h8c0 10-4 15-10 16" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/><rect x="29" y="34" width="6" height="10" fill="#F59E0B"/><rect x="21" y="44" width="22" height="8" rx="3" fill="#F97316"/><path d="m32 13 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z" fill="#fff" opacity=".9"/></svg>';
  function rowHTML(def, list) {
    var tone = def.tone ? ' tone-' + def.tone : '';
    var items;
    if (def.type === 'leader') {
      var anyPlays = list.some(function (g) { return g.popularity > 0; });
      items = sorted(list, 'popular').slice(0, def.limit).map(function (g, i) {
        return '<div class="lb-item" data-rank="' + (i + 1) + '"><span class="lb-rank">' + (i + 1) + '</span>' + P.cardHTML(g, { newest: newest }) + '</div>';
      }).join('');
      return '<section class="row-section row-leader" id="' + def.id + '" aria-labelledby="h-' + def.id + '">' +
        '<div class="lb-head">' + TROPHY + '<div><h2 id="h-' + def.id + '">Leaderboard</h2>' +
        '<p>' + (anyPlays ? 'Top games ranked by plays on Moply' : 'Our top picks right now') + '</p></div>' +
        '<a class="see-all" href="#popular">Full ranking ' + P.icon('next', 16) + '</a></div>' +
        '<div class="row-wrap"><button type="button" class="row-arrow row-prev" aria-label="Scroll left">' + P.icon('back', 20) + '</button><div class="row-scroll game-grid">' + items + '</div><button type="button" class="row-arrow row-next" aria-label="Scroll right">' + P.icon('next', 20) + '</button></div></section>';
    }
    var picked;
    if (def.cat) {
      var cats = [].concat(def.cat);
      picked = sorted(list.filter(function (g) { return [g.category].concat(g.categories || []).some(function (c) { return cats.indexOf(c) !== -1; }); }), 'popular');
    } else picked = def.pick(list);
    picked = picked.slice(0, def.limit || 14);
    if (picked.length < (def.min || (def.cat ? 1 : 3))) return '';
    var seeCat = def.cat ? [].concat(def.see || def.cat)[0] : null;
    var see = seeCat ? 'index.html?cat=' + encodeURIComponent(seeCat) : (def.see || '');
    var seeA = see ? '<a class="see-all" href="' + see + '">See All ' + P.icon('next', 16) + '</a>' : '';
    var ico = def.icon ? '<span class="row-ico' + (def.tone ? ' tone-' + def.tone : '') + '">' + P.icon(def.icon, 20) + '</span>' : '';
    var catAttr = def.cat ? '' : '';
    return '<section class="row-section' + (def.band ? ' row-band band-' + def.band : '') + '" id="' + def.id + '" aria-labelledby="h-' + def.id + '">' +
      '<div class="row-head">' + ico + '<div class="row-titles"><h2 id="h-' + def.id + '">' + def.title + '</h2>' + (def.sub ? '<p>' + def.sub + '</p>' : '') + '</div>' + seeA + '</div>' +
      '<div class="row-wrap"><button type="button" class="row-arrow row-prev" aria-label="Scroll left">' + P.icon('back', 20) + '</button><div class="row-scroll game-grid">' + cards(picked) + '</div><button type="button" class="row-arrow row-next" aria-label="Scroll right">' + P.icon('next', 20) + '</button></div></section>' + catAttr;
  }
  // (the old "Top games in India" heading was removed: the order is the site's own ranking, not real per-country data)
  function renderTopGames(list) {
    var box = $('topGames');
    if (!box) return;
    var top = sorted(list, 'popular').slice(0, 10);
    if (top.length < 5) { box.hidden = true; return; }
    /* pattern: big + 4 small, big + 4 small (mirrors the multi-size mosaic) */
    var html = top.map(function (g, i) {
      var big = i === 0 || i === 5;
      return '<a class="tg-tile' + (big ? ' big' : '') + '" href="' + P.esc(g.href) + '" aria-label="Play ' + P.esc(g.name) + '">' +
        '<img src="' + P.esc(g.thumb) + '" alt="" loading="' + (i < 5 ? 'eager' : 'lazy') + '" decoding="async"><span class="tg-name">' + P.esc(g.name) + '</span></a>';
    }).join('');
    box.innerHTML = '<div class="tg-head"><h2 id="tg-h">Top games today</h2></div><div class="tg-grid">' + html + '</div>';
    box.hidden = false;
  }
  function renderRows() {
    var box = $('homeRows');
    if (!box || !games.length || box.getAttribute('data-built') === String(games.length)) return;
    renderTopGames(games);
    box.innerHTML = ROW_DEFS.map(function (d) { return rowHTML(d, games); }).join('');
    box.setAttribute('data-built', String(games.length));
    P.syncFavButtons(box); P.hydrateIcons();
    box.querySelectorAll('.row-scroll').forEach(updateArrows);
  }
  function updateArrows(sc) {
    var w = sc.parentNode;
    w.classList.toggle('can-prev', sc.scrollLeft > 4);
    w.classList.toggle('can-next', sc.scrollLeft + sc.clientWidth < sc.scrollWidth - 4);
  }
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('row-scroll')) updateArrows(e.target); }, true);
  window.addEventListener('resize', function () { document.querySelectorAll('#homeRows .row-scroll').forEach(updateArrows); });
  (function dragScroll() {
    var sc = null, x0 = 0, s0 = 0, moved = false;
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var t = e.target.closest && e.target.closest('.row-scroll');
      if (!t || e.target.closest('.fav-btn')) return;
      sc = t; x0 = e.clientX; s0 = t.scrollLeft; moved = false;
    });
    document.addEventListener('pointermove', function (e) {
      if (!sc) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) { moved = true; sc.classList.add('is-dragging'); }
      if (moved) sc.scrollLeft = s0 - dx;
    });
    function end() { if (sc) { sc.classList.remove('is-dragging'); } sc = null; }
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    document.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    document.addEventListener('dragstart', function (e) { if (e.target.closest && e.target.closest('.row-scroll')) e.preventDefault(); });
  })();
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.row-arrow'); if (!b) return;
    var sc = b.parentNode.querySelector('.row-scroll');
    sc.scrollBy({ left: (b.classList.contains('row-next') ? 1 : -1) * sc.clientWidth * 0.85, behavior: 'smooth' });
  });
  (function heroCarousel() {
    var hero = $('hero'); if (!hero) return;
    var slides = hero.querySelectorAll('.hero-slide'), dots = hero.querySelectorAll('.hero-dots button'), cur = 0, timer;
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === cur); s.setAttribute('aria-hidden', k === cur ? 'false' : 'true'); });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === cur); d.setAttribute('aria-selected', k === cur ? 'true' : 'false'); });
    }
    function start() { if (reduceMotion) return; stop(); timer = setInterval(function () { go(cur + 1); }, 3000); }
    function stop() { clearInterval(timer); }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); start(); }); });
    hero.addEventListener('mouseenter', stop); hero.addEventListener('mouseleave', start);
    go(0); start();
  })();

  var SB_KEY = 'moply:sidebar';
  function addTips() {
    document.querySelectorAll('#sidebar .cat-btn, #sidebar .sidebar-menu a').forEach(function (el) {
      var n = el.querySelector('.cat-name');
      el.title = (n ? n.textContent : el.textContent).trim();
    });
  }
  function setCollapsed(on, save) {
    document.body.classList.toggle('sb-collapsed', on);
    var b = $('collapseBtn');
    if (b) {
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? 'Expand sidebar' : 'Collapse sidebar');
      b.title = on ? 'Expand sidebar' : 'Collapse sidebar';
    }
    var m = $('menuBtn');
    if (m) { m.setAttribute('aria-expanded', on ? 'false' : 'true'); m.setAttribute('aria-label', on ? 'Open sidebar' : 'Close sidebar'); }
    if (save) { try { localStorage.setItem(SB_KEY, on ? 'closed' : 'open'); } catch (e) { } }
    addTips();
  }
  function initSidebar() {
    var saved = null;
    try { saved = localStorage.getItem(SB_KEY); } catch (e) { }
    var wide = window.matchMedia('(min-width: 1200px)').matches;
    setCollapsed(saved ? saved === 'closed' : !wide, false);
    var m = $('menuBtn');
    if (m) m.addEventListener('click', function (e) {
      if (!window.matchMedia('(min-width: 900px)').matches) return;   // phones/tablets keep the slide-in drawer
      e.stopImmediatePropagation();
      setCollapsed(!document.body.classList.contains('sb-collapsed'), true);
    }, true);
  }
  function collapseRail() { /* sidebar is always expanded in the new layout */ }

  /* ------------------------------------------------------------------ */
  /* Actions                                                              */
  /* ------------------------------------------------------------------ */
  function resetFilters() { state.cat = ALL; state.q = ''; state.fav = false; state.view = 'home'; state.page = 1; }

  function setState(patch, scrollTop) {
    Object.assign(state, patch);
    state.page = 1;
    render();
    if (window.PIXO_closeDrawer) window.PIXO_closeDrawer();
    if (scrollTop) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function bindStaticEvents() {
    // Category buttons (delegated)
    el.catList.addEventListener('click', function (e) {
      var b = e.target.closest('.cat-btn'); if (!b) return;
      collapseRail();
      var cat = b.getAttribute('data-cat');
      var keepSort = state.sort;
      resetFilters();
      state.sort = keepSort;
      setState({ cat: cat }, true);
    });

    // Catalog tiles
    el.tiles.addEventListener('click', function (e) {
      var b = e.target.closest('.cat-tile'); if (!b) return;
      var keepSort = state.sort;
      resetFilters();
      state.sort = keepSort;
      setState({ cat: b.getAttribute('data-cat') }, true);
    });

    // Expand / collapse the icon rail (expanded rail is an overlay: closes on outside click / Esc)
    $('collapseBtn').addEventListener('click', function () { setCollapsed(!document.body.classList.contains('sb-collapsed'), true); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#sidebar')) collapseRail(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') collapseRail(); });
    $('sidebar').addEventListener('click', function (e) { if (e.target.closest('.sidebar-menu a')) collapseRail(); });

    // Search: live filtering as you type
    var t;
    el.search.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { setState({ q: el.search.value.trim() }); }, 120);
    });
    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      setState({ q: el.search.value.trim() }, true);
      el.search.blur();
    });

    // Load more
    el.loadMore.addEventListener('click', function () { state.page++; render(true); });

    // Filter chips / clear
    el.chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-clear]'); if (!b) return;
      var k = b.getAttribute('data-clear');
      if (k === 'all') resetFilters(); else if (k === 'cat') state.cat = ALL; else if (k === 'q') state.q = ''; else if (k === 'fav') state.fav = false;
      setState({});
    });
    $('clearFilters').addEventListener('click', function () { resetFilters(); setState({}, true); });

    // Header favorites icon -> favorites view without reload
    var favBtn = $('favBtn');
    if (favBtn) favBtn.addEventListener('click', function (e) { e.preventDefault(); resetFilters(); setState({ fav: true }, true); });
    document.querySelectorAll('#profileMenu a[href*="view=favorites"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); $('profileMenu').hidden = true; resetFilters(); setState({ fav: true }, true); });
    });

    // Home / logo links + in-page links (header, sidebar, footer)
    var HASH_SORT = { 'popular': 'popular', 'recent': 'newest', 'all-games': DEFAULT_SORT };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a) return;
      var v = a.getAttribute('data-view');
      if (v) {
        e.preventDefault();
        resetFilters(); state.sort = DEFAULT_SORT; state.view = v;
        setState({}, true);
        return;
      }
      var url;
      try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
      if (url.origin !== location.origin || url.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;

      // Plain home link (no query/hash): reset everything and go to top
      if (!url.hash && !url.search) {
        e.preventDefault(); resetFilters(); state.sort = DEFAULT_SORT; setState({}, true); return;
      }
      if (url.search && !url.hash) return; // ?cat= etc. handled on load
      var h = url.hash.slice(1);
      if (!(h in HASH_SORT)) return;
      e.preventDefault();
      resetFilters();
      state.sort = a.getAttribute('data-sort') || HASH_SORT[h];
      setState({}, true);
    });

    // Favorites changed (any tab)
    document.addEventListener('pixo:favorites', function () {
      if (!games.length) return;
      if (state.fav) render();
      P.syncFavButtons();
    });
  }
})();
