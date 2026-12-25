#!/usr/bin/env node
/**
 * Preview clip generator (optional)
 * ---------------------------------
 * Records a short silent gameplay clip for every game by letting a tiny "bot" play it in
 * headless Chromium, then encodes it to games/<id>/preview.webm + preview.mp4.
 * The homepage plays these clips when a visitor hovers a game card (CrazyGames/Poki style).
 *
 *   usage: node tools/make-previews.js [game-id ...]     (needs Playwright + ffmpeg)
 *
 * For your own games you can skip this and drop a preview.webm / preview.mp4
 * (about 6 seconds, 640x360, no audio) next to thumbnail.png. Without a preview file
 * the card simply shows its thumbnail with a zoom effect.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const W = 640, H = 360, SECONDS = 6;
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => Math.floor(Math.random() * n);

/* One bot per game: it receives the Playwright page and plays for ~SECONDS+1 s. */
const bots = {
  'car-racing': async p => { for (let i = 0; i < 12; i++) { const k = i % 2 ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(k); await wait(260 + rnd(160)); await p.keyboard.up(k); } },
  'puzzle': async p => { const k = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']; for (let i = 0; i < 16; i++) { await p.keyboard.press(k[rnd(4)]); await wait(380); } },
  'bike-racing': async p => { for (let i = 0; i < 9; i++) { await p.keyboard.press(' '); await wait(520 + rnd(260)); } },
  'snake': async p => { const k = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']; for (let i = 0; i < 12; i++) { await p.keyboard.press(k[i % 4]); await wait(520); } },
  'space-shooter': async p => { for (let i = 0; i < 70; i++) { const x = 320 + Math.sin(i / 5) * 90, y = 250 + Math.cos(i / 7) * 30; await p.mouse.move(x, y); await wait(95); } },
  'memory-match': async p => { const n = [...Array(16).keys()].sort(() => Math.random() - .5); for (const i of n.slice(0, 10)) { await p.locator('.card').nth(i).click({ timeout: 800 }).catch(() => {}); await wait(520); } },
  'pong': async p => { for (let i = 0; i < 70; i++) { await p.mouse.move(60, 180 + Math.sin(i / 4) * 110); await wait(95); } },
  'tic-tac-toe': async p => { const o = [4, 0, 2, 6, 8, 1, 3, 5, 7]; for (const i of o) { await p.locator('.cell').nth(i).click({ timeout: 800 }).catch(() => {}); await wait(620); } },
  'connect-four': async p => { for (let i = 0; i < 10; i++) { await p.locator('.col').nth([3, 2, 4, 3, 1, 5, 3, 4, 2, 3][i]).click({ timeout: 800 }).catch(() => {}); await wait(750); } },
  'farm-clicker': async p => { for (let i = 0; i < 45; i++) { await p.locator('#field').click({ position: { x: 60 + rnd(200), y: 40 + rnd(120) }, timeout: 800 }).catch(() => {}); await wait(120); } },
  'maze-runner': async p => { const k = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']; for (let i = 0; i < 50; i++) { await p.keyboard.press(k[rnd(4)]); await wait(130); } },
  'ninja-dash': async p => { for (let i = 0; i < 8; i++) { await p.keyboard.press(' '); await wait(650); if (i % 3 === 2) { await p.keyboard.down('ArrowDown'); await wait(350); await p.keyboard.up('ArrowDown'); } } }
};

(async () => {
  const only = process.argv.slice(2);
  const ids = Object.keys(bots).filter(id => !only.length || only.includes(id));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixo-prev-'));
  const browser = await chromium.launch();
  const base = 'file://' + ROOT + '/games/';
  for (const id of ids) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
    const page = await ctx.newPage();
    await page.goto(base + id + '/game.html');
    await wait(500);
    await page.mouse.move(W / 2, H / 2);
    await Promise.race([bots[id](page).catch(() => {}), wait((SECONDS + 1) * 1000)]);
    const raw = await page.video().path();
    await ctx.close();
    const out = path.join(ROOT, 'games', id);
    // skip the first 0.6s (page load), keep SECONDS seconds, silent, small
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', raw, '-t', String(SECONDS), '-an', '-vf', 'fps=30,scale=640:360',
      '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-deadline', 'good', '-cpu-used', '4', path.join(out, 'preview.webm')]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', raw, '-t', String(SECONDS), '-an', '-vf', 'fps=30,scale=640:360',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'preview.mp4')]);
    console.log('preview ok:', id, (fs.statSync(path.join(out, 'preview.webm')).size / 1024) | 0, 'KB webm');
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})();
