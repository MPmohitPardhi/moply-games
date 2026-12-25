# Moply Games - Security notes

Honest status. "Tested" = actually run in a browser/server in this project. Everything else is marked.

## 1. What is in place (tested locally)

| Item | File | Status |
|---|---|---|
| Keep private files out of Git/public site | `.gitignore`, `tools/make-dist.js` (builds a clean `dist/`) | tested: dist contains no server code, backups, tools, notes |
| Secret scan before publishing | `tools/make-dist.js` (runs automatically) | tested: clean; pattern list is basic - GitHub secret scanning is the real safety net (section 5) |
| Input checks for `games.json` / `game.json` | `assets/js/common.js` (`safeId`, `safePath`, `safeUrl`), `game-player/player.js` | tested: `../../etc/passwd`, `<img onerror>` as game id -> "Game not found", no iframe |
| Security headers + CSP | `_headers` | tested with `node tools/serve-with-headers.js`: 20 games + home/info pages, desktop + mobile width, 0 CSP violations; injected inline script / foreign image blocked on the shell |
| Popularity API hardened | `server/pixo-popularity.js` | tested with curl + browser: origin allow-list, no `*`, hashed device ids, size/type limits, per-IP limits, unknown game ids rejected |
| Popularity safely OFF on static hosting | `assets/js/config.js -> popularityApi: ''` | tested: no `/api/` requests are made until you set an address |
| Optional separate games origin | `game-player/player-config.js -> gameOrigin` | tested locally on two ports: game ran on its own origin, parent could not read it |
| `robots.txt`, `sitemap.xml` | generated for your domain by `make-dist.js` | SEO only - **not security** |

## 2. What is NOT done / needs infrastructure (be aware)

- **Hosting, DNS, Cloudflare WAF/rate-limit/Turnstile**: not configured (you said not yet). `_headers` only works on Cloudflare Pages/Netlify, not on a plain local server.
- **Popularity counter needs a backend.** Cloudflare Pages is static - `/api` does not exist there. Options: run `server/pixo-popularity.js` on a small VPS (set `ALLOWED_ORIGIN`, `TRUST_PROXY=1` only behind Cloudflare), or later move it to a Cloudflare Worker + KV/D1. Until then leave `popularityApi: ''`. A determined bot can still inflate counts; real protection = Cloudflare rate limiting/Turnstile.
- **Game isolation (iframe sandbox).** Games run same-origin with `allow-same-origin` because many games use `localStorage` for saves. A game you upload could therefore read the site's storage. The proper fix is a separate domain for games (`gameOrigin`, needs a second Cloudflare Pages project/subdomain). **Do this before accepting games from other developers.** Untrusted code must never be served from the main domain.
- **Ludo online (Firebase)**: disabled until you fill `online-config.js`. `games/ludo/firebase.rules.hardened.json` is a tighter rules file but is **UNTESTED against a live Firebase** - test in the Firebase Rules Playground / emulator before replacing `firebase.rules.json`. Anonymous auth + Realtime DB means anyone can create rooms; add App Check + quotas in Firebase.
- **WOODLOCK and Parking Jam 3D** code was not in the audited copy - send the folders to audit them.
- Client-side checks (`safeId` etc.) only protect the viewer UI. Real enforcement is the CSP and the server-side checks above.

## 3. Secure upload design for future developer submissions (design only - nothing is built)

Do NOT build an upload form in front-end JavaScript only; it would be fake security. Required pipeline:

1. **Submission** goes to a private storage bucket (e.g. Cloudflare R2) via a small authenticated backend (Worker). Limits: zip only, max size, max files, allowed extensions (html, js, css, json, png, jpg, webp, svg, mp3, ogg, wav, mp4, webm, wasm, woff2), path-traversal and symlink rejection, zip-bomb limit.
2. **Automated scan** (CI job): unpack in a sandbox, reject `.php/.exe/.sh`, scan for known malware signatures, look for external domains, `eval`, `document.cookie`, `window.top/parent`, `postMessage`, redirects, hidden iframes, crypto-miners, ad/tracker scripts. Output a report.
3. **Manual approval** by you: play the game, read the report, open `game.json`.
4. **Publish** to the **separate games origin** (never the main domain), then add the entry to `games.json` via a Git pull request you review.
5. Developer never gets write access to the repo or the main site.

## 4. Backup and recovery (Git)

```
git init && git add . && git commit -m "Moply Games V1"
git remote add origin https://github.com/<you>/<repo>.git   # PRIVATE repo is fine
git push -u origin main
```
- Every change = one commit (`git commit -am "added game X"`). Tag releases: `git tag v2 && git push --tags`.
- **Restore a broken file:** `git restore <path>` (back to last commit) or `git restore --source=<commit> <path>`.
- **Undo a bad commit:** `git revert <commit>` (safe, keeps history).
- **Go back to a whole old version:** `git checkout v1` (look), or create a branch from it.
- **Lost the PC:** `git clone` the repository again - everything except `.gitignore`d files (popularity data, secrets) comes back. Back up `popularity-data.json` separately (copy it daily; it is not in Git on purpose).
- Cloudflare Pages keeps every deployment - you can "rollback" to a previous one in its dashboard.
- Turn on 2-factor login for GitHub and Cloudflare.

## 5. GitHub / secrets

- Enable **Settings -> Code security -> Secret scanning** and **Push protection** (free on public repos; on private repos it depends on plan).
- Never put keys in the repo. Firebase web config is public by design (security is in the rules), but server secrets (`.env`, API tokens, private keys) must never be committed - `.gitignore` blocks the common names.
- Run `node tools/make-dist.js --site https://your-domain.com` before each deploy; it refuses to finish cleanly if a key pattern is found.

## 6. Deploy checklist (when you are ready)

1. `node tools/make-dist.js --site https://your-domain.com`
2. Cloudflare Pages -> connect repo -> build command: `node tools/make-dist.js --site https://your-domain.com`, output directory: `dist`.
3. Check response headers with browser dev tools (Network -> a page -> Headers): CSP present.
4. Replace placeholders: contact e-mail, social links, AdSense id (when approved; then edit the CSP as noted in `_headers`).
5. Optional now / required before 3rd-party games: games on a second domain + `gameOrigin` + matching `frame-src` in `_headers`.
