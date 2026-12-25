/* Arrow Puzzle – generator + solver (separate concerns, deterministic seeds) */
(function (G) {
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], PI = Math.PI;
  const pol = (x, y) => [Math.hypot(x, y), Math.atan2(y, x)];
  // [name, aspect (w/h), mask(x,y) in [-1,1]]
  const SHAPES = [
    ['Square', 1, () => 1],
    ['Wide Rectangle', 1.6, () => 1],
    ['Tall Rectangle', .65, () => 1],
    ['Circle', 1, (x, y) => x * x + y * y <= 1],
    ['Triangle', 1.1, (x, y) => Math.abs(x) <= (y + 1) / 2],
    ['Heart', 1.1, (x, y) => { const X = x * 1.25, Y = -y * 1.25 + .2; return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0; }],
    ['Diamond', 1, (x, y) => Math.abs(x) + Math.abs(y) <= 1],
    ['Star', 1, (x, y) => { const [r, a] = pol(x, y); return r <= .4 + .6 * Math.abs(Math.cos(2.5 * (a + PI / 2))) ** .8; }],
    ['Flower', 1, (x, y) => { const [r, a] = pol(x, y); return r <= .45 + .55 * Math.abs(Math.cos(3 * a)); }],
    ['Butterfly', 1.3, (x, y) => { const ax = Math.abs(x); return ((ax - .5) / .5) ** 2 + ((y + .3) / .65) ** 2 <= 1 || ((ax - .45) / .45) ** 2 + ((y - .5) / .45) ** 2 <= 1 || ax < .08; }],
    ['House', 1, (x, y) => y >= 0 ? Math.abs(x) <= .75 : Math.abs(x) <= .95 * (y + 1)],
    ['Plus', 1, (x, y) => Math.abs(x) < .35 || Math.abs(y) < .35]
  ];

  function difficulty(n) {
    return n <= 20 ? 'Very Easy' : n <= 100 ? 'Easy' : n <= 300 ? 'Normal' : n <= 700 ? 'Medium' : n <= 1500 ? 'Hard' : n <= 3000 ? 'Very Hard' : n <= 6000 ? 'Expert' : 'Master';
  }

  // cells an arrow's head must pass through to leave the board
  function ray(L, a) {
    const [x, y] = a.cells[a.cells.length - 1], d = a.d, out = [];
    let i = x + d[0], j = y + d[1];
    while (i >= 0 && j >= 0 && i < L.W && j < L.H) { out.push(j * L.W + i); i += d[0]; j += d[1]; }
    return out;
  }

  // Independent solver: repeatedly removes any arrow with a clear ray. Returns order or null.
  function solve(L) {
    const occ = new Int16Array(L.W * L.H).fill(-1);
    L.arrows.forEach(a => a.cells.forEach(([x, y]) => occ[y * L.W + x] = a.id));
    let left = L.arrows.slice(), order = [];
    while (left.length) {
      const k = left.findIndex(a => ray(L, a).every(q => occ[q] < 0));
      if (k < 0) return null;
      const a = left.splice(k, 1)[0];
      a.cells.forEach(([x, y]) => occ[y * L.W + x] = -1);
      order.push(a.id);
    }
    return order;
  }

  // Reverse construction: an arrow is only placed if its ray avoids all earlier arrows,
  // so removing arrows in reverse placement order always works.
  function build(n, salt) {
    const r = rng(n * 7919 + 12345 + salt * 104729);
    const sh = n < 4 ? SHAPES[0] : SHAPES[Math.floor(r() * SHAPES.length)];
    let side = 6 + Math.min(24, Math.floor(Math.sqrt(n) * .3 + n / 700));
    if (n > 10 && n % 10 === 0) side = Math.max(6, side - 2); // occasional easier level
    const maxLen = 3 + Math.min(13, Math.floor(Math.sqrt(n) / 6 + n / 900));
    const W = Math.max(4, Math.round(side * sh[1])), H = side;
    const mask = new Uint8Array(W * H), occ = new Int16Array(W * H).fill(-1), cells = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (sh[2]((i + .5) / W * 2 - 1, (j + .5) / H * 2 - 1)) { mask[j * W + i] = 1; cells.push(j * W + i); }
    for (let i = cells.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [cells[i], cells[k]] = [cells[k], cells[i]]; }
    const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && mask[j * W + i] && occ[j * W + i] < 0;
    const arrows = [];
    for (const c of cells) {
      if (occ[c] >= 0) continue;
      for (let t = 0; t < 4; t++) {
        const path = [c], inP = new Set([c]);
        const want = Math.max(2, 2 + Math.floor(r() * (maxLen - 1)) - t);
        let ld = -1;
        while (path.length < want) {
          const p = path[path.length - 1], pi = p % W, pj = (p / W) | 0, o = [];
          for (let k = 0; k < 4; k++) { const ni = pi + DIRS[k][0], nj = pj + DIRS[k][1]; if (free(ni, nj) && !inP.has(nj * W + ni)) o.push(k); }
          if (!o.length) break;
          const k = (ld >= 0 && o.includes(ld) && r() < .55) ? ld : o[Math.floor(r() * o.length)];
          ld = k; const q = (pj + DIRS[k][1]) * W + pi + DIRS[k][0]; path.push(q); inP.add(q);
        }
        if (path.length < 2) continue;
        const hd = path[path.length - 1], d = DIRS[ld];
        let i = hd % W + d[0], j = ((hd / W) | 0) + d[1], ok = true;
        while (i >= 0 && j >= 0 && i < W && j < H) { const q = j * W + i; if (occ[q] >= 0 || inP.has(q)) { ok = false; break; } i += d[0]; j += d[1]; }
        if (!ok) continue;
        const id = arrows.length;
        path.forEach(q => occ[q] = id);
        arrows.push({ id, cells: path.map(q => [q % W, (q / W) | 0]), d });
        break;
      }
    }
    return { n, W, H, arrows, shape: sh[0], diff: difficulty(n) };
  }

  const cache = new Map();
  function generate(n) {
    if (cache.has(n)) return cache.get(n);
    let L;
    for (let salt = 0; salt < 20; salt++) {
      L = build(n, salt);
      if (L.arrows.length >= 4 && solve(L)) break; // reject invalid/unsolvable
    }
    if (cache.size > 30) cache.delete(cache.keys().next().value);
    cache.set(n, L);
    return L;
  }

  const API = { generate, solve, ray, difficulty, SHAPES };
  if (typeof module !== 'undefined') module.exports = API; else G.PZ = API;
})(this);
