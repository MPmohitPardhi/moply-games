/**
 * Moply Games - Popularity API (plain Node.js, no packages needed)
 *
 *   ALLOWED_ORIGIN=https://your-domain.com node server/pixo-popularity.js
 *
 * POST /api/visit       { gameId, deviceId }  -> counts a device once per game
 * GET  /api/popularity  -> { games: { "<id>": { plays, devices } } }
 *
 * Hardening (honest scope: this makes cheap abuse harder, it cannot stop a determined botnet -
 * for that use Cloudflare rate limiting / Turnstile once the site is live):
 *  - CORS allow-list (ALLOWED_ORIGIN, comma separated). No "*" by default.
 *  - POST requests whose Origin is not on the list are rejected (403).
 *  - Client IP comes from the socket. Proxy headers are used ONLY if TRUST_PROXY=1
 *    (set it only when the server really sits behind Cloudflare / a reverse proxy).
 *  - gameId must exist in games.json. If games.json cannot be read, every write is refused.
 *  - deviceId must match [A-Za-z0-9_-]{8,80}; it is stored only as a salted SHA-256 hash.
 *  - Limits: 60 POST / min / IP, 20 NEW devices / hour / IP, max devices per game, max games,
 *    2 KB body, JSON content-type only, request timeouts, nosniff.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = +process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "popularity-data.json");
const GAMES_FILE = process.env.GAMES_FILE || path.join(__dirname, "..", "games.json");
const ALLOWED = (process.env.ALLOWED_ORIGIN || "").split(",").map(function (s) { return s.trim().replace(/\/+$/, ""); }).filter(Boolean);
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const MAX_DEVICES_PER_GAME = +process.env.MAX_DEVICES_PER_GAME || 500000;
const MAX_GAMES = 2000;
const SALT_FILE = DATA_FILE + ".salt";

// salt for hashing device ids (created once, kept next to the data, never public)
let SALT;
try { SALT = fs.readFileSync(SALT_FILE, "utf8").trim(); } catch (e) { SALT = ""; }
if (!SALT) { SALT = crypto.randomBytes(24).toString("hex"); try { fs.writeFileSync(SALT_FILE, SALT, { mode: 0o600 }); } catch (e) { console.error("cannot write salt:", e.message); } }
function hashDev(d) { return crypto.createHash("sha256").update(SALT + d).digest("base64url").slice(0, 22); }

// ---- data: { gameId: { plays, devices:Set(hash) } } ----
const db = new Map();
try {
  const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  Object.keys(raw).slice(0, MAX_GAMES).forEach(function (id) {
    const r = raw[id] || {};
    const devs = Array.isArray(r.devices) ? r.devices.filter(function (x) { return typeof x === "string"; }) : [];
    db.set(id, { plays: Math.max(0, +r.plays || devs.length), devices: new Set(devs) });
  });
} catch (e) { /* first run */ }

let saveTimer = null;
function saveNow() {
  const out = {};
  db.forEach(function (v, id) { out[id] = { plays: v.plays, devices: Array.from(v.devices) }; });
  const tmp = DATA_FILE + ".tmp";
  try { fs.writeFileSync(tmp, JSON.stringify(out), { mode: 0o600 }); fs.renameSync(tmp, DATA_FILE); }
  catch (e) { console.error("save failed:", e.message); }
}
function saveSoon() { if (saveTimer) return; saveTimer = setTimeout(function () { saveTimer = null; saveNow(); }, 2000); }
["SIGINT", "SIGTERM"].forEach(function (s) { process.on(s, function () { saveNow(); process.exit(0); }); });

// ---- only real game ids ----
let gamesCache = { mtime: 0, ids: null };
function gameIds() {
  try {
    const st = fs.statSync(GAMES_FILE);
    if (st.mtimeMs !== gamesCache.mtime) {
      const raw = JSON.parse(fs.readFileSync(GAMES_FILE, "utf8"));
      const list = Array.isArray(raw) ? raw : (raw.games || []);
      gamesCache = { mtime: st.mtimeMs, ids: list.map(function (g) { return g && g.id; }).filter(function (x) { return typeof x === "string"; }) };
    }
  } catch (e) { gamesCache = { mtime: 0, ids: null }; }
  return gamesCache.ids;
}
function validGame(id) {
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id)) return false;
  const ids = gameIds();
  return !!ids && ids.indexOf(id) !== -1;      // no games.json -> refuse (never accept arbitrary ids)
}

// ---- rate limits (in memory, reset on a timer) ----
const perMin = new Map(), newPerHour = new Map();
setInterval(function () { perMin.clear(); }, 60 * 1000).unref();
setInterval(function () { newPerHour.clear(); }, 60 * 60 * 1000).unref();
function clientIp(req) {
  if (TRUST_PROXY) {
    const h = req.headers["cf-connecting-ip"] || (req.headers["x-forwarded-for"] || "").split(",").pop();
    if (h && h.trim()) return h.trim();
  }
  return req.socket.remoteAddress || "?";
}
function bump(map, key) { const n = (map.get(key) || 0) + 1; if (map.size > 50000) map.clear(); map.set(key, n); return n; }

function corsHeaders(req) {
  const o = req.headers.origin;
  const h = { "Vary": "Origin", "X-Content-Type-Options": "nosniff" };
  if (o && ALLOWED.indexOf(o) !== -1) {
    h["Access-Control-Allow-Origin"] = o;
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "600";
  }
  return h;
}
function send(req, res, code, obj, extra) {
  res.writeHead(code, Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, corsHeaders(req), extra || {}));
  res.end(code === 204 ? undefined : JSON.stringify(obj));
}
function summary(id) { const d = db.get(id); return { plays: d ? d.plays : 0, devices: d ? d.devices.size : 0 }; }

const server = http.createServer(function (req, res) {
  const url = req.url.split("?")[0];
  if (req.method === "OPTIONS") return send(req, res, 204, {});

  if (req.method === "GET" && url === "/api/popularity") {
    const games = {};
    (gameIds() || []).forEach(function (id) { games[id] = summary(id); });
    return send(req, res, 200, { games: games }, { "Cache-Control": "public, max-age=30" });
  }

  if (req.method === "POST" && url === "/api/visit") {
    const origin = req.headers.origin;
    if (!origin || ALLOWED.indexOf(origin) === -1) return send(req, res, 403, { error: "origin not allowed" });
    if (!/^application\/json\b/i.test(req.headers["content-type"] || "")) return send(req, res, 415, { error: "json only" });
    const ip = clientIp(req);
    if (bump(perMin, ip) > 60) return send(req, res, 429, { error: "slow down" });
    let body = "", dead = false;
    req.on("data", function (c) { if (dead) return; body += c; if (body.length > 2048) { dead = true; send(req, res, 413, { error: "too large" }); req.destroy(); } });
    req.on("end", function () {
      if (dead) return;
      let p;
      try { p = JSON.parse(body); } catch (e) { return send(req, res, 400, { error: "bad json" }); }
      if (!p || typeof p !== "object") return send(req, res, 400, { error: "invalid" });
      const gameId = typeof p.gameId === "string" ? p.gameId : "";
      const dev = typeof p.deviceId === "string" ? p.deviceId : "";
      if (!validGame(gameId) || !/^[A-Za-z0-9_-]{8,80}$/.test(dev)) return send(req, res, 400, { error: "invalid" });

      const hash = hashDev(dev);
      if (!db.has(gameId)) { if (db.size >= MAX_GAMES) return send(req, res, 400, { error: "invalid" }); db.set(gameId, { plays: 0, devices: new Set() }); }
      const d = db.get(gameId);
      if (!d.devices.has(hash)) {
        if (d.devices.size >= MAX_DEVICES_PER_GAME) return send(req, res, 503, { error: "full" });
        if (bump(newPerHour, ip) > 20) return send(req, res, 429, { error: "slow down" });
        d.devices.add(hash);
      }
      d.plays += 1;
      saveSoon();
      send(req, res, 200, Object.assign({ ok: true }, summary(gameId)));
    });
    return;
  }
  send(req, res, 404, { error: "not found" });
});
server.headersTimeout = 10000; server.requestTimeout = 10000; server.keepAliveTimeout = 5000;
server.listen(PORT, HOST, function () {
  console.log("Moply popularity API on " + HOST + ":" + PORT + " | allowed origins: " + (ALLOWED.join(", ") || "(none - set ALLOWED_ORIGIN)"));
});
