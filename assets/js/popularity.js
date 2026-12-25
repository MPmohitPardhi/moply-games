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
  // No API configured (static hosting only) -> popularity is switched off and NO requests are made.
  // Only http(s) addresses are accepted.
  if (!/^https?:\/\//i.test(API)) API = '';

  /* ---------- helpers ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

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
