/* Multiplayer.
   1) Local Pass & Play (works offline, same questions for both players) - clearly a local demo, no fake opponents.
   2) Online client (WebSocket) for a server-authoritative backend. Enabled only when FD.config.serverUrl is set.
      Protocol is documented in README.md; a reference server lives in /server. */
(function () {
  const FD = (window.FD = window.FD || {});
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const MP = {
    online: () => !!FD.config.serverUrl,
    code() { let s = ''; for (let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; },

    /* ---- Local pass & play ---- */
    createLocal(names, count = 10) {
      const stream = FD.Engine.stream({ types: ['flag2name', 'name2flag'], maxTier: (i) => (i < 3 ? 2 : i < 6 ? 3 : i < 8 ? 4 : 5) });
      const questions = []; for (let i = 0; i < count; i++) questions.push(stream(i));
      return { mode: 'local', code: MP.code(), questions, idx: 0, turn: 0, over: false, players: names.map((n) => ({ name: n, score: 0, correct: 0, streak: 0 })) };
    },
    localAnswer(m, choice, timeFrac) {
      if (m.over) return null;
      const q = m.questions[m.idx], p = m.players[m.turn], ok = choice === q.correctIndex;
      const r = FD.Scoring.answer({ correct: ok, timeFrac, streakBefore: p.streak });
      p.score += r.points; if (ok) { p.correct++; p.streak++; } else p.streak = 0;
      const res = { correct: ok, points: r.points, correctIndex: q.correctIndex, q, player: m.turn };
      if (m.turn < m.players.length - 1) m.turn++;
      else { m.turn = 0; m.idx++; if (m.idx >= m.questions.length) m.over = true; }
      res.over = m.over;
      return res;
    },
    winner(m) {
      const s = m.players.slice().sort((a, b) => b.score - a.score);
      return s[0].score === s[1].score ? null : s[0];
    },

    /* ---- Online client ---- */
    Client: class {
      constructor(url) { this.url = url; this.ws = null; this.handlers = []; this.tries = 0; this.closed = false; this.token = null; try { this.token = sessionStorage.getItem('fd.mp.token'); } catch (e) { /* ignore */ } }
      on(fn) { this.handlers.push(fn); }
      emit(m) { this.handlers.forEach((h) => h(m)); }
      connect() {
        return new Promise((resolve, reject) => {
          let opened = false;
          try { this.ws = new WebSocket(this.url); } catch (e) { reject(e); return; }
          this.ws.onopen = () => { opened = true; this.tries = 0; if (this.token) this.send({ t: 'resume', token: this.token }); this.emit({ t: 'conn', ok: true }); resolve(); };
          this.ws.onmessage = (ev) => {
            let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
            if (m.t === 'token') { this.token = m.token; try { sessionStorage.setItem('fd.mp.token', m.token); } catch (e) { /* ignore */ } }
            this.emit(m);
          };
          this.ws.onclose = () => {
            if (!opened) { reject(new Error('Could not reach server')); return; }
            this.emit({ t: 'conn', ok: false });
            if (!this.closed && this.tries < 5) { this.tries++; setTimeout(() => !this.closed && this.connect().catch(() => {}), 1200 * this.tries); }
          };
        });
      }
      send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
      create(name) { this.send({ t: 'create', name }); }
      join(code, name) { this.send({ t: 'join', code: code.toUpperCase(), name }); }
      ready() { this.send({ t: 'ready' }); }
      answer(qid, choice) { this.send({ t: 'answer', qid, choice }); }
      close() { this.closed = true; try { this.ws && this.ws.close(); } catch (e) { /* ignore */ } try { sessionStorage.removeItem('fd.mp.token'); } catch (e) { /* ignore */ } }
    }
  };
  FD.Multiplayer = MP;
})();
