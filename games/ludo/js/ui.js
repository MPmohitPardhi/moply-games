/**
 * Small UI helpers shared by the screens: screen switching, toast, modal, confetti, persisted settings.
 */
(function (root) {
  'use strict';
  var KEY = 'pixo:ludo:v1';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var store = {
    load: function (defaults) {
      var o = {};
      try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
      for (var k in defaults) if (!(k in o)) o[k] = defaults[k];
      return o;
    },
    save: function (o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage may be blocked */ } }
  };

  function show(id) {
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('active', list[i].id === id);
    var a = $(id); if (a && a.scrollTo) a.scrollTo(0, 0);
  }

  var toastTimer = 0;
  function toast(msg, ms) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }

  /** Open a modal. `handlers` maps data-act names to functions; any [data-act] click runs its handler. */
  var modalHandlers = {};
  function modal(html, handlers) {
    var r = $('modalRoot');
    r.innerHTML = '<div class="card modal">' + html + '</div>';
    r.classList.add('open'); modalHandlers = handlers || {};
    var first = r.querySelector('button'); if (first) first.focus({ preventScroll: true });
    return r;
  }
  function closeModal() { var r = $('modalRoot'); r.classList.remove('open'); r.innerHTML = ''; modalHandlers = {}; }
  function modalOpen() { return $('modalRoot').classList.contains('open'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#modalRoot [data-act]');
    if (b && modalHandlers[b.getAttribute('data-act')]) modalHandlers[b.getAttribute('data-act')](b);
  });

  /* ---------------- confetti ---------------- */
  var cf = { raf: 0, parts: [] };
  function confetti(colors) {
    var c = $('confetti'), ctx = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    cf.parts = [];
    for (var i = 0; i < 160; i++) cf.parts.push({
      x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4,
      s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: colors[i % colors.length]
    });
    cancelAnimationFrame(cf.raf);
    var t0 = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, c.width, c.height);
      cf.parts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.015;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      });
      if (now - t0 < 6000) cf.raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
    })(t0);
  }
  function stopConfetti() { cancelAnimationFrame(cf.raf); var c = $('confetti'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }

  root.LudoUI = { $: $, esc: esc, store: store, show: show, toast: toast, modal: modal, closeModal: closeModal, modalOpen: modalOpen, confetti: confetti, stopConfetti: stopConfetti };
})(window);
