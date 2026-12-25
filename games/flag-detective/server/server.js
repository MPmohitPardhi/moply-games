/* Reference server for Flag Detective online battles (server-authoritative).
   Run:  cd server && npm install ws && node server.js   then set FD.config.serverUrl = 'ws://localhost:8787' */
global.window = global;
const path = require('path');
const js = (f) => require(path.join(__dirname, '..', 'js', f));
js('countries.js'); js('scoring.js'); js('game-engine.js');
const FD = global.FD;
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 8787, Q_COUNT = 10, LIMIT = 12, PAUSE = 2500, GRACE_MS = 30000;
const rooms = new Map(), tokens = new Map();
const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const code = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
const send = (p, m) => { if (p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(m)); };
const all = (r, m) => r.players.forEach((p, i) => send(p, m.t === 'room' ? Object.assign({ you: i }, m) : m));
const pub = (r) => r.players.map((p) => ({ name: p.name, ready: p.ready, online: !!p.ws, score: p.score }));

function startMatch(r) {
  const stream = FD.Engine.stream({ types: ['flag2name', 'name2flag'], maxTier: (i) => (i < 3 ? 2 : i < 6 ? 3 : i < 8 ? 4 : 5) });
  r.questions = []; for (let i = 0; i < Q_COUNT; i++) r.questions.push(stream(i));
  r.idx = -1; r.state = 'playing';
  all(r, { t: 'start' });
  setTimeout(() => nextQ(r), 1500);
}
function qPublic(r) {
  const q = r.questions[r.idx];
  return { t: 'q', qid: r.idx, i: r.idx, total: Q_COUNT, type: q.type, prompt: q.prompt, options: q.options, flagOptions: q.flagOptions, limit: LIMIT, deadline: r.deadline };
}
function nextQ(r) {
  if (r.state !== 'playing') return;
  r.idx++;
  if (r.idx >= Q_COUNT) return end(r);
  r.players.forEach((p) => (p.answer = null));
  r.deadline = Date.now() + LIMIT * 1000;
  all(r, qPublic(r));
  clearTimeout(r.timer);
  r.timer = setTimeout(() => resolve(r), LIMIT * 1000 + 300);
}
function resolve(r) {
  if (r.resolved === r.idx) return;
  r.resolved = r.idx; clearTimeout(r.timer);
  const q = r.questions[r.idx];
  const answers = r.players.map((p) => {
    const a = p.answer, ok = !!a && a.choice === q.correctIndex;
    const pts = FD.Scoring.answer({ correct: ok, timeFrac: a ? Math.max(0, (r.deadline - a.at) / (LIMIT * 1000)) : 0, streakBefore: p.streak }).points;
    p.score += pts; p.streak = ok ? p.streak + 1 : 0;
    return { name: p.name, choice: a ? a.choice : -1, correct: ok, points: pts };
  });
  all(r, { t: 'result', qid: r.idx, correctIndex: q.correctIndex, answers, scores: r.players.map((p) => p.score) });
  setTimeout(() => nextQ(r), PAUSE);
}
function end(r) {
  r.state = 'done';
  const s = r.players.map((p) => p.score);
  all(r, { t: 'end', players: pub(r), winner: s[0] === s[1] ? null : s[0] > s[1] ? r.players[0].name : r.players[1].name });
  setTimeout(() => rooms.delete(r.code), 60000);
}

const wss = new WebSocketServer({ port: PORT });
wss.on('connection', (ws) => {
  let me = null, room = null;
  const bind = (p, r) => { me = p; room = r; p.ws = ws; clearTimeout(p.dropTimer); };
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'create' || m.t === 'join') {
      const name = String(m.name || 'Player').slice(0, 16);
      let r;
      if (m.t === 'create') { r = { code: code(), players: [], state: 'lobby', idx: -1 }; rooms.set(r.code, r); }
      else { r = rooms.get(String(m.code || '').toUpperCase()); if (!r) return send({ ws }, { t: 'error', msg: 'Room not found' }); if (r.players.length >= 2 || r.state !== 'lobby') return send({ ws }, { t: 'error', msg: 'Room is full or already started' }); }
      const p = { name, ready: false, score: 0, streak: 0, token: rid(), ws, answer: null };
      r.players.push(p); tokens.set(p.token, { p, r }); bind(p, r);
      send(p, { t: 'token', token: p.token });
      all(r, { t: 'room', code: r.code, players: pub(r) });
    } else if (m.t === 'resume') {
      const hit = tokens.get(m.token); if (!hit) return;
      bind(hit.p, hit.r);
      send(me, { t: 'room', code: room.code, players: pub(room) });
      if (room.state === 'playing' && room.idx >= 0 && room.resolved !== room.idx) send(me, qPublic(room));
      all(room, { t: 'room', code: room.code, players: pub(room) });
    } else if (m.t === 'ready' && room && room.state === 'lobby') {
      me.ready = true; all(room, { t: 'room', code: room.code, players: pub(room) });
      if (room.players.length === 2 && room.players.every((p) => p.ready)) startMatch(room);
    } else if (m.t === 'answer' && room && room.state === 'playing') {
      // server-authoritative: one answer per player per question, only for the live question, only before the deadline
      if (m.qid !== room.idx || me.answer || Date.now() > room.deadline + 250 || !Number.isInteger(m.choice) || m.choice < 0 || m.choice > 3) return;
      me.answer = { choice: m.choice, at: Date.now() };
      if (room.players.every((p) => p.answer)) resolve(room);
    }
  });
  ws.on('close', () => {
    if (!me || !room) return;
    me.ws = null; all(room, { t: 'room', code: room.code, players: pub(room) });
    me.dropTimer = setTimeout(() => { if (room.state !== 'done') { room.state = 'done'; clearTimeout(room.timer); all(room, { t: 'end', players: pub(room), winner: room.players.find((p) => p !== me).name, forfeit: me.name }); } }, GRACE_MS);
  });
});
console.log('Flag Detective server on ws://localhost:' + PORT);
