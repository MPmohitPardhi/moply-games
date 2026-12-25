/* Super Hop – autoplay bot: powers the menu attract mode, the preview video and the automated level tests. */
(function () {
  const SH = window.SH, st = { jt: 0, cool: 0, lastX: 0, stuck: 0, runLock: 0, runFlag: true };
  SH.botSim = (P, rt, h, r) => sim(P, rt, h, r);
  SH.botReset = () => { st.jt = 0; st.cool = 0; st.lastX = 0; st.stuck = 0; st.runLock = 0; st.runFlag = true; };
  /* physics look-ahead (mirrors updPlayer): returns {ok, why} for "hold right, jump with `hold` seconds of hold, run or walk" */
  function sim(P, rt, hold, run) {
    const { moveX, moveY, tileAt, T, ROWS } = SH.api, dt = 1 / 60, maxSp = run ? 380 : 250;
    const s = { x: P.x, y: P.y, w: P.w, h: P.h, vx: P.vx, vy: P.vy, onGround: true, dropT: 0 };
    const plats = rt.ents.filter(e => e.k === 'plat' && e.kind === 'fall');
    let t = 0, jumped = false, air = false, blocked = false, airT = 0;
    const horizon = hold > 0 ? 2.2 : 1.1;
    while (t < horizon) {
      if (s.vx < maxSp) s.vx = Math.min(maxSp, s.vx + (s.onGround ? 2500 : 1800) * dt);
      if (!jumped && hold > 0) { s.vy = -(780 + Math.abs(s.vx) * 0.07); jumped = true; air = true; s.onGround = false; }
      const holding = jumped && t < hold, gr = s.vy < 0 ? (holding ? 1900 : 3600) : 2700;
      s.vy = Math.min(s.vy + gr * dt, 900);
      if (moveX(s, s.vx * dt, rt)) { if (s.vx > 100) blocked = true; s.vx = 0; }
      const pf = s.y + s.h;
      moveY(s, s.vy * dt, rt, true);
      if (!s.onGround && s.vy >= 0) for (const e of plats) if (e.state !== 'gone' && s.x + s.w > e.x + 3 && s.x < e.x + e.w - 3 && pf <= e.y + 9 && s.y + s.h >= e.y - 1) { s.y = e.y - s.h; s.vy = 0; s.onGround = true; break; }
      t += dt; if (air) airT += dt;
      if (s.y > ROWS * T + 10) return { ok: false, why: 'pit' };
      const r0 = Math.floor(s.y / T), r1 = Math.floor((s.y + s.h - 1) / T), c0 = Math.floor((s.x + 6) / T), c1 = Math.floor((s.x + s.w - 7) / T);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(rt, c, r) === 14 && s.y + s.h > r * T + 18) return { ok: false, why: 'spike' };
      if (blocked && hold === 0) return { ok: false, why: 'wall' };
      if (hold > 0 && airT > 0.12 && s.onGround) {
        // landed: must have made progress, and not be standing on a spike row / above a pit edge immediately
        const below = tileAt(rt, Math.floor((s.x + s.w / 2) / T), Math.floor((s.y + s.h + 2) / T));
        return { ok: s.x > P.x + 30 && below !== 14 && !blocked, why: blocked ? 'wall' : 'land', lx: +(s.x / T).toFixed(1), ly: +(s.y / T).toFixed(2) };
      }
    }
    if (hold > 0) return { ok: false, why: 'air' };
    return { ok: s.x > P.x + 40 && !blocked, why: 'run' };
  }
  SH.botInput = function () {
    const { G, T, ROWS, solid, tileAt, DT } = SH.api, P = G.P, rt = G.cur, o = { right: 1, run: 1, left: 0, jump: 0, up: 0, down: 0, special: 0 };
    if (!P || P.pipeT || P.dead) return o;
    st.cool -= DT;
    const portal = rt.ents.find(e => e.k === 'portal');
    if (portal) { const dx = portal.x - (P.x + P.w / 2); o.right = dx > 10 ? 1 : 0; o.left = dx < -10 ? 1 : 0; o.run = Math.abs(dx) > 120 ? 1 : 0; return o; }
    if (st.jt > 0) { st.jt -= DT; o.jump = 1; }
    if (P.climbing) { o.up = 1; o.right = 0; o.run = 0; return o; }
    st.hold = 0; if (st.runLock > 0) st.runLock -= DT;
    const feet = P.y + P.h, fr = Math.floor((feet - 1) / T), cx = P.x + P.w / 2, right = P.x + P.w, row = Math.floor(feet / T);
    let need = false, wait = false, enemyNeed = false;
    const jump = (hold) => { if (P.grounded && st.cool <= 0) { st.jt = hold || 0.42; o.jump = 1; st.cool = (hold || 0.42) + 0.1; } };
    if (P.grounded) {
      const look = Math.max(56, Math.abs(P.vx) * 0.24);
      const hp = (P.riding && P.riding.kind === 'h') ? P.riding : rt.ents.find(e => e.k === 'plat' && e.kind === 'h' && e.state !== 'gone' && Math.abs(e.y - feet) < 30 && e.x0 - right < 150 && e.x0 + e.range + e.w > right - 20);
      const gAt = (px) => { const c = Math.floor(px / T); for (let r = row; r < ROWS; r++) { const t = tileAt(rt, c, r); if (SH.api.SOL[t] || t === 13) return true; } return c >= rt.cols; };
      if (hp && P.riding === hp) {
        const rowG = Math.floor(hp.y / T); let far = -1; for (let c = Math.floor((hp.x + hp.w) / T); c < rt.cols; c++) if (SH.api.SOL[tileAt(rt, c, rowG)]) { far = c * T; break; }
        o.run = 0; o.right = (far > 0 && far - (hp.x + hp.w) < 12) ? 1 : 0; st.hold = 1;
      } else if (hp) {
        if (!gAt(right + 22)) { o.run = 0; const edge = Math.floor((right + 22) / T) * T, near = hp.x <= edge + 22 && hp.x + hp.w > edge + 44; o.right = (near || edge - right > 10) ? 1 : 0; st.hold = 1; }
        else { if (!gAt(right + 120)) o.run = 0; for (let r = Math.floor(P.y / T); r <= fr; r++) { const c = Math.floor((right + 10) / T), t = tileAt(rt, c, r); if (SH.api.SOL[t] || t === 14) need = true; } }
      } else {
        // planner: simulate real physics; jump only when running on would fail
        const hpFar = rt.ents.some(e => e.k === 'plat' && e.kind === 'h' && e.state !== 'gone' && Math.abs(e.y - feet) < 30 && e.x0 - right < 520 && e.x0 + e.range + e.w > right);
        if (hpFar) o.run = 0;
        const base = hpFar ? { ok: true } : sim(P, rt, 0, true);
        if (!base.ok && st.cool <= 0) {
          const cands = [[0.5, true], [0.32, true], [0.2, true], [0.5, false], [0.32, false], [0.2, false], [0.12, false], [0.07, false]];
          let pick = null;
          for (const c of cands) { const r = sim(P, rt, c[0], c[1]); if (r.ok) { pick = c; break; } }
          if (pick) { st.jt = pick[0]; o.jump = 1; st.cool = pick[0] + 0.1; st.runLock = pick[0] + 1.2; st.runFlag = pick[1]; }
          else if (base.why === 'wall') { need = true; }
        }
      }
      // enemies (demo)
      for (const e of rt.ents) if (e.k === 'enemy' && e.state !== 'dying' && e.state !== 'squash' && e.active && !e.hide) { const dx = e.x - right; if (dx > -10 && dx < 150 && Math.abs(e.y + e.h - feet) < 70 && e.type !== 'fish' && e.type !== 'crusher' && e.type !== 'spider' && e.type !== 'bat') enemyNeed = true; }
      // vines
      for (const v of rt.vines) { const dx = v.x - cx; if (dx > -14 && dx < 260 && P.y + P.h > v.y + 100) { const tall = solid(rt, Math.floor((right + 30) / T), fr - 3) || dx < 220; if (tall) { if (Math.abs(dx) > 8) { o.run = 0; o.right = dx > 0 ? 1 : 0; o.left = dx < 0 ? 1 : 0; } else { o.up = 1; o.right = 0; o.run = 0; } need = false; } } }
    }
    if (need) jump();
    let gapAhead = false;
    for (let k = 0; k <= 9 && !gapAhead; k++) { const c = Math.floor(right / T) + k; let gr = false; for (let r = row; r < ROWS; r++) { const t = tileAt(rt, c, r); if (SH.api.SOL[t] || t === 13) { gr = true; break; } } if (!gr && c < rt.cols) gapAhead = true; }
    if (enemyNeed && !gapAhead && !st.hpNear && P.grounded && st.cool <= 0 && !need) {
      for (const c of [[0.32, true], [0.5, true], [0.32, false], [0.2, false]]) { const r = sim(P, rt, c[0], c[1]); if (r.ok) { st.jt = c[0]; o.jump = 1; st.cool = c[0] + 0.1; st.runLock = c[0] + 1.2; st.runFlag = c[1]; break; } }
    }
    if (st.runLock > 0 && !st.hold) o.run = st.runFlag ? 1 : 0;
    // keep holding right while airborne
    if (!P.grounded) o.right = P.riding ? o.right : 1;
    // stuck detection
    if (Math.abs(P.x - st.lastX) < 1.5 && !st.hold && !P.riding) { st.stuck += DT; if (st.stuck > 2.2) { jump(0.45); } if (st.stuck > 4) { o.left = 1; o.right = 0; } if (st.stuck > 4.6) st.stuck = 0; } else { st.stuck = 0; }
    st.lastX = P.x;
    return o;
  };

  /* ---------- automated test run (used by test harness) ---------- */
  SH.testRun = function (w, l, maxSec) {
    const { G, DT } = SH.api; G.demo = false; G.god = true; G.botForce = true; G.trans = null; SH.botReset();
    let done = false; const saveH = G.hooks.complete; G.hooks.complete = () => { done = true; };
    G.lives = 5; G.load(w, l); G.state = 'play'; G.introT = 9; const steps = Math.floor(maxSec / DT); let bossKilled = false, i = 0, maxX = 0, errs = 0; const deaths = [];
    for (; i < steps; i++) {
      try { G.update(DT); } catch (e) { errs++; if (errs < 3) console.error('upd err', e.stack || e); if (errs > 20) break; }
      if (G.P) maxX = Math.max(maxX, G.P.x);
      if (G.boss && !bossKilled && G.boss.state !== 'intro') { for (let k = 0; k < 600; k++) { G.update(DT); } SH.killBoss(); bossKilled = true; }
      if (G.state === 'dying' || (G.P && G.P.y > 700)) { deaths.push([Math.round(G.P.x / 48), Math.round(G.P.y / 48)]); const sp = G.checkpoint || { x: G.main.spec.spawn.c * 48 + 8, y: G.main.spec.spawn.r * 48 - 46 }; G.state = 'play'; G.P.dead = false; G.cur = G.main; G.P.x = sp.x; G.P.y = sp.y; G.P.vx = 0; G.P.vy = 0; G.P.pipeT = 0; G.pipeAnim = null; SH.botReset(); if (deaths.length > 12) break; }
      if (done || G.state === 'complete') break;
    }
    G.hooks.complete = saveH; G.botForce = false;
    return { w, l, done: done || G.state === 'complete', sec: +(i * DT).toFixed(1), x: Math.round(maxX), cols: G.main.cols * 48, err: errs, state: G.state, boss: bossKilled, deaths: deaths.slice(0, 6) };
  };
  /* boss smoke test: boss fights random input for N seconds, no exceptions */
  SH.bossSmoke = function (w, secs) {
    const { G, DT, T } = SH.api; G.demo = false; G.god = true; G.botForce = false; G.trans = null; G.load(w, 5); G.state = 'play'; G.introT = 9;
    G.P.x = (G.main.spec.boss.a0 + 4) * T; G.P.y = G.main.base - 60; G.cam.x = G.main.spec.boss.a0 * T - 8; let errs = 0, hits = 0, last = 0;
    const keysState = { right: 0, left: 0, jump: 0, run: 0, special: 0, up: 0, down: 0 };
    for (let i = 0; i < secs / DT; i++) {
      if (i % 90 === 0) { keysState.right = Math.random() < 0.5; keysState.left = !keysState.right; keysState.jump = Math.random() < 0.5; keysState.special = Math.random() < 0.3; }
      SH.fakeInput = keysState; try { G.update(DT); } catch (e) { errs++; if (errs < 3) console.error(e.stack || e); }
      if (G.boss) { last = G.boss.hp; }
      if (G.state === 'dying') { G.state = 'play'; G.P.dead = false; }
      const b = G.boss; if (b && !b.dying && i % 700 === 0 && i > 0 && SH.api && b.hurtT <= 0 && b.vuln) { b.hp -= 0; }
    }
    return { w, errs, bossHp: last, state: G.state };
  };
})();
