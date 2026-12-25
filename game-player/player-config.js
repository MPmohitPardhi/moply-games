/**
 * Moply Games - central player configuration
 * -------------------------------------------
 * Every game page (games/<id>/index.html) uses the same layout, so everything
 * you may want to tweak lives here. Edit this file only - no HTML changes needed.
 */
window.MOPLY_PLAYER = window.MOPLY_PLAYER || {};
window.MOPLY_PLAYER.config = {
  // OPTIONAL game isolation (recommended once the site is live; see docs/SECURITY.md).
  // Leave '' while everything is on one domain. To serve the games from a SEPARATE origin
  // (e.g. 'https://games.moplygames.com' - a second Cloudflare Pages project / custom domain that holds
  // the same games/ folder), put that origin here. Games then cannot touch the main site's storage.
  // Remember to add the same origin to frame-src in _headers. Only https:// (or http://localhost) is accepted.
  gameOrigin: '',

  // Default player shape. A game can override it with "aspectRatio": "4/3" in its game.json.
  defaultAspect: '16/9',

  // How many games each area shows (it shows fewer if the catalogue is smaller).
  limits: {
    rail: 8,       // left vertical collection (scrolls)
    mosaic: 6,     // right side: large + small tiles (multiples of 3 look best)
    strip: 12,     // horizontal collection below the player
    developer: 6   // "More games by this developer"
  },

  // When the catalogue is small, the bottom strip may repeat games shown elsewhere
  // (so it never looks empty). Set to false to never repeat.
  stripMayRepeat: true,

  // Advertisement placements. Set `enabled: false` to remove ALL ad areas, or switch single ones off.
  // The AdSense publisher id and ad-unit ids stay in assets/js/config.js (PIXO_CONFIG.adsense);
  // placement -> ad-unit key: sidebarTop = slots.sidebar, central = slots.between, below = slots.footer.
  ads: {
    enabled: true,
    placements: {
      sidebarTop: true,  // above the right-hand game tiles
      central: true,     // wide banner under the player
      below: true        // wide banner above the game information
    }
  },

  // Show the thumbnail title tooltip on hover.
  showNamesOnHover: true
};
