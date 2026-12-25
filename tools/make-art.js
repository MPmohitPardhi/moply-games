#!/usr/bin/env node
/**
 * One-off art generator (optional): renders the placeholder logo, favicon, OG image and
 * game thumbnails to PNG using Playwright/Chromium. You do NOT need this to add games -
 * just drop your own thumbnail.png (recommended 640x360) in the game folder.
 *   usage: node tools/make-art.js
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const A = '#8B5CF6', A2 = '#A78BFA';

const bg = (c1, c2) => `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/>`;
const label = () => '';
const stars = `<g fill="#fff" opacity=".6">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 640}" cy="${(i * 53) % 250}" r="${(i % 3) + 1}"/>`).join('')}</g>`;

const art = {
  'car-racing': () => bg('#1f1b33', '#2b2250') + `<polygon points="250,0 390,0 640,270 0,270" fill="#2a2a2a"/><polygon points="250,0 262,0 40,270 0,270" fill="${A}"/><polygon points="378,0 390,0 640,270 600,270" fill="${A}"/>` +
    [0, 1, 2, 3, 4].map(i => `<rect x="${316 - i * 2}" y="${10 + i * 52}" width="${8 + i * 3}" height="${24 + i * 8}" fill="#777"/>`).join('') +
    `<g><rect x="270" y="150" width="46" height="70" rx="10" fill="#f59e0b"/><rect x="278" y="160" width="30" height="14" fill="#000" opacity=".4"/></g>
     <g><rect x="360" y="110" width="30" height="46" rx="8" fill="#ef4444"/></g><g><rect x="150" y="190" width="70" height="46" rx="0" fill="none"/></g>
     <g><rect x="330" y="185" width="62" height="86" rx="12" fill="${A}"/><rect x="340" y="198" width="42" height="18" rx="4" fill="#000" opacity=".45"/><rect x="340" y="245" width="42" height="12" rx="4" fill="#000" opacity=".45"/></g>` + label('CAR RACING'),
  'puzzle': () => bg('#1d1a2e', '#2e2150') + [[2, 4, 8], [16, 32, 64], [128, 256, 512]].map((r, j) => r.map((v, i) => `<rect x="${170 + i * 98}" y="${22 + j * 82}" width="90" height="74" rx="12" fill="${['#3b2f63', '#4c3b85', '#6d4fc4', '#7c55e0', '#8B5CF6', '#9f77f8', '#b494fa', '#c4adfb', '#e2d8fd'][j * 3 + i]}"/><text x="${215 + i * 98}" y="${72 + j * 82}" text-anchor="middle" font-family="Arial" font-weight="800" font-size="30" fill="${j * 3 + i > 5 ? '#171717' : '#fff'}">${v}</text>`).join('')).join('') + label('2048 PUZZLE'),
  'bike-racing': () => bg('#1b1b3a', '#4b2a8a') + `<circle cx="470" cy="95" r="40" fill="#e5e7eb" opacity=".9"/><polygon points="0,250 120,150 240,250" fill="#2a2542"/><polygon points="200,250 360,120 520,250" fill="#2a2542"/><rect y="250" width="640" height="110" fill="#262626"/><rect y="250" width="640" height="5" fill="${A}"/><polygon points="360,250 470,250 470,205" fill="#6d4fc4"/>
    <g transform="translate(200,246)"><circle cx="-32" cy="-16" r="18" fill="none" stroke="#fff" stroke-width="6"/><circle cx="32" cy="-16" r="18" fill="none" stroke="#fff" stroke-width="6"/><path d="M-32 -16 L-8 -40 L18 -40 L32 -16 M18 -40 L26 -56" stroke="${A2}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-6" cy="-84" r="12" fill="#fff"/><path d="M-8 -70 L-8 -48 L18 -46 M-4 -68 L24 -56" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/></g>
    <circle cx="300" cy="190" r="9" fill="#fbbf24"/><circle cx="330" cy="190" r="9" fill="#fbbf24"/>` + label('BIKE RACING'),
  'snake': () => bg('#16231f', '#1d2b3f') + Array.from({ length: 12 * 8 }, (_, k) => { const i = k % 12, j = (k / 12) | 0; return (i + j) % 2 ? `<rect x="${i * 54 - 4}" y="${j * 34 - 4}" width="54" height="34" fill="#fff" opacity=".04"/>` : ''; }).join('') +
    `<polyline points="90,200 300,200 300,90 470,90 470,170 560,170" fill="none" stroke="${A}" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/><circle cx="560" cy="170" r="20" fill="${A2}"/><circle cx="566" cy="162" r="5" fill="#171717"/><circle cx="130" cy="110" r="16" fill="#fbbf24"/>` + label('SNAKE'),
  'space-shooter': () => bg('#0f0d1a', '#241846') + stars + `<g fill="#ef4444"><polygon points="140,40 190,40 165,85"/><polygon points="300,70 350,70 325,115"/><polygon points="460,30 510,30 485,75"/></g><g fill="#fbbf24"><rect x="318" y="150" width="6" height="26"/><rect x="318" y="200" width="6" height="26"/></g><polygon points="321,230 366,300 321,285 276,300" fill="${A}"/><rect x="316" y="250" width="10" height="22" fill="${A2}"/>` + label('SPACE SHOOTER'),
  'memory-match': () => bg('#1f1b2e', '#2c2547') + [0, 1, 2].map(j => [0, 1, 2, 3].map(i => { const open = (i + j) % 3 === 0; const s = ['★', '♥', '♦', '♣'][(i + j) % 4]; return `<rect x="${108 + i * 108}" y="${30 + j * 78}" width="96" height="68" rx="12" fill="${open ? '#292929' : '#3b2f63'}" stroke="${A}" stroke-width="3"/><text x="${156 + i * 108}" y="${78 + j * 78}" text-anchor="middle" font-family="Arial" font-size="34" font-weight="800" fill="${open ? ['#fbbf24', '#ef4444', '#3b82f6', '#10b981'][(i + j) % 4] : A2}">${open ? s : '?'}</text>`; }).join('')).join('') + label('MEMORY MATCH'),
  'pong': () => bg('#161a24', '#2a2150') + `<g stroke="#fff" opacity=".25" stroke-width="4" stroke-dasharray="14 14"><line x1="320" y1="0" x2="320" y2="270"/></g><rect x="60" y="80" width="16" height="110" rx="8" fill="${A}"/><rect x="564" y="120" width="16" height="110" rx="8" fill="#a3a3a3"/><circle cx="380" cy="150" r="14" fill="#fff"/><text x="250" y="70" font-family="Arial" font-weight="800" font-size="56" fill="${A2}" text-anchor="middle">3</text><text x="390" y="70" font-family="Arial" font-weight="800" font-size="56" fill="#777" text-anchor="middle">2</text>` + label('PONG CLASSIC'),
  'tic-tac-toe': () => bg('#1e1a30', '#30244f') + `<g stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"><line x1="250" y1="30" x2="250" y2="250"/><line x1="390" y1="30" x2="390" y2="250"/><line x1="170" y1="105" x2="470" y2="105"/><line x1="170" y1="180" x2="470" y2="180"/></g><g stroke="${A}" stroke-width="12" stroke-linecap="round"><path d="M195 50l40 40M235 50l-40 40"/><path d="M270 125l40 40M310 125l-40 40"/><path d="M415 200l40 40M455 200l-40 40"/></g><g fill="none" stroke="#fbbf24" stroke-width="11"><circle cx="320" cy="68" r="22"/><circle cx="215" cy="145" r="22"/></g>` + label('TIC TAC TOE'),
  'connect-four': () => bg('#1b1a2e', '#2a2150') + `<rect x="150" y="26" width="340" height="236" rx="22" fill="#4c3b85"/>` + Array.from({ length: 6 * 7 }, (_, k) => { const i = k % 7, j = (k / 7) | 0; const f = { '5,0': 1, '5,1': 2, '5,2': 1, '5,3': 1, '4,2': 2, '4,3': 2, '3,3': 1, '5,4': 2, '4,1': 1, '3,2': 2, '2,3': 2 }[j + ',' + i]; return `<circle cx="${186 + i * 44.5}" cy="${58 + j * 37}" r="15" fill="${f === 1 ? A : f === 2 ? '#fbbf24' : '#171717'}"/>`; }).join('') + label('CONNECT FOUR'),
  'farm-clicker': () => bg('#22203a', '#3d2f6b') + `<circle cx="520" cy="70" r="36" fill="#fbbf24"/><path d="M0 200 Q160 130 320 190 T640 170 V270 H0Z" fill="#3b2f63"/>` + [0, 1, 2, 3].map(i => `<path d="M0 ${215 + i * 14} Q160 ${150 + i * 14} 320 ${205 + i * 14} T640 ${190 + i * 14}" stroke="${i % 2 ? '#10b981' : '#34d399'}" stroke-width="6" fill="none" opacity=".8"/>`).join('') + `<circle cx="320" cy="120" r="46" fill="#fbbf24" stroke="#b45309" stroke-width="6"/><text x="320" y="136" font-family="Arial" font-size="46" font-weight="800" fill="#b45309" text-anchor="middle">$</text>` + label('FARM TYCOON'),
  'maze-runner': () => bg('#1c1c2b', '#2a2050') + `<g stroke="${A}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M120 30H520V250H120V30M200 30V170H300V100H400V190H300M200 250V210H440M520 120H440V30M120 110H160"/></g><circle cx="160" cy="70" r="14" fill="#fff"/><circle cx="470" cy="215" r="12" fill="#fbbf24"/><circle cx="350" cy="140" r="12" fill="#fbbf24"/><rect x="480" y="190" width="30" height="30" rx="6" fill="#10b981" opacity=".0"/>` + label('MAZE RUNNER'),
  'ninja-dash': () => bg('#1b1830', '#3b2470') + `<circle cx="510" cy="80" r="42" fill="#e5e7eb"/><circle cx="526" cy="70" r="38" fill="#2a1f50"/><g fill="#262244"><rect x="30" y="140" width="70" height="130"/><rect x="120" y="100" width="60" height="170"/><rect x="420" y="150" width="80" height="120"/></g><rect y="250" width="640" height="110" fill="#262626"/><rect y="250" width="640" height="5" fill="${A}"/>` +
    `<g fill="#ef4444"><polygon points="400,250 415,205 430,250"/><polygon points="430,250 445,205 460,250"/></g><g transform="translate(250,170) rotate(-10)"><rect x="-22" y="-10" width="44" height="90" rx="10" fill="${A}"/><rect x="-22" y="4" width="44" height="14" fill="#171717"/><rect x="2" y="8" width="10" height="6" fill="#fff"/><rect x="-52" y="6" width="30" height="6" fill="${A2}"/></g><polygon points="150,120 158,138 178,140 162,152 168,172 150,162 132,172 138,152 122,140 142,138" fill="#d4d4d8" transform="translate(30 20) scale(.8)"/>` + label('NINJA DASH')
};

const logoSvg = (w = 480, h = 160) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 480 160"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A78BFA"/><stop offset="1" stop-color="#7C3AED"/></linearGradient></defs>
  <g transform="translate(14,30)"><rect width="100" height="100" rx="24" fill="url(#p)"/><g fill="#fff"><rect x="24" y="24" width="20" height="20" rx="4"/><rect x="56" y="24" width="20" height="20" rx="4" opacity=".55"/><rect x="24" y="56" width="20" height="20" rx="4" opacity=".55"/><rect x="56" y="56" width="20" height="20" rx="4"/></g></g>
  <text x="136" y="112" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="900" font-size="88" letter-spacing="2" fill="#fff">PIX<tspan fill="#A78BFA">O</tspan></text></svg>`;

(async () => {
  const browser = await chromium.launch();
  const shot = async (svg, w, h, out, scale = 1, transparent = false) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.setContent(`<body style="margin:0;background:${transparent ? 'transparent' : '#171717'}">${svg}</body>`);
    await page.screenshot({ path: path.join(ROOT, out), omitBackground: transparent });
    await page.close();
  };
  fs.mkdirSync(path.join(ROOT, 'assets/images'), { recursive: true });
  await shot(logoSvg(), 480, 160, 'assets/logo.png', 1, true);
  fs.writeFileSync(path.join(ROOT, 'assets/logo.svg'), logoSvg());
  await shot(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#8B5CF6"/><g fill="#fff"><rect x="24" y="24" width="20" height="20" rx="4"/><rect x="56" y="24" width="20" height="20" rx="4" opacity=".55"/><rect x="24" y="56" width="20" height="20" rx="4" opacity=".55"/><rect x="56" y="56" width="20" height="20" rx="4"/></g></svg>`, 64, 64, 'assets/images/favicon.png', 1, true);
  await shot(`<div style="width:1200px;height:630px;background:radial-gradient(800px 400px at 80% 0,rgba(139,92,246,.4),transparent),#171717;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Inter,Arial,sans-serif;color:#fff">${logoSvg(600, 200)}<div style="font-size:44px;font-weight:700;margin-top:8px">Play More. <span style="color:#A78BFA">Explore More.</span></div><div style="font-size:26px;color:#A3A3A3;margin-top:14px">Free online games in your browser</div></div>`, 1200, 630, 'assets/images/og-image.png');
  for (const id of Object.keys(art)) {
    await shot(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">${art[id]()}</svg>`, 640, 360, `games/${id}/thumbnail.png`);
  }
  await browser.close();
  console.log('art generated');
})();
