#!/usr/bin/env node
/**
 * Local test server that applies the rules from ./_headers (like Cloudflare Pages does).
 *   node tools/serve-with-headers.js [port] [folder]      default: 8140 and the project root
 * Use it to check that the CSP does not break any game (browser console shows CSP violations).
 * Merge behaviour copied from Cloudflare: every matching rule adds its headers (same name = joined with ", ").
 */
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.argv[2] || 8140;
const ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', txt: 'text/plain', xml: 'application/xml', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' };
const rules = []; let cur = null;
try {
  fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').split(/\r?\n/).forEach(l => {
    if (!l.trim() || l.trim()[0] === '#') return;
    if (!/^\s/.test(l)) { cur = { pat: l.trim(), h: [] }; rules.push(cur); }
    else if (cur) { const i = l.indexOf(':'); cur.h.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); }
  });
} catch (e) { console.warn('no _headers file found'); }
const match = (pat, p) => new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(p);
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { f = path.join(f, 'index.html'); if (!p.endsWith('/')) p += '/'; }
  const h = {};
  rules.forEach(r => { if (match(r.pat, p) || (p.endsWith('/index.html') && match(r.pat, p.replace(/index\.html$/, '')))) r.h.forEach(([k, v]) => { h[k] = h[k] ? h[k] + ', ' + v : v; }); });
  if (!fs.existsSync(f)) { res.writeHead(404, Object.assign({ 'Content-Type': 'text/plain' }, h)); return res.end('404'); }
  h['Content-Type'] = MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream';
  if (/\.(html|js|css|json|svg|xml|txt)$/i.test(f) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    h['Content-Encoding'] = 'gzip'; res.writeHead(200, h); return fs.createReadStream(f).pipe(require('zlib').createGzip()).pipe(res);
  }
  res.writeHead(200, h); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('serving ' + ROOT + ' with _headers on http://localhost:' + PORT));
