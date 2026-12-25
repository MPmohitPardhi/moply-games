# Adding a game / नया गेम जोड़ना

1. Put the game in `games/<id>/` (entry file `game.html`, plus `thumbnail.png` 960x540 and `icon.png` 512x512, optional `preview.webm/.mp4`).
2. Copy `game-player/game.template.json` to `games/<id>/game.json` and fill it in.
3. Paste the same entry into `games.json` inside `"games": [ ... ]`.
4. Run **`node tools/sync-site.js`** (Node 16+). It creates the SEO page `play/<id>.html`, adds `"page"` to the entry in `games.json`,
   and refreshes `sitemap.xml`. If you skip this step the game still works (it opens through `game-player/play.html?id=<id>`),
   it just will not have its own search-engine page.

Never run `tools/build.js` (it is disabled on purpose). Full details: `game-player/README.md` and `README.md`.
