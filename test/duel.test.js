'use strict';
// Two homes on two separate servers, as on two Sprites.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const WebSocket = require('ws');
const { peerAllowed, homeScore } = require('../lib/duel');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = [], SRV = [];
function boot(port) {
  const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'snd-duel-')), QUIET: '1', ADAPTION_API_KEY: '', DEEPGRAM_API_KEY: '', SPRITE_GATEWAY_LIST: 'http://127.0.0.1:1/none', PUBLIC_URL: `http://127.0.0.1:${port}` };
  return new Promise((res, rej) => {
    const s = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    SRV.push(s);
    s.stdout.on('data', d => { if (/Sunday Night Dishes on/.test(d)) res(s); });
    s.stderr.on('data', d => process.stderr.write(d));
    s.on('exit', c => rej(new Error('exit ' + c)));
  });
}
test.after(() => { for (const c of ALL) c.ws.terminate(); for (const s of SRV) s.kill(); });
function client(port, code, key) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?l=${code}&k=${encodeURIComponent(key)}`, { headers: { Origin: `http://127.0.0.1:${port}` } });
  const c = { ws, msgs: [], last: null };
  ALL.push(c);
  ws.on('message', d => { const m = JSON.parse(d); c.msgs.push(m); if (m.k === 'state') c.last = m; });
  c.open = new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  c.send = m => ws.send(JSON.stringify(m));
  c.until = (f, ms = 8000) => new Promise((res, rej) => { const t0 = Date.now(); const iv = setInterval(() => { const h = c.msgs.find(f) || (c.last && f(c.last) && c.last); if (h) { clearInterval(iv); res(h); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('timed out')); } }, 20); });
  return c;
}
async function home(port, name) {
  const h = await (await fetch(`http://127.0.0.1:${port}/api/league`, { method: 'POST' })).json();
  const tv = client(port, h.code, h.host); await tv.open;
  await tv.until(m => m.k === 'state');
  tv.send({ t: 'team', players: [{ name, chore: 'Dishes', mins: 10 }] });
  const st = await tv.until(m => m.k === 'state' && m.seats.length === 1 && m.seats[0].name === name);
  const ph = client(port, h.code, st.seats[0].key); await ph.open;
  return { h, tv, ph, port };
}

test('peer list: only known kinds of servers', () => {
  assert.ok(peerAllowed('https://dishes-blue-abc.sprites.app', ''));
  assert.ok(!peerAllowed('https://sprites.app.evil.com', ''));
  assert.ok(!peerAllowed('http://169.254.169.254', ''));
  assert.ok(!peerAllowed('https://dishes-blue.sprites.app/x', ''));
  assert.ok(peerAllowed('http://127.0.0.1:9', ''));
});

test('home score is the average percent faster of finished players', () => {
  assert.equal(homeScore([{ avg: 100, end: 90 }, { avg: 200, end: 220 }, { avg: 100, end: null }]), 0);
  assert.equal(homeScore([{ avg: 100, end: null }]), null);
});

test('two servers play each other; one goes down mid-match and the other still finishes', async () => {
  const pa = 21000 + Math.floor(Math.random() * 1000), pb = pa + 1;
  await boot(pa); const sb = await boot(pb);
  const A = await home(pa, 'Red'), B = await home(pb, 'Blue');
  A.tv.send({ t: 'challenge' });
  const ch = await A.tv.until(m => m.k === 'challenge');
  const token = new URL(ch.url).searchParams.get('vs');
  B.tv.send({ t: 'accept', token });
  const ok = await B.tv.until(m => m.k === 'duel');
  assert.equal(ok.ok, true, ok.error);
  await A.tv.until(m => m.k === 'state' && m.duel);
  // both start
  A.tv.send({ t: 'start', fast: true }); B.tv.send({ t: 'start', fast: true });
  await A.tv.until(m => m.k === 'state' && m.phase === 'match');
  await B.tv.until(m => m.k === 'state' && m.phase === 'match');
  B.ph.send({ t: 'done', i: 0 });
  await A.tv.until(m => m.k === 'state' && m.duel?.live?.parts === 1, 6000);
  // Blue finishes; Red hears about it
  for (const i of [1, 2, 3]) B.ph.send({ t: 'done', i });
  await A.tv.until(m => m.k === 'state' && m.duel?.theirs != null, 6000);
  // Blue's server goes away. Red still finishes, and the duel line is there
  sb.kill(); await sleep(300);
  for (const i of [0, 1, 2, 3]) A.ph.send({ t: 'done', i });
  const end = await A.tv.until(m => m.k === 'ev' && m.e === 'end');
  assert.match(end.result.duel, /^Home vs home: your home .*(wins|heat)/);
  await A.tv.until(m => m.k === 'state' && m.phase === 'over');
  assert.equal(A.tv.last.season.Red != null, true);
});

test('a broken or self link is refused', async () => {
  const pa = 23000 + Math.floor(Math.random() * 1000);
  await boot(pa);
  const A = await home(pa, 'Solo');
  A.tv.send({ t: 'accept', token: 'not-a-token' });
  assert.equal((await A.tv.until(m => m.k === 'duel')).error, 'link');
  A.tv.msgs.length = 0;
  A.tv.send({ t: 'challenge' });
  const ch = await A.tv.until(m => m.k === 'challenge');
  A.tv.send({ t: 'accept', token: new URL(ch.url).searchParams.get('vs') });
  assert.equal((await A.tv.until(m => m.k === 'duel')).error, 'self');
});
