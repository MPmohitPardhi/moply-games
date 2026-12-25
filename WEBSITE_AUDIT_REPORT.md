# Moply Games – Website Audit Report (19 Dec 2026)

Scope: the full project in `Moply-Games-V2.zip` (22 games, site shell, tools). Games' own logic was **not** modified.
Everything marked "verified" was run in a real browser (Chromium via Playwright) against a local server.

## 1. Issues discovered

| # | Severity | Finding |
|---|---|---|
| 1 | High (SEO) | Every game opened through one URL, `game-player/play.html?id=…`. One shared title/description; `games/<id>/index.html` were `noindex` redirect stubs. No game page could rank. |
| 2 | High (UX bug) | **Fullscreen could not be exited on iPhone/iPad.** The fallback fullscreen (Safari has no element fullscreen) was trapped under the site header by `main.gp {position:relative; z-index:1}`; the header covered the "Exit fullscreen" button. Reproduced and fixed. |
| 3 | Medium | No Cookie Policy page; legal pages were generic, no placeholders for operator details, footers linked only 3 legal pages. |
| 4 | Medium (privacy/perf) | Parking Jam 3D loaded Three.js from cdnjs; Puzzle loaded Google Fonts. Both failed offline/when blocked (Parking Jam 3D would not start at all), and forced third-party hosts into the CSP. |
| 5 | Medium (perf) | 46 PNGs (thumbnails, icons, OG image, logo) totalled 12.9 MB; logo was 960×320 shown at 120×40. Home page transferred **7.9 MB**. |
| 6 | Medium (honesty) | Home showed "Top games in 🇮🇳 India today", but your own notes say the order is the site's popularity ranking, not India data. The Leaderboard subtitle claimed "ranks move as players play" even when no play data exists. |
| 7 | Low (UX) | Sidebar listed empty categories (For Boys 0, Horror 0, …). Hero button touched the headline on phones. Hero dots 7 px and heart buttons 34 px (hard to tap). |
| 8 | Low | `404.html` header used relative links (`index.html`) that break on nested missing URLs. |
| 9 | Risk | `tools/build.js` would overwrite `games.json` and the real `index.html` of WOODLOCK and Parking Jam 3D (your own notes warned about this). |
| 10 | Info | `sitemap.xml` / `robots.txt` contained only placeholders; `assets/js/game-page.js` was unused. |

Not issues (checked): no broken images, no missing files, no JS/console errors, no horizontal scrolling at 360/390/768/1366/1920 px on any page, no exposed keys/secrets, all `target="_blank"` links already had `rel="noopener"`, `games.json` contains no invented play/like/rating numbers, play counts show "–" unless a real server answers.

## 2. Changes implemented

**Legal & content** – New `pages/cookie-policy.html`. Rewrote Privacy, Terms, Disclaimer, About, Contact from `tools/pages.js` to match what the site really does (local storage, optional play counter, optional AdSense, optional Firebase for Ludo, no analytics). Operator name/address/governing law are visible yellow `[PLACEHOLDER]` markers – nothing was invented. Footer (all pages incl. game pages and 404) now links About, Contact, Privacy, Cookie, Terms, Disclaimer.

**SEO** – New `tools/sync-site.js` generates `play/<id>.html` for all 22 games: unique `<title>`, meta description, canonical, Open Graph, Twitter card, `VideoGame` + `BreadcrumbList` JSON-LD (no ratings/reviews), pre-rendered `<h1>` and description, game iframe `src` pre-set (game starts loading earlier). Home: canonical, OG/Twitter (1200×630 image), `WebSite` (with search action) + `Organization` JSON-LD, no-JS list of all games for crawlers. Info pages: canonical/OG/Twitter/breadcrumbs. `sitemap.xml` (29 URLs) and `robots.txt` generated. Legacy `play.html?id=` is `noindex,follow` and still works; old `games/<id>/index.html` stubs redirect to the new pages. Links fall back to the legacy URL if a game has no generated page, so forgetting the script can never create a 404.

**Performance** – Images recompressed in place (same names/paths; visually identical, checked side-by-side): 12.9 MB → 2.2 MB. Logo resized to 360×120. Three.js r128 (MIT) and Outfit font (OFL) self-hosted with licences. Cache header for `/assets/*` raised to 1 day + stale-while-revalidate. **Measured page weight (Chromium, desktop):** home 7.9 MB → 1.5 MB; Snake page 4.7 MB → 1.0 MB; Puzzle page 4.7 MB → 1.0 MB. Images were already lazy-loaded with width/height set (no layout shift); hover videos load only on desktop hover.

**UI/UX** – Empty categories hidden; honest labels ("Top games today", "Our top picks right now" – revert in `script.js` `renderTopGames` if you can back the India claim); hero spacing on phones; 44 px touch targets on touch devices; invisible enlarged tap area for hero dots. Fullscreen exit bug fixed (`game-player/player.css`). 404 nav fixed (root-absolute links via the shared header).

**Security** – See §4. `_headers`: new `/play/*` rule, removed cdnjs / Google Fonts from the games CSP. `tools/build.js` disabled behind `--force-legacy`. `tools/make-dist.js` now ships `play/`, the generated sitemap/robots, and warns when no domain is set.

**Cleanup** – Removed unused `assets/js/game-page.js`. New files: `README.md`, this report, `site.config.json`, `tools/sync-site.js`, `play/*` (22), `pages/cookie-policy.html`, `games/parking-jam-3d/vendor/`, `games/puzzle/fonts/`. Nothing else removed.

## 3. Performance (details)

| Page | Before | After |
|---|---|---|
| Home (cold, 1366 px) | 7,914 KB / 32 req | 1,471 KB / 32 req |
| Game page (Snake) | 4,668 KB / 35 req | 968 KB / 35 req |
| Game page (Puzzle) | 4,675 KB / 35 req | 1,015 KB / 38 req (3 self-hosted font files replace one blocked Google request) |
| Project size on disk | 29 MB | 20 MB |

Not done (and why): CSS/JS minification (keeps your files editable; gzip/brotli on Cloudflare removes ~80%); re-encoding the 14 MB of `preview.*` hover clips (loaded only on hover; re-encoding games' assets needs your approval – `super-hop` previews are 2.9 MB + 1.8 MB); WebP conversion (would change every path in `games.json`/`game.json`).

## 4. Security findings

| Area | Result |
|---|---|
| XSS | Probed `?q=`, `?cat=`, `?view=`, `?sort=`, `?id=` with 3 payloads (`<img onerror>`, `"><script>`, `'-alert(1)-'`): none executed (verified). Reviewed the 36 `innerHTML` uses: the ones that receive URL- or data-supplied text (filter chips, game cards, tiles, recommendations) pass it through the shared `esc()`, empty-state text uses `textContent`, the rest render static markup; ids/paths go through `safeId`/`safePath`/`safeUrl`. (Manual review plus the probes above; not an automated scanner.) |
| Secrets | None found (pattern scan of whole tree and of `dist`). `ca-pub-` / Firebase values are empty placeholders. |
| External links | All `target="_blank"` have `rel="noopener noreferrer"`. Social URLs validated by `safeUrl`. |
| Third-party scripts | Now zero third-party requests on every page and game (after self-hosting). Optional later: AdSense (needs CSP additions, documented in `_headers`), Firebase for Ludo online (already allow-listed for `/games/*`). |
| CSP | Served shell pages: `script-src 'self'` (no inline scripts), `frame-ancestors 'self'`, `object-src 'none'`. **Verified:** full crawl of all pages + 22 games × 5 viewports with the `_headers` rules enforced → 0 violations. `style-src 'unsafe-inline'` remains (inline style attributes). Games need `'unsafe-inline'` scripts (their own inline code). |
| Iframe | `sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups"`. `allow-same-origin` + `allow-scripts` means a hostile game could reach the site's storage. Acceptable for games you wrote/trust; **before accepting third-party games**, use the separate games domain (`gameOrigin` in `game-player/player-config.js`, see `docs/SECURITY.md`). Not changed because removing it breaks games' saves. |
| Headers | Only effective on Cloudflare Pages/Netlify (`_headers`). Equivalent nginx/Apache lines are in `README.md`. |
| Popularity server | Existing hardening reviewed in `docs/SECURITY.md`; not re-tested (needs a server). |
| Ludo Firebase rules | `firebase.rules.hardened.json` still **untested** against a live Firebase – test before use. |

## 5. Testing performed (all on the final files)

- **Crawl:** 35 URLs (home + 4 filtered views, 404, 6 info pages, 22 games) × 5 viewports (360×740 and 390×844 phones, 768×1024 tablet, 1366×768 laptop, 1920×1080 desktop) = 175 page-views, with and without CSP headers: 0 console errors, 0 page errors, 0 failed/404 requests, 0 broken images, 0 horizontal overflow. (Baseline before changes: 15 problem views – missing cookie page and the two blocked third-party hosts.)
- **Functional (32 checks, all pass):** sidebar categories, card links, search (hit and empty state), category filter, favorites (card, page, view, persistence), open game from card, iframe loads and renders, game not double-loaded, restart, native fullscreen enter/exit, fallback fullscreen enter/exit, recommended tiles, legacy URLs (`play.html?id=`, `games/<id>/index.html`), unknown game id, WOODLOCK untouched, 404 nav, footer legal links on 4 page types, mobile drawer, tap-target sizes, XSS probes.
- **Static:** 1,238 internal references in 81 HTML/CSS files resolve (the only misses are the disabled legacy template); 27 JSON files parse; no duplicate/backup files; generated pages are idempotent.
- Games were verified to **load and render without errors**, not played through level by level.

**Could not be tested here:** real iPhone/Android devices and Safari/WebKit (phones were emulated in Chromium; the iOS fallback fullscreen path was forced and tested); Google/Facebook rich-result validators and Lighthouse (no external access); AdSense, Firebase online play, the popularity server; behaviour of `_headers` on real Cloudflare (tested with the local emulator `tools/serve-with-headers.js`).

## 6. Still needs your attention

1. Run `node tools/sync-site.js --site https://your-domain.com` – until then canonical/OG/sitemap say `https://YOUR-DOMAIN`.
2. Replace the `[PLACEHOLDERS]` in the legal pages and `contactEmail`/social links in `assets/js/config.js`; legal review.
3. Confirm licences/permission for each game (the Terms say so). Note `super-hop` is credited to "Moply Games".
4. Before AdSense: consent banner (CMP), publisher id, `ads.txt`, CSP additions.
5. Decide on the "India" label and on Leaderboard wording (changed conservatively, easy to revert).
6. Real-device check on an iPhone and an Android phone, then Lighthouse after deploy.
7. Play counts/likes: need a backend; no like/dislike feature exists in this project.

---

# Update – 22 Dec 2026 (26 games)

## Issues found
| Severity | Issue |
|---|---|
| High | Guess The Country and Bridge Builder 3D loaded Three.js from cdnjs, which the site's own `_headers` CSP blocks: they would fail on a deployed site using those headers. |
| High | Both opened their info page (`index.html`) inside the player, so the game sat in a small box with scrolling. |
| Medium | Bubble Blast and Daily 7 Quiz loaded Google Fonts (blocked by the same CSP). |
| Medium | 4 newer games had no `play/<id>.html` page and were missing from the sitemap. |
| Medium | Flag emoji show as two letters on Windows. |
| Low | Guess The Country was not in Multiplayer; `Quiz` was not a listed category. |

## Changes
- Both games now open `game.html`; responsive games fill the player box; taller box on phones.
- Guess The Country moved to Multiplayer; `Quiz` category added.
- Flags drawn from local SVG files (`assets/flags`, flag-icons, MIT).
- Three.js and fonts self-hosted, with licences.
- `tools/sync-site.js` run: 26 game pages, 33 sitemap URLs. The 4 duplicate info pages are `noindex`.
- Thumbnails/icons over 60 KB recompressed (1.6 MB to 0.6 MB). Large hover previews re-encoded smaller, without audio, 20 fps (15 MB to 4.8 MB).

## Measured (Chromium, 1366 px, first load)
Home 1998 KB to 1159 KB; Snake page 1138 KB to 1017 KB; Bubble Blast 1173 KB to 1074 KB.

## Testing
- 190 page views (all pages and 26 games, 5 screen sizes, `_headers` rules on): no console errors, failed requests, third-party requests or horizontal scrolling.
- Checked: Multiplayer list (3 games), flags, fullscreen on the 4 newer games, quiz start, search.
- `make-dist.js` secret scan: clean.
- Not tested: real phones/Safari, playing every level, Lighthouse, Firebase online play, AdSense.
- New games' code was only searched for risky input handling and `eval`; not reviewed line by line.

## Still needed (manual)
Domain (`node tools/sync-site.js --site https://your-domain.com`), legal-page placeholders, contact email and social links.

## Game loading (22 Dec, second pass)
- Loading screen added to Guess The Country, Bridge Builder 3D, Parking Jam 3D, Daily 7 Quiz.
- Daily 7 Quiz question file made smaller (unused `id` and `language` fields removed).
- `/games/*` browser cache added in `_headers` (1 hour, then refreshed in the background).
- `tools/serve-with-headers.js` now compresses like Cloudflare/Netlify.
- Slow-network test (about 1.6 Mbps, 4x slower CPU): Guess The Country 6.0 s uncompressed, 3.6 s compressed; Parking Jam 4.7 to 1.9 s; Daily 7 Quiz 4.1 to 1.2 s; Bridge Builder 3.5 to 1.2 s. This difference comes mainly from host compression, not from code changes.
- Not done: a smaller custom Three.js build for the 3D games.
