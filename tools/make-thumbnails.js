#!/usr/bin/env node
/**
 * Moply Games - colourful game thumbnails (960x540 PNG), drawn as SVG and rendered with Chromium.
 *   usage: node tools/make-thumbnails.js            -> writes games/<id>/thumbnail.png for every game
 *          node tools/make-thumbnails.js snake ludo -> only those games
 * Needs Playwright (same as tools/make-art.js). Font used for the lettering: "Archivo Black".
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const W = 960, H = 540, OL = '#2a1160';           // canvas + cartoon outline colour

/* ---------------- helpers ---------------- */
let SQ = false;                                      // true while drawing the square icon (icon.png)
let uid = 0; const id = p => p + (++uid);
const lg = (c, x2 = 0, y2 = 1) => { const i = id('g'); return [i, `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((s, k) => `<stop offset="${k / (c.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>`]; };
const rg = (c) => { const i = id('r'); return [i, `<radialGradient id="${i}">${c.map((s, k) => `<stop offset="${k / (c.length - 1)}" stop-color="${s}"/>`).join('')}</radialGradient>`]; };
const bg = (c, x2 = 0, y2 = 1) => { const [i, d] = lg(c, x2, y2); return `<defs>${d}</defs><rect width="${W}" height="${H}" fill="url(#${i})"/>`; };
const glow = `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`;
const blur = n => { const i = id('b'); return [i, `<filter id="${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n}"/></filter>`]; };

function title(lines, o = {}) {
  const TY = 40;   // titles sit a bit lower so the corner badges (New game / Featured) never cover the lettering
  const { y: y0 = 128, size: size0 = 100, g = ['#fff58a', '#ffa51f'], st = '#3a1380', x = 480, rot = 0, sw = (SQ ? Math.min(size0, 470 / (Math.max.apply(null, lines.map(l => l.length)) * 0.74)) : size0) * 0.2, anchor = 'middle' } = o;
  let size = size0;
  if (SQ) { const mx = Math.max.apply(null, lines.map(l => l.length)); size = Math.min(size0, 470 / (mx * 0.74)); }   // square icon: lettering must fit the 540px crop
  const y = y0 + TY;
  const [gi, gd] = lg(g);
  let s = `<defs>${gd}</defs><g transform="rotate(${rot} ${x} ${y})">`;
  lines.forEach((t, i) => {
    const yy = y + i * size * 0.9;
    const a = `x="${x}" y="${yy}" text-anchor="${anchor}" font-family="Archivo Black" font-size="${size}" stroke-linejoin="round"`;
    s += `<text ${a} fill="#000" stroke="#000" stroke-width="${sw}" opacity=".35" transform="translate(0,${size * .09})">${t}</text>`;
    s += `<text ${a} fill="url(#${gi})" stroke="${st}" stroke-width="${sw}" paint-order="stroke">${t}</text>`;
    s += `<text ${a} fill="#fff" opacity=".22" clip-path="inset(0 0 55% 0)" transform="translate(0,-2)">${t}</text>`;
  });
  return s + '</g>';
}
const spark = (x, y, r, f = '#fff', op = 1) => `<path d="M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z" fill="${f}" opacity="${op}"/>`;
const star5 = (x, y, r, f = '#ffd23f') => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr} `; } return `<polygon points="${p}" fill="${f}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`; };
const cloud = (x, y, s = 1, f = '#fff', op = .95) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}" opacity="${op}"><ellipse cx="0" cy="0" rx="70" ry="30"/><ellipse cx="-40" cy="-4" rx="40" ry="28"/><ellipse cx="22" cy="-22" rx="40" ry="34"/><ellipse cx="60" cy="0" rx="40" ry="24"/></g>`;
const coin = (x, y, r = 22) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffc72c" stroke="${OL}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="none" stroke="#ff9d00" stroke-width="3"/><path d="M${x - r * .35} ${y - r * .45}q${r * .3} -${r * .2} ${r * .6} 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>`;
const eyes = (x, y, gap = 26, r = 12) => `<circle cx="${x - gap / 2}" cy="${y}" r="${r}" fill="#fff" stroke="${OL}" stroke-width="3"/><circle cx="${x + gap / 2}" cy="${y}" r="${r}" fill="#fff" stroke="${OL}" stroke-width="3"/><circle cx="${x - gap / 2 + 2}" cy="${y + 1}" r="${r * .5}" fill="${OL}"/><circle cx="${x + gap / 2 + 2}" cy="${y + 1}" r="${r * .5}" fill="${OL}"/>`;
const gloss = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity=".32"/>`;
const stars = (n, seed = 7, ymax = H) => { let s = '', k = seed; const rnd = () => (k = (k * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) s += `<circle cx="${rnd() * W | 0}" cy="${rnd() * ymax | 0}" r="${(rnd() * 2.4 + .6).toFixed(1)}" fill="#fff" opacity="${(rnd() * .7 + .3).toFixed(2)}"/>`; return s; };

/* ---------------- scenes ---------------- */
const S = {};

S['ninja-dash'] = () => {
  const [mg, md] = rg(['#fff6c8', '#ffe08a', 'rgba(255,224,138,0)']);
  let s = bg(['#1a0b3d', '#5b1fa8', '#ff6fae']) + `<defs>${md}</defs>` + stars(60, 3, 260);
  s += `<circle cx="720" cy="210" r="190" fill="url(#${mg})" opacity=".55"/><circle cx="720" cy="210" r="96" fill="#fff3b8"/><circle cx="745" cy="190" r="86" fill="#fffbe0" opacity=".6"/>`;
  s += `<g fill="#1b0c40"><rect x="0" y="360" width="110" height="180"/><rect x="100" y="300" width="80" height="240"/><rect x="170" y="380" width="120" height="160"/><rect x="560" y="330" width="90" height="210"/><rect x="640" y="390" width="130" height="150"/><rect x="760" y="310" width="100" height="230"/><rect x="850" y="370" width="110" height="170"/></g>`;
  s += `<g fill="#ffd54a" opacity=".85">${[[120, 320], [140, 350], [200, 410], [580, 350], [600, 390], [780, 340], [800, 380], [870, 400]].map(([a, b]) => `<rect x="${a}" y="${b}" width="12" height="16"/>`).join('')}</g>`;
  s += `<path d="M0 450h960v90H0z" fill="#0e0524"/><rect y="448" width="960" height="12" fill="#a855f7"/>`;
  s += `<g fill="#ff3b5c" stroke="${OL}" stroke-width="4" stroke-linejoin="round"><polygon points="640,448 668,392 696,448"/><polygon points="690,448 718,392 746,448"/></g>`;
  s += `<g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M120 250h130M60 290h150M140 330h110"/></g>`;
  s += `<g transform="translate(450 330) rotate(-14)"><path d="M-30 -20 C-110 -50 -150 -10 -190 -40 C-150 0 -120 20 -50 10Z" fill="#ff3b5c" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
   <g stroke="#0d0626" stroke-width="22" stroke-linecap="round" fill="none"><path d="M-12 40 L-62 66 L-96 40"/><path d="M12 40 L66 24 L96 62"/><path d="M-26 -22 L-74 -50"/><path d="M26 -24 L78 -40 L108 -76"/></g>
   <ellipse cx="0" cy="12" rx="38" ry="48" fill="#0d0626" stroke="${OL}" stroke-width="3"/><circle cx="0" cy="-48" r="34" fill="#0d0626"/><rect x="-30" y="-62" width="60" height="26" rx="12" fill="#f9d7b0"/><rect x="-36" y="-70" width="72" height="12" rx="6" fill="#ff3b5c"/><circle cx="-12" cy="-49" r="5" fill="#111"/><circle cx="12" cy="-49" r="5" fill="#111"/><rect x="-6" y="14" width="12" height="40" fill="#ff3b5c"/></g>`;
  s += `<g fill="#cfd6e6" stroke="${OL}" stroke-width="3">${[[610, 250, 22], [300, 200, 16]].map(([a, b, r]) => `<path transform="rotate(20 ${a} ${b})" d="M${a} ${b - r}L${a + r * .3} ${b - r * .3}L${a + r} ${b}L${a + r * .3} ${b + r * .3}L${a} ${b + r}L${a - r * .3} ${b + r * .3}L${a - r} ${b}L${a - r * .3} ${b - r * .3}Z"/>`).join('')}</g>`;
  return s + title(['NINJA DASH'], { y: 150, size: 112, g: ['#ffffff', '#ff9ac7'], st: '#2a0a5e' });
};

S['maze-runner'] = () => {
  let s = bg(['#0f766e', '#14b8a6', '#6ee7b7'], .6, 1);
  const wall = (x, y, w, h) => `<rect x="${x}" y="${y + 14}" width="${w}" height="${h}" rx="8" fill="#0b4f6c"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#38bdf8" stroke="#0b4f6c" stroke-width="4"/><rect x="${x + 4}" y="${y + 3}" width="${w - 8}" height="${Math.min(10, h / 3)}" rx="5" fill="#fff" opacity=".35"/>`;
  s += `<rect x="150" y="200" width="660" height="310" rx="20" fill="#d1fae5" opacity=".25"/>`;
  [[150, 200, 660, 24], [150, 486, 660, 24], [150, 200, 24, 310], [786, 200, 24, 310], [250, 270, 24, 150], [250, 270, 190, 24], [340, 350, 24, 136], [440, 270, 24, 90], [440, 340, 220, 24], [540, 400, 24, 86], [640, 270, 24, 90], [640, 270, 100, 24], [700, 400, 90, 24]].forEach(a => s += wall(...a));
  s += `<g>${[[205, 250], [300, 450], [400, 300], [600, 380], [730, 330]].map(([a, b]) => `<path d="M${a} ${b - 18}l16 18l-16 18l-16 -18z" fill="#ffd23f" stroke="${OL}" stroke-width="3"/>`).join('')}</g>`;
  s += `<circle cx="490" cy="438" r="32" fill="#7c3aed" stroke="${OL}" stroke-width="5"/>${eyes(490, 432, 22, 9)}<path d="M478 452q12 10 24 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="478" cy="418" rx="12" ry="6" fill="#fff" opacity=".5"/>`;
  s += `<path d="M720 440l30 -24l30 24" fill="none"/><g transform="translate(760 440)"><circle r="26" fill="#ff4d6d" stroke="${OL}" stroke-width="4"/><path d="M-9 -4l9 -10l9 10M0 -14v28" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" transform="scale(.9) rotate(180)"/></g>`;
  return s + title(['MAZE', 'RUNNER'], { y: 105, size: 88, g: ['#ffffff', '#c7f9ff'], st: '#0b4f6c', x: 480 }).replace('MAZE', 'MAZE');
};

S['bike-racing'] = () => {
  let s = bg(['#3a0ca3', '#c1328f', '#ff9a56', '#ffd36e'], 0, 1);
  s += `<circle cx="520" cy="330" r="130" fill="#fff6b0" opacity=".9"/><circle cx="520" cy="330" r="96" fill="#ffe27a"/>`;
  s += `<polygon points="0,420 150,270 260,360 380,240 520,400 640,300 780,390 960,260 960,540 0,540" fill="#2b1a5e"/><polygon points="0,450 180,350 330,430 480,330 640,440 820,350 960,430 960,540 0,540" fill="#1b0f3f"/>`;
  s += `<rect y="440" width="960" height="100" fill="#8a3b12"/><rect y="440" width="960" height="14" fill="#ffb347"/>`;
  s += `<polygon points="560,440 760,440 760,360" fill="#b5541d" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><polygon points="560,440 760,440 760,420" fill="#7a3510"/>`;
  s += `<g fill="#fff" opacity=".55"><circle cx="150" cy="450" r="22"/><circle cx="190" cy="440" r="30"/><circle cx="120" cy="420" r="16"/></g>`;
  s += `<g transform="translate(640 330) rotate(-24)"><circle cx="-64" cy="40" r="42" fill="#1c1c1c" stroke="#555" stroke-width="6"/><circle cx="-64" cy="40" r="20" fill="#bbb"/><circle cx="64" cy="40" r="42" fill="#1c1c1c" stroke="#555" stroke-width="6"/><circle cx="64" cy="40" r="20" fill="#bbb"/>
   <path d="M-64 40 L-22 -20 L40 -20 L64 40 M40 -20 L56 -58 L90 -66 M-22 -20 L-34 -54" stroke="${OL}" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-64 40 L-22 -20 L40 -20 L64 40 M40 -20 L56 -58 L90 -66" stroke="#ff3b5c" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   <g stroke="${OL}" stroke-width="5" stroke-linejoin="round"><path d="M-30 -60 Q-6 -110 36 -70 L48 -26 L-18 -20Z" fill="#2563eb"/><path d="M30 -64 L82 -62 L92 -42 L40 -40Z" fill="#2563eb"/><circle cx="14" cy="-98" r="30" fill="#ef4444"/><path d="M14 -128 a30 30 0 0 1 30 30 h-30z" fill="#fff" opacity=".35"/><rect x="18" y="-104" width="26" height="14" rx="6" fill="#111"/></g></g>`;
  s += star5(180, 200, 20) + star5(840, 190, 14) + spark(300, 190, 14) + spark(870, 300, 10);
  return s + title(['BIKE RACING'], { y: 140, size: 104, g: ['#ffffff', '#ffd86b'], st: '#380b6b' });
};

S['car-racing'] = () => {
  let s = bg(['#2b1055', '#c0306f', '#ff8a4c', '#ffd27a']);
  s += `<circle cx="480" cy="268" r="120" fill="#fff0a0" opacity=".85"/><polygon points="0,290 120,250 260,285 400,235 560,285 700,240 860,285 960,255 960,300 0,300" fill="#3b1a63"/>`;
  s += `<rect y="290" width="960" height="250" fill="#2a2a3a"/><polygon points="470,290 490,290 960,540 0,540" fill="#33334a"/>`;
  s += `<polygon points="470,290 462,290 0,520 0,540 40,540" fill="#fff"/><polygon points="490,290 498,290 960,520 960,540 920,540" fill="#fff"/>`;
  for (let i = 0; i < 6; i++) { const t = i / 6, y = 300 + t * t * 240, h = 8 + t * 40, w = 4 + t * 20; s += `<polygon points="${480 - w / 2},${y} ${480 + w / 2},${y} ${480 + w * 1.1},${y + h} ${480 - w * 1.1},${y + h}" fill="#ffd23f"/>`; }
  s += `<g stroke="#fff" stroke-width="6" opacity=".35" stroke-linecap="round"><path d="M150 380L90 470M230 360L190 440M810 380L870 470M730 360L770 440"/></g>`;
  const car = (cx, cy, k, c1, c2) => `<g transform="translate(${cx} ${cy}) scale(${k})"><ellipse cx="0" cy="62" rx="120" ry="14" fill="#000" opacity=".35"/><rect x="-104" y="14" width="40" height="52" rx="10" fill="#111" stroke="${OL}" stroke-width="4"/><rect x="64" y="14" width="40" height="52" rx="10" fill="#111" stroke="${OL}" stroke-width="4"/><path d="M-110 20 Q-110 -26 -70 -34 L70 -34 Q110 -26 110 20 L110 56 Q110 66 100 66 L-100 66 Q-110 66 -110 56Z" fill="${c1}" stroke="${OL}" stroke-width="5"/><path d="M-70 -34 L-52 -78 Q-48 -84 -40 -84 L40 -84 Q48 -84 52 -78 L70 -34Z" fill="${c2}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-46 -42 L-34 -72 L34 -72 L46 -42Z" fill="#9fe0ff" stroke="${OL}" stroke-width="3"/><rect x="-124" y="-34" width="248" height="14" rx="6" fill="${c2}" stroke="${OL}" stroke-width="4"/><rect x="-96" y="2" width="48" height="22" rx="8" fill="#ff2d4d" stroke="${OL}" stroke-width="3"/><rect x="48" y="2" width="48" height="22" rx="8" fill="#ff2d4d" stroke="${OL}" stroke-width="3"/><rect x="-28" y="34" width="56" height="20" rx="4" fill="#fff" stroke="${OL}" stroke-width="3"/><path d="M-100 -4 Q0 -22 100 -4" stroke="#fff" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round"/></g>`;
  s += car(600, 380, .45, '#3b82f6', '#1d4ed8') + car(480, 470, .85, '#ef233c', '#b5122a');
  return s + title(['CAR RACING'], { y: 130, size: 106, g: ['#ffffff', '#ffd13b'], st: '#3a0a5c' });
};

S['connect-four'] = () => {
  let s = bg(['#1e3a8a', '#3b82f6', '#7dd3fc'], .3, 1);
  s += `<g opacity=".18" fill="#fff"><polygon points="480,540 300,0 380,0"/><polygon points="480,540 560,0 660,0"/></g>`;
  const bx = 220, by = 214, cs = 74, cols = 7, rows = 4;
  s += `<rect x="${bx - 14}" y="${by - 12}" width="${cols * cs + 28}" height="${rows * cs + 36}" rx="26" fill="#0b2a7a" transform="translate(0 12)"/><rect x="${bx - 14}" y="${by - 12}" width="${cols * cs + 28}" height="${rows * cs + 36}" rx="26" fill="#1d4ed8" stroke="${OL}" stroke-width="5"/><rect x="${bx - 6}" y="${by - 6}" width="${cols * cs + 12}" height="10" rx="5" fill="#fff" opacity=".28"/>`;
  const pat = ['..R.Y..', '..Y.R..', '.RYYR..', 'YRRYYR.'];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = bx + cs / 2 + c * cs, cy = by + cs / 2 + r * cs + 6, ch = pat[r][c];
    if (ch === '.') s += `<circle cx="${cx}" cy="${cy}" r="29" fill="#0a1d5c" stroke="#0b2a7a" stroke-width="4"/>`;
    else { const f = ch === 'R' ? ['#ff6b6b', '#d90429'] : ['#ffe66d', '#f59e0b']; const [gi, gd] = rg([f[0], f[1]]); s += `<defs>${gd}</defs><circle cx="${cx}" cy="${cy}" r="29" fill="url(#${gi})" stroke="${OL}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="18" fill="none" stroke="#fff" stroke-width="3" opacity=".4"/><ellipse cx="${cx - 9}" cy="${cy - 11}" rx="9" ry="5" fill="#fff" opacity=".55"/>`; }
  }
  s += `<g><circle cx="${bx + cs * 2.5}" cy="${by - 42}" r="29" fill="#ff6b6b" stroke="${OL}" stroke-width="4"/><ellipse cx="${bx + cs * 2.5 - 9}" cy="${by - 53}" rx="9" ry="5" fill="#fff" opacity=".55"/></g><path d="M${bx + cs * 2.5} ${by - 8}v22" stroke="#fff" stroke-width="5" opacity=".0"/>`;
  s += `<g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"><path d="M${bx + cs * 2.5 - 14} ${by - 100}v30M${bx + cs * 2.5 + 14} ${by - 96}v22"/></g>`;
  return s + title(['CONNECT 4'], { y: 140, size: 108, g: ['#ffffff', '#ffe66d'], st: '#10236e', x: 480 });
};

S['space-shooter'] = () => {
  const [pg, pd] = rg(['#ffd479', '#ff8a3d', '#b43a14']);
  let s = bg(['#0a0220', '#21094f', '#4b1a86']) + `<defs>${pd}</defs>` + stars(110, 11);
  s += `<circle cx="150" cy="420" r="150" fill="url(#${pg})"/><ellipse cx="150" cy="420" rx="230" ry="38" fill="none" stroke="#ffd479" stroke-width="10" opacity=".75" transform="rotate(-18 150 420)"/>`;
  s += `<circle cx="830" cy="220" r="56" fill="#6ee7ff" opacity=".9"/><circle cx="815" cy="205" r="40" fill="#b8f3ff" opacity=".6"/>`;
  s += `<g stroke="#5dff8a" stroke-width="8" stroke-linecap="round"><path d="M455 330V230M505 330V250"/></g><g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M455 320V240M505 320V258"/></g>`;
  const ufo = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="10" rx="62" ry="20" fill="${c}" stroke="${OL}" stroke-width="5"/><path d="M-32 6 a32 30 0 0 1 64 0z" fill="#9ff3ff" stroke="${OL}" stroke-width="5"/><circle cx="-34" cy="14" r="5" fill="#fff"/><circle cx="0" cy="18" r="5" fill="#fff"/><circle cx="34" cy="14" r="5" fill="#fff"/></g>`;
  s += ufo(330, 250, 1, '#ff4d6d') + ufo(640, 230, .9, '#ffb703') + ufo(760, 340, .7, '#8338ec');
  s += `<g transform="translate(480 395)"><path d="M-20 70 Q0 130 20 70Z" fill="#ffb703" stroke="${OL}" stroke-width="3"/><path d="M-9 70 Q0 108 9 70Z" fill="#fff6a8"/><path d="M-84 56 L-30 -10 L-30 52Z" fill="#7c3aed" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M84 56 L30 -10 L30 52Z" fill="#7c3aed" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -92 Q40 -30 34 50 L-34 50 Q-40 -30 0 -92Z" fill="#f3f4f6" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="0" cy="-24" rx="14" ry="22" fill="#38bdf8" stroke="${OL}" stroke-width="4"/><rect x="-6" y="14" width="12" height="26" rx="4" fill="#ff4d6d"/></g>`;
  s += `<g><circle cx="215" cy="140" r="26" fill="#ffb703" opacity=".9"/><circle cx="215" cy="140" r="14" fill="#fff6a8"/>${spark(215, 140, 40, '#fff', .8)}</g>`;
  return s + title(['SPACE', 'SHOOTER'], { y: 108, size: 84, g: ['#ffffff', '#7ee8ff'], st: '#240a5e', x: 700 }).replace(/x="700"/g, SQ ? 'x="500"' : 'x="640"');
};

S['puzzle'] = () => {
  let s = bg(['#ff6a95', '#ff9a56', '#ffd06b'], .5, 1);
  s += `<g opacity=".25" fill="#fff">${[[90, 90, 60], [880, 140, 80], [820, 470, 50], [120, 470, 70]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  const col = { 2: ['#a5f3fc', '#22d3ee'], 4: ['#c4b5fd', '#8b5cf6'], 8: ['#ffd166', '#f59e0b'], 16: ['#ff9aa2', '#f43f5e'], 32: ['#fda4af', '#e11d48'], 64: ['#86efac', '#16a34a'], 128: ['#f9a8d4', '#db2777'], 256: ['#93c5fd', '#2563eb'], 512: ['#fcd34d', '#d97706'], 1024: ['#6ee7b7', '#059669'], 2048: ['#fde047', '#eab308'] };
  const grid = [[2, 4, 8, 16], [4, 32, 64, 128], [8, 16, 256, 512], [2, 1024, 4, 2048]];
  s += `<g transform="translate(480 352) rotate(-6)"><rect x="-248" y="-170" width="496" height="372" rx="28" fill="#5b2a86" transform="translate(0 10)"/><rect x="-248" y="-170" width="496" height="372" rx="28" fill="#7c3aed" stroke="${OL}" stroke-width="6"/>`;
  grid.forEach((row, j) => row.forEach((v, i) => { const x = -226 + i * 116, y = -150 + j * 88, [a, b] = col[v]; const [gi, gd] = lg([a, b]); s += `<defs>${gd}</defs><rect x="${x}" y="${y}" width="106" height="78" rx="14" fill="url(#${gi})" stroke="${OL}" stroke-width="4"/>${gloss(x + 6, y + 5, 94, 20, 10)}<text x="${x + 53}" y="${y + 54}" text-anchor="middle" font-family="Archivo Black" font-size="${v > 999 ? 32 : v > 99 ? 38 : 44}" fill="#fff" stroke="${OL}" stroke-width="5" paint-order="stroke">${v}</text>`; }));
  s += `</g>`;
  return s + title(['2048'], { y: 140, size: 150, g: ['#ffffff', '#ffe9a8'], st: '#6a1b9a', x: 480 }) + title(['PUZZLE'], { y: 156, size: 56, g: ['#fff', '#fff'], st: '#6a1b9a', x: SQ ? 600 : 770, rot: -5 });
};

S['farm-clicker'] = () => {
  let s = bg(['#5cc8ff', '#a8e6ff', '#e8fbff']);
  s += `<circle cx="830" cy="120" r="70" fill="#fff3a0"/><circle cx="830" cy="120" r="48" fill="#ffd93d"/>` + cloud(170, 190, 1) + cloud(560, 160, .8) + cloud(800, 250, .7);
  s += `<ellipse cx="260" cy="520" rx="520" ry="190" fill="#59c93b" stroke="#2c8f1f" stroke-width="4"/><ellipse cx="760" cy="540" rx="520" ry="170" fill="#3fb02e"/>`;
  s += `<g transform="translate(560 300)"><rect x="-90" y="-20" width="180" height="150" fill="#e63946" stroke="${OL}" stroke-width="5"/><polygon points="-106,-18 0,-110 106,-18" fill="#b5121f" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><rect x="-34" y="30" width="68" height="100" fill="#fff" stroke="${OL}" stroke-width="4"/><path d="M-34 30L34 130M34 30L-34 130" stroke="#e63946" stroke-width="6"/><circle cx="0" cy="-48" r="16" fill="#fff" stroke="${OL}" stroke-width="4"/></g>`;
  s += `<g transform="translate(700 340)"><rect x="-30" y="-60" width="60" height="150" rx="8" fill="#e5e7eb" stroke="${OL}" stroke-width="5"/><path d="M-34 -58 a34 34 0 0 1 68 0z" fill="#9ca3af" stroke="${OL}" stroke-width="5"/></g>`;
  s += `<g stroke="${OL}" stroke-width="4" fill="#f4d58d">${[160, 220, 280, 340, 400].map(x => `<rect x="${x}" y="${420 - (x % 60 ? 0 : 6)}" width="14" height="72" rx="4"/>`).join('')}<rect x="150" y="440" width="280" height="10" rx="4"/><rect x="150" y="468" width="280" height="10" rx="4"/></g>`;
  s += `<g>${[[110, 500], [220, 520], [330, 510], [440, 525]].map(([a, b]) => `<path d="M${a} ${b}v-34" stroke="#2c8f1f" stroke-width="6"/><circle cx="${a}" cy="${b - 40}" r="18" fill="#ffc72c" stroke="${OL}" stroke-width="4"/><circle cx="${a}" cy="${b - 40}" r="8" fill="#8a4b12"/>`).join('')}</g>`;
  s += `<g transform="translate(820 430)"><ellipse rx="48" ry="40" fill="#fff" stroke="${OL}" stroke-width="5"/><circle cx="-26" cy="-34" r="22" fill="#fff" stroke="${OL}" stroke-width="5"/><path d="M-30 -58q6 -14 14 0q8 -14 14 0" fill="#e63946" stroke="${OL}" stroke-width="3"/><polygon points="-48,-34 -70,-28 -48,-22" fill="#ffb703" stroke="${OL}" stroke-width="3"/><circle cx="-28" cy="-36" r="4" fill="#111"/><path d="M30 20q30 -10 28 -34q-18 8 -30 14z" fill="#f3f4f6" stroke="${OL}" stroke-width="4"/></g>`;
  s += coin(900, 330, 24) + coin(870, 260, 18) + coin(130, 300, 20);
  return s + title(['FARM TYCOON'], { y: 128, size: 100, g: ['#fff7a8', '#ffb524'], st: '#7a2a0e' });
};

S['memory-match'] = () => {
  let s = bg(['#7c3aed', '#c026d3', '#fb7185'], .8, 1) + `<g opacity=".18" fill="#fff">${[[70, 90, 50], [900, 120, 70], [900, 470, 60], [60, 470, 60]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  const sym = {
    star: (x, y, c) => star5(x, y, 38, c), heart: (x, y, c) => `<path transform="translate(${x} ${y + 4})" d="M0 36C-58 -4 -34 -44 0 -18C34 -44 58 -4 0 36Z" fill="${c}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`,
    moon: (x, y, c) => `<path d="M${x + 10} ${y - 40}a40 40 0 1 0 22 62a32 32 0 0 1 -22 -62z" fill="${c}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`, bolt: (x, y, c) => `<polygon points="${x + 8},${y - 42} ${x - 26},${y + 6} ${x - 2},${y + 6} ${x - 10},${y + 42} ${x + 28},${y - 8} ${x + 4},${y - 8}" fill="${c}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`,
    circle: (x, y, c) => `<circle cx="${x}" cy="${y}" r="32" fill="${c}" stroke="${OL}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="14" fill="#fff" opacity=".7"/>`
  };
  const cards = [['star', '#ffd23f', 0], ['?', 0, 1], ['heart', '#ff4d6d', 0], ['?', 0, -1], ['moon', '#38bdf8', 0], ['star', '#ffd23f', 0], ['bolt', '#a3e635', 0], ['heart', '#ff4d6d', 0], ['?', 0, 1], ['circle', '#fb923c', 0], ['?', 0, -1], ['moon', '#38bdf8', 0]];
  cards.forEach((c, i) => {
    const col = i % 4, row = (i / 4) | 0, x = 168 + col * 162, y = 196 + row * 108, rot = [-4, 3, -2, 5, 2, -5, 4, -3, 3, -4, 5, -2][i];
    s += `<g transform="translate(${x + 70} ${y + 50}) rotate(${rot})"><rect x="-70" y="-48" width="140" height="104" rx="16" fill="#000" opacity=".25" transform="translate(0 7)"/>`;
    if (c[0] === '?') s += `<rect x="-70" y="-50" width="140" height="104" rx="16" fill="#5b21b6" stroke="${OL}" stroke-width="5"/><rect x="-58" y="-38" width="116" height="80" rx="10" fill="none" stroke="#a78bfa" stroke-width="3" stroke-dasharray="7 6"/><text y="20" text-anchor="middle" font-family="Archivo Black" font-size="56" fill="#c4b5fd" stroke="${OL}" stroke-width="5" paint-order="stroke">?</text>`;
    else s += `<rect x="-70" y="-50" width="140" height="104" rx="16" fill="#fff" stroke="${OL}" stroke-width="5"/>${gloss(-62, -44, 124, 18, 9)}${sym[c[0]](0, 2, c[1])}`;
    s += `</g>`;
  });
  return s + title(['MEMORY MATCH'], { y: 150, size: 92, g: ['#ffffff', '#ffd1f0'], st: '#4a0d7a' });
};

S['tic-tac-toe'] = () => {
  let s = bg(['#ff5fa2', '#a855f7', '#4f46e5'], .6, 1) + `<g opacity=".2" fill="#fff">${[[100, 110, 70], [880, 100, 50], [880, 470, 80], [80, 460, 50]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  s += `<g stroke="#fff" stroke-width="16" stroke-linecap="round"><path d="M390 225V505M570 225V505M300 320H660M300 415H660" opacity=".95"/></g><g stroke="${OL}" stroke-width="3" stroke-linecap="round" opacity=".0"><path d="M390 225V505"/></g>`;
  const X = (x, y) => `<g stroke-linecap="round"><path d="M${x - 34} ${y - 34}L${x + 34} ${y + 34}M${x + 34} ${y - 34}L${x - 34} ${y + 34}" stroke="${OL}" stroke-width="30"/><path d="M${x - 34} ${y - 34}L${x + 34} ${y + 34}M${x + 34} ${y - 34}L${x - 34} ${y + 34}" stroke="#22d3ee" stroke-width="18"/><path d="M${x - 28} ${y - 30}L${x - 4} ${y - 6}" stroke="#fff" stroke-width="5" opacity=".7"/></g>`;
  const O = (x, y) => `<circle cx="${x}" cy="${y}" r="36" fill="none" stroke="${OL}" stroke-width="30"/><circle cx="${x}" cy="${y}" r="36" fill="none" stroke="#ffd23f" stroke-width="18"/><path d="M${x - 28} ${y - 14}a32 32 0 0 1 20 -18" stroke="#fff" stroke-width="5" fill="none" opacity=".7" stroke-linecap="round"/>`;
  s += X(345, 272) + O(480, 272) + X(615, 272) + O(345, 368) + X(480, 368) + O(615, 368) + X(345, 462) + O(480, 462) + X(615, 462);
  s += `<path d="M322 484L638 250" stroke="#fff" stroke-width="0"/>` + spark(250, 280, 18) + spark(710, 440, 14) + spark(730, 260, 10);
  return s + title(['TIC TAC TOE'], { y: 150, size: 104, g: ['#ffffff', '#ffe27a'], st: '#3b0d7a' });
};

S['snake'] = () => {
  let s = `<rect width="${W}" height="${H}" fill="#4ade80"/>`;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 16; c++) if ((r + c) % 2) s += `<rect x="${c * 60}" y="${r * 60}" width="60" height="60" fill="#22c55e"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#vg)"/><defs><radialGradient id="vg"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#064e3b" stop-opacity=".45"/></radialGradient></defs>`;
  const path = 'M90 470 C230 520 330 400 440 440 C580 490 720 380 600 330 C500 290 380 330 470 250';
  s += `<path d="${path}" transform="translate(0 12)" fill="none" stroke="#064e3b" stroke-width="82" stroke-linecap="round" opacity=".5"/><path d="${path}" fill="none" stroke="${OL}" stroke-width="82" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#7c3aed" stroke-width="66" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#a78bfa" stroke-width="30" stroke-linecap="round" stroke-dasharray="1 44" opacity=".9"/><path d="${path}" transform="translate(0 -20)" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".28"/>`;
  s += `<g transform="translate(470 250) rotate(-70)"><ellipse rx="52" ry="44" fill="#7c3aed" stroke="${OL}" stroke-width="5"/><path d="M0 -44L0 -92M0 -92l-14 -16M0 -92l14 -16" stroke="#ff3b5c" stroke-width="7" stroke-linecap="round" fill="none" transform="translate(0 0)"/></g>`;
  s += `<g transform="translate(470 250)"><circle cx="-20" cy="-10" r="17" fill="#fff" stroke="${OL}" stroke-width="4"/><circle cx="22" cy="-14" r="17" fill="#fff" stroke="${OL}" stroke-width="4"/><circle cx="-16" cy="-8" r="8" fill="#111"/><circle cx="26" cy="-12" r="8" fill="#111"/></g>`;
  s += `<g transform="translate(760 430)"><ellipse cx="0" cy="34" rx="46" ry="12" fill="#000" opacity=".25"/><circle cx="0" cy="0" r="48" fill="#ef233c" stroke="${OL}" stroke-width="5"/><ellipse cx="-16" cy="-20" rx="14" ry="9" fill="#fff" opacity=".6"/><path d="M0 -46q4 -22 20 -30" stroke="#6b3b12" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M6 -64q30 -22 44 4q-24 14 -44 -4z" fill="#22c55e" stroke="${OL}" stroke-width="4"/></g>`;
  s += spark(160, 300, 16) + spark(860, 280, 12) + star5(130, 170, 16);
  return s + title(['SNAKE'], { y: 160, size: 150, g: ['#ffffff', '#c6f7d8'], st: '#064e3b' });
};

S['pong'] = () => {
  let s = bg(['#05071a', '#101a4a', '#05071a'], .4, 1) + `<defs>${glow}</defs>`;
  s += `<g stroke="#4f6bff" stroke-width="2" opacity=".18">${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${i * 48}H960"/>`).join('')}${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 48} 0V540"/>`).join('')}</g>`;
  s += `<path d="M480 210V540" stroke="#fff" stroke-width="8" stroke-dasharray="26 22" opacity=".35"/><text x="330" y="440" font-family="Archivo Black" font-size="140" fill="#22d3ee" opacity=".22" text-anchor="middle">3</text><text x="630" y="440" font-family="Archivo Black" font-size="140" fill="#ff3d8b" opacity=".22" text-anchor="middle">2</text>`;
  s += `<rect x="110" y="250" width="26" height="180" rx="13" fill="#22d3ee" filter="url(#glow)"/><rect x="110" y="250" width="26" height="180" rx="13" fill="#bdf6ff" stroke="#22d3ee" stroke-width="4"/>`;
  s += `<rect x="824" y="300" width="26" height="180" rx="13" fill="#ff3d8b" filter="url(#glow)"/><rect x="824" y="300" width="26" height="180" rx="13" fill="#ffc2dc" stroke="#ff3d8b" stroke-width="4"/>`;
  s += `<g><circle cx="470" cy="340" r="22" fill="#fff" filter="url(#glow)"/><circle cx="470" cy="340" r="20" fill="#fff"/>${[1, 2, 3, 4].map(i => `<circle cx="${470 - i * 44}" cy="${340 + i * 18}" r="${18 - i * 3}" fill="#22d3ee" opacity="${.5 - i * .1}"/>`).join('')}</g>`;
  s += spark(250, 230, 14, '#22d3ee') + spark(720, 250, 12, '#ff3d8b') + spark(560, 480, 10, '#fff');
  return s + title(['PONG', 'CLASSIC'], { y: 118, size: 88, g: ['#ffffff', '#9fe9ff'], st: '#1a2a8a', x: 480 });
};

S['ludo'] = () => {
  let s = bg(['#ffb703', '#fb8500', '#e63946'], .3, 1);
  s += `<g opacity=".2" fill="#fff">${[[90, 120, 70], [880, 400, 90], [840, 120, 40]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  const bx = 330, by = 190, q = 330, u = q / 3;
  s += `<rect x="${bx}" y="${by + 12}" width="${q}" height="${q}" rx="22" fill="#000" opacity=".3"/><rect x="${bx}" y="${by}" width="${q}" height="${q}" rx="22" fill="#fff" stroke="${OL}" stroke-width="6"/>`;
  [[0, 0, '#ef4444'], [2, 0, '#22c55e'], [0, 2, '#3b82f6'], [2, 2, '#facc15']].forEach(([i, j, c]) => { s += `<rect x="${bx + i * u + 6}" y="${by + j * u + 6}" width="${u - 12}" height="${u - 12}" rx="${i + j === 0 ? 18 : 12}" fill="${c}" stroke="${OL}" stroke-width="4"/><rect x="${bx + i * u + 24}" y="${by + j * u + 24}" width="${u - 48}" height="${u - 48}" rx="12" fill="#fff" opacity=".9"/>`; });
  s += `<g>${[[1, 0], [1, 1], [1, 2], [0, 1], [2, 1]].map(([i, j]) => [0, 1, 2].map(k => `<rect x="${bx + (i === 1 && (j === 1 && false) ? 0 : 0) + (i * u) + (j === 1 && i !== 1 ? k * (u / 3) : 0) + (i === 1 ? k % 1 : 0)}" y="${by + j * u + (i === 1 ? k * (u / 3) : 0)}" width="${i === 1 ? u : u / 3}" height="${u / 3}" fill="none"/>`).join('')).join('')}</g>`;
  s += `<rect x="${bx + u}" y="${by + u}" width="${u}" height="${u}" fill="#fde68a" stroke="${OL}" stroke-width="4"/><polygon points="${bx + u},${by + u} ${bx + 2 * u},${by + u} ${bx + 1.5 * u},${by + 1.5 * u}" fill="#ef4444"/><polygon points="${bx + 2 * u},${by + u} ${bx + 2 * u},${by + 2 * u} ${bx + 1.5 * u},${by + 1.5 * u}" fill="#22c55e"/><polygon points="${bx + 2 * u},${by + 2 * u} ${bx + u},${by + 2 * u} ${bx + 1.5 * u},${by + 1.5 * u}" fill="#facc15"/><polygon points="${bx + u},${by + 2 * u} ${bx + u},${by + u} ${bx + 1.5 * u},${by + 1.5 * u}" fill="#3b82f6"/>`;
  s += `<g stroke="${OL}" stroke-width="2" opacity=".5">${[1, 2].map(k => `<path d="M${bx + u + k * u / 3 * 0} ${by}"/>`).join('')}</g>`;
  s += `<g stroke="${OL}" stroke-width="2.5" opacity=".6">${[1, 2].map(k => `<path d="M${bx + u + k * u / 3} ${by}V${by + u}M${bx + u + k * u / 3} ${by + 2 * u}V${by + q}M${bx} ${by + u + k * u / 3}H${bx + u}M${bx + 2 * u} ${by + u + k * u / 3}H${bx + q}"/>`).join('')}</g>`;
  const pawn = (x, y, c) => `<ellipse cx="${x}" cy="${y + 16}" rx="20" ry="8" fill="#000" opacity=".3"/><path d="M${x - 17} ${y + 14}Q${x - 12} ${y - 10} ${x} ${y - 12}Q${x + 12} ${y - 10} ${x + 17} ${y + 14}Z" fill="${c}" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${x}" cy="${y - 20}" r="13" fill="${c}" stroke="${OL}" stroke-width="3.5"/><ellipse cx="${x - 4}" cy="${y - 24}" rx="4" ry="3" fill="#fff" opacity=".7"/>`;
  s += pawn(bx + 46, by + 52, '#ef4444') + pawn(bx + 74, by + 60, '#b91c1c') + pawn(bx + q - 56, by + 52, '#22c55e') + pawn(bx + 56, by + q - 50, '#3b82f6') + pawn(bx + q - 52, by + q - 48, '#facc15') + pawn(bx + q - 78, by + q - 62, '#ca8a04');
  s += `<g transform="translate(745 430) rotate(14)"><rect x="-52" y="-46" width="104" height="104" rx="20" fill="#000" opacity=".3" transform="translate(0 8)"/><rect x="-52" y="-52" width="104" height="104" rx="20" fill="#fff" stroke="${OL}" stroke-width="6"/>${gloss(-44, -46, 88, 16, 8)}${[[-24, -24], [24, -24], [0, 0], [-24, 24], [24, 24]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="9" fill="${OL}"/>`).join('')}</g>`;
  s += `<g transform="translate(205 440) rotate(-12)"><rect x="-44" y="-40" width="88" height="88" rx="18" fill="#000" opacity=".3" transform="translate(0 7)"/><rect x="-44" y="-44" width="88" height="88" rx="18" fill="#fff" stroke="${OL}" stroke-width="6"/>${[[-18, -18], [18, 18]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="9" fill="#ef4444"/>`).join('')}</g>`;
  return s + title(['LUDO'], { y: SQ ? 92 : 150, size: 96, g: ['#ffffff', '#ffe27a'], st: '#7a1d0a', x: 200 }).replace(/x="200"/g, SQ ? 'x="480"' : 'x="170"') + `<text x="${SQ ? 480 : 170}" y="${SQ ? 168 : 226}" text-anchor="middle" font-family="Archivo Black" font-size="30" fill="#fff" stroke="#7a1d0a" stroke-width="7" paint-order="stroke">&amp; SNAKES</text>`;
};

S['water-sort'] = () => {
  let s = bg(['#0ea5e9', '#6366f1', '#a855f7'], .4, 1);
  s += `<g fill="#fff" opacity=".2">${[[100, 480, 14], [160, 420, 9], [860, 460, 16], [900, 380, 8], [80, 330, 10], [880, 250, 12]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  const tube = (x, layers, tilt = 0) => { const h = 250, w = 74; let t = `<g transform="translate(${x} 250) rotate(${tilt})"><rect x="-${w / 2 + 6}" y="-12" width="${w + 12}" height="${h + 18}" rx="${w / 2 + 6}" fill="#000" opacity=".22" transform="translate(5 8)"/><clipPath id="c${x}"><rect x="-${w / 2}" y="0" width="${w}" height="${h}" rx="${w / 2}"/></clipPath><rect x="-${w / 2}" y="0" width="${w}" height="${h}" rx="${w / 2}" fill="#e0f2fe" opacity=".55"/><g clip-path="url(#c${x})">`; let yy = h; layers.forEach(c => { yy -= 54; t += `<rect x="-${w / 2}" y="${yy}" width="${w}" height="56" fill="${c}"/><rect x="-${w / 2}" y="${yy}" width="${w}" height="6" fill="#fff" opacity=".35"/>`; }); t += `</g><rect x="-${w / 2}" y="0" width="${w}" height="${h}" rx="${w / 2}" fill="none" stroke="${OL}" stroke-width="6"/><rect x="-${w / 2 + 8}" y="-6" width="${w + 16}" height="16" rx="8" fill="#f0f9ff" stroke="${OL}" stroke-width="5"/><rect x="-${w / 2 + 4}" y="26" width="9" height="${h - 70}" rx="4" fill="#fff" opacity=".55" transform="translate(12 0)"/></g>`; return t; };
  const C = { r: '#ef4444', o: '#fb923c', y: '#facc15', g: '#22c55e', b: '#3b82f6', p: '#a855f7', k: '#ec4899', c: '#06b6d4' };
  s += tube(190, [C.r, C.b, C.g, C.y]) + tube(300, [C.o, C.k, C.c]) + tube(410, [C.g, C.p, C.r, C.b]) + tube(520, [C.y, C.y, C.k]) + tube(630, [C.c, C.o, C.p]);
  s += `<g transform="translate(790 330) rotate(-52)"><rect x="-39" y="-12" width="78" height="250" rx="39" fill="#e0f2fe" opacity=".5"/><rect x="-39" y="150" width="78" height="88" rx="39" fill="#f43f5e" opacity=".9"/><rect x="-39" y="-12" width="78" height="250" rx="39" fill="none" stroke="${OL}" stroke-width="6"/><rect x="-47" y="-18" width="94" height="16" rx="8" fill="#f0f9ff" stroke="${OL}" stroke-width="5"/></g>`;
  s += `<path d="M690 262Q650 330 640 400" stroke="#f43f5e" stroke-width="10" fill="none" stroke-linecap="round" opacity=".9"/>` + spark(250, 220, 14) + spark(740, 470, 12);
  return s + title(['WATER SORT'], { y: 128, size: 104, g: ['#ffffff', '#a5f3fc'], st: '#1e1b6b' });
};

S['block-blast'] = () => {
  let s = bg(['#0b1230', '#1e1b6b', '#3b1c8c']) + stars(40, 5, 540);
  const sz = 52, ox = 64, oy = 190;
  s += `<g opacity=".22" stroke="#7c8cff" stroke-width="2">${Array.from({ length: 16 }, (_, i) => `<path d="M${ox + i * sz} ${oy}V${oy + 6 * sz}"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${ox} ${oy + i * sz}H${ox + 15 * sz}"/>`).join('')}</g>`;
  const C = ['#ff4d6d', '#ffb703', '#22d3ee', '#a855f7', '#4ade80', '#3b82f6'];
  const cell = (i, j, c) => { const x = ox + i * sz, y = oy + j * sz, [gi, gd] = lg([c, c], 0, 1); return `<rect x="${x + 2}" y="${y + 2}" width="${sz - 4}" height="${sz - 4}" rx="9" fill="${c}" stroke="${OL}" stroke-width="4"/><rect x="${x + 8}" y="${y + 7}" width="${sz - 16}" height="11" rx="5" fill="#fff" opacity=".42"/><rect x="${x + 8}" y="${y + sz - 16}" width="${sz - 16}" height="7" rx="3" fill="#000" opacity=".18"/>`; };
  const shapes = [[0, 3, 0, [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]], [3, 4, 2, [[0, 0], [1, 0], [0, 1], [1, 1]]], [5, 3, 1, [[0, 0], [0, 1], [0, 2], [1, 2]]], [7, 4, 4, [[0, 0], [1, 0], [2, 0], [1, 1]]], [10, 3, 3, [[0, 0], [1, 0], [1, 1], [2, 1]]], [12, 4, 5, [[0, 0], [1, 0], [2, 0], [3, 0]]], [2, 5, 3, [[0, 0], [1, 0]]], [9, 5, 0, [[0, 0], [1, 0], [2, 0]]], [13, 2, 2, [[0, 0], [0, 1]]]];
  shapes.forEach(([a, b, c, cells]) => cells.forEach(([i, j]) => s += cell(a + i, b + j, C[c])));
  s += `<g transform="translate(480 330)"><circle r="110" fill="#fff" opacity=".12"/>${spark(0, 0, 120, '#fff6a8', .55)}</g>`;
  [[400, 330], [560, 300], [450, 400], [330, 260], [640, 390]].forEach(([a, b], k) => s += spark(a, b, 14 + k * 2, ['#fff', '#ffe66d', '#7ee8ff'][k % 3]));
  s += cell(5, 1, '#fff') + `<g opacity="0">${cell(0, 0, '#fff')}</g>`;
  return s + title(['BLOCK BLAST'], { y: 128, size: 104, g: ['#ffffff', '#7ee8ff'], st: '#2a0a7a' });
};

S['chess-master'] = () => {
  let s = bg(['#1b1038', '#3c1c6d', '#7a3fc4'], .2, 1) + stars(30, 9, 240);
  const y0 = 232, y1 = 530, xl0 = 330, xr0 = 630, xl1 = 70, xr1 = 890, n = 8;
  const pt = (c, r) => { const t = r / n, k = t * t * .35 + t * .65; const y = y0 + (y1 - y0) * k, xl = xl0 + (xl1 - xl0) * k, xr = xr0 + (xr1 - xr0) * k; return [xl + (xr - xl) * c / n, y]; };
  s += `<path d="M${pt(0, 0)} L${pt(8, 0)} L${pt(8, 8)} L${pt(0, 8)}Z" fill="#2a1250" transform="translate(0 -8)"/>`;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const a = pt(c, r), b = pt(c + 1, r), d = pt(c + 1, r + 1), e = pt(c, r + 1); s += `<polygon points="${a} ${b} ${d} ${e}" fill="${(r + c) % 2 ? '#7c3aed' : '#f5e9ff'}" stroke="#2a1250" stroke-width="1.5"/>`; }
  const piece = (x, y, k, c, c2, kind) => { const base = `<ellipse cx="0" cy="4" rx="46" ry="12" fill="#000" opacity=".3"/><path d="M-42 0Q-40 -22 -22 -30L22 -30Q40 -22 42 0Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><rect x="-30" y="-38" width="60" height="12" rx="6" fill="${c}" stroke="${OL}" stroke-width="4"/>`; let body = ''; if (kind === 'king') body = `<path d="M-26 -38Q-30 -100 -12 -128L12 -128Q30 -100 26 -38Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><rect x="-22" y="-134" width="44" height="12" rx="6" fill="${c}" stroke="${OL}" stroke-width="4"/><path d="M0 -176V-136M-14 -160H14" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M0 -176V-136M-14 -160H14" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>`; if (kind === 'queen') body = `<path d="M-26 -38Q-32 -96 -26 -120L26 -120Q32 -96 26 -38Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-34 -118L-26 -156L-10 -126L0 -164L10 -126L26 -156L34 -118Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>${[-26, 0, 26].map(a => `<circle cx="${a}" cy="${a === 0 ? -168 : -160}" r="8" fill="#ffd23f" stroke="${OL}" stroke-width="3"/>`).join('')}`; if (kind === 'pawn') body = `<path d="M-18 -38Q-22 -62 -10 -72L10 -72Q22 -62 18 -38Z" fill="${c}" stroke="${OL}" stroke-width="5"/><circle cx="0" cy="-88" r="20" fill="${c}" stroke="${OL}" stroke-width="5"/>`; if (kind === 'rook') body = `<path d="M-28 -38L-24 -112L24 -112L28 -38Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-32 -112V-138H-16V-126H-6V-138H6V-126H16V-138H32V-112Z" fill="${c}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>`; return `<g transform="translate(${x} ${y}) scale(${k})">${base}${body}<path d="M-14 -34Q-18 -80 -10 -100" stroke="#fff" stroke-width="6" opacity=".55" fill="none" stroke-linecap="round" transform="translate(${kind === 'pawn' ? 0 : 0} 0)"/></g>`; };
  s += piece(250, 410, .62, '#1f2937', '#111', 'rook') + piece(710, 400, .62, '#1f2937', '#111', 'pawn') + piece(560, 370, .78, '#2d3748', '#111', 'queen') + piece(390, 380, .72, '#f8fafc', '#fff', 'pawn') + piece(480, 480, 1.05, '#fdf4ff', '#fff', 'king') + piece(790, 470, .9, '#f8fafc', '#fff', 'rook');
  return s + spark(120, 200, 16) + spark(850, 220, 12) + title(['MASTER', 'CHESS'], { y: 100, size: 80, g: ['#fff6bf', '#ffc21f'], st: '#2a1160' });
};

S['cars-drop'] = () => {
  let s = bg(['#ff9ad5', '#b98cff', '#7ec8ff'], .5, 1);
  s += `<g fill="#fff" opacity=".28">${[[110, 220, 50], [860, 190, 70], [140, 430, 36], [820, 450, 44], [300, 190, 18], [680, 170, 14]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  s += `<path d="M300 240H660V440Q660 500 600 500H360Q300 500 300 440Z" fill="#fff" opacity=".35" stroke="${OL}" stroke-width="7" stroke-linejoin="round"/><rect x="290" y="232" width="380" height="16" rx="8" fill="#fff" stroke="${OL}" stroke-width="5"/>`;
  const car = (x, y, k, c1, c2, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><ellipse cx="0" cy="40" rx="60" ry="9" fill="#000" opacity=".2"/><path d="M-66 20Q-66 -4 -44 -8L-30 -40Q-26 -48 -16 -48H22Q32 -48 36 -40L48 -8Q66 -4 66 20V32Q66 40 58 40H-58Q-66 40 -66 32Z" fill="${c1}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-22 -8L-14 -36H20L28 -8Z" fill="#cdf3ff" stroke="${OL}" stroke-width="3.5"/><circle cx="-36" cy="40" r="15" fill="#2d2d3d" stroke="${OL}" stroke-width="4"/><circle cx="36" cy="40" r="15" fill="#2d2d3d" stroke="${OL}" stroke-width="4"/><circle cx="-36" cy="40" r="6" fill="#ddd"/><circle cx="36" cy="40" r="6" fill="#ddd"/><circle cx="-14" cy="6" r="9" fill="#fff" stroke="${OL}" stroke-width="3"/><circle cx="14" cy="6" r="9" fill="#fff" stroke="${OL}" stroke-width="3"/><circle cx="-12" cy="7" r="4" fill="${OL}"/><circle cx="16" cy="7" r="4" fill="${OL}"/><path d="M-8 22q8 6 16 0" stroke="${OL}" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="-30" cy="-14" rx="18" ry="5" fill="#fff" opacity=".5" transform="rotate(-20 -30 -14)"/></g>`;
  s += car(420, 450, .78, '#fbbf24', 0) + car(540, 450, .78, '#ef4444', 0) + car(480, 390, .8, '#38bdf8', 0, 4) + car(400, 340, .8, '#a855f7', 0, -4) + car(560, 330, .8, '#22c55e', 0, 5);
  s += car(480, 268, 1.05, '#ff7ab6', 0, -6).replace('</g>', `<g transform="translate(0 -62)"><path d="M-30 0l-8 -28l20 14l18 -26l18 26l20 -14l-8 28z" fill="#ffd23f" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/></g></g>`);
  s += `<g stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"><path d="M770 260v50M800 250v70"/></g>` + car(790, 330, .5, '#fde047', 0, 12) + spark(200, 330, 16) + spark(760, 470, 14);
  return s + title(['CARS DROP'], { y: 160, size: 0 + 100, g: ['#ffffff', '#ffe27a'], st: '#5a1a8a' }).replace('y="160"', 'y="150"').replace(/y="160"/g, 'y="150"').replace('translate(0,9)', 'translate(0,9)') ;
};

S['watermelon-drop'] = () => {
  let s = bg(['#fef08a', '#bbf7d0', '#67e8f9'], .6, 1);
  s += `<g fill="#fff" opacity=".35">${[[100, 300, 60], [860, 260, 80], [140, 480, 40], [820, 470, 50]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  s += `<path d="M290 220H670V450Q670 504 616 504H344Q290 504 290 450Z" fill="#fff" opacity=".4" stroke="${OL}" stroke-width="7" stroke-linejoin="round"/>`;
  const fruit = (x, y, r, c1, c2, kind) => { const [gi, gd] = rg([c1, c2]); let f = `<defs>${gd}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${gi})" stroke="${OL}" stroke-width="5"/>`; if (kind === 'melon') f += `<g stroke="#14532d" stroke-width="7" opacity=".6" fill="none" stroke-linecap="round"><path d="M${x} ${y - r}Q${x - r * .6} ${y} ${x} ${y + r}"/><path d="M${x} ${y - r}Q${x + r * .6} ${y} ${x} ${y + r}"/><path d="M${x - r * .8} ${y - r * .5}Q${x - r * .98} ${y} ${x - r * .8} ${y + r * .5}"/></g>`; f += eyes(x, y - r * .05, r * .5, r * .17) + `<path d="M${x - r * .2} ${y + r * .3}q${r * .2} ${r * .2} ${r * .4} 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="${x - r * .4}" cy="${y - r * .55}" rx="${r * .22}" ry="${r * .12}" fill="#fff" opacity=".6" transform="rotate(-30 ${x - r * .4} ${y - r * .55})"/>`; if (kind === 'cherry') f += `<path d="M${x} ${y - r}q10 -28 30 -34" stroke="#3f6212" stroke-width="5" fill="none" stroke-linecap="round"/>`; return f; };
  s += fruit(480, 400, 96, '#86efac', '#16a34a', 'melon') + fruit(372, 460, 40, '#fca5a5', '#dc2626', 'cherry') + fruit(580, 466, 36, '#d8b4fe', '#7c3aed') + fruit(580, 400, 52, '#fdba74', '#ea580c', 'o') .replace('r="52"', 'r="52"');
  s += fruit(392, 380, 44, '#fde68a', '#f59e0b', 'o') + fruit(620, 330, 34, '#fb7185', '#e11d48', 'cherry') + fruit(490, 270, 40, '#d8b4fe', '#7c3aed') ;
  s += `<rect x="280" y="212" width="400" height="18" rx="9" fill="#fff" stroke="${OL}" stroke-width="5"/>` + spark(220, 300, 16) + spark(740, 370, 14) + star5(760, 220, 16);
  return s + title(['WATERMELON', 'DROP'], { y: 92, size: 78, g: ['#ffffff', '#fff2a8'], st: '#0f5a2a' });
};

S['arrow-puzzle'] = () => {
  let s = bg(['#06b6d4', '#3b82f6', '#8b5cf6'], .8, 1) + `<g opacity=".18" fill="#fff">${[[90, 110, 60], [880, 130, 50], [880, 470, 80], [80, 470, 50]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  const dirs = { u: 0, r: 90, d: 180, l: 270 }, C = ['#ff4d6d', '#ffb703', '#22d3ee', '#4ade80', '#f472b6', '#a78bfa'];
  const grid = ['rdlud', 'uludr', 'dlrul', 'rulrd'];
  grid.forEach((row, j) => [...row].forEach((d, i) => {
    const x = 210 + i * 108, y = 200 + j * 78 + 44, c = C[(i * 2 + j * 3) % C.length];
    s += `<g transform="translate(${x} ${y})"><rect x="-46" y="-36" width="92" height="76" rx="16" fill="#000" opacity=".25" transform="translate(0 6)"/><rect x="-46" y="-40" width="92" height="76" rx="16" fill="#fff" stroke="${OL}" stroke-width="5"/>${gloss(-40, -35, 80, 14, 7)}<g transform="translate(0 -2) rotate(${dirs[d]})"><path d="M0 -26L24 0H9V26H-9V0H-24Z" fill="${c}" stroke="${OL}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-4 -12L10 2" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/></g></g>`;
  }));
  return s + spark(130, 250, 16) + spark(840, 300, 14) + title(['ARROW PUZZLE'], { y: 140, size: 98, g: ['#ffffff', '#ffe27a'], st: '#1e1b6b' });
};

S['super-hop'] = () => {
  let s = bg(['#38bdf8', '#7dd3fc', '#e0f7ff']);
  s += `<circle cx="150" cy="130" r="64" fill="#fff3a0"/><circle cx="150" cy="130" r="44" fill="#ffd93d"/>` + cloud(430, 230, .9) + cloud(780, 170, .8) + cloud(250, 300, .6);
  s += `<ellipse cx="200" cy="560" rx="420" ry="230" fill="#4ade80" stroke="#15803d" stroke-width="4"/><ellipse cx="760" cy="580" rx="440" ry="210" fill="#22c55e"/>`;
  s += `<rect y="470" width="960" height="70" fill="#8b4a1c"/><rect y="460" width="960" height="22" fill="#4ade80"/><g fill="#6e3814">${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 62 + 8}" y="500" width="44" height="26" rx="4"/>`).join('')}</g>`;
  const blk = (x, y, q) => `<rect x="${x}" y="${y}" width="64" height="64" rx="8" fill="${q ? '#ffb703' : '#d97706'}" stroke="${OL}" stroke-width="5"/>${q ? `<text x="${x + 32}" y="${y + 47}" text-anchor="middle" font-family="Archivo Black" font-size="40" fill="#fff" stroke="${OL}" stroke-width="5" paint-order="stroke">?</text>` : `<path d="M${x} ${y + 32}h64M${x + 32} ${y}v32M${x + 16} ${y + 32}v32M${x + 48} ${y + 32}v32" stroke="${OL}" stroke-width="3" opacity=".6"/>`}${gloss(x + 6, y + 5, 52, 9, 4)}`;
  s += blk(560, 290, 0) + blk(624, 290, 1) + blk(688, 290, 0) + blk(752, 290, 1);
  s += coin(656, 240) + coin(720, 232, 20) + coin(300, 360) + coin(360, 330, 20) + coin(420, 360);
  s += `<g transform="translate(150 466)"><ellipse cx="0" cy="4" rx="44" ry="10" fill="#000" opacity=".25"/><circle cx="0" cy="-30" r="34" fill="#a855f7" stroke="${OL}" stroke-width="5"/>${eyes(0, -38, 28, 11)}<path d="M-12 -14q12 10 24 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-26 -50l-12 -22l22 8z M26 -50l12 -22l-22 8z" fill="#a855f7" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/></g>`;
  s += `<g transform="translate(470 360) rotate(-8)"><ellipse cx="0" cy="106" rx="46" ry="10" fill="#000" opacity=".2"/><path d="M-20 70L-34 106L-8 106L-4 80ZM20 70L40 94L58 80L34 64Z" fill="#8b5a2b" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-28 6Q-32 70 -8 76L30 76Q48 66 34 6Z" fill="#2563eb" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-30 24L-62 -20M32 24L66 -34" stroke="${OL}" stroke-width="22" stroke-linecap="round"/><path d="M-30 24L-62 -20M32 24L66 -34" stroke="#f9d7b0" stroke-width="12" stroke-linecap="round"/><circle cx="0" cy="-30" r="36" fill="#f9d7b0" stroke="${OL}" stroke-width="5"/><path d="M-40 -34Q-34 -82 4 -76Q44 -80 40 -34Q10 -52 -40 -34Z" fill="#16a34a" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-4 -78L40 -108L22 -72Z" fill="#16a34a" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>${eyes(4, -26, 26, 9)}<path d="M-6 -6q12 10 24 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-24" cy="-14" r="6" fill="#ff8fa3" opacity=".7"/></g>`;
  s += star5(820, 400, 18) + spark(880, 280, 12);
  return s + title(['SUPER HOP'], { y: 128, size: 110, g: ['#fff58a', '#ff9f1c'], st: '#2a1160' }) + `<text x="480" y="208" text-anchor="middle" font-family="Archivo Black" font-size="${SQ ? 22 : 30}" letter-spacing="${SQ ? 2 : 5}" fill="#fff" stroke="#2a1160" stroke-width="7" paint-order="stroke">KINGDOM ADVENTURE</text>`;
};

/* ---------------- render ---------------- */
(async () => {
  const only = process.argv.slice(2);
  const ids = Object.keys(S).filter(k => !only.length || only.includes(k));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page2 = await browser.newPage({ viewport: { width: 540, height: 540 }, deviceScaleFactor: 1 });
  for (const g of ids) {
    const dir = path.join(ROOT, 'games', g);
    if (!fs.existsSync(dir)) { console.warn('skip (no folder):', g); continue; }
    uid = 0;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${glow}</defs>${S[g]()}<rect width="${W}" height="${H}" fill="url(#shine)"/><defs><linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs></svg>`;
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}svg{display:block}</style></head><body>${svg}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(80);
    if (!process.env.ICONS_ONLY) { await page.screenshot({ path: path.join(dir, 'thumbnail.png') }); console.log('thumbnail ->', g); }
    /* square icon (540x540 centre crop, lettering shrunk to fit) -> games/<id>/icon.png */
    uid = 0; SQ = true;
    const sq = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="540" viewBox="210 0 540 540"><defs>${glow}</defs>${S[g]()}<rect width="${W}" height="${H}" fill="url(#shine)"/><defs><linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs></svg>`;
    SQ = false;
    await page2.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}svg{display:block}</style></head><body>${sq}</body></html>`);
    await page2.evaluate(() => document.fonts.ready);
    await page2.waitForTimeout(80);
    await page2.screenshot({ path: path.join(dir, 'icon.png') });
    console.log('icon ->', g);
  }
  await browser.close();
})();
