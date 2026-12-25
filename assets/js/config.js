/**
 * Moply Games site configuration
 * -----------------------
 * Edit this file to change social links, contact e-mail and AdSense settings.
 * It is loaded by every page before common.js.
 */
window.PIXO_CONFIG = {
  siteName: 'Moply Games',
  tagline: 'Play More. Explore More.',
  footerTagline: 'Your World of Online Games.',

  // Used on the Contact page. Replace with your real address.
  contactEmail: 'hello@MoplyGames.example',

  // Social links. Set a value to '' to hide that icon.
  social: {
    x: 'https://x.com/',
    facebook: 'https://facebook.com/',
    instagram: 'https://instagram.com/',
    youtube: 'https://www.youtube.com/@TravelerPardhi',
    discord: 'https://discord.com/'
  },

  // Popularity counter API (server/pixo-popularity.js, or your own Worker). Leave '' on plain static hosting:
  // then no popularity requests are made at all. Must be an https:// address once the site is live.
  popularityApi: '',

  // Google AdSense.
  // 1. Paste your publisher id below (looks like "ca-pub-1234567890123456").
  // 2. Paste an ad-unit id for each placement.
  // While `client` is empty, neutral placeholder boxes are shown and
  // NO ad scripts are loaded.
  adsense: {
    client: '',
    slots: {
      header: '',   // leaderboard under the header
      sidebar: '',  // sidebar / drawer
      between: '',  // between game sections
      footer: ''    // above the footer
    }
  }
};
