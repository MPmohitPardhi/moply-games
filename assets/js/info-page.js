/**
 * Info pages (About, Contact, Legal) and 404: only needs the drawer's category links.
 */
(function () {
  'use strict';
  var P = window.PIXO;
  var box = document.querySelector('[data-cat-links]');
  if (!box) return;
  P.loadGames().then(function (games) { P.renderCategoryLinks(box, games); }).catch(function () {
    box.innerHTML = '<a class="cat-btn" href="' + P.ROOT + 'index.html"><span class="cat-name">Browse all games</span></a>';
  });
})();
