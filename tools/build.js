#!/usr/bin/env node
/**
 * Moply Games build script  (run:  node tools/build.js)
 * ------------------------------------------------
 * Browsers cannot list server folders, so this script does "build-time game discovery":
 *
 *   1. Scans  games/<id>/game.json   for every game.
 *   2. Validates each game (required fields, files exist, known category).
 *   3. Writes games.json             <- the registry the homepage reads.
 *   4. Writes games/<id>/index.html  <- each game's dedicated page (from tools/game-page.template.html).
 *   5. Re-generates the shared header/footer on index.html and writes pages/*.html.
 *   6. Writes robots.txt (+ sitemap.xml when SITE_URL is set, e.g. SITE_URL=https://moplygames.example).
 *
 * No dependencies; needs Node 16+.  Cloudflare Pages: build command `node tools/build.js`,
 * output directory `/` (or commit the generated files and use no build command).
 */
'use strict';
/* SAFETY STOP (added in the Dec 2026 audit): this legacy script rewrites games.json from game.json files (losing hand-added
 * homepage data), overwrites games/<id>/index.html (including games whose own index.html IS the game: WOODLOCK, Parking Jam 3D)
 * and uses an old game-page template. Use  node tools/sync-site.js  instead. Run this only with --force-legacy on a scratch copy. */
if (!process.argv.includes('--force-legacy')) {
  console.error('tools/build.js is disabled because it can overwrite your games. Use:  node tools/sync-site.js');
  process.exit(1);
}
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GAMES_DIR = path.join(ROOT, 'games');
const CATEGORIES = ['Action', 'Adventure', 'Racing', 'Shooting', 'Puzzle', 'Sports', 'Arcade', 'Strategy', 'Multiplayer', 'Simulation', 'Casual', 'Quiz'];
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const write = (rel, text) => { fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true }); fs.writeFileSync(path.join(ROOT, rel), text); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));


/* Optional metadata used by the central game player (game-player/). Only fields that exist are written. */
const DEVICE_LABELS = { desktop: 'Desktop', laptop: 'Desktop', tablet: 'Tablet', mobile: 'Phone', phone: 'Phone' };
function optionalFields(meta) {
  const out = {};
  const developer = meta.developer || meta.publisher;
  if (developer) out.developer = String(developer);
  if (Array.isArray(meta.recommendedGames)) out.recommendedGames = meta.recommendedGames.map(String);
  if (meta.aspectRatio) out.aspectRatio = String(meta.aspectRatio).replace(':', '/');
  if (Array.isArray(meta.devices) && meta.devices.length) {
    out.devices = [...new Set(meta.devices.map(d => DEVICE_LABELS[String(d).toLowerCase()] || d))].join(', ');
  } else if (typeof meta.devices === 'string' && meta.devices) out.devices = meta.devices;
  if (Array.isArray(meta.categories) && meta.categories.length) out.categories = meta.categories.map(String);
  if (Array.isArray(meta.tags) && meta.tags.length) out.tags = meta.tags.map(String);
  for (const k of ['releaseDate', 'updated']) if (meta[k]) out[k] = String(meta[k]);
  for (const k of ['rating', 'ratingCount', 'rank']) if (Number(meta[k]) > 0) out[k] = Number(meta[k]);
  if (meta.original) out.original = true;
  return out;
}

const errors = [];
const warn = [];

/* ---------- 1 + 2: discover and validate games ---------- */
const games = [];
for (const dir of fs.readdirSync(GAMES_DIR, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const id = dir.name;
  const jsonPath = path.join(GAMES_DIR, id, 'game.json');
  if (!fs.existsSync(jsonPath)) { warn.push(`games/${id}: no game.json - skipped`); continue; }

  let meta;
  try { meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); }
  catch (e) { errors.push(`games/${id}/game.json is not valid JSON: ${e.message}`); continue; }

  const where = `games/${id}/game.json`;
  if (meta.id && meta.id !== id) errors.push(`${where}: "id" (${meta.id}) must match the folder name (${id})`);
  if (!meta.name && meta.title) meta.name = meta.title;
  for (const f of ['name', 'category', 'description', 'dateAdded']) if (!meta[f]) errors.push(`${where}: missing "${f}"`);
  if (meta.category && !CATEGORIES.includes(meta.category)) warn.push(`${where}: unknown category "${meta.category}" (use one of: ${CATEGORIES.join(', ')})`);
  if (meta.dateAdded && !/^\d{4}-\d{2}-\d{2}$/.test(meta.dateAdded)) errors.push(`${where}: "dateAdded" must look like 2026-11-15`);

  const entry = meta.entry || 'game.html';
  const thumb = String(meta.thumbnail || 'thumbnail.png').replace(new RegExp('^games/' + id + '/'), '');
  if (entry === 'index.html') errors.push(`${where}: "entry" cannot be index.html (that file is generated). Rename your game file to game.html.`);
  if (!fs.existsSync(path.join(GAMES_DIR, id, entry))) errors.push(`games/${id}/${entry} not found`);
  if (!fs.existsSync(path.join(GAMES_DIR, id, thumb))) errors.push(`games/${id}/${thumb} not found`);

  const hasPrev = f => fs.existsSync(path.join(GAMES_DIR, id, f));
  const popularity = Number(meta.popularity) || 0;
  games.push({
    id,
    name: meta.name,
    category: meta.category,
    description: meta.description,
    thumbnail: `games/${id}/${thumb}`,
    url: `games/${id}/index.html`,
    dateAdded: meta.dateAdded,
    featured: !!meta.featured,
    popularity,
    likes: Number(meta.likes) || Math.round(popularity * 0.11),
    preview: hasPrev('preview.webm') ? `games/${id}/preview.webm` : '',
    previewMp4: hasPrev('preview.mp4') ? `games/${id}/preview.mp4` : '',
    controls: meta.controlsText || (typeof meta.controls === 'string' ? meta.controls : '') || 'Mouse / keyboard / touch',
    supportsRestart: meta.supportsRestart !== false,
    ...optionalFields(meta),
    _entry: entry
  });
}

if (errors.length) {
  console.error('\nBuild failed:\n' + errors.map(e => '  x ' + e).join('\n') + '\n');
  process.exit(1);
}
warn.forEach(w => console.warn('  ! ' + w));

games.sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || a.name.localeCompare(b.name));

/* ---------- 3: registry ---------- */
const registry = { games: games.map(({ _entry, ...g }) => g) };
write('games.json', JSON.stringify(registry, null, 2) + '\n');

/* ---------- shared partials ---------- */
const withRoot = (html, root) => html.replace(/\{\{ROOT\}\}/g, root);
const partial = (name, root) => withRoot(read('tools', 'partials', name), root).trimEnd();

/* ---------- 4: game pages ---------- */
const gameTpl = read('tools', 'game-page.template.html');
const ratioNumber = r => { const m = String(r || '16/9').match(/^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/); return m ? +(m[1] / m[2]).toFixed(4) : 1.7778; };
const ico = d => `<svg class="gp-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_DEV = ico('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>');
const ICON_CAL = ico('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>');
const ICON_STAR = ico('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>');
const shortText = (s, n = 155) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');

for (const g of games) {
  const abs = p => (SITE_URL ? `${SITE_URL}/${p}` : `../../${p}`);
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: g.name,
    description: g.description,
    genre: g.category,
    image: abs(g.thumbnail),
    gamePlatform: 'Web browser',
    applicationCategory: 'Game',
    datePublished: g.dateAdded,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  };
  if (SITE_URL) jsonld.url = `${SITE_URL}/${g.url}`;

  const html = fill(gameTpl, {
    HEADER: partial('header.html', '../../'),
    DRAWER: partial('drawer.html', '../../'),
    FOOTER: partial('footer.html', '../../'),
    ID: esc(g.id),
    NAME: esc(g.name),
    CATEGORY: esc(g.category),
    CATEGORY_URL: encodeURIComponent(g.category),
    DESCRIPTION: esc(g.description),
    DESCRIPTION_SHORT: esc(shortText(g.description)),
    CONTROLS: esc(g.controls),
    DATE: esc(new Date(g.dateAdded + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })),
    ENTRY: esc(games.find(x => x.id === g.id)._entry),
    ABS_THUMB: esc(abs(g.thumbnail)),
    RESTART_ATTR: g.supportsRestart ? '' : ' hidden',
    ASPECT: esc(g.aspectRatio || '16/9'),
    ASPECT_NUM: String(ratioNumber(g.aspectRatio)),
    DEVICES: esc(g.devices || 'Desktop, phone and tablet'),
    DEVELOPER_ATTR: g.developer ? '' : ' hidden',
    DEVELOPER: esc(g.developer || ''),
    DEVELOPER_ROW: g.developer ? `<div class="gp-row"><dt>${ICON_DEV}Developer</dt><dd>${esc(g.developer)}</dd></div>` : '',
    RELEASE_ROW: g.releaseDate ? `<div class="gp-row"><dt>${ICON_CAL}Release date</dt><dd>${esc(g.releaseDate)}</dd></div>` : '',
    UPDATED_ROW: g.updated ? `<div class="gp-row"><dt>${ICON_CAL}Latest update</dt><dd>${esc(g.updated)}</dd></div>` : '',
    RATING_ROW: g.rating ? `<div class="gp-row"><dt>${ICON_STAR}Rating</dt><dd>${esc(g.rating)}${g.ratingCount ? ' (' + g.ratingCount.toLocaleString('en-US') + ' votes)' : ''}</dd></div>` : '',
    RANK_ROW: g.rank ? `<div class="gp-row"><dt>${ICON_STAR}Ranking</dt><dd>#${esc(g.rank)}</dd></div>` : '',
    JSONLD: JSON.stringify(jsonld).replace(/</g, '\\u003c')
  });
  write(`games/${g.id}/index.html`, html);
}

/* ---------- 5: home page partials + info pages ---------- */
function injectMarkers(file, root) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return;
  let src = fs.readFileSync(p, 'utf8');
  for (const [tag, part] of [['header', 'header.html'], ['drawer', 'drawer.html'], ['footer', 'footer.html']]) {
    const re = new RegExp(`(<!-- @${tag} -->)[\\s\\S]*?(<!-- @/${tag} -->)`);
    if (re.test(src)) src = src.replace(re, (m, a, b) => `${a}\n${partial(part, root)}\n${b}`);
  }
  fs.writeFileSync(p, src);
}
injectMarkers('index.html', '');
injectMarkers('404.html', '/');

const pageTpl = read('tools', 'page.template.html');
const pages = require('./pages.js');
for (const pg of pages) {
  write(`pages/${pg.file}`, fill(pageTpl, {
    HEADER: partial('header.html', '../'),
    DRAWER: partial('drawer.html', '../'),
    FOOTER: partial('footer.html', '../'),
    TITLE: esc(pg.title),
    DESCRIPTION: esc(pg.description),
    BODY: pg.body.trim()
  }));
}

/* ---------- 6: robots + sitemap ---------- */
let robots = 'User-agent: *\nAllow: /\n';
if (SITE_URL) {
  robots += `\nSitemap: ${SITE_URL}/sitemap.xml\n`;
  const urls = ['', ...pages.map(p => 'pages/' + p.file), ...games.map(g => g.url)];
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `  <url><loc>${SITE_URL}/${u}</loc></url>`).join('\n') + '\n</urlset>\n');
}
write('robots.txt', robots);

console.log(`Moply Games build OK - ${games.length} games registered, ${pages.length} info pages written.`);
