# Flag Detective – 3D World Flag Mystery

Vanilla JS/HTML/CSS game (Three.js for the globe, Web Audio for sound, localStorage for progress).

## Run
Serve the folder over HTTP (`python3 -m http.server`) and open `game.html` (detail page + embedded player) or `index.html` (game only).

## Moply Games integration
The Moply Games project was not available while this was built, so the game is a self-contained folder:
- `game.json` – metadata (title, tags, entry, preview, `suggested` list for the detail page).
- `game.html` – detail page: title, preview area, description, How to Play, Features, Suggested games, Play Now (loads the game in the preview area) and Fullscreen (Fullscreen API; Esc exits and the game keeps its state because the iframe is never reloaded).
- `index.html` – the game itself.
Copy the folder into the Moply games directory and register `game.json` with whatever card/listing mechanism the site uses; adapt `game.html` to the site's detail-page template.

## Data & flags
`js/countries.js` holds 197 entries (193 UN members + Vatican City/Palestine as observer states + Taiwan/Kosovo flagged `disputed`). Flags are **not bundled**: the game uses the site's existing `assets/flags/<iso>.svg` folder (all 197 codes verified present in the supplied library). The base path is auto-detected from `../../assets/flags/`, `../assets/flags/`, `/assets/flags/`, `assets/flags/`; override with `window.FD_CONFIG = { flagBase: '...' }`. Population values are rounded approximations; verify before publishing as facts.

## Online multiplayer
Disabled until a server exists. `cd server && npm i ws && node server.js`, then before the scripts load set `window.FD_CONFIG = { serverUrl: 'ws://localhost:8787' }`. The server chooses questions, scores, enforces one answer per player per question, and supports reconnect with a token. Global/friends leaderboards need accounts + a database and are not faked.

## Landmark images
Landmark questions show the landmark name; add optional photos as `assets/landmarks/<iso>.jpg` (licensed images only).

## Mystery Flag
Timer 60 s per flag, up to 3 hints per flag (tap a hidden tile; each costs 40 points, minimum 20 points per solved flag) and a two-tap "Show answer" button.
