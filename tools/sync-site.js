#!/usr/bin/env node
/**
 * Moply Games - SAFE site sync (run:  node tools/sync-site.js [--site https://your-domain.com])
 * -----------------------------------------------------------------------------------------
 * Replacement for the risky parts of tools/build.js. It NEVER rewrites game files and never rebuilds
 * games.json from scratch (it only adds a "page" field to each entry). It is idempotent: run it as often as you like.
 *
 *   1. Shared header / drawer / footer  -> index.html, 404.html, game-player/play.html   (between <!-- @header --> markers)
 *   2. Social/SEO tags (canonical, Open Graph, Twitter, JSON-LD) -> index.html          (between <!-- @seo --> markers)
 *   3. pages/*.html                      <- tools/pages.js + tools/page.template.html
 *   4. play/<id>.html                    one indexable page per game (unique title, description, canonical, JSON-LD)
 *   5. games.json                        adds  "page": "play/<id>.html"  (links fall back to play.html?id= when missing)
 *   6. games/<id>/index.html             old redirect stubs are pointed at the new page (real game index.html files are untouched)
 *   7. sitemap.xml, robots.txt           for your domain
 *
 * Your domain is stored in site.config.json ({"siteUrl": "..."}). Pass --site once to set it.
 * Needs Node 16+, no dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const P = (...p) => path.join(ROOT, ...p);
const read = (...p) => fs.readFileSync(P(...p), 'utf8');
const write = (rel, text) => { fs.mkdirSync(path.dirname(P(rel)), { recursive: true }); fs.writeFileSync(P(rel), text); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ldJson = o => JSON.stringify(o).replace(/</g, '\\u003c');
const PLACEHOLDER = 'https://YOUR-DOMAIN';

/* ---------- site url ---------- */
const args = process.argv.slice(2);
const argv = n => { const i = args.indexOf('--' + n); return i > -1 && args[i + 1] ? args[i + 1] : ''; };
let cfg = {};
try { cfg = JSON.parse(read('site.config.json')); } catch (e) { /* first run */ }
let SITE = (argv('site') || process.env.SITE_URL || cfg.siteUrl || PLACEHOLDER).replace(/\/+$/, '');
if (!/^https?:\/\/[^\s/]+$/i.test(SITE)) { console.error('Invalid --site value "' + SITE + '". Use e.g. https://moplygames.com (no path).'); process.exit(1); }
if (argv('site')) write('site.config.json', JSON.stringify({ siteUrl: SITE }, null, 2) + '\n');
const isPlaceholder = SITE === PLACEHOLDER;
const abs = rel => SITE + '/' + String(rel).replace(/^\/+/, '');

/* ---------- helpers ---------- */
function partial(name, root) { return read('tools', 'partials', name).replace(/\{\{ROOT\}\}/g, root).trim(); }
function inject(src, tag, content) {
  const re = new RegExp('(<!-- @' + tag + ' -->)[\\s\\S]*?(<!-- @/' + tag + ' -->)');
  if (!re.test(src)) return null;
  return src.replace(re, (m, a, b) => a + '\n' + content + '\n' + b);
}
function shortText(t, n) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).replace(/[,;:.\-\s]+$/, '') + '\u2026';
}
function seoBlock(o) {
  const L = [];
  L.push(`  <link rel="canonical" href="${esc(o.url)}">`);
  L.push(`  <meta property="og:type" content="${o.ogType || 'website'}">`);
  L.push(`  <meta property="og:site_name" content="Moply Games">`);
  L.push(`  <meta property="og:title" content="${esc(o.title)}">`);
  L.push(`  <meta property="og:description" content="${esc(o.desc)}">`);
  L.push(`  <meta property="og:url" content="${esc(o.url)}">`);
  L.push(`  <meta property="og:image" content="${esc(o.image)}">`);
  if (o.imageW) L.push(`  <meta property="og:image:width" content="${o.imageW}">\n  <meta property="og:image:height" content="${o.imageH}">`);
  L.push(`  <meta property="og:image:alt" content="${esc(o.imageAlt || o.title)}">`);
  L.push(`  <meta name="twitter:card" content="summary_large_image">`);
  L.push(`  <meta name="twitter:title" content="${esc(o.title)}">`);
  L.push(`  <meta name="twitter:description" content="${esc(o.desc)}">`);
  L.push(`  <meta name="twitter:image" content="${esc(o.image)}">`);
  for (const j of o.jsonld || []) L.push(`  <script type="application/ld+json">${ldJson(j)}</script>`);
  return L.join('\n');
}
const breadcrumb = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], item: it[1] }))
});

/* ---------- 1 + 2: shell blocks on hand-written pages ---------- */
const OG = { image: abs('assets/images/og-image.png'), imageW: 1200, imageH: 630 };
function syncShell(file, root, seo) {
  if (!fs.existsSync(P(file))) return;
  let src = read(file);
  for (const [tag, part] of [['header', 'header.html'], ['drawer', 'drawer.html'], ['footer', 'footer.html']]) {
    const r = inject(src, tag, partial(part, root)); if (r != null) src = r;
  }
  if (seo) { const r = inject(src, 'seo', seo); if (r != null) src = r; }
  write(file, src);
}
const HOME_TITLE = 'Moply Games - Play Free Online Games | Play More. Explore More.';
const HOME_DESC = 'Moply Games is your world of online games. Play free racing, puzzle, arcade, action, strategy and more browser games instantly - no downloads required.';
const orgId = abs('#organization');
syncShell('index.html', '', seoBlock(Object.assign({
  url: abs(''), title: 'Moply Games - Play Free Online Games', desc: HOME_DESC, imageAlt: 'Moply Games - Play More. Explore More.',
  jsonld: [
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': abs('#website'), name: 'Moply Games', url: abs(''), description: HOME_DESC, inLanguage: 'en',
      publisher: { '@id': orgId },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: abs('index.html?q={search_term_string}') }, 'query-input': 'required name=search_term_string' } },
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': orgId, name: 'Moply Games', url: abs(''), logo: abs('assets/logo.png') }
  ]
}, OG)));
syncShell('404.html', '/', null);
syncShell('game-player/play.html', '../', null);

/* ---------- 3: info pages ---------- */
const pages = require('./pages.js');
const pageTpl = read('tools', 'page.template.html');
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
for (const pg of pages) {
  const url = abs('pages/' + pg.file);
  write('pages/' + pg.file, fill(pageTpl, {
    HEADER: partial('header.html', '../'), DRAWER: partial('drawer.html', '../'), FOOTER: partial('footer.html', '../'),
    TITLE: esc(pg.title), DESCRIPTION: esc(pg.description), BODY: pg.body.trim(),
    SEO: seoBlock(Object.assign({
      url, title: pg.title + ' | Moply Games', desc: pg.description, imageAlt: 'Moply Games',
      jsonld: [breadcrumb([['Home', abs('')], [pg.title, url]])]
    }, OG))
  }));
}

/* ---------- 4 + 5: one page per game ---------- */
const gamesPath = P('games.json');
const gamesData = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));
const list = Array.isArray(gamesData) ? gamesData : gamesData.games;
const ID_OK = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const playTpl = read('game-player', 'play.html');
const MARK = '<!-- generated by tools/sync-site.js - edit game-player/play.html, then re-run it -->';
const ratioNum = r => { const m = String(r || '16/9').match(/^(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)$/); return m ? +(m[1] / m[2]).toFixed(4) : 1.7778; };
const encPath = p => p.split('/').map(encodeURIComponent).join('/');
const written = new Set();
const warnings = [];

for (const g of list) {
  if (!g || !ID_OK.test(g.id || '')) { warnings.push('skipped entry with invalid id: ' + (g && g.id)); continue; }
  const dir = P('games', g.id);
  if (!fs.existsSync(dir)) { warnings.push(`games/${g.id} folder missing - no page written`); continue; }
  let meta = {};
  try { meta = JSON.parse(fs.readFileSync(path.join(dir, 'game.json'), 'utf8')); } catch (e) { /* games.json alone is enough */ }
  const m = Object.assign({}, g, Object.fromEntries(Object.entries(meta).filter(([k, v]) => ['name', 'category', 'description', 'entry', 'aspectRatio', 'developer', 'dateAdded'].includes(k) && v)));
  const name = m.name || m.title || g.id;
  const entry = String(m.entry || 'game.html').replace(/^\.\//, '');
  if (/\.\.|^\/|^[a-z]+:/i.test(entry)) { warnings.push(`games/${g.id}: unsafe entry "${entry}" - no page written`); continue; }
  const thumbRel = String(g.thumbnail || 'thumbnail.png').replace(/^games\/[^/]+\//, '');
  const iconRel = fs.existsSync(path.join(dir, 'icon.png')) ? 'icon.png' : thumbRel;
  const title = `Play ${name} Online Free | Moply Games`;
  const desc = shortText(m.description || `Play ${name} free online on Moply Games.`, 155);
  const url = abs(`play/${g.id}.html`);
  const ar = String(m.aspectRatio || '16/9').replace(':', '/');
  const ld = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name, description: String(m.description || desc),
    url, image: abs(`games/${g.id}/${thumbRel}`), genre: m.category || undefined,
    applicationCategory: 'Game', gamePlatform: 'Web browser', operatingSystem: 'Any', inLanguage: 'en'
  };
  if (m.developer) ld.author = { '@type': 'Organization', name: m.developer };
  const bc = breadcrumb([['Home', abs('')], [m.category || 'Games', abs('index.html?cat=' + encodeURIComponent(m.category || ''))], [name, url]]);
  if (!m.category) bc.itemListElement.splice(1, 1), bc.itemListElement.forEach((x, i) => { x.position = i + 1; });

  let h = playTpl;
  h = h.replace('<html lang="en" data-root="../">', `<html lang="en" data-root="../" data-game-id="${esc(g.id)}" data-static-page>`);
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  h = h.replace('  <meta name="robots" content="noindex,follow">\n', '');
  h = inject(h, 'seo', seoBlock({ url, title, desc, ogType: 'website', image: abs(`games/${g.id}/${thumbRel}`), imageAlt: name + ' game', jsonld: [ld, bc] }));
  h = h.replace('href="player.css"', 'href="../game-player/player.css"');
  for (const f of ['player-config.js', 'recommendations.js', 'player.js']) h = h.replace(`<script src="${f}">`, `<script src="../game-player/${f}">`);
  h = h.replace('style="--gp-ar: 1.7778" data-aspect="16/9"', `style="--gp-ar: ${ratioNum(ar)}" data-aspect="${esc(ar)}"`);
  h = h.replace('<iframe id="gameFrame" title="Game"', `<iframe id="gameFrame" title="${esc(name)} game" src="../games/${encodeURIComponent(g.id)}/${esc(encPath(entry))}"`);
  h = h.replace('<h1 id="gpTitle">Loading…</h1>', `<h1 id="gpTitle">${esc(name)}</h1>`);
  h = h.replace('<h2 class="gp-info-title" id="gpInfoTitle"></h2>', `<h2 class="gp-info-title" id="gpInfoTitle">${esc(name)}</h2>`);
  h = h.replace('<p class="gp-desc" id="gpDesc"></p>', `<p class="gp-desc" id="gpDesc">${esc(m.description || '')}</p>`);
  h = h.replace('<img class="gp-bar-icon" id="gpBarIcon" alt=""', `<img class="gp-bar-icon" id="gpBarIcon" src="../games/${encodeURIComponent(g.id)}/${esc(iconRel)}" alt=""`);
  h = h.replace('<img class="gp-info-icon" id="gpInfoIcon" alt=""', `<img class="gp-info-icon" id="gpInfoIcon" src="../games/${encodeURIComponent(g.id)}/${esc(iconRel)}" alt="${esc(name)} icon"`);
  h = h.replace('<!doctype html>', '<!doctype html>\n' + MARK);
  write(`play/${g.id}.html`, h);
  written.add(g.id + '.html');
  g.page = `play/${g.id}.html`;
}
// remove generated pages of games that no longer exist (only files carrying our marker)
if (fs.existsSync(P('play'))) for (const f of fs.readdirSync(P('play'))) {
  if (!written.has(f) && f.endsWith('.html') && read('play', f).includes('generated by tools/sync-site.js')) { fs.unlinkSync(P('play', f)); console.log('removed stale play/' + f); }
}
fs.writeFileSync(gamesPath, JSON.stringify(gamesData, null, 2) + '\n');

/* ---------- 6: old redirect stubs ---------- */
for (const g of list) {
  if (!g || !ID_OK.test(g.id || '') || !g.page) continue;
  const f = P('games', g.id, 'index.html');
  if (!fs.existsSync(f)) continue;
  const t = fs.readFileSync(f, 'utf8');
  if (!/Redirecting\.\.\./.test(t) || t.length > 2000) continue;           // a real game page - never touched
  const nt = t.split('../../game-player/play.html?id=' + g.id).join('../../play/' + g.id + '.html');
  if (nt !== t) fs.writeFileSync(f, nt);
}

/* ---------- 7: sitemap + robots ---------- */
const urls = [[abs(''), null], ...pages.map(p => [abs('pages/' + p.file), null]), ...list.filter(g => g.page).map(g => [abs(g.page), g.dateAdded || null])];
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([u, d]) => `  <url><loc>${esc(u)}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>\n');
write('robots.txt', `User-agent: *\nAllow: /\n\n# robots.txt and sitemap.xml are SEO hints, NOT security protection.\nSitemap: ${SITE}/sitemap.xml\n`);

/* ---------- no-JS / crawler friendly catalogue on the home page ---------- */
{
  const byCat = {};
  for (const g of list) if (g.page) (byCat[g.category || 'Games'] = byCat[g.category || 'Games'] || []).push(g);
  const html = '<noscript><section class="section" aria-labelledby="nojs-h"><h2 id="nojs-h">All Moply Games</h2><p class="muted">JavaScript is needed to play, but you can browse the full list here.</p>' +
    Object.keys(byCat).sort().map(c => `<h3>${esc(c)}</h3><ul>` + byCat[c].map(g => `<li><a href="${esc(g.page)}">${esc(g.name)}</a></li>`).join('') + '</ul>').join('') + '</section></noscript>';
  let src = read('index.html'); const r = inject(src, 'gamelinks', '      ' + html); if (r != null) write('index.html', r);
}

console.log(`sync-site OK - ${written.size} game pages, ${pages.length} info pages, ${urls.length} sitemap URLs, site=${SITE}`);
warnings.forEach(w => console.warn('WARNING: ' + w));
if (isPlaceholder) console.warn('\nWARNING: no domain set yet - canonical / Open Graph / sitemap URLs use ' + PLACEHOLDER + '.\n         Before deploying run:  node tools/sync-site.js --site https://your-real-domain.com');
