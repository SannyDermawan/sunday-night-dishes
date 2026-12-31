'use strict';
// Starts the real server on a spare port with an empty data folder, then plays
// through it the way the TV and phones do.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const WebSocket = require('ws');

const PORT = 18000 + Math.floor(Math.random() * 2000);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'snd-'));
let srv;
const env = { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: DATA, QUIET: '1', ADAPTION_API_KEY: '', DEEPGRAM_API_KEY: '', ADAPTION_GATEWAY_URL: '', DEEPGRAM_GATEWAY_URL: '', SPRITE_GATEWAY_LIST: 'http://127.0.0.1:1/none' };

function boot() {
  return new Promise((res, rej) => {
    srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    srv.stdout.on('data', d => { if (/Sunday Night Dishes on/.test(d)) res(); });
    srv.stderr.on('data', d => process.stderr.write(d));
    srv.on('exit', c => rej(new Error('server exited ' + c)));
  });
}
test.before(boot);
const ALL = [];
test.after(() => { for (const c of ALL) c.ws.terminate(); srv?.kill(); });

const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
function client(code, key) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws?l=${code}&k=${encodeURIComponent(key)}`);
  const c = { ws, msgs: [], last: null, closed: null };
  ALL.push(c);
  ws.on('message', d => { const m = JSON.parse(d); c.msgs.push(m); if (m.k === 'state') c.last = m; });
  ws.on('close', code => { c.closed = code; });
  c.open = new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  c.send = m => ws.send(JSON.stringify(m));
  c.until = (f, ms = 8000) => new Promise((res, rej) => {
    const t0 = Date.now();
    const iv = setInterval(() => { const hit = c.msgs.find(f) || (c.last && f(c.last) && c.last); if (hit) { clearInterval(iv); res(hit); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('timed out')); } }, 20);
  });
  return c;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function newHome() {
  const r = await post('/api/league');
  assert.equal(r.status, 200);
  return r.json();
}

test('wrong code: join and socket are both refused', async () => {
  const r = await post('/api/league/ZZZZZ/join', { name: 'Kai', chore: 'Dishes', usual: 10 });
  assert.equal(r.status, 404);
  const g = await fetch(BASE + '/api/league/ZZZZZ');
  assert.equal(g.status, 404);
  const c = client('ZZZZZ', 'x');
  await sleep(300);
  assert.equal(c.closed, 4004);
});

test('a made-up key is refused', async () => {
  const h = await newHome();
  const c = client(h.code, 'not-a-key');
  await sleep(300);
  assert.equal(c.closed, 4003);
});

test('four phones join at once, the fifth is told the room is full', async () => {
  const h = await newHome();
  const tv = client(h.code, h.host); await tv.open;
  const J = await Promise.all(['Ana', 'Ben', 'Cy', 'Dee'].map(n => post(`/api/league/${h.code}/join`, { name: n, chore: 'Dishes', usual: 10 }).then(r => r.json())));
  assert.ok(J.every(j => j.key));
  const st = await tv.until(m => m.k === 'state' && m.seats.filter(s => s.phone).length === 4);
  assert.equal(st.seats.length, 4);
  const five = await post(`/api/league/${h.code}/join`, { name: 'Eve', chore: 'Dishes', usual: 10 });
  assert.equal(five.status, 409);
  assert.equal((await five.json()).error, 'full');
  tv.ws.close();
});

test('a full match: phones play, a player cannot press for someone else, a dropped phone comes back', async () => {
  const h = await newHome();
  const tv = client(h.code, h.host); await tv.open;
  await tv.until(m => m.k === 'state');
  tv.send({ t: 'team', players: [{ name: 'Mom', chore: 'Dishes', mins: 14 }, { name: 'Kai', chore: 'Laundry', mins: 18 }] });
  const st = await tv.until(m => m.k === 'state' && m.seats.length === 2 && m.seats[0].name === 'Mom');
  const [mom, kai] = st.seats;
  assert.ok(mom.key && kai.key, 'host sees keys for the seats it made');
  const pm = client(h.code, mom.key), pk = client(h.code, kai.key);
  await Promise.all([pm.open, pk.open]);
  tv.send({ t: 'start', fast: true });
  await tv.until(m => m.k === 'state' && m.phase === 'match');
  const me = (await pk.until(m => m.k === 'state' && m.phase === 'match')).me;
  assert.equal(me, 1);
  // Kai tries to finish Mom's glasses: the server only ever uses the key's own seat
  pk.send({ t: 'done', i: 0, p: 0 });
  await tv.until(m => m.k === 'state' && m.P?.[1].ok.length === 1);
  assert.equal(tv.last.P?.[0].ok.length, 0);
  // the host key cannot score either
  tv.send({ t: 'done', i: 1 });
  await sleep(300);
  assert.equal(tv.last.P?.[0].ok.length + tv.last.P?.[1].ok.length, 1);
  // Mom drops and comes back with the same key
  pm.ws.terminate();
  await tv.until(m => m.k === 'state' && m.P?.[0].online === false);
  const pm2 = client(h.code, mom.key); await pm2.open;
  await tv.until(m => m.k === 'state' && m.P?.[0].online === true);
  for (const i of [0, 1, 2, 3]) pm2.send({ t: 'done', i });
  await tv.until(m => m.k === 'state' && m.P?.[0].end != null);
  // VAR on Mom: clock stops while she answers
  pk.send({ t: 'var', o: 0 });
  const v = await tv.until(m => m.k === 'state' && m.rev === 0);
  await sleep(600);
  assert.equal(tv.last.clock, v.clock, 'clock stopped during VAR');
  pk.send({ t: 'own' }); // not Kai's to answer
  await sleep(200);
  assert.equal(tv.last.rev, 0);
  pm2.send({ t: 'own' });
  await tv.until(m => m.k === 'state' && m.rev == null && m.P?.[0].ok.length === 3 && m.P?.[0].end == null);
  pk.send({ t: 'var', o: 0 }); // only one VAR each
  await sleep(200);
  assert.equal(tv.last.rev, null);
  pm2.send({ t: 'done', i: 3 });
  for (const i of [1, 2, 3]) pk.send({ t: 'done', i });
  const end = await tv.until(m => m.k === 'ev' && m.e === 'end');
  assert.ok(end.result.text.length);
  const say = await tv.until(m => m.k === 'say' && m.final);
  assert.equal(say.ai, false, 'no model here, so recorded lines');
  assert.ok(say.ids.length === say.lines.length);
  const s = await tv.until(m => m.k === 'state' && m.phase === 'over');
  assert.equal(Object.values(s.season).reduce((a, b) => a + b, 0), 3);
  tv.ws.close(); pk.ws.close(); pm2.ws.close();
});

test('season points and memory survive a restart', async () => {
  const h = await newHome();
  const tv = client(h.code, h.host); await tv.open;
  await tv.until(m => m.k === 'state');
  tv.send({ t: 'team', players: [{ name: 'Solo', chore: 'Bathroom', mins: 1 }] });
  const st = await tv.until(m => m.k === 'state' && m.seats.length === 1);
  const p = client(h.code, st.seats[0].key); await p.open;
  tv.send({ t: 'start', fast: true });
  await tv.until(m => m.k === 'state' && m.phase === 'match' && m.P.length === 2 && m.P?.[1].ghost);
  for (const i of [0, 1, 2, 3]) p.send({ t: 'done', i });
  await tv.until(m => m.k === 'state' && m.phase === 'over');
  assert.equal(tv.last.season.Solo, 3, 'beat the ghost');
  tv.ws.close(); p.ws.close();
  srv.kill(); await sleep(300);
  await boot();
  const tv2 = client(h.code, h.host); await tv2.open;
  const s2 = await tv2.until(m => m.k === 'state');
  assert.equal(s2.season.Solo, 3);
  assert.ok(s2.notes >= 1);
  tv2.send({ t: 'forget' });
  await tv2.until(m => m.k === 'state' && m.notes === 0 && !Object.keys(m.season).length);
  tv2.ws.close();
});

test('voice only speaks lines the server made', async () => {
  assert.equal((await fetch(BASE + '/voice/hello?w=rudy')).status, 404);
  assert.equal((await fetch(BASE + '/say?t=anything')).status, 404);
  // a real demo line, but no voice set up here
  assert.equal((await fetch(BASE + '/voice/d3.0.0?w=rudy')).status, 503);
});

test('the landing page opens no socket', () => {
  const pub = path.join(__dirname, '..', 'public');
  for (const f of ['home.js', 'show.js', 'laga.js', 'arena.js']) assert.ok(!/WebSocket/.test(fs.readFileSync(path.join(pub, f), 'utf8')), f);
});
