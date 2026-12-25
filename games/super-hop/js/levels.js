/* Super Hop – themes + deterministic level generator (8 worlds x 6 levels). */
(function () {
  const T = 48, ROWS = 12;
  const THEMES = [
    { name: 'Green Kingdom', sub: 'Sunny hills and friendly meadows', style: 'grass', sky: ['#4aa6ff', '#c8efff'], g: { top: '#5ccf3a', lt: '#9bf06a', dk: '#2f9a2a', fill: '#a0663a', fd: '#6e4120', peb: '#cf985e' }, brick: ['#e0803c', '#8a3b18'], hard: ['#b4b4c4', '#6e6e82'], liquid: { a: '#46b4ff', b: '#1d72d6', type: 'water' }, parts: 'none', dark: 0, music: 'w0', base: 10, color: '#4fcf3a', pool: ['blob', 'frog', 'beetle', 'bat'], decor: ['bush', 'tree', 'flower', 'bush', 'rock'], names: ['Sunny Meadow', 'Hopping Hills', 'Cliffside Trail', 'Coin Cloud', 'Hidden Hollow', "Gumblob's Keep"] },
    { name: 'Mystic Forest', sub: 'Giant trees, vines and hidden pipes', style: 'moss', sky: ['#1a5c46', '#8fd8a0'], g: { top: '#46b84e', lt: '#8fe27a', dk: '#1f7036', fill: '#5d3c26', fd: '#3a2416', peb: '#8a6a44' }, brick: ['#b47a3c', '#64401e'], hard: ['#8a9a82', '#56664e'], liquid: { a: '#3ec8a0', b: '#117a6a', type: 'water' }, parts: 'firefly', dark: 0, music: 'w1', base: 10, color: '#2fa060', pool: ['blob', 'bat', 'frog', 'beetle'], decor: ['bigtree', 'mushroom', 'fern', 'bush', 'bigtree'], names: ['Whispering Woods', 'Vine Canopy', 'Heartwood Maze', 'Firefly Bonus', 'Elder Secret', "Barkus' Grove"] },
    { name: 'Desert Kingdom', sub: 'Ancient ruins and scorching sands', style: 'sand', sky: ['#ff9a3c', '#ffeaa8'], g: { top: '#f6d98c', lt: '#fff0b8', dk: '#d9a448', fill: '#d9a35a', fd: '#b07a38', peb: '#f2cf86' }, brick: ['#e6b568', '#a8742c'], hard: ['#cfa970', '#8d6a3a'], liquid: null, parts: 'dust', dark: 0, music: 'w2', base: 10, color: '#e8a53a', pool: ['blob', 'beetle', 'spiky', 'bat'], decor: ['cactus', 'ruin', 'rock', 'cactus', 'palm'], names: ['Dune Run', 'Sandstone Ruins', 'Scorpion Pass', 'Treasure Dunes', 'Pharaoh Vault', "Scarab Pyramid"] },
    { name: 'Frozen Kingdom', sub: 'Slippery ice and snowy peaks', style: 'snow', sky: ['#78b0ff', '#eaf6ff'], g: { top: '#ffffff', lt: '#ffffff', dk: '#c4def2', fill: '#6d8fb5', fd: '#44668c', peb: '#a8c8e8' }, brick: ['#9ad8ff', '#4d9bd6'], hard: ['#90b4da', '#5b7fa8'], liquid: { a: '#8ad0ff', b: '#2a5fb0', type: 'water' }, parts: 'snow', dark: 0, music: 'w3', base: 10, ice: true, color: '#6cc0ff', pool: ['blob', 'frog', 'spiky', 'bat'], decor: ['pine', 'pine', 'snowman', 'rock', 'pine'], names: ['Snowfall Trail', 'Slippery Slopes', 'Icicle Caverns', 'Snowflake Bonus', 'Frostbite Secret', "Yeti Summit"] },
    { name: 'Underground Kingdom', sub: 'Dark caves, crystals and rivers', style: 'rock', sky: ['#120d1c', '#2e2248'], g: { top: '#7a7a96', lt: '#a8a8c4', dk: '#4a4a62', fill: '#3e3b52', fd: '#272538', peb: '#5a5878' }, brick: ['#80604a', '#40291d'], hard: ['#5c5c74', '#34344a'], liquid: { a: '#38d0c0', b: '#0a6a7a', type: 'water' }, parts: 'drip', dark: 0.5, music: 'w4', base: 10, color: '#8a6ad8', pool: ['blob', 'spider', 'spiky', 'beetle'], decor: ['crystal', 'stalag', 'crystal', 'rock', 'mushroom'], names: ['Cave Mouth', 'Crystal Tunnels', 'Underground River', 'Gem Bonus', 'Hidden Chamber', "Gemhorn's Den"] },
    { name: 'Lava Kingdom', sub: 'Volcanoes, lava pits and falling rocks', style: 'lava', sky: ['#3a0c0c', '#d2501c'], g: { top: '#5a4646', lt: '#8a7070', dk: '#2e2222', fill: '#2c2020', fd: '#180f0f', peb: '#ff6a20' }, brick: ['#9a4430', '#3a1510'], hard: ['#6a5252', '#322424'], liquid: { a: '#ffc040', b: '#e03a10', type: 'lava' }, parts: 'ember', dark: 0.12, music: 'w5', base: 10, color: '#ff6a2a', pool: ['blob', 'beetle', 'spiky', 'bat'], decor: ['vent', 'rock', 'stalag', 'vent', 'rock'], names: ['Ember Trail', 'Magma Bridges', 'Volcano Core', 'Fire Coin Bonus', 'Obsidian Secret', "Drake's Crater"] },
    { name: 'Sky Kingdom', sub: 'Floating islands above the clouds', style: 'sky', sky: ['#2a86ff', '#dcf4ff'], g: { top: '#7de060', lt: '#b4ff90', dk: '#3fa83a', fill: '#c9a06a', fd: '#946a3c', peb: '#e0c090' }, brick: ['#f2c0d8', '#b86a98'], hard: ['#e8eef8', '#9aaac8'], liquid: null, parts: 'none', dark: 0, music: 'w6', base: 8, color: '#58b8ff', pool: ['blob', 'bat', 'frog', 'beetle'], decor: ['cloudpuff', 'flower', 'bush', 'cloudpuff'], names: ['Cloud Steps', 'Windy Isles', 'Stormy Skybridge', 'Rainbow Bonus', 'Hidden Island', "Roc's Nest"] },
    { name: 'Shadow Castle', sub: 'Dark traps and the final boss', style: 'castle', sky: ['#100820', '#4a2a70'], g: { top: '#6a5a8c', lt: '#9a88c0', dk: '#3a2e56', fill: '#2e2646', fd: '#1a142c', peb: '#4a3e6c' }, brick: ['#7a58a8', '#2c1a4a'], hard: ['#54546e', '#26263a'], liquid: { a: '#d060ff', b: '#6a1ab0', type: 'toxic' }, parts: 'bat', dark: 0.3, music: 'w7', base: 10, color: '#a060ff', pool: ['blob', 'spiky', 'bat', 'beetle'], decor: ['torch', 'banner', 'torch', 'pillar', 'rock'], names: ['Castle Gates', 'Haunted Halls', 'Trap Corridor', 'Phantom Bonus', 'Dark Secret', "Nocturne's Throne"] }
  ];
  const TYPES = ['Easy', 'Medium', 'Difficult', 'Bonus', 'Secret', 'Boss'];
  const BOSSES = ['gumblob', 'barkus', 'scarab', 'yeti', 'gemhorn', 'drake', 'roc', 'nocturne'];
  const TIMES = [300, 320, 350, 140, 340, 300];

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  class LB {
    constructor(cols, th, R) {
      this.cols = cols; this.th = th; this.R = R; this.g = [];
      for (let r = 0; r < ROWS; r++) this.g.push(new Uint8Array(cols));
      this.items = {}; this.pipes = []; this.ents = []; this.coins = []; this.specials = []; this.decor = [];
      this.vines = []; this.doors = []; this.rooms = {}; this.x = 0; this.base = th.base; this.gh = th.base; this.roomUsed = 0;
      this.ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    }
    set(c, r, t) { if (c >= 0 && c < this.cols && r >= 0 && r < ROWS) this.g[r][c] = t; }
    get(c, r) { return (c < 0 || c >= this.cols || r < 0 || r >= ROWS) ? 0 : this.g[r][c]; }
    col(c, gh, top) {
      this.set(c, gh, top || 1);
      if (this.th.style === 'sky') { this.set(c, gh + 1, 2); this.set(c, gh + 2, 21); }
      else for (let r = gh + 1; r < ROWS; r++) this.set(c, r, 2);
    }
    flat(n, ice) { for (let i = 0; i < n; i++) this.col(this.x + i, this.gh, ice ? 17 : 1); this.x += n; }
    gap(n) { this.x += n; }
    block(c, r, t, item) { this.set(c, r, t); if (item) this.items[r + ',' + c] = item; }
    coin(c, r) { this.coins.push({ c, r }); }
    coinRow(c, r, n) { for (let i = 0; i < n; i++) this.coin(c + i, r); }
    coinArc(c, r, n, h) { for (let i = 0; i < n; i++) this.coin(c + i, r - Math.round(Math.sin(Math.PI * (i + 0.5) / n) * h)); }
    special(c, r) { this.specials.push({ c, r }); }
    en(t, c, r, o) { this.ents.push(Object.assign({ t, c, r }, o || {})); }
    pipe(c, h, o) { for (let i = 0; i < h; i++) { this.set(c, this.gh - h + i, 8); this.set(c + 1, this.gh - h + i, 8); } const p = Object.assign({ c, r: this.gh - h, h, col: this.R() * 4 | 0 }, o || {}); this.pipes.push(p); return p; }
  }

  function genRoom(w, kind, seed) {
    const th = THEMES[4], R = mulberry(seed), cols = 30;
    const lb = new LB(cols, th, R); lb.base = 10; lb.gh = 10;
    for (let c = 0; c < cols; c++) { lb.col(c, 10); lb.set(c, 0, 3); lb.set(c, 1, 3); }
    for (let r = 0; r < ROWS; r++) { lb.set(0, r, 3); lb.set(cols - 1, r, 3); }
    if (kind === 'coins') {
      for (let i = 0; i < 4; i++) { lb.coinArc(4 + i * 6, 9, 5, 3); }
      lb.coinRow(5, 4, 20);
      for (let i = 0; i < 3; i++) lb.block(8 + i * 6, 6, 5, i === 1 ? 'grow' : 'coin');
    } else if (kind === 'treasure') {
      lb.block(8, 6, 19, 'treasure'); lb.block(13, 6, 19, 'treasure'); lb.block(18, 6, 19, 'treasure');
      lb.coinRow(6, 9, 18); lb.coinRow(8, 3, 14); lb.special(15, 4);
    } else { // power-up room
      const k = ['fire', 'jump', 'speed', 'shield', 'star'];
      for (let i = 0; i < 5; i++) { lb.block(6 + i * 4, 6, 5, k[(i + w) % 5]); lb.coinRow(6 + i * 4, 4, 1); }
      lb.block(24, 6, 5, 'life'); lb.coinRow(4, 9, 22);
    }
    lb.pipe(26, 2, { dest: 'return' });
    return { cols, g: lb.g, items: lb.items, pipes: lb.pipes, ents: lb.ents, coins: lb.coins, specials: lb.specials, decor: [], vines: [], doors: [], spawn: { c: 3, r: 10 }, room: true, themeIdx: 4, hasLava: false };
  }

  const WEIGHTS = {
    flat: 3, gap: 3, blocks: 3, stairs: 2, pipes: 2, gauntlet: 3, platgap: 2, hill: 2, spring: 1.2, coinarc: 1
  };

  function pickQ(lb, D, first) {
    const R = lb.R;
    if (first) return 'grow';
    const x = R();
    if (x < 0.5) return 'coin';
    if (x < 0.62) return 'grow'; if (x < 0.72) return 'fire'; if (x < 0.8) return 'jump';
    if (x < 0.87) return 'speed'; if (x < 0.93) return 'shield'; if (x < 0.97) return 'star'; return 'life';
  }

  function generate(w, l) {
    const th = THEMES[w], seed = (w + 1) * 1009 + (l + 1) * 97 + 7, R = mulberry(seed);
    const kindF = [0.08, 0.4, 0.78, 0.2, 0.62, 0.5][l];
    const D = Math.min(1, (w / 7) * 0.55 + kindF * 0.45);
    const boss = l === 5;
    let cols = [110, 130, 150, 100, 140, 96][l] + w * 3;
    if (boss) cols = 44 + 26 + 8;
    const lb = new LB(cols, th, R);
    const gh = th.base, ri = lb.ri;
    const gapMax = D > 0.85 ? 5 : D > 0.45 ? 4 : 3;
    const spec = { w, l, themeIdx: w, name: th.names[l], type: TYPES[l], cols, time: TIMES[l], boss: null };
    let firstQ = true, pipesDone = 0;
    const night = l === 4;

    const placeEnemy = (c, kind) => {
      const pool = th.pool, n = D < 0.2 ? 2 : D < 0.45 ? 3 : pool.length;
      let t = kind || pool[Math.floor(R() * n)];
      if (t === 'bat') lb.en('bat', c, gh - ri(3, 5), { range: ri(3, 5) });
      else if (t === 'spider') lb.en('spider', c, 1, { len: ri(3, 5) });
      else lb.en(t, c, gh);
    };
    const checkpoint = () => { lb.flat(3); lb.en('check', lb.x - 2, gh); };

    const S = {
      flat() {
        const n = ri(5, 9), x0 = lb.x;
        lb.flat(n, th.ice && R() < 0.6);
        if (R() < 0.5) lb.coinRow(x0 + 1, gh - 2, n - 2);
        if (R() < 0.35 + D * 0.4 && n > 5) placeEnemy(x0 + ri(3, n - 2));
        if (R() < 0.45 && n > 5) {
          const bc = x0 + ri(1, n - 4), len = ri(1, 3);
          for (let i = 0; i < len; i++) { const q = i === 0 || R() < 0.3; lb.block(bc + i, gh - 4, q ? 5 : 4, q ? pickQ(lb, D, firstQ && (firstQ = false, true)) : (R() < 0.12 ? 'coins:6' : null)); }
        }
      },
      gap() {
        lb.flat(3);
        const w2 = ri(2, gapMax), x0 = lb.x; lb.gap(w2);
        lb.coinArc(x0 - 1, gh - 2, w2 + 2, 2);
        if (th.liquid && w2 >= 3 && R() < 0.55 + D * 0.3) lb.en('fish', x0 + (w2 - 1) / 2, ROWS - 1, { lava: th.liquid.type === 'lava' });
        if (D > 0.3 && R() < 0.25) lb.block(x0 + (w2 >> 1), gh - 4, 7, R() < 0.5 ? 'life' : 'coin');
        lb.flat(3);
      },
      blocks() {
        lb.flat(3); const x0 = lb.x, n = ri(5, 8); lb.flat(n + 2);
        for (let i = 0; i < n; i++) {
          const q = i % 2 === 0 && R() < 0.7;
          lb.block(x0 + 1 + i, gh - 4, q ? 5 : 4, q ? pickQ(lb, D, firstQ && (firstQ = false, true)) : (R() < 0.12 ? 'coins:5' : null));
        }
        if (R() < 0.55) { const m = ri(2, 4); for (let i = 0; i < m; i++) lb.block(x0 + 2 + i + 1, gh - 7, R() < 0.5 ? 4 : 5, R() < 0.5 ? pickQ(lb, D) : null); lb.coinRow(x0 + 2, gh - 8, m + 2); }
        if (R() < 0.35) lb.block(x0 + ri(1, n), gh - 4 - 0, 7, null);
        if (D > 0.2 && R() < 0.6) placeEnemy(x0 + n + 1);
      },
      stairs() {
        lb.flat(3); const h = ri(2, 4);
        for (let i = 1; i <= h; i++) { lb.gh = gh - i; for (let k = 0; k < 2; k++) { lb.col(lb.x + k, lb.gh); for (let r = lb.gh; r < gh; r++) if (r !== lb.gh) lb.set(lb.x + k, r, 3); } lb.set(lb.x, lb.gh, 3); lb.set(lb.x + 1, lb.gh, 3); lb.x += 2; }
        lb.gh = gh - h; const top = ri(2, 3); for (let k = 0; k < top; k++) { lb.col(lb.x + k, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x + k, r, 3); }
        lb.coinRow(lb.x, lb.gh - 2, top); lb.x += top;
        for (let i = h - 1; i >= 0; i--) { lb.gh = gh - i; for (let k = 0; k < 2; k++) { lb.col(lb.x + k, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x + k, r, 3); } lb.x += 2; }
        lb.gh = gh;
      },
      pipes() {
        const n = ri(1, 2);
        for (let i = 0; i < n; i++) {
          lb.flat(ri(4, 5)); const h = ri(2, D > 0.4 ? 3 : 2);
          const o = {}; if (!pipesDone && l !== 3 && R() < 0.8 && !th.noPipeRoom) { pipesDone = 1; o.dest = 'r1'; }
          else if (R() < 0.3 + D * 0.3) o.plant = true;
          lb.pipe(lb.x, h, o); lb.flat(2);
          if (o.dest) lb.pipes[lb.pipes.length - 1].room = true;
          lb.coinRow(lb.x - 2, gh - h - 2, 2);
        }
        lb.flat(3);
      },
      gauntlet() {
        lb.flat(3); const n = ri(11, 15), x0 = lb.x; lb.flat(n);
        const k = 2 + Math.floor(D * 3);
        for (let i = 0; i < k; i++) placeEnemy(x0 + 2 + Math.floor(i * (n - 3) / k) + 1);
        lb.coinRow(x0 + 1, gh - 3, n - 2);
        if (R() < 0.6) lb.block(x0 + (n >> 1), gh - 4, 5, pickQ(lb, D));
      },
      platgap() {
        lb.flat(3); const nn = R() < 0.55 ? 1 : 2, x0 = lb.x, w2 = 4 * nn + 2; lb.gap(w2);
        const fall = D > 0.45 && (w === 5 || w === 6 || R() < 0.3), one = th.style === 'sky' || th.style === 'moss' || R() < 0.4;
        for (let i = 0; i < nn; i++) {
          const c = x0 + 2 + 4 * i, r = gh - 1 - (i % 2);
          if (fall) lb.en('plat', c, r, { kind: 'fall', w: 2 });
          else for (let k = 0; k < 2; k++) lb.set(c + k, r, one ? 13 : 3);
          lb.coinRow(c, r - 2, 2);
        }
        if (th.liquid) lb.en('fish', x0 + (w2 >> 1), ROWS - 1, { lava: th.liquid.type === 'lava' });
        if (D > 0.3) { lb.en('plat', x0 + (w2 >> 1) - 1, gh - 4, { kind: 'circ', w: 2, rad: 2 }); lb.special(x0 + (w2 >> 1), gh - 7); }
        lb.flat(3);
      },
      moving() {
        lb.flat(3); const w2 = ri(7, 9), x0 = lb.x; lb.gap(w2);
        lb.en('plat', x0, gh, { kind: 'h', w: 2, range: w2 - 2, sp: 90 + D * 40 });
        lb.coinRow(x0 + 1, gh - 3, w2 - 2);
        if (th.liquid) lb.en('fish', x0 + (w2 >> 1), ROWS - 1, { lava: th.liquid.type === 'lava' });
        lb.flat(3);
      },
      hill() {
        lb.flat(3); const h = ri(1, 2), n = ri(4, 6);
        lb.gh = gh - 1; lb.col(lb.x, lb.gh); lb.col(lb.x + 1, lb.gh); lb.set(lb.x, lb.gh, 3); lb.set(lb.x + 1, lb.gh, 3); for (let k = 0; k < 2; k++) for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x + k, r, 3); lb.x += 2;
        if (h === 2) { lb.gh = gh - 2; for (let k = 0; k < 2; k++) { lb.col(lb.x + k, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x + k, r, 3); } lb.x += 2; }
        const x0 = lb.x; for (let k = 0; k < n; k++) { lb.col(lb.x + k, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x + k, r, 2); } lb.x += n;
        lb.coinRow(x0, lb.gh - 2, n); if (R() < 0.5) placeEnemy(x0 + 2);
        if (h === 2) { lb.gh = gh - 2; } else lb.gh = gh - 1;
        lb.col(lb.x, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x, r, 3); lb.x += 1;
        if (h === 2) { lb.gh = gh - 1; lb.col(lb.x, lb.gh); for (let r = lb.gh + 1; r < gh; r++) lb.set(lb.x, r, 3); lb.x += 1; }
        lb.gh = gh;
      },
      spring() {
        lb.flat(4); lb.en('spring', lb.x - 2, gh); const x0 = lb.x; lb.flat(6);
        for (let i = 0; i < 3; i++) lb.set(x0 + 1 + i, gh - 6, 3);
        lb.coinRow(x0 + 1, gh - 7, 3); if (specialsLeft()) lb.special(x0 + 2, gh - 8);
        lb.flat(2);
      },
      coinarc() { lb.flat(6); lb.coinArc(lb.x - 5, gh - 1, 5, 3); },
      spikes() { lb.flat(3); const n = ri(2, 3); for (let i = 0; i < n; i++) lb.col(lb.x + i, gh, 1); for (let i = 0; i < n; i++) lb.set(lb.x + i, gh - 1, 14); lb.coinArc(lb.x - 1, gh - 2, n + 2, 2); lb.x += n; lb.flat(3); },
      vine() {
        lb.flat(3); const hh = 6, x0 = lb.x;
        lb.col(lb.x, gh); lb.x += 1; const wc = ri(4, 5);
        for (let k = 0; k < wc; k++) { lb.col(lb.x + k, gh - hh); for (let r = gh - hh + 1; r < gh; r++) lb.set(lb.x + k, r, 3); }
        lb.vines.push({ c: x0, r: gh - hh, h: hh });
        lb.coinRow(lb.x, gh - hh - 2, wc); lb.special(lb.x + 1, gh - hh - 3);
        lb.x += wc; lb.flat(3);
      },
      crusher() { lb.flat(3); const n = ri(12, 14), x0 = lb.x; lb.flat(n); for (let i = 0; i < 2; i++) lb.en('crusher', x0 + 3 + i * 5, 1); lb.coinRow(x0 + 1, gh - 2, n - 2); lb.flat(2); },
      firebar() { lb.flat(3); const x0 = lb.x; lb.flat(10); lb.block(x0 + 5, gh - 4, 3, null); lb.en('firebar', x0 + 5, gh - 4, { n: 4 }); lb.coinRow(x0 + 1, gh - 2, 8); lb.flat(2); },
      rockfall() { lb.flat(3); const x0 = lb.x, n = 10; lb.flat(n); for (let i = 0; i < 3; i++) lb.en('rockfall', x0 + 2 + i * 3, 0, { ph: i * 0.8 }); lb.coinRow(x0 + 1, gh - 2, n - 2); lb.flat(2); },
      secretdoor() {
        lb.flat(5); const x0 = lb.x; lb.flat(7);
        const kinds = ['coins', 'treasure', 'power'], kind = kinds[(w + l) % 3];
        lb.rooms.r2 = genRoom(w, kind, seed + 5);
        lb.rooms.r2.doorBack = true;
        lb.doors.push({ c: x0 + 3, r: gh, dest: 'r2' });
        lb.block(x0 + 2, gh - 4, 7, 'coin'); lb.block(x0 + 4, gh - 4, 7, 'life');
      }
    };
    const specialsLeft = () => lb.specials.length < 3;

    // pick table by world
    const tbl = { flat: 2.5, gap: 3, blocks: 3, stairs: 1.6, pipes: 1.8, gauntlet: 2.4, platgap: 1.6, hill: 1.6, spring: 1.2, coinarc: 0.6 };
    if (w >= 1) { tbl.moving = 2; if (w === 1 || w === 6 || w === 7) tbl.vine = 1.2; }
    if (w === 2 || w === 4 || w === 7) tbl.spikes = 1.8;
    if (w === 3) { tbl.spikes = 0.8; }
    if (w === 5) { tbl.rockfall = 2; tbl.firebar = 1.4; tbl.moving = 2.4; }
    if (w === 7) { tbl.crusher = 2; tbl.firebar = 1.6; }
    if (w === 3) tbl.rockfall = 1.3;
    if (w === 4) tbl.rockfall = 1.0;
    if (D < 0.25) { delete tbl.spikes; delete tbl.rockfall; delete tbl.firebar; delete tbl.crusher; delete tbl.moving; delete tbl.vine; }
    if (w === 6) { tbl.flat = 0.8; tbl.platgap = 3.2; tbl.moving = 3; tbl.gauntlet = 1.2; }
    const pick = () => { const ks = Object.keys(tbl); let tot = 0; ks.forEach(k => tot += tbl[k]); let x = R() * tot; for (const k of ks) { x -= tbl[k]; if (x <= 0) return k; } return 'flat'; };

    // ----- start area -----
    lb.flat(8);
    spec.spawn = { c: 2, r: gh };
    let endReserve = 16;

    if (l === 3) { // BONUS: coin heaven
      lb.block(5, gh - 4, 5, 'grow');
      let k = 0;
      while (lb.x < cols - 14) {
        const t = k++ % 5;
        if (t === 0) { lb.flat(3); lb.en('spring', lb.x - 2, gh); lb.coinArc(lb.x - 1, gh - 2, 6, 5); lb.gap(3); lb.flat(3); }
        else if (t === 1) { const x0 = lb.x + 2; lb.gap(10); for (let i = 0; i < 3; i++) { for (let q = 0; q < 2; q++) lb.set(x0 + i * 3 + q, gh - 1 - (i % 2), 13); lb.coinRow(x0 + i * 3, gh - 3 - (i % 2), 2); } lb.flat(3); }
        else if (t === 2) { lb.flat(2); S.blocks(); }
        else if (t === 3) { lb.flat(3); const x0 = lb.x; lb.gap(9); lb.en('plat', x0, gh, { kind: 'h', w: 2, range: 7, sp: 100 }); lb.coinRow(x0 + 1, gh - 3, 7); lb.flat(3); }
        else { lb.flat(4); lb.coinRow(lb.x - 3, gh - 2, 3); lb.en('bat', lb.x - 2, gh - 4, { range: 4 }); lb.coinArc(lb.x, gh - 2, 8, 4); lb.gap(3); lb.flat(2); }
        if (lb.specials.length < 3 && k % 2 === 0) lb.special(lb.x - 3, gh - 4);
      }
    } else if (boss) {
      // approach
      let n = 0;
      lb.block(6, gh - 4, 5, 'grow');
      while (lb.x < 40 && n++ < 8) { const k = pick(); if (k === 'secretdoor' || k === 'pipes' || k === 'vine' || k === 'crusher') continue; if (lb.x + 14 > 40) break; S[k](); }
      lb.flat(Math.max(3, 40 - lb.x));
      lb.en('check', lb.x - 2, gh);
      const a0 = 44; lb.x = a0 - 0; // arena starts at col 44; make sure columns before are filled
      for (let c = 0; c < 44; c++) if (!lb.get(c, gh) && !lb.get(c, gh + 1)) lb.col(c, gh);
      for (let c = a0; c < a0 + 21; c++) lb.col(c, gh);
      for (let c = a0 + 21; c < cols; c++) lb.col(c, gh);
      for (let r = 0; r < gh; r++) lb.set(a0 + 21, r, 3);
      for (let r = 0; r < gh; r++) lb.set(a0 + 22, r, 3);
      lb.block(a0 + 4, gh - 4, 13, null); lb.block(a0 + 5, gh - 4, 13, null); lb.block(a0 + 15, gh - 4, 13, null); lb.block(a0 + 16, gh - 4, 13, null);
      lb.block(a0 + 10, gh - 5, 5, 'fire');
      lb.coinRow(a0 + 3, gh - 6, 3);
      spec.boss = { kind: BOSSES[w], a0, a1: a0 + 21 };
      spec.arenaTrigger = a0 + 2;
      lb.x = cols;
      spec.goalC = a0 + 14;
    }

    if (!boss && l !== 3) {
      const target = cols - endReserve; let guard = 0, mid = false, doors = 0;
      while (lb.x < target && guard++ < 200) {
        if (!mid && lb.x > cols * 0.45) { checkpoint(); mid = true; continue; }
        let k = pick();
        if (l === 4 && !doors && lb.x > 40 && R() < 0.5) { k = 'secretdoor'; doors++; }
        else if (l === 4 && R() < 0.3) k = 'blocks';
        else if (l === 1 && !doors && lb.x > 50 && R() < 0.25) { k = 'secretdoor'; doors++; }
        else if (l === 2 && !doors && lb.x > 60 && R() < 0.2) { k = 'secretdoor'; doors++; }
        if (lb.x + 28 > cols - 6 && (k === 'vine' || k === 'platgap' || k === 'moving')) continue;
        S[k]();
        if (k === 'secretdoor') lb.flat(2);
      }
      if (!mid) checkpoint();
      lb.flat(Math.max(4, cols - 14 - lb.x));
      lb.flat(4);
    }

    if (l === 3) { lb.flat(Math.max(3, cols - 12 - lb.x)); }
    if (!boss) {
      // finish: staircase + pole
      lb.flat(2);
      for (let i = 1; i <= 4; i++) { lb.col(lb.x, gh - i); for (let r = gh - i + 1; r < gh; r++) lb.set(lb.x, r, 3); lb.set(lb.x, gh - i, 3); lb.x++; }
      lb.x += 1; spec.goalC = Math.min(cols - 7, lb.x + 2);
      for (let c = lb.x; c < cols; c++) lb.col(c, gh);
      lb.x = cols;
    }
    // fill any holes at the very start / ensure start ground
    for (let c = 0; c < 8; c++) if (!lb.get(c, gh)) lb.col(c, gh);

    // ---- enemy density pass: guarantee a steady stream of creatures, starting near the beginning ----
    {
      const isEn = e => ['blob', 'bat', 'frog', 'beetle', 'spiky', 'spider'].includes(e.t);
      const lo = 11, hi = boss ? 40 : cols - 18, span = Math.max(1, hi - lo);
      const per = l === 3 ? 12 : D < 0.2 ? 6 : D < 0.5 ? 5 : 4.2;
      const target = Math.round(span / per);
      const cand = c => { if (c < lo || c > hi) return false; for (let k = -5; k <= 5; k++) { const t = lb.g[gh][c + k]; if (t !== 1 && t !== 17 && t !== 2 && t !== 3) return false; if (lb.ents.some(e => e.t === 'plat' && Math.abs(e.c - (c + k)) < 3)) return false; } for (let k = -1; k <= 1; k++) { const t = lb.g[gh][c + k]; if (t !== 1 && t !== 17) return false; for (let r = gh - 3; r < gh; r++) if (lb.g[r][c + k]) return false; } return true; };
      const near = c => lb.ents.some(e => isEn(e) && Math.abs(e.c - c) < 4) || lb.ents.some(e => (e.t === 'check' || e.t === 'spring') && Math.abs(e.c - c) < 3);
      let have = lb.ents.filter(e => isEn(e) && e.c >= lo && e.c <= hi).length;
      const early = []; for (let c = 12; c <= 18; c++) if (cand(c) && !near(c)) { early.push(c); break; }
      if (early.length && !lb.ents.some(e => isEn(e) && e.c >= 11 && e.c <= 20)) { placeEnemy(early[0], th.pool[0]); have++; }
      let guard = 0;
      while (have < target && guard++ < 400) {
        const c = lo + Math.floor(R() * span); if (!cand(c) || near(c)) continue;
        placeEnemy(c); have++;
      }
      // a second easy enemy right after the first, like a welcome party
      if (!boss && l === 0 && !lb.ents.some(e => isEn(e) && e.c >= 20 && e.c <= 26)) for (let c = 21; c <= 28; c++) if (cand(c) && !near(c)) { placeEnemy(c, th.pool[0]); break; }
    }
    // fairness: no ground walker right before a pit / moving platform (unfair + untestable)
    lb.ents = lb.ents.filter(e => {
      if (!['blob', 'frog', 'beetle', 'spiky'].includes(e.t)) return true;
      if (e.c < 11) return true;
      for (let k = -2; k <= 7; k++) { const t = lb.g[gh][e.c + k]; if (t !== 1 && t !== 17 && t !== 2 && t !== 3 && t !== 4 && t !== 8) return false; }
      return true;
    });
    // special coins: ensure 3
    let tries = 0;
    while (lb.specials.length < 3 && tries++ < 40) {
      const c = 14 + Math.floor(R() * (cols - 36)); let r = -1;
      for (let rr = 0; rr < ROWS; rr++) if (lb.get(c, rr) === 1 || lb.get(c, rr) === 3) { r = rr; break; }
      if (r > 5 && !lb.get(c, r - 3) && !lb.get(c, r - 4)) lb.special(c, r - 4);
    }
    // room for pipe
    if (lb.pipes.some(p => p.dest === 'r1')) lb.rooms.r1 = genRoom(w, ['coins', 'treasure', 'power'][(w + l * 2) % 3], seed + 11);
    // hidden collectibles in hidden blocks (extra)
    // decor
    const dk = th.decor;
    for (let c = 3; c < cols - 3; c++) {
      if (R() < 0.2) {
        const r = (lb.g[gh][c] === 1 || lb.g[gh][c] === 17) ? gh : -1;
        if (r >= 0 && !lb.g[gh - 1][c] && !lb.g[gh - 2][c]) lb.decor.push({ k: dk[Math.floor(R() * dk.length)], c, r, v: R() });
      }
    }
    // far decor + goal
    Object.assign(spec, {
      g: lb.g, items: lb.items, pipes: lb.pipes, ents: lb.ents, coins: lb.coins, specials: lb.specials, decor: lb.decor,
      vines: lb.vines, doors: lb.doors, rooms: lb.rooms, night, D
    });
    return spec;
  }

  const cache = {};
  function get(w, l) { const k = w + '-' + l; return cache[k] || (cache[k] = generate(w, l)); }
  window.SHLevels = { T, ROWS, THEMES, TYPES, BOSSES, get, generate, genRoom };
})();
