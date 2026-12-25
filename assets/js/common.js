/**
 * Moply Games shared module
 * ------------------
 * Loaded on every page (home, game pages, info pages). Provides:
 *   - icons, category list
 *   - games.json loading (relative to the page's data-root)
 *   - favorites (localStorage) + header badge
 *   - game card rendering
 *   - header behaviour: drawer, profile menu, search prefill
 *   - footer: social links, year
 *   - AdSense placeholder / integration
 */
(function () {
  'use strict';

  var CONFIG = window.PIXO_CONFIG || {};
  var ROOT = document.documentElement.getAttribute('data-root') || '';
  var FAV_KEY = 'pixo:favorites';

  /* ---------- Icons (24x24 stroke icons) ---------- */
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><path d="M3 12h18"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
    puzzle: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M17 13v8M13 17h8"/>',
    ball: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    gamepad: '<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-3.9 3.2l-1.5 7A3 3 0 0 0 4.2 19c1 0 1.9-.5 2.4-1.3L8 16h8l1.4 1.7c.5.8 1.4 1.3 2.4 1.3a3 3 0 0 0 2.9-3.8l-1.5-7A4 4 0 0 0 17.3 5z"/>',
    shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    thumb: '<path d="M7 10v11H3V10zM7 10l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 17.7 21H7"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    play: '<path d="m6 3 14 9-14 9z"/>',
    window: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 9h18"/>',
    fullscreen: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    collapse: '<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
    discord: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'
  };
  ICONS.twitter = ICONS.x;

  function icon(name, size) {
    size = size || 20;
    return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  /** Fill every <span data-icon="name" data-size="18"> inside `scope` with its SVG. */
  function hydrateIcons(scope) {
    (scope || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (el.dataset.done) return;
      el.innerHTML = icon(el.dataset.icon, +el.dataset.size || 20);
      el.dataset.done = '1';
    });
  }

  /* ---------- Categories ---------- */
  var CATEGORIES = [
    { name: 'All Games', icon: 'grid', all: true },
    { name: 'Action', icon: 'bolt' },
    { name: 'Adventure', icon: 'compass' },
    { name: 'Racing', icon: 'car' },
    { name: 'Shooting', icon: 'target' },
    { name: 'Puzzle', icon: 'puzzle' },
    { name: 'Sports', icon: 'ball' },
    { name: 'Arcade', icon: 'gamepad' },
    { name: 'Strategy', icon: 'shield' },
    { name: 'Multiplayer', icon: 'users' },
    { name: 'Simulation', icon: 'sliders' },
    { name: 'Casual', icon: 'smile' },
    { name: 'Quiz', icon: 'puzzle' }
  ];

  /* ---------- Helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Input safety (games.json / game.json are data, never trusted blindly) ---------- */
  /** Game id: lowercase letters, digits and dashes only (it becomes a folder name and a URL parameter). */
  function safeId(v) { v = String(v == null ? '' : v); return /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(v) ? v : ''; }
  /** Relative file path inside the site: no scheme, no leading slash, no "..", no backslash/control chars. */
  function safePath(v) {
    v = String(v == null ? '' : v).replace(/^\.\//, '');
    if (!v || v.length > 200 || /[\\\u0000-\u001f<>"'`]/.test(v) || /^[a-z][a-z0-9+.-]*:/i.test(v) || v.charAt(0) === '/' || v.charAt(0) === '?' || v.charAt(0) === '#') return '';
    if (v.split('/').indexOf('..') > -1) return '';
    return v;
  }
  /** External link: only http(s). Anything else (javascript:, data:, ...) becomes ''. */
  function safeUrl(v) {
    try { var u = new URL(String(v), location.href); return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : ''; } catch (e) { return ''; }
  }

  /** image/video source: a safe relative path, or an https URL (never javascript:/data:). */
  function safeUrlOrPath(v) { v = String(v == null ? '' : v); if (!v) return ''; if (/^(https?:)?\/\//i.test(v)) return /^\/\//.test(v) ? '' : safeUrl(v); return v.charAt(0) === '/' ? '' : safePath(v); }

  /* Opened by double-click (file://)? Browsers block loading games.json there, so show a clear hint. */
  if (location.protocol === 'file:') {
    document.addEventListener('DOMContentLoaded', function () {
      var d = document.createElement('div');
      d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#F97316;color:#111;font:700 15px/1.4 system-ui,sans-serif;padding:12px 16px;text-align:center';
      d.textContent = 'Please do not open index.html by double-click. Run START-WINDOWS.bat (or START-MAC.command) and open http://localhost:8080 - otherwise games and thumbnails cannot load.';
      document.body.appendChild(d);
    });
  }

  /** Load games.json and make every path absolute relative to this page's root. */
  function loadGames() {
    return fetch(ROOT + 'games.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('games.json returned ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var list = Array.isArray(data) ? data : data.games;
        if (!Array.isArray(list)) throw new Error('games.json has no "games" array');
        return list.filter(function (g) {
          if (!g || typeof g !== 'object') return false;
          if (g.id != null && !safeId(g.id)) { console.warn('[Moply Games] skipped game with invalid id:', g.id); return false; }
          return true;
        }).map(function (g) {
          g = Object.assign({}, g);
          g.url = safePath(g.url); g.thumbnail = safeUrlOrPath(g.thumbnail); g.preview = (g.preview && typeof g.preview === 'object') ? g.preview : safeUrlOrPath(g.preview); g.previewMp4 = safeUrlOrPath(g.previewMp4);
          if (g.preview && typeof g.preview === 'object') { g.preview = { webm: safeUrlOrPath(g.preview.webm), mp4: safeUrlOrPath(g.preview.mp4) }; }
          // Games open in the shared player. `page` (written by tools/sync-site.js) is an indexable per-game page (play/<id>.html);
          // when it is missing the same player is reached through game-player/play.html?id=<id>, so a new game always works.
          g.page = safePath(g.page);
          g.href = g.id ? (g.page && /^play\/[a-z0-9_-]+\.html$/i.test(g.page) ? ROOT + g.page : ROOT + 'game-player/play.html?id=' + encodeURIComponent(g.id)) : ROOT + g.url;
          /* a game.json pasted as-is works: "thumbnail": "thumbnail.png" is read relative to games/<id>/ */
          var gp = function (p) { p = String(p || ''); return (!p || /^(https?:)?\/\/|^\//.test(p) || p.indexOf('games/') === 0 || !g.id) ? p : 'games/' + g.id + '/' + p; };
          g.thumbnail = gp(g.thumbnail || 'thumbnail.png');
          if (g.preview && typeof g.preview === 'object') { g.previewMp4 = g.previewMp4 || g.preview.mp4; g.preview = g.preview.webm; }
          g.preview = gp(g.preview); g.previewMp4 = gp(g.previewMp4);
          g.thumb = ROOT + g.thumbnail;
          g.time = Date.parse(g.dateAdded) || 0;
          g.popularity = +g.popularity || 0;
          g.likes = +g.likes || 0;
          g.previewWebm = g.preview ? ROOT + g.preview : '';
          g.previewMp4 = g.previewMp4 ? ROOT + g.previewMp4 : '';
          return g;
        });
      });
  }

  function countByCategory(games) {
    var counts = { 'All Games': games.length };
    games.forEach(function (g) { [...new Set([g.category].concat(g.categories || []))].forEach(function (c) { counts[c] = (counts[c] || 0) + 1; }); });
    return counts;
  }

  /* ---------- Favorites ---------- */
  function getFavs() {
    try {
      var v = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x.length <= 64; }).slice(0, 500) : [];
    } catch (e) { return []; }
  }
  function setFavs(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) { /* private mode */ }
    updateFavBadge();
    document.dispatchEvent(new CustomEvent('pixo:favorites', { detail: list }));
  }
  function isFav(id) { return getFavs().indexOf(id) !== -1; }
  function toggleFav(id) {
    var list = getFavs(), i = list.indexOf(id);
    if (i === -1) list.push(id); else list.splice(i, 1);
    setFavs(list);
    return i === -1;
  }
  function updateFavBadge() {
    var n = getFavs().length;
    document.querySelectorAll('[data-fav-count]').forEach(function (el) {
      el.textContent = n;
      el.hidden = n === 0 && el.hasAttribute('data-hide-zero');
    });
  }
  /** Keep every .fav-btn on the page in sync with storage. */
  function syncFavButtons(scope) {
    var favs = getFavs();
    (scope || document).querySelectorAll('[data-fav]').forEach(function (b) {
      var on = favs.indexOf(b.getAttribute('data-fav')) !== -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var name = b.getAttribute('data-name') || 'game';
      b.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + name + (on ? ' from favorites' : ' to favorites'));
      b.title = on ? 'Remove from favorites' : 'Add to favorites';
    });
  }
  // One delegated listener handles every favorite button on every page.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault();
    toggleFav(b.getAttribute('data-fav'));
  });
  document.addEventListener('pixo:favorites', function () { syncFavButtons(); });
  window.addEventListener('storage', function (e) { if (e.key === FAV_KEY) { updateFavBadge(); syncFavButtons(); document.dispatchEvent(new CustomEvent('pixo:favorites')); } });

  /* ---------- Game card ---------- */
  var NEW_DAYS = 7;
  function isNew(g, newest) { return newest - g.time <= NEW_DAYS * 86400000; }

  /** 1500 -> "1.5K", 2300000 -> "2.3M" */
  function compact(n) {
    n = +n || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  /**
   * Card = big thumbnail. On hover (mouse devices) a short gameplay clip plays
   * and the info bar shows category, plays and likes. On touch devices the info bar is always visible.
   */
  function cardHTML(g, opts) {
    opts = opts || {};
    var fav = isFav(g.id);
    var badge = opts.newest && isNew(g, opts.newest) ? '<span class="tag tag-new">New</span>' : (g.featured ? '<span class="tag tag-feat">Featured</span>' : '');
    return '<article class="game-card" data-id="' + esc(g.id) + '"' + (g.previewWebm || g.previewMp4 ? ' data-webm="' + esc(g.previewWebm) + '" data-mp4="' + esc(g.previewMp4) + '"' : '') + '>' +
      '<a class="card-link" href="' + esc(g.href) + '" aria-label="Play ' + esc(g.name) + '">' +
        '<span class="card-media">' +
          '<img src="' + esc(g.thumb) + '" alt="' + esc(g.name) + ' thumbnail" width="640" height="360" loading="lazy" decoding="async">' +
        '</span>' +
        badge +
        '<span class="card-info">' +
          '<span class="card-title">' + esc(g.name) + '</span>' +
          '<span class="card-meta">' +
            '<span class="card-cat">' + esc(g.category) + '</span>' +
            '<span class="stat" title="Plays">' + icon('play', 13) + compact(g.popularity) + '</span>' +
            '<span class="stat" title="Likes">' + icon('thumb', 13) + compact(g.likes) + '</span>' +
            '<span class="card-playbtn">Play</span>' +
          '</span>' +
        '</span>' +
      '</a>' +
      '<a class="card-pop" href="' + esc(g.href) + '" tabindex="-1" aria-hidden="true">' +
        '<span class="cp-title">' + esc(g.name) + '</span>' +
        '<span class="cp-row">' +
          '<span class="cp-cat">' + esc(g.category) + '</span>' +
          '<span class="cp-players" hidden></span>' +
          '<span class="cp-play">' + icon('play', 11) + 'Play</span>' +
        '</span>' +
      '</a>' +
      '<button type="button" class="fav-btn" data-fav="' + esc(g.id) + '" data-name="' + esc(g.name) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Remove ' : 'Add ') + esc(g.name) + (fav ? ' from favorites' : ' to favorites') + '">' + icon('heart', 18) + '</button>' +
    '</article>';
  }

  /* ---------- Hover preview (video plays while the mouse is over a card) ---------- */
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function makeVideo(webm, mp4) {
    var v = document.createElement('video');
    v.className = 'card-video';
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    if (webm) { var a = document.createElement('source'); a.src = webm; a.type = 'video/webm'; v.appendChild(a); }
    if (mp4) { var b = document.createElement('source'); b.src = mp4; b.type = 'video/mp4'; v.appendChild(b); }
    v.addEventListener('playing', function () { if (v.parentNode) v.parentNode.classList.add('is-previewing'); });
    return v;
  }
  function startPreview(card) {
    if (!card.dataset.webm && !card.dataset.mp4) return;
    var media = card.querySelector('.card-media');
    var v = media.querySelector('video');
    if (!v) { v = makeVideo(card.dataset.webm, card.dataset.mp4); media.appendChild(v); }
    var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay blocked: keep thumbnail */ });
  }
  function stopPreview(card) {
    var media = card.querySelector('.card-media');
    var v = media && media.querySelector('video');
    media.classList.remove('is-previewing');
    if (v) { v.pause(); try { v.currentTime = 0; } catch (e) { /* ignore */ } }
  }
  if (canHover && !reduceMotion) {
    var hoverTimer;
    // mouseenter/leave don't bubble, so listen in the capture phase and filter on .game-card
    document.addEventListener('mouseenter', function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('game-card')) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { startPreview(t); }, 120);   // small delay: no flicker when sweeping
    }, true);
    document.addEventListener('mouseleave', function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('game-card')) return;
      clearTimeout(hoverTimer);
      stopPreview(t);
    }, true);
  }

  /* ---------- Card pop-out: keep the enlarged card inside the grid + tap-to-open on touch ---------- */
  // Cards in the first/last column grow inward so they never poke out of the page.
  function setEdge(card) {
    var grid = card.parentNode;
    if (!grid) return;
    var pr = grid.getBoundingClientRect(), cr = card.getBoundingClientRect();
    var left = cr.left - pr.left;
    var right = pr.right - cr.right;
    if (left < 6) card.setAttribute('data-edge', 'left');
    else if (right < 6) card.setAttribute('data-edge', 'right');
    else card.removeAttribute('data-edge');
  }
  document.addEventListener('mouseenter', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('game-card')) setEdge(t);
  }, true);

  // Touch screens have no hover: first tap opens the info popup, tapping Play / the card again opens the game.
  var touchMode = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)');
  function closeOpenCards(except) {
    var list = document.querySelectorAll('.game-card.is-open');
    for (var i = 0; i < list.length; i++) if (list[i] !== except) list[i].classList.remove('is-open');
  }
  document.addEventListener('click', function (e) {
    if (!touchMode || !touchMode.matches || !e.target.closest) return;
    var card = e.target.closest('.game-card');
    if (!card) { closeOpenCards(); return; }
    if (!e.target.closest('.card-link, .card-pop')) return;   // e.g. the heart button: leave as is
    if (card.classList.contains('is-open')) return;           // second tap: follow the link
    e.preventDefault();
    closeOpenCards(card);
    setEdge(card);
    card.classList.add('is-open');
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOpenCards(); });

  /* ---------- Category navigation (links variant for non-home pages) ---------- */
  function renderCategoryLinks(container, games) {
    if (!container) return;
    var counts = countByCategory(games);
    container.innerHTML = CATEGORIES.map(function (c) {
      var href = ROOT + 'index.html' + (c.all ? '' : '?cat=' + encodeURIComponent(c.name)) ;
      return '<a class="cat-btn" href="' + href + '">' + icon(c.icon, 20) +
        '<span class="cat-name">' + esc(c.name) + '</span><span class="cat-count">' + (counts[c.name] || 0) + '</span></a>';
    }).join('');
  }

  /* ---------- Header / drawer / profile ---------- */
  function initHeader() {
    var body = document.body;
    var menuBtn = document.getElementById('menuBtn');
    var scrim = document.getElementById('scrim');

    function setDrawer(open) {
      body.classList.toggle('drawer-open', open);
      if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (scrim) scrim.hidden = !open;
      body.style.overflow = open ? 'hidden' : '';
    }
    if (menuBtn) menuBtn.addEventListener('click', function () { setDrawer(!body.classList.contains('drawer-open')); });
    if (scrim) scrim.addEventListener('click', function () { setDrawer(false); });
    document.querySelectorAll('[data-drawer-close]').forEach(function (b) { b.addEventListener('click', function () { setDrawer(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setDrawer(false); closeProfile(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900 && body.classList.contains('has-sidebar')) setDrawer(false); });
    window.PIXO_closeDrawer = function () { setDrawer(false); };

    // Profile popover
    var pBtn = document.getElementById('profileBtn'), pMenu = document.getElementById('profileMenu');
    function closeProfile() { if (pMenu && !pMenu.hidden) { pMenu.hidden = true; pBtn.setAttribute('aria-expanded', 'false'); } }
    if (pBtn && pMenu) {
      pBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = pMenu.hidden;
        pMenu.hidden = !open;
        pBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) { if (!pMenu.contains(e.target) && e.target !== pBtn) closeProfile(); });
      var clear = document.getElementById('clearFavs');
      if (clear) clear.addEventListener('click', function () {
        if (getFavs().length && window.confirm('Remove all games from your favorites?')) setFavs([]);
        closeProfile();
      });
    }

    // Search form: prefill from ?q=
    var q = new URLSearchParams(location.search).get('q');
    var input = document.getElementById('searchInput');
    if (input && q) input.value = q;

    // Highlight the current top-nav link
    var path = location.pathname.replace(/index\.html$/, '');
    document.querySelectorAll('.main-nav a').forEach(function (a) {
      var href = new URL(a.getAttribute('href'), location.href);
      var same = href.pathname.replace(/index\.html$/, '') === path;
      if (same && !href.hash && !location.hash) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- Footer ---------- */
  function initFooter() {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    var social = CONFIG.social || {};
    document.querySelectorAll('[data-social]').forEach(function (box) {
      var html = '';
      Object.keys(social).forEach(function (k) {
        if (!social[k]) return;
        var label = k === 'x' ? 'X (Twitter)' : k.charAt(0).toUpperCase() + k.slice(1);
        var su = safeUrl(social[k]); if (!su) return;
        html += '<a href="' + esc(su) + '" target="_blank" rel="noopener noreferrer" aria-label="Moply Games on ' + esc(label) + '" title="' + esc(label) + '">' + icon(k, 18) + '</a>';
      });
      box.innerHTML = html;
    });
    document.querySelectorAll('[data-contact-email]').forEach(function (el) {
      el.textContent = CONFIG.contactEmail || '';
      if (el.tagName === 'A') el.href = 'mailto:' + (CONFIG.contactEmail || '');
    });
  }

  /* ---------- Google AdSense ---------- */
  // Placeholders are shown until PIXO_CONFIG.adsense.client is set.
  // No ad scripts are loaded and nothing is clicked automatically.
  function initAds() {
    var cfg = CONFIG.adsense || {};
    var slots = document.querySelectorAll('.ad-slot[data-ad]');
    if (!cfg.client || !/^ca-pub-\d+$/.test(cfg.client)) return;
    var live = [];
    slots.forEach(function (slot) {
      var id = (cfg.slots || {})[slot.getAttribute('data-ad')];
      var box = slot.querySelector('.ad-box');
      if (!id || !box) return;
      box.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(cfg.client) + '" data-ad-slot="' + esc(id) + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      box.classList.add('ad-box--live');
      live.push(box);
    });
    if (!live.length) return;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.client);
    s.onload = function () {
      live.forEach(function () { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ignore */ } });
    };
    document.head.appendChild(s);
  }

  /* ---------- Sidebar promo + mobile bottom navigation ---------- */
  function initChrome() {
    var sb = document.getElementById('sidebar');
    if (sb && !sb.querySelector('.side-promo')) {
      var promo = document.createElement('button');
      promo.type = 'button';
      promo.className = 'side-promo';
      promo.innerHTML = '<strong>Ready to play?</strong><small>Jump into a random game right now.</small><span>Play Now</span>';
      promo.addEventListener('click', function () {
        loadGames().then(function (list) {
          if (list.length) location.href = list[Math.floor(Math.random() * list.length)].href;
        });
      });
      sb.appendChild(promo);
    }
    if (document.querySelector('.bottom-nav')) return;
    var nav = document.createElement('nav');
    nav.className = 'bottom-nav';
    nav.setAttribute('aria-label', 'Quick navigation');
    nav.innerHTML =
      '<a href="' + ROOT + 'index.html" data-view="home">' + icon('home', 22) + '<span>Home</span></a>' +
      '<a href="' + ROOT + 'index.html#trending-row" data-nav="trending">' + icon('bolt', 22) + '<span>Trending</span></a>' +
      '<a href="' + ROOT + 'index.html#popular-row" data-nav="popular">' + icon('star', 22) + '<span>Popular</span></a>' +
      '<a href="' + ROOT + 'index.html?view=catalog" data-view="catalog">' + icon('grid', 22) + '<span>Categories</span></a>' +
      '<button type="button" id="bottomProfile">' + icon('user', 22) + '<span>Profile</span></button>';
    document.body.appendChild(nav);
    var pb = document.getElementById('bottomProfile'), real = document.getElementById('profileBtn');
    if (pb && real) pb.addEventListener('click', function (e) { e.stopPropagation(); window.scrollTo({ top: 0 }); real.click(); });
  }

  /* ---------- Boot ---------- */
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }
  ready(function () {
    hydrateIcons();
    initHeader();
    initFooter();
    initAds();
    initChrome();
    updateFavBadge();
    syncFavButtons();
  });

  window.PIXO = {
    ROOT: ROOT, CONFIG: CONFIG, CATEGORIES: CATEGORIES, icon: icon, hydrateIcons: hydrateIcons, esc: esc,
    loadGames: loadGames, countByCategory: countByCategory, cardHTML: cardHTML, isNew: isNew,
    getFavs: getFavs, setFavs: setFavs, isFav: isFav, toggleFav: toggleFav, syncFavButtons: syncFavButtons,
    renderCategoryLinks: renderCategoryLinks, safeId: safeId, safePath: safePath, safeUrl: safeUrl, ready: ready, compact: compact, makeVideo: makeVideo, canHover: canHover
  };
})();
