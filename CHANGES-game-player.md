# Moply Games - gameplay page update (central game player)

## New files
- game-player/player-config.js   layout limits, default aspect ratio, ad placements on/off
- game-player/recommendations.js central recommendation engine (rail / mosaic / strip)
- game-player/player.js          iframe, fullscreen / windowed, restart, favourites, rendering
- game-player/player.css         complete gameplay page design (desktop / tablet / phone)

## Modified
- tools/game-page.template.html  new layout (one template for ALL games)
- tools/build.js                 passes recommendedGames, developer, aspectRatio, devices, categories, tags,
                                 releaseDate, updated, rating, rank, original into games.json; reads `title`/
                                 `controlsText`; unknown categories are warnings; thumbnail paths tolerated
- games/<id>/index.html (all 20) regenerated from the template (7 had custom pages: see backup)
- games/<id>/game.json (all 20)  added recommendedGames (+ aspectRatio 4/3 for 9 games, original flags,
                                 super-hop dateAdded/controlsText; chess-master category Chess -> Strategy)
- games.json                     new optional fields merged in (nothing else changed)
- assets/js/common.js            added a "window" icon

## Not changed / left in place
- All game.html files and game logic. assets/js/game-page.js is no longer used by game pages (kept).

## Backups
_backup-before-player/  (old games/*/index.html, game.json, games.json, build.js, template, game-page.js)

## Notes
- Do NOT run `node tools/build.js` as-is on the live folder: it also rewrites index.html / 404.html headers and
  re-creates games.json without the hand-added homepage data (it takes popularity from game.json).
  Game pages were generated from a scratch copy and only games/*/index.html + the new fields were copied.
- Ads: placeholders only. Publisher / ad-unit ids stay in assets/js/config.js (sidebarTop = slots.sidebar,
  central = slots.between, below = slots.footer). Switch placements off in game-player/player-config.js.
- Add "developer" to a game.json to show "by ..." and "More games by this developer".

## v7 changes
- style.css section 20: desktop (>=900px) scale `html{zoom:.9}` (site looks at 100% like it did at 90%); sidebar font/padding smaller, rail 232px; hero is now a slim 168px strip; new "Top games in India today" mosaic (index.html `#topGames`, script.js `renderTopGames`).
- game-player/player.css: viewport-height compensation for the zoom.
- Backups: /home/claude/work/*.bak-v7. Note: the "Top games" order uses the site's existing popularity ranking, not real India data.

## Version 2 (POKI-style gameplay page)
- game-player/player.css + player.js rewritten: ONE square grid. Left rail | player | right ad + big/small mosaic | 2 tiles + wide ad under the player | all other games | category cards | narrow game-information card.
- Columns/rows are computed from the screen size (player.js build()), every game appears once per page when the catalogue allows.
- New square icons: games/<id>/icon.png (made by tools/make-thumbnails.js, `ICONS_ONLY=1 node tools/make-thumbnails.js`); falls back to thumbnail.png if an icon is missing.
- games/*/index.html + tools/game-page.template.html: added the `gp-grid` wrapper and icon.png.
- Backups of the previous CSS/JS: /home/claude/work/*.bak-v8

## Version 3 - one shared viewer (play.html)
- NEW `game-player/play.html`: the only game page. Reads `?id=<game>` and fills everything from games.json + games/<id>/game.json.
- `assets/js/common.js`: every card/tile now links to `game-player/play.html?id=<id>`.
- `game-player/player.js`: fills title, meta tags, description, info rows, icon, iframe from JSON.
- `games/<id>/index.html` (the 20 old viewer pages) are now tiny redirects to play.html (the game itself stays in game.html).
- `games.json`: WOODLOCK and Parking Jam 3D entries added (put their folders in games/).
- See ADD-A-GAME.md.

## Version 4
- play.html moved into game-player/; game-player/game.template.json + README.md added.
- A game.json pasted as-is into games.json works (relative thumbnail/preview paths resolve to games/<id>/; `url` not needed).
