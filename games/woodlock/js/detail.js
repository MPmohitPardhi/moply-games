(function () {
  'use strict';
  var frame = document.getElementById('frame'), exit = document.getElementById('exit'), game = null;
  function start() {
    if (!game) {
      var v = document.getElementById('preview'); v.pause(); v.remove();
      game = document.createElement('iframe');
      game.src = 'game.html'; game.title = 'WOODLOCK game'; game.allow = 'fullscreen; autoplay';
      game.onload = function () { game.contentWindow.focus(); };
      frame.insertBefore(game, exit);
    } else game.contentWindow.focus();
  }
  /* The same iframe is resized, so the board and level state are never reloaded. */
  function isFull() { return document.fullscreenElement === frame || document.webkitFullscreenElement === frame || frame.classList.contains('cover'); }
  function sync() { exit.hidden = !isFull(); document.body.style.overflow = frame.classList.contains('cover') ? 'hidden' : ''; }
  function cover() { frame.classList.add('cover'); sync(); }
  function enter() {
    start();
    var req = frame.requestFullscreen || frame.webkitRequestFullscreen;
    if (!req) return cover();
    var p = req.call(frame); if (p && p.catch) p.catch(cover);
  }
  function leave() {
    frame.classList.remove('cover');
    var out = document.exitFullscreen || document.webkitExitFullscreen;
    if (document.fullscreenElement || document.webkitFullscreenElement) out.call(document);
    sync();
  }
  document.getElementById('play').onclick = function () { start(); frame.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  document.getElementById('full').onclick = enter;
  exit.onclick = leave;
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && frame.classList.contains('cover')) leave(); });

  var list = window.MOPLY_SUGGESTED || [], box = document.getElementById('suggested');
  list.forEach(function (s) {
    var a = document.createElement('a'), img = document.createElement('img'), n = document.createElement('span'), c = document.createElement('small');
    a.href = s.url; img.src = s.thumbnail; img.alt = ''; n.textContent = s.name; c.textContent = s.category;
    a.append(img, n, c); box.appendChild(a);
  });
  document.getElementById('suggestedSection').hidden = !list.length;
})();
