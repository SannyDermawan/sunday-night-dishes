// Home against home. Each home keeps its own season on its own server (on Fly.io:
// its own Sprite). Two linked homes swap live progress and final results over
// HTTP. If one server goes away, the other home simply finishes its own match.
// Score: the average "percent faster than usual" of each home's finished players.
'use strict';
const crypto = require('node:crypto');

const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const unb64 = s => { try { return JSON.parse(Buffer.from(String(s), 'base64url').toString('utf8')); } catch { return null; } };
const newId = () => crypto.randomBytes(6).toString('base64url');
const newSecret = () => crypto.randomBytes(18).toString('base64url');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Which servers we are willing to call. Default: any *.sprites.app over HTTPS,
// plus localhost while developing. DUEL_PEERS can replace the list.
function peerAllowed(origin, own) {
  let u; try { u = new URL(origin); } catch { return false; }
  if (u.pathname !== '/' || u.search || u.hash || u.username || u.password) return false;
  if (own && u.origin === own) return true;
  const list = (process.env.DUEL_PEERS || 'https://*.sprites.app,http://localhost:*,http://127.0.0.1:*').split(',').map(s => s.trim()).filter(Boolean);
  return list.some(p => {
    const m = /^(https?):\/\/([^/:]+)(?::(\*|\d+))?$/.exec(p);
    if (!m || m[1] + ':' !== u.protocol) return false;
    const host = m[2].startsWith('*.') ? u.hostname.endsWith(m[2].slice(1)) && u.hostname.length > m[2].length - 1 : u.hostname === m[2];
    const port = !m[3] ? !u.port : m[3] === '*' ? true : u.port === m[3];
    return host && port;
  });
}

// Average percent faster than usual, over the players who finished.
function homeScore(P) {
  const f = P.filter(p => !p.ghost && p.end != null);
  if (!f.length) return null;
  return Math.round(f.reduce((s, p) => s + (p.avg - p.end) / p.avg * 100, 0) / f.length * 10) / 10;
}
function liveScore(P) {
  const L = P.filter(p => !p.ghost);
  const parts = L.reduce((s, p) => s + p.ok.length, 0), all = L.length * 4;
  return { parts, all, players: L.length, score: homeScore(P), finished: L.filter(p => p.end != null).length };
}

class Duels {
  // league: the League; post(url, body) -> Promise<{ok,status,json}>; origin(): own public origin
  constructor(league, { post, origin, local } = {}) {
    this.L = league;
    this.post = post || defaultPost;
    this.origin = origin || (() => process.env.PUBLIC_URL || '');
    this.local = local; // optional: same-server shortcut (code -> room)
  }

  // Step 1, home A: make a challenge link.
  create(r, ownOrigin) {
    const d = { id: newId(), secret: newSecret(), peer: null, made: Date.now(), mine: null, theirs: null, live: null };
    r.home.duels = [...(r.home.duels || []).filter(x => x.peer || Date.now() - x.made < 864e5), d].slice(-5);
    this.L.save(r);
    return b64({ o: ownOrigin, c: r.code, d: d.id, s: d.secret });
  }

  // Step 2, home B: accept a link. Tells home A who we are.
  async accept(r, token, ownOrigin) {
    const t = unb64(token);
    if (!t || typeof t.o !== 'string' || !/^[A-Z0-9]{4,8}$/.test(t.c || '') || typeof t.d !== 'string' || typeof t.s !== 'string') return { error: 'link' };
    if (t.c === r.code && t.o === ownOrigin) return { error: 'self' };
    if (!peerAllowed(t.o, ownOrigin)) return { error: 'peer' };
    const res = await this.call(t.o, t.c, '/accept', { id: t.d, secret: t.s, peer: { origin: ownOrigin, code: r.code } });
    if (!res.ok) return { error: res.status === 404 ? 'link' : 'away' };
    const d = { id: t.d, secret: t.s, peer: { origin: t.o, code: t.c }, made: Date.now(), mine: null, theirs: null, live: null };
    r.home.duels = [...(r.home.duels || []).filter(x => x.id !== d.id), d].slice(-5);
    this.L.save(r);
    return { ok: true };
  }

  // server-to-server endpoints: /api/duel/:code/(accept|live|final)
  receive(code, what, body) {
    const r = this.L.room(code);
    if (!r || !body || typeof body !== 'object') return 404;
    const d = (r.home.duels || []).find(x => x.id === body.id);
    if (!d || !same(d.secret, body.secret)) return 404;
    if (what === 'accept') {
      if (d.peer) return 409;
      const p = body.peer || {};
      if (!peerAllowed(p.origin, this.origin()) || !/^[A-Z0-9]{4,8}$/.test(p.code || '')) return 400;
      d.peer = { origin: p.origin, code: p.code };
      this.L.save(r);
      this.L.emit(r, { k: 'ev', e: 'duel', text: 'Another home took the challenge' }, c => c.role === 'host');
      this.L.push(r);
      return 200;
    }
    if (!d.peer) return 409;
    if (what === 'live') {
      const v = clean(body.live);
      if (!v) return 400;
      const was = d.live;
      d.live = { ...v, at: Date.now() };
      if (r.match && !r.match.over) this.L.rival(r, d, was);
      return 200;
    }
    if (what === 'final') {
      const v = clean(body.live);
      if (!v) return 400;
      d.theirs = { ...v, at: Date.now() };
      d.live = d.theirs;
      this.L.save(r);
      this.L.rivalFinal(r, d);
      return 200;
    }
    return 404;
  }

  active(r) { return (r.home.duels || []).filter(d => d.peer).at(-1) || null; }

  // called by the league during a match (throttled there) and at full time
  async share(r, final) {
    const d = this.active(r);
    if (!d || !r.match) return;
    const v = liveScore(r.match.P);
    if (final) { d.mine = { ...v, at: Date.now() }; this.L.save(r); }
    await this.call(d.peer.origin, d.peer.code, final ? '/final' : '/live', { id: d.id, secret: d.secret, live: v });
  }

  async call(origin, code, path, body) {
    if (this.local && origin === this.origin()) {
      const st = this.receive(code, path.slice(1), JSON.parse(JSON.stringify(body)));
      return { ok: st === 200, status: st };
    }
    try { return await this.post(origin.replace(/\/$/, '') + '/api/duel/' + code + path, body); } catch { return { ok: false, status: 0 }; }
  }

  // what the TV shows
  view(r) {
    const d = this.active(r);
    if (!d) return null;
    return { live: d.live ? { parts: d.live.parts, all: d.live.all, score: d.live.score, finished: d.live.finished, players: d.live.players, fresh: Date.now() - d.live.at < 15000 } : null, mine: d.mine?.score ?? null, theirs: d.theirs?.score ?? null };
  }
}

function clean(v) {
  if (!v || typeof v !== 'object') return null;
  const n = (x, lo, hi) => Number.isFinite(+x) ? Math.min(hi, Math.max(lo, +x)) : null;
  const o = { parts: n(v.parts, 0, 16), all: n(v.all, 0, 16), players: n(v.players, 0, 4), finished: n(v.finished, 0, 4), score: v.score == null ? null : Math.round(n(v.score, -1000, 100) * 10) / 10 };
  return o.parts == null || o.all == null ? null : o;
}

async function defaultPost(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
  return { ok: res.ok, status: res.status };
}

module.exports = { Duels, peerAllowed, homeScore, liveScore, b64, unb64 };
