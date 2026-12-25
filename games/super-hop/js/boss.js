/* Super Hop – boss fights, projectiles and hazards. */
(function () {
  const SH = window.SH, A = SHArt, Au = SHAudio, LV = SHLevels, TAU = Math.PI * 2;
  const X = () => SH.api, G = SH.G;
  const BD = {
    gumblob: { w: 120, h: 100, hp: 3, sp: 110, title: 'KING GUMBLOB' }, barkus: { w: 100, h: 130, hp: 4, sp: 90, title: 'ELDER BARKUS' },
    scarab: { w: 130, h: 80, hp: 5, sp: 120, title: 'PHARAOH SCARAB' }, yeti: { w: 120, h: 140, hp: 5, sp: 100, title: 'GLACIER YETI' },
    gemhorn: { w: 130, h: 100, hp: 6, sp: 110, title: 'GEMHORN THE BURROWER' }, drake: { w: 150, h: 120, hp: 6, sp: 100, title: 'MAGMA DRAKE' },
    roc: { w: 110, h: 90, hp: 7, sp: 150, title: 'THUNDER ROC', fly: true }, nocturne: { w: 100, h: 140, hp: 9, sp: 130, title: 'LORD NOCTURNE', fly: true }
  };
  const ATK = {
    gumblob: [['walk', 'jump'], ['walk', 'jump', 'charge'], ['jump', 'charge', 'jump', 'charge']],
    barkus: [['walk', 'roots', 'acorns'], ['roots', 'acorns', 'slam'], ['roots', 'summon', 'slam', 'acorns']],
    scarab: [['dash', 'sand'], ['dash', 'sand', 'summon'], ['dash', 'sand', 'dash', 'summon']],
    yeti: [['walk', 'ice', 'slam'], ['ice', 'icerain', 'slam'], ['icerain', 'ice', 'jump', 'slam']],
    gemhorn: [['charge', 'rain'], ['charge', 'rain', 'shards'], ['charge', 'shards', 'rain', 'jump']],
    drake: [['walk', 'breath', 'fireballs'], ['breath', 'geyser', 'jump'], ['geyser', 'breath', 'fireballs', 'jump']],
    roc: [['hover', 'zap', 'dive'], ['hover', 'zap', 'dive', 'dive'], ['zap', 'dive', 'zap', 'dive']],
    nocturne: [['teleport', 'orbs'], ['teleport', 'orbs', 'summon'], ['teleport', 'orbs', 'orbs', 'summon']]
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const toward = b => (G.P.x + G.P.w / 2 > b.x + b.w / 2) ? 1 : -1;
  const pm = b => 1 + 0.28 * (b.phase - 1);

  function spawnBoss() {
    const { T, H } = X(), rt = G.main, sp = rt.spec.boss, d = BD[sp.kind], floorY = rt.base;
    const b = { k: 'boss', kind: sp.kind, x: sp.a1 * T - d.w - 80, y: floorY - d.h, w: d.w, h: d.h, vx: 0, vy: 0, dir: -1, hp: d.hp, maxHp: d.hp, title: d.title, sp: d.sp, fly: d.fly, state: 'intro', st: 0, dur: 1.6, hurtT: 0, phase: 1, dying: false, squash: 1, atk: 0, floorY, a0: sp.a0 * T, a1: sp.a1 * T, vuln: true, shield: false, alpha: 1, onGround: false, active: true, dt: 0 };
    rt.ents.push(b); G.boss = b; Au.sfx('roar'); G.shake = 0.6;
    if (b.kind === 'nocturne') { b.y = floorY - d.h - 30; b.shield = true; }
  }
  SH.arenaCheck = function () {
    const { T } = X(), rt = G.main, sp = rt.spec.boss;
    if (G.cur !== rt || !sp) return;
    if (!G.arenaLocked && !G.bossDone && G.P.x > (sp.a0 + 2) * T) {
      G.arenaLocked = true; const gh = rt.th.base; for (let r = 0; r < gh; r++) rt.g[r][sp.a0 - 1] = 3;
      spawnBoss(); if (!G.demo) Au.music('boss');
    }
  };
  SH.killBoss = function () { if (G.boss && !G.boss.dying) { G.boss.hp = 0; dmg(G.boss, 0.0001, true); } };

  function setState(b, s) {
    b.state = s; b.st = 0; b.sub = ''; b.pose = ''; b.did = 0; b.vuln = true; b.shield = false;
    const p = pm(b);
    switch (s) {
      case 'walk': b.dur = rnd(1.3, 2.0); break;
      case 'stun': b.dur = 1.4; b.vx = 0; break;
      case 'hurt': b.dur = 0.7; b.vx = 0; break;
      case 'charge': b.dur = 3; b.sub = 'wind'; b.vx = 0; break;
      case 'dash': b.dur = 3; b.sub = 'wind'; b.vx = 0; break;
      case 'jump': b.dur = 3; b.sub = 'wind'; b.vx = 0; break;
      case 'roots': b.dur = 2.2; break; case 'acorns': b.dur = 2.4; break; case 'slam': b.dur = 1.8; b.sub = 'wind'; break;
      case 'summon': b.dur = 1.8; break; case 'sand': b.dur = 2.0; break; case 'ice': b.dur = 2.2; break; case 'icerain': b.dur = 3.2; break;
      case 'rain': b.dur = 3.2; break; case 'shards': b.dur = 2.0; break; case 'breath': b.dur = 2.4; break; case 'fireballs': b.dur = 2.4; break;
      case 'geyser': b.dur = 2.6; break; case 'hover': b.dur = rnd(2, 2.8) / p; if (b.kind === 'nocturne') b.dur = 1; break; case 'zap': b.dur = 2.0; break; case 'dive': b.dur = 6; b.sub = 'wind'; break;
      case 'teleport': b.dur = 1.0; b.vuln = false; b.shield = true; break; case 'orbs': b.dur = 2.4; b.pose = 'cast'; break;
      case 'intro': b.dur = 1.6; break;
    }
    if (b.kind === 'nocturne' && (s === 'teleport')) { b.vuln = false; b.shield = true; }
    if (b.kind === 'roc' && s !== 'stun') { b.vuln = false; }
    if (b.kind === 'nocturne' && (s === 'orbs' || s === 'summon')) { b.pose = 'cast'; b.vuln = true; b.shield = false; }
    if (b.kind === 'nocturne' && s === 'hover') { b.vuln = false; b.shield = true; }
    if (s === 'jump' || s === 'charge') Au.sfx('roar');
  }
  function next(b) {
    const list = ATK[b.kind][b.phase - 1]; const s = list[b.atk++ % list.length]; setState(b, s);
  }
  function proj(o) { const e = Object.assign({ k: 'proj', w: o.r * 2, h: o.r * 2, vx: 0, vy: 0, g: 0, life: 4, t: 0 }, o); G.cur.ents.push(e); return e; }
  function minion(b, type, x, y) { const { mkEnt } = X(); const e = mkEnt({ t: type, c: 0, r: 0, range: 4 }, G.main); e.x = x; e.y = y; e.active = true; e.minion = true; if (type === 'bat') { e.x0 = x; e.y0 = y; e.range = 300; } G.cur.ents.push(e); X().burst(x + 20, y + 20, 10, '#c8a0ff', 200); }
  function wave(b, dir) { proj({ kind: 'wave', x: b.x + b.w / 2, y: b.floorY - 30, r: 15, vx: dir * 330 * pm(b), life: 3.5, col: b.kind }); }

  function dmg(b, n, force) {
    if (b.dying || (b.hurtT > 0 && !force)) return false;
    b.hp -= n; b.hurtT = 1.1; Au.sfx('bossHit'); G.shake = 0.35; X().burst(b.x + b.w / 2, b.y + b.h * 0.4, 18, '#fff', 320);
    X().popText(b.x + b.w / 2, b.y - 10, b.hp > 0 ? 'HIT!' : '', '#ffe070');
    if (b.hp <= 0) { b.dying = true; b.st = 0; b.dtimer = 0; b.vx = 0; Au.sfx('bossDie'); Au.stopMusic(); G.shake = 1.2; G.cur.ents.forEach(e => { if (e.minion) X().killEnemy(e, 'flip', true); }); return true; }
    const np = b.hp / b.maxHp > 0.66 ? 1 : b.hp / b.maxHp > 0.33 ? 2 : 3;
    if (np !== b.phase) { b.phase = np; Au.sfx('roar'); }
    if (b.kind !== 'roc') setState(b, 'hurt'); else if (b.state === 'stun') { b.st = b.dur; }
    return true;
  }
  SH.bossHit = function (fb, how) {
    const b = G.boss; if (!b || b.dying || b.state === 'intro') return;
    if (fb.x > b.x && fb.x < b.x + b.w && fb.y > b.y && fb.y < b.y + b.h) { fb.del = true; if (!b.shield && b.hurtT <= 0) dmg(b, 0.5); else { Au.sfx('bump'); } }
  };

  function updBoss(b, dt) {
    const { H, T, moveX, moveY, popText, burst, dust, killEnemy } = X(), P = G.P, floorY = b.floorY;
    if (b.dying) {
      b.dtimer += dt; b.hurtT = 0; b.y += 30 * dt; if (Math.random() < 0.5) burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 4, ['#ffd24a', '#ff7a20', '#fff'][Math.random() * 3 | 0], 260);
      if (b.dtimer > 2.4) {
        b.del = true; G.boss = null; G.bossDone = true; burst(b.x + b.w / 2, b.y + b.h / 2, 60, '#ffe070', 500); G.shake = 0.8;
        X().addScore(5000, b.x + b.w / 2, b.y - 20, true); popText(b.x + b.w / 2, b.y - 60, 'BOSS DEFEATED!', '#ffe070');
        G.cur.ents.push({ k: 'portal', x: (b.a0 + b.a1) / 2, y: floorY, t: 0 }); Au.sfx('checkpoint');
      }
      return;
    }
    b.hurtT = Math.max(0, b.hurtT - dt); b.st += dt; b.squash += (1 - b.squash) * Math.min(1, dt * 10);
    const p = pm(b), dirP = toward(b);
    let hitWall = false;
    switch (b.state) {
      case 'intro': b.vx = 0; if (b.st > b.dur) next(b); break;
      case 'walk': b.dir = dirP; b.vx = b.dir * b.sp * p; break;
      case 'hurt': case 'stun': b.vx = 0; break;
      case 'charge': case 'dash':
        if (b.sub === 'wind') { b.vx = 0; b.dir = dirP; b.shakeX = Math.sin(b.st * 70) * 3; if (b.st > 0.6) { b.sub = 'go'; b.dir = dirP; Au.sfx('roar'); } }
        else { b.vx = b.dir * (b.state === 'dash' ? 560 : 470) * p; if (b.wallHit) { G.shake = 0.35; Au.sfx('slam'); setState(b, 'stun'); if (b.kind === 'gemhorn') { for (let i = 0; i < 3; i++) X().cur; } } if (b.kind === 'gemhorn' && b.sub === 'go' && Math.random() < 0.3) dust(b.x + b.w / 2, b.floorY, 1); }
        break;
      case 'jump':
        if (b.sub === 'wind') { b.vx = 0; b.squash = 0.8; if (b.st > 0.4) { b.sub = 'air'; b.vy = -960; b.vx = clampv((P.x - b.x) / 0.95, -380, 380); b.onGround = false; b.airT = 0; Au.sfx('jump'); } }
        else if (b.sub === 'air') { b.airT += dt; if (b.onGround && b.airT > 0.2) { b.sub = 'land'; b.vx = 0; b.squash = 0.7; G.shake = 0.35; Au.sfx('slam'); dust(b.x + b.w / 2, floorY, 10); if (b.phase >= 2 || b.kind === 'drake' || b.kind === 'yeti') { wave(b, 1); wave(b, -1); } b.st = Math.max(b.st, b.dur - 0.7); } }
        break;
      case 'roots': if (b.did < 3 && b.st > 0.3 + b.did * 0.5) { b.did++; const x0 = P.x + (b.did === 2 ? 0 : (b.did === 1 ? -110 : 110)); G.cur.ents.push({ k: 'haz', kind: 'spike', x: clampv(x0, b.a0 + 20, b.a1 - 70), w: 52, y: floorY - 120, h: 120, warn: 0.8, act: 0, dur: 0.5, t: 0 }); if (b.phase > 1 && b.did === 3) for (const s of [-1, 1]) G.cur.ents.push({ k: 'haz', kind: 'spike', x: clampv(P.x + s * 220, b.a0 + 20, b.a1 - 70), w: 52, y: floorY - 120, h: 120, warn: 0.9, act: 0, dur: 0.5, t: 0 }); } b.vx = 0; break;
      case 'acorns': if (b.did < 3 && b.st > 0.4 + b.did * 0.5) { b.did++; b.dir = dirP; Au.sfx('shoot'); const dx = (P.x - b.x) / 1.1; proj({ kind: 'acorn', x: b.x + b.w / 2, y: b.y + 30, r: 12, vx: clampv(dx, -420, 420), vy: -460, g: 900, life: 3 }); } b.vx = 0; break;
      case 'slam': b.vx = 0; if (b.sub === 'wind' && b.st > 0.7) { b.sub = 'hit'; G.shake = 0.4; Au.sfx('slam'); wave(b, 1); wave(b, -1); if (b.kind === 'barkus' && b.phase > 1) for (let i = 0; i < 3; i++) G.cur.ents.push({ k: 'haz', kind: 'drop', x: rnd(b.a0 + 40, b.a1 - 80), w: 36, y: 0, h: 0, warn: 0.7 + i * 0.3, act: 0, t: 0, drop: 'rock', skin: 1 }); } break;
      case 'summon': b.vx = 0; if (!b.did && b.st > 0.5) { b.did = 1; Au.sfx('roar'); const n = b.phase >= 3 ? 3 : 2; for (let i = 0; i < n; i++) minion(b, b.kind === 'scarab' ? 'beetle' : b.kind === 'nocturne' ? 'bat' : 'blob', b.a0 + 80 + i * 300, b.kind === 'nocturne' ? 120 : floorY - 80); } break;
      case 'sand': if (b.did < 3 && b.st > 0.4 + b.did * 0.3) { b.did++; b.dir = dirP; Au.sfx('shoot'); proj({ kind: 'sand', x: b.x + b.w / 2 + b.dir * 50, y: b.y + 20, r: 12, vx: b.dir * (260 + b.did * 90), vy: -520 + b.did * 60, g: 1100, life: 3 }); } b.vx = 0; break;
      case 'ice': if (b.did < 2 && b.st > 0.5 + b.did * 0.9) { b.did++; b.dir = dirP; Au.sfx('shoot'); proj({ kind: 'ice', x: b.x + b.w / 2 + b.dir * 60, y: floorY - (b.did === 1 ? 24 : 92), r: 13, vx: b.dir * 400 * p, life: 3 }); } b.vx = 0; break;
      case 'icerain': case 'rain': if (b.did < 6 && b.st > 0.25 + b.did * 0.4) { b.did++; const sk = b.state === 'icerain' ? 3 : 4; G.cur.ents.push({ k: 'haz', kind: 'drop', x: clampv(P.x + (b.did % 2 ? 1 : -1) * rnd(0, 260) , b.a0 + 20, b.a1 - 60), w: 36, y: 0, h: 0, warn: 0.75, act: 0, t: 0, drop: 'rock', skin: sk }); } b.vx = 0; break;
      case 'shards': if (b.did < 3 && b.st > 0.5 + b.did * 0.35) { b.did++; b.dir = dirP; Au.sfx('shoot'); for (const a of [-0.25, 0.05, 0.35]) proj({ kind: 'crystal', x: b.x + b.w / 2 + b.dir * 40, y: b.y + 40, r: 11, vx: b.dir * 380 * Math.cos(a), vy: -380 * Math.sin(a) * (b.did % 2 ? 1 : -0.4) - 40 * a, g: 200, life: 3 }); } b.vx = 0; break;
      case 'breath': b.vx = 0; if (b.st < 0.7) { b.dir = dirP; b.pose = ''; } else if (b.st < 1.9) { b.pose = 'breath'; if (Math.random() < 0.55) proj({ kind: 'fire', x: b.x + b.w / 2 + b.dir * 90, y: b.y + 24, r: 13, vx: b.dir * rnd(380, 520), vy: rnd(-60, 110), g: 220, life: 1.1 }); } else b.pose = ''; if (b.pose === 'breath') b.state2 = 1; break;
      case 'fireballs': if (b.did < 3 && b.st > 0.4 + b.did * 0.5) { b.did++; b.dir = dirP; Au.sfx('shoot'); proj({ kind: 'fire', x: b.x + b.w / 2 + b.dir * 70, y: b.y + 20, r: 14, vx: b.dir * (240 + b.did * 70), vy: -360, g: 1100, life: 4, bounce: 2 }); } b.vx = 0; break;
      case 'geyser': if (b.did < 4 && b.st > 0.2 + b.did * 0.45) { b.did++; const x = b.a0 + 80 + ((b.did * 2 + (b.phase % 2)) % 4) * 220 + rnd(-20, 20); G.cur.ents.push({ k: 'haz', kind: 'geyser', x: clampv(x, b.a0 + 20, b.a1 - 70), w: 56, y: 0, h: floorY, warn: 0.9, act: 0, dur: 0.8, t: 0 }); } b.vx = 0; break;
      /* flyers */
      case 'hover': { const ty = floorY - b.h - (b.kind === 'roc' ? 290 : 40); b.y += (ty - b.y) * Math.min(1, dt * 3); b.dir = dirP; const tx = P.x + P.w / 2 - b.w / 2; b.x += clampv(tx - b.x, -1, 1) * Math.min(Math.abs(tx - b.x) * 3, b.sp * p) * dt; break; }
      case 'zap': { b.vx = 0; const ty = floorY - b.h - 290; b.y += (ty - b.y) * Math.min(1, dt * 3); b.pose = b.st > 0.6 ? 'zap' : ''; if (!b.did && b.st > 0.8) { b.did = 1; Au.sfx('roar'); const px = P.x + P.w / 2; for (const o of (b.phase > 1 ? [-150, 0, 150] : [0])) G.cur.ents.push({ k: 'haz', kind: 'bolt', x: clampv(px + o - 26, b.a0 + 10, b.a1 - 60), w: 52, y: 0, h: floorY, warn: 0.7, act: 0, dur: 0.45, t: 0 }); } break; }
      case 'dive':
        if (b.sub === 'wind') { b.vx = 0; b.y += (floorY - b.h - 330 - b.y) * Math.min(1, dt * 4); b.dir = dirP; if (b.st > 0.9) { b.sub = 'go'; const dx = P.x + P.w / 2 - (b.x + b.w / 2), dy = floorY - (b.y + b.h); const L = Math.hypot(dx, dy) || 1; b.vx = dx / L * 720; b.vy = dy / L * 720; b.pose = 'dive'; b.dir = Math.sign(dx) || 1; Au.sfx('roar'); } }
        else if (b.sub === 'go') { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y + b.h >= floorY) { b.y = floorY - b.h; b.vx = 0; b.vy = 0; G.shake = 0.5; Au.sfx('slam'); dust(b.x + b.w / 2, floorY, 14); setState(b, 'stun'); b.dur = 2.4; b.vuln = true; } }
        break;
      case 'teleport': { const k = b.st / b.dur; b.alpha = k < 0.45 ? 1 - k / 0.45 : k > 0.55 ? (k - 0.55) / 0.45 : 0; if (!b.did && k >= 0.5) { b.did = 1; let nx; do { nx = rnd(b.a0 + 40, b.a1 - b.w - 40); } while (Math.abs(nx - b.x) < 200); b.x = nx; b.dir = dirP; burst(b.x + 50, b.y + 70, 18, '#c070ff', 300); } break; }
      case 'orbs': { b.alpha = 1; b.dir = dirP; if (b.did < (b.phase >= 2 ? 3 : 2) && b.st > 0.5 + b.did * 0.6) { b.did++; Au.sfx('shoot'); proj({ kind: 'orb', x: b.x + b.w / 2, y: b.y + 40, r: 13, vx: b.dir * 120, vy: -140, life: 4.5, home: 150 + b.phase * 25 }); } break; }
    }
    if (b.kind === 'nocturne' && b.state !== 'teleport') { b.alpha = 1; const ty = floorY - b.h - 30 + Math.sin(G.t * 3) * 8; b.y += (ty - b.y) * Math.min(1, dt * 5); }
    // physics
    if (!b.fly) {
      b.vy = Math.min(b.vy + 2600 * dt, 1100);
      b.wallHit = moveX(b, b.vx * dt, G.cur); moveY(b, b.vy * dt, G.cur); if (b.onGround) b.vy = 0;
      if (b.x < b.a0) { b.x = b.a0; b.wallHit = true; } if (b.x + b.w > b.a1) { b.x = b.a1 - b.w; b.wallHit = true; }
    } else { b.x = clampv(b.x, b.a0, b.a1 - b.w); }
    if (b.st >= b.dur && b.state !== 'dive' && b.state !== 'intro') {
      if (b.kind === 'roc' && b.state === 'stun') setState(b, 'hover'); else if (b.kind === 'roc' && b.state === 'hurt') setState(b, 'hover'); else next(b);
    }
    if (b.kind === 'nocturne' && b.state === 'hurt') b.alpha = 1;
    // player interaction
    if (b.state === 'intro') return;
    const hb = { x: b.x + 14, y: b.y + 8, w: b.w - 28, h: b.h - 8 };
    if (P.spinT > 0 && b.hurtT <= 0 && !b.shield) { const cx = P.x + P.w / 2, cy = P.y + P.h / 2; if (cx > b.x - 50 && cx < b.x + b.w + 50 && cy > b.y - 40 && cy < b.y + b.h + 20) dmg(b, 0.5); }
    if (X().ov(P, hb) && !P.dead && b.alpha > 0.5) {
      const stomp = P.vy > 40 && P.pb <= b.y + b.h * 0.45 + 12;
      if (stomp) { P.vy = -760; P.jumping = true; P.y = Math.min(P.y, b.y - P.h + 2); if (b.vuln && !b.shield && b.hurtT <= 0 && b.state !== 'hurt') { dmg(b, 1); if (b.kind === 'gumblob') b.squash = 0.6; } else { Au.sfx('bump'); popText(P.x, P.y - 20, b.shield ? 'SHIELDED!' : '', '#9cf'); } }
      else if (b.hurtT <= 0 || b.state === 'charge' || b.state === 'dash') X().hurtPlayer('boss');
    }
  }
  const clampv = (v, a, b) => v < a ? a : v > b ? b : v;
  SH.bossUpdate = updBoss;

  /* ---------- projectiles ---------- */
  SH.projUpdate = function (e, dt) {
    const { T, H, solid, hurtPlayer, burst, dust } = X(), P = G.P, rt = G.cur; e.t += dt; e.life -= dt;
    if (e.home && P) { const dx = P.x + P.w / 2 - e.x, dy = P.y + P.h / 2 - e.y, L = Math.hypot(dx, dy) || 1; e.vx += dx / L * e.home * dt * 2.2; e.vy += dy / L * e.home * dt * 2.2; const sp = Math.hypot(e.vx, e.vy), mx = 190; if (sp > mx) { e.vx *= mx / sp; e.vy *= mx / sp; } }
    e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    const bx = e.x - e.w / 2, by = e.y - e.h / 2;
    if (e.kind !== 'wave' && e.kind !== 'orb' && e.kind !== 'ice') { const gr = solid(rt, Math.floor(e.x / T), Math.floor((e.y + e.h / 2) / T)); if (gr && e.vy > 0) { if (e.bounce > 0) { e.bounce--; e.vy = -e.vy * 0.8; e.y -= 6; } else { e.del = true; dust(e.x, e.y + 8, 5); } } }
    if (e.kind === 'ice' || e.kind === 'wave') { if (solid(rt, Math.floor((e.x + Math.sign(e.vx) * 12) / T), Math.floor(e.y / T))) e.del = true; }
    if (e.life <= 0 || e.y > H + 60) e.del = true;
    if (Math.random() < 0.5 && (e.kind === 'fire' || e.kind === 'orb')) X().part({ type: 'flame', x: e.x, y: e.y, vx: 0, vy: -20, g: 0, life: 0.25, sz: 8, col: e.kind === 'orb' ? '#c070ff' : '#ffa030' });
    if (P.spinT > 0 && e.kind !== 'wave' && Math.hypot(P.x + P.w / 2 - e.x, P.y + P.h / 2 - e.y) < 66) { e.del = true; burst(e.x, e.y, 8, '#fff', 200); Au.sfx('hit'); return; }
    if (!P.dead && X().ov(P, { x: bx + 3, y: by + 3, w: e.w - 6, h: e.h - 6 })) { hurtPlayer('proj'); if (!G.god && e.kind !== 'wave' && !G.demo) e.del = true; }
  };
  SH.drawProj = function (g, e, t) {
    g.save(); g.translate(e.x, e.y); const r = e.r;
    switch (e.kind) {
      case 'acorn': g.rotate(t * 8); g.fillStyle = '#8a5a2a'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#5a3a18'; g.beginPath(); g.arc(0, -r * 0.4, r * 0.8, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); break;
      case 'sand': g.fillStyle = '#e8c070'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-3, -3, 4, 0, TAU); g.fill(); g.strokeStyle = '#8a5a20'; g.lineWidth = 2; g.stroke(); break;
      case 'ice': g.rotate(Math.sign(e.vx) > 0 ? 0 : Math.PI); g.fillStyle = A.lin(g, -20, 0, 20, 0, [[0, '#d8f4ff'], [1, '#5aa8e8']]); g.beginPath(); g.moveTo(26, 0); g.lineTo(-18, -12); g.lineTo(-10, 0); g.lineTo(-18, 12); g.closePath(); g.fill(); g.strokeStyle = '#1a4a8a'; g.lineWidth = 2; g.stroke(); break;
      case 'crystal': g.rotate(t * 5); g.fillStyle = '#ff70c0'; g.shadowColor = '#ff70c0'; g.shadowBlur = 12; g.beginPath(); g.moveTo(0, -r * 1.3); g.lineTo(r, 0); g.lineTo(0, r * 1.3); g.lineTo(-r, 0); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); break;
      case 'fire': g.fillStyle = A.rad(g, 0, 0, 1, r * 1.8, [[0, '#fff6a0'], [0.4, '#ff9a30'], [1, 'rgba(255,60,0,0)']]); g.beginPath(); g.arc(0, 0, r * 1.8, 0, TAU); g.fill(); break;
      case 'orb': g.fillStyle = A.rad(g, 0, 0, 1, r * 2, [[0, '#fff'], [0.35, '#c070ff'], [1, 'rgba(120,40,200,0)']]); g.beginPath(); g.arc(0, 0, r * 2, 0, TAU); g.fill(); break;
      case 'wave': { const d = Math.sign(e.vx) || 1; g.scale(d, 1); g.fillStyle = e.col === 'drake' ? '#ff7a20' : e.col === 'yeti' ? '#9ad8ff' : '#e8d0ff'; g.beginPath(); g.moveTo(-18, 15); g.quadraticCurveTo(-4, -22, 20, 15); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke(); break; }
    }
    g.restore();
  };
  SH.drawHaz = function (g, e, t, rt) {
    const T = 48, H = 576;
    if (e.warn > 0) {
      const fl = ((t * 14) | 0) % 2;
      if (e.kind === 'drop') { g.fillStyle = fl ? 'rgba(255,80,80,.9)' : 'rgba(255,200,80,.9)'; g.beginPath(); g.moveTo(e.x + 18, 38 + Math.sin(t * 30) * 2); g.lineTo(e.x + 4, 14); g.lineTo(e.x + 32, 14); g.fill(); g.strokeStyle = 'rgba(255,100,100,.25)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(e.x + 18, 40); g.lineTo(e.x + 18, rt.base); g.stroke(); g.setLineDash([]); }
      else { g.fillStyle = fl ? 'rgba(255,60,60,.35)' : 'rgba(255,200,60,.28)'; const y0 = e.kind === 'spike' ? e.y + e.h - 14 : rt.base - 14; g.fillRect(e.x, y0, e.w, 14); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(e.x + e.w / 2 - 3, y0 - 14, 6, 8); g.fillRect(e.x + e.w / 2 - 3, y0 - 3, 6, 4); }
      return;
    }
    if (e.kind === 'spike') { g.fillStyle = A.lin(g, e.x, 0, e.x + e.w, 0, [[0, '#6a4220'], [0.5, '#b07a3c'], [1, '#6a4220']]); g.beginPath(); g.moveTo(e.x, e.y + e.h); g.lineTo(e.x + e.w / 2, e.y); g.lineTo(e.x + e.w, e.y + e.h); g.closePath(); g.fill(); g.strokeStyle = '#2a1a0a'; g.lineWidth = 3; g.stroke(); }
    else if (e.kind === 'geyser') { g.fillStyle = A.lin(g, 0, 0, 0, e.h, [[0, 'rgba(255,230,120,.95)'], [1, 'rgba(255,70,10,.9)']]); g.fillRect(e.x + Math.sin(t * 40) * 2, e.y, e.w, e.h); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(e.x + 14, e.y, 12, e.h); }
    else if (e.kind === 'bolt') { g.strokeStyle = '#fff8b0'; g.lineWidth = 8; g.shadowColor = '#ffe040'; g.shadowBlur = 18; g.beginPath(); let x = e.x + e.w / 2, y = 0; g.moveTo(x, y); while (y < e.h) { y += 40; x = e.x + e.w / 2 + (Math.random() - 0.5) * 36; g.lineTo(x, y); } g.stroke(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,160,.25)'; g.fillRect(e.x, 0, e.w, e.h); }
  };
})();
