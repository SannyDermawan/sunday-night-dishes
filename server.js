// Sunday Night Dishes: one small Node server. Static pages, league rooms over
// WebSocket, the commentary agent and the voice proxy.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { WebSocketServer } = require('ws');
const ai = require('./lib/ai');
const { Store } = require('./lib/store');
const { League, Limit } = require('./lib/league');
const R = require('./lib/rules');

const PORT = +process.env.PORT || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const PUB = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const VOICE_DIR = path.join(DATA, 'voice');
fs.mkdirSync(VOICE_DIR, { recursive: true });

const store = new Store(DATA);
let modelMode = 'none', voiceMode = 'none';
async function refresh() {
  try { modelMode = (await ai.route('adaption')).mode; voiceMode = (await ai.route('deepgram')).mode; } catch {}
}
refresh();
setInterval(refresh, 120000).unref();
setInterval(() => store.sweep(), 6 * 3600e3).unref();
store.sweep();

const league = new League({ store, chat: ai.chat, modelReady: () => modelMode !== 'none' });

// ---------- voices ----------
const VOICES = {
  rudy: { list: ['gina', 'sasha', 'haley', 'alicia', 'tegan', 'jess', 'sienna', 'hannah', 'maeve', 'kelsey', 'paige', 'zoe'], def: process.env.RUDY_VOICE || 'gina' },
  bam: { list: ['cliff', 'rufus', 'russ', 'wade', 'ross', 'warren', 'cole', 'sean', 'rohan', 'omar', 'karim', 'marcus'], def: process.env.BAM_VOICE || 'cole' },
};
// How hard the voices go. plain: the voice as Deepgram makes it. hype: faster, with
// a broadcast sound (compressed, brighter, a little stadium echo). riot: faster
// still, Rudy repeats his big words, and a crowd made from filtered noise sits under it.
const STYLES = {
  plain: { speed: { rudy: 1.2, bam: 1.0 }, fx: null },
  hype: { speed: { rudy: 1.35, bam: 1.15 }, fx: 'hype' },
  riot: { speed: { rudy: 1.45, bam: 1.2 }, fx: 'riot', shout: true },
};
const DEF_STYLE = STYLES[process.env.VOICE_STYLE] ? process.env.VOICE_STYLE : 'riot';
const FX = {
  hype: 'highpass=f=110,lowpass=f=8000,equalizer=f=2800:t=q:w=1.2:g=5,acompressor=threshold=-22dB:ratio=7:attack=4:release=90:makeup=7,aecho=0.85:0.5:38|71:0.16|0.09,loudnorm=I=-11:TP=-1:LRA=6',
  riot: '[0:a]highpass=f=110,lowpass=f=8000,equalizer=f=2800:t=q:w=1.2:g=6,acompressor=threshold=-24dB:ratio=9:attack=3:release=80:makeup=9,aecho=0.85:0.55:38|71:0.2|0.12[v];anoisesrc=color=pink:amplitude=0.6:seed=7,bandpass=f=900:width_type=o:w=2.2,tremolo=f=0.7:d=0.45,volume=0.16[c];[v][c]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-10:TP=-1:LRA=6',
};
let ffmpegOk = null;
function hasFfmpeg() {
  if (ffmpegOk != null) return ffmpegOk;
  try { require('node:child_process').execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 }); ffmpegOk = true; } catch { ffmpegOk = false; }
  return ffmpegOk;
}
function fx(buf, kind) {
  return new Promise((res, rej) => {
    const f = FX[kind];
    const args = ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', ...(kind === 'riot' ? ['-filter_complex', f] : ['-af', f]), '-ar', '44100', '-b:a', '128k', '-f', 'mp3', 'pipe:1'];
    const p = require('node:child_process').spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    const out = [], err = [];
    const t = setTimeout(() => p.kill('SIGKILL'), 15000);
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d));
    p.on('close', code => { clearTimeout(t); code === 0 ? res(Buffer.concat(out)) : rej(new Error('ffmpeg ' + code + ' ' + Buffer.concat(err).toString().slice(0, 200))); });
    p.stdin.on('error', () => {});
    p.stdin.end(buf);
  });
}
// Rudy (and BOTH) repeat the last big words of a line that ends in "!", the way a
// stadium commentator does. Spoken only; the caption keeps the checked line.
function shout(line) {
  const m = /^(RUDY|BAM|BOTH):\s*(.*)$/.exec(line);
  if (!m || m[1] === 'BAM' || !/!\s*$/.test(m[2])) return null;
  const last = m[2].replace(/!\s*$/, '').split(/[.!?,]\s*/).filter(Boolean).at(-1) || '';
  const w = last.trim().split(/\s+/).slice(-2).join(' ').replace(/[^\p{L}\p{N}' ]/gu, '');
  return w ? `${m[2].trim()} ${w}! ${w}!` : null;
}
// demo match lines: id d<players>.<event>.<line>
let DEMO = {};
try { DEMO = JSON.parse(fs.readFileSync(path.join(PUB, 'laga.js'), 'utf8').replace(/^[\s\S]*?const LAGA=/, '').replace(/;\s*$/, '')); } catch (e) { console.error('demo match not loaded', e.message); }
// a few fixed lines for the voice picker
// narration for the video, spoken by the same two voices
const NARRATION = ['BOTH: Glasses done!', 'RUDY: I said it first --', 'BAM: You said it wetter.', 'BAM: Same kitchen. Sixty-three percent of moms say they do more. Half of the dads say it is about equal.', 'RUDY: Chores start real arguments! So we gave the argument a button!', 'BAM: Pick a chore. Race your own usual time. That is how a nine year old beats Dad.', 'RUDY: Nobody breathe near the frying pan!', 'BAM: Every home is a Fly.io Sprite. It sleeps when we do. No keys inside. I checked.', 'BOTH: Last place takes the bins out!'];
const SAMPLES = { rudy: 'RUDY: Two minutes ahead! Somebody frame that frying pan!', bam: 'BAM: Oh, this is delicious. That pan is a slip and slide for bacteria.' };
const DIALOG = ['BOTH: Glasses done!', 'RUDY: Mom has done the glasses and the whole kitchen is shaking --', 'BAM: I felt it in my heel. Socks feel everything.', 'RUDY: She is miles ahead! Somebody frame that frying pan!'];
function lineById(id) {
  let m;
  if ((m = /^d(\d)\.(\d{1,2})\.(\d)$/.exec(id))) return DEMO[m[1]]?.events?.[+m[2]]?.lines?.[+m[3]] ?? null;
  if ((m = /^s(rudy|bam)$/.exec(id))) return SAMPLES[m[1]];
  if ((m = /^n(\d)$/.exec(id))) return NARRATION[+m[1]] ?? null;
  if ((m = /^x(\d)$/.exec(id))) return DIALOG[+m[1]] ?? null;
  if (/^r[a-z0-9]{1,12}$/.test(id)) return league.lineText.get(id)?.text ?? null;
  return null;
}
const spoken = l => String(l).replace(/^(RUDY|BAM|BOTH):\s*/, '').replace(/\s*--$/, '...').slice(0, 300);
const voiceIp = new Limit(+process.env.VOICE_PER_IP_HOUR || 400, 3600e3);
const voiceDay = new Limit(+process.env.VOICE_NEW_PER_DAY || 3000, 864e5);
const inflight = new Map();
const duelIp = new Limit(+process.env.DUEL_PER_IP_MIN || 120, 60e3);

async function voice(req, res, id, q, ip) {
  const w = q.get('w') === 'bam' ? 'bam' : q.get('w') === 'rudy' ? 'rudy' : null;
  const line = lineById(id);
  if (!w || !line) return send(res, 404, 'text/plain', 'no such line');
  const V = VOICES[w];
  const v = V.list.includes(q.get('v')) ? q.get('v') : V.def;
  const st = STYLES[q.get('s')] ? q.get('s') : DEF_STYLE, S = STYLES[st];
  const speed = S.speed[w];
  const model = `flux-${v}-en`, text = (S.shout && shout(line)) || spoken(line);
  const fxKind = S.fx && hasFfmpeg() ? S.fx : null;
  const f = path.join(VOICE_DIR, crypto.createHash('sha256').update(`${model}|2|${speed}|${fxKind}|${text}`).digest('hex').slice(0, 24) + '.mp3');
  if (fs.existsSync(f)) return send(res, 200, 'audio/mpeg', fs.readFileSync(f), { 'Cache-Control': 'public, max-age=86400' });
  if (voiceMode === 'none') return send(res, 503, 'text/plain', 'no voice');
  if (!voiceIp.ok(ip)) return send(res, 429, 'text/plain', 'slow down');
  try {
    let p = inflight.get(f);
    if (!p) {
      if (!voiceDay.ok('all')) return send(res, 429, 'text/plain', 'daily voice limit');
      p = ai.speak(text.slice(0, 300), model, speed).then(async b => {
        if (fxKind) { try { b = await fx(b, fxKind); } catch (e) { console.error('[voice] fx', e.message); } }
        fs.writeFileSync(f + '.tmp', b); fs.renameSync(f + '.tmp', f); return b;
      });
      inflight.set(f, p);
      p.finally(() => inflight.delete(f)).catch(() => {});
    }
    const b = await p;
    send(res, 200, 'audio/mpeg', b, { 'Cache-Control': 'public, max-age=86400' });
  } catch (e) {
    console.error('[voice]', e.status || '', String(e.message).slice(0, 200));
    send(res, 502, 'text/plain', 'voice failed');
  }
}

// ---------- http ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.gif': 'image/gif' };
const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
};
function send(res, code, type, body, extra = {}) {
  if (res.headersSent) return;
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), ...SEC, ...extra });
  res.end(body);
}
const json = (res, code, o) => send(res, code, 'application/json', JSON.stringify(o), { 'Cache-Control': 'no-store' });
const ipOf = req => String(req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function body(req, max = 4000) {
  return new Promise(res => {
    let b = '';
    req.on('data', d => { b += d; if (b.length > max) { req.destroy(); res(null); } });
    req.on('end', () => { try { res(JSON.parse(b || '{}')); } catch { res(null); } });
    req.on('error', () => res(null));
  });
}
const originOf = req => (String(req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http')).split(',')[0].trim() === 'https' ? 'https://' : 'http://') + req.headers.host;
const sameSite = req => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };

// Text, scripts and the 3D models are sent compressed (brotli or gzip). The
// compressed copies are made once, in the background, when the server starts.
const zlib = require('node:zlib');
const PACK = new Set(['.html', '.js', '.css', '.json', '.glb', '.svg', '.txt']);
const packed = new Map(); // file -> {br, gz, mtime}
function pack(f, st) {
  const k = packed.get(f);
  if (k && k.mtime === st.mtimeMs) return k;
  if (k?.busy) return null;
  const e = { mtime: st.mtimeMs, busy: true };
  packed.set(f, e);
  fs.readFile(f, (err, b) => {
    if (err) return packed.delete(f);
    zlib.brotliCompress(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }, (e1, br) => {
      zlib.gzip(b, { level: 9 }, (e2, gz) => { if (!e1) e.br = br; if (!e2) e.gz = gz; e.busy = false; });
    });
  });
  return null;
}
(function warm(dir) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, n.name);
    if (n.isDirectory()) warm(f);
    else if (PACK.has(path.extname(f).toLowerCase())) pack(f, fs.statSync(f));
  }
})(PUB);

function serveStatic(req, res, p) {
  if (p === '/') p = '/index.html';
  let f;
  try { f = path.join(PUB, decodeURIComponent(p)); } catch { return send(res, 400, 'text/plain', 'bad path'); }
  if (!f.startsWith(PUB + path.sep)) return send(res, 404, 'text/plain', 'not found');
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'text/html; charset=utf-8', fs.readFileSync(path.join(PUB, '404.html')));
    const ext = path.extname(f).toLowerCase();
    const long = /^\/(vendor|fonts|img)\//.test(p);
    const tag = '"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': long ? 'public, max-age=604800' : 'no-cache', ETag: tag, Vary: 'Accept-Encoding', ...SEC };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    const ae = String(req.headers['accept-encoding'] || '');
    const k = PACK.has(ext) ? pack(f, st) : null;
    const enc = k && !k.busy ? (/\bbr\b/.test(ae) && k.br ? 'br' : /\bgzip\b/.test(ae) && k.gz ? 'gzip' : null) : null;
    if (enc) {
      const b = enc === 'br' ? k.br : k.gz;
      res.writeHead(200, { ...head, 'Content-Encoding': enc, 'Content-Length': b.length });
      return res.end(req.method === 'HEAD' ? undefined : b);
    }
    res.writeHead(200, { ...head, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname, ip = ipOf(req);
  try {
    if (p === '/api/health') return json(res, 200, { ok: true, commentary: modelMode, voice: voiceMode, rooms: league.rooms.size });
    if (p === '/voice-ready' || p === '/api/voice-ready') return json(res, 200, { ready: voiceMode !== 'none', commentary: modelMode !== 'none', style: DEF_STYLE, voices: { rudy: VOICES.rudy.def, bam: VOICES.bam.def }, fx: hasFfmpeg() });
    let m;
    if ((m = /^\/voice\/([a-z0-9.]{2,20})$/.exec(p)) && req.method === 'GET') return voice(req, res, m[1], u.searchParams, ip);
    if ((m = /^\/j\/([A-Za-z0-9]{4,8})$/.exec(p))) { res.writeHead(302, { Location: '/phone.html?l=' + m[1].toUpperCase() }); return res.end(); }
    if (p === '/api/league' && req.method === 'POST') {
      if (!sameSite(req)) return json(res, 403, { error: 'origin' });
      const r = league.create(ip);
      if (r.error) return json(res, 429, { error: 'busy' });
      return json(res, 200, { code: r.code, host: r.host });
    }
    if ((m = /^\/api\/league\/([A-Za-z0-9]{4,8})$/.exec(p)) && req.method === 'GET') {
      const i = league.info(m[1]);
      return i ? json(res, 200, i) : json(res, 404, { error: 'code' });
    }
    if ((m = /^\/api\/league\/([A-Za-z0-9]{4,8})\/join$/.exec(p)) && req.method === 'POST') {
      if (!sameSite(req)) return json(res, 403, { error: 'origin' });
      const b = await body(req);
      if (!b) return json(res, 400, { error: 'bad' });
      const r = league.join(m[1], b);
      return json(res, r.error ? (r.error === 'code' ? 404 : 409) : 200, r);
    }
    if ((m = /^\/api\/duel\/([A-Z0-9]{4,8})\/(accept|live|final)$/.exec(p)) && req.method === 'POST') {
      if (!duelIp.ok(ip)) return json(res, 429, { error: 'slow down' });
      const st = league.duels.receive(m[1], m[2], await body(req));
      return json(res, st, { ok: st === 200 });
    }
    if (p.startsWith('/api/')) return json(res, 404, { error: 'not found' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'no');
    return serveStatic(req, res, p);
  } catch (e) {
    console.error('[http]', e);
    send(res, 500, 'text/plain', 'error');
  }
});

// ---------- websocket ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
server.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws' || !sameSite(req)) { console.log('[ws] refused', u.pathname, 'origin', req.headers.origin, 'host', req.headers.host); return sock.destroy(); }
  wss.handleUpgrade(req, sock, head, ws => {
    const r = league.attach(u.searchParams.get('l'), u.searchParams.get('k'), ws, originOf(req));
    if (r.error) { ws.send(JSON.stringify({ k: 'error', error: r.error })); return ws.close(4000 + (r.error === 'code' ? 4 : 3), r.error); }
    const c = r.c;
    let n = 0, t = Date.now();
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('message', d => {
      if (Date.now() - t > 1000) { t = Date.now(); n = 0; }
      if (++n > 25) return;
      let m; try { m = JSON.parse(String(d)); } catch { return; }
      league.msg(c, m);
    });
    ws.on('close', () => league.detach(c));
    ws.on('error', () => {});
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch {} } }, 30000).unref();

server.listen(PORT, HOST, () => console.log(`Sunday Night Dishes on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
const bye = () => { league.close(); server.close(); process.exit(0); };
process.on('SIGTERM', bye);
process.on('SIGINT', bye);

module.exports = { server, league };
