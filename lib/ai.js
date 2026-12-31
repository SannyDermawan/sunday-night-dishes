// How the server reaches the model and the voices.
//
// On a Fly.io Sprite: through the Sprites connector gateway. The key lives in the
// Fly.io connector, never in the Sprite; the gateway adds the Authorization header.
// On a laptop: ADAPTION_API_KEY / DEEPGRAM_API_KEY from the environment, if set.
// With neither: recorded lines and cartoon babble. Nothing here ever logs a key.
'use strict';
const { execFile } = require('node:child_process');

const PROVIDERS = {
  adaption: { base: 'https://api.prod.adaptionlabs.ai/api/v1', env: 'ADAPTION_API_KEY', prefix: 'Bearer' },
  deepgram: { base: 'https://api.deepgram.com', env: 'DEEPGRAM_API_KEY', prefix: 'Token' },
};
const LIST_URL = process.env.SPRITE_GATEWAY_LIST || 'http://sprite.internal/v1/gateway/list';
const found = {};
const log = (...a) => { if (!process.env.QUIET) console.log('[ai]', ...a); };

function pickUrl(obj, name) {
  // walk any JSON shape and find a gateway_base_url that belongs to `name`
  let hit = null;
  const walk = (o, ctx) => {
    if (hit || !o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(x => walk(x, ctx));
    const label = [ctx, o.name, o.provider, o.id, o.slug, o.connector, o.title].filter(Boolean).join(' ').toLowerCase();
    if (typeof o.gateway_base_url === 'string' && label.includes(name)) { hit = o.gateway_base_url; return; }
    for (const [k, v] of Object.entries(o)) walk(v, k === 'connected' || k === 'connectors' || k === 'available' ? ctx : (ctx + ' ' + k));
  };
  walk(obj, '');
  return hit;
}

function fromSpriteEnv(name) {
  return new Promise(res => {
    execFile('sprite-env', ['connectors', 'find', name], { timeout: 4000 }, (err, out) => {
      if (err || !out) return res(null);
      // the gateway address always looks like http://sprite.internal/v1/gateway/<kind>/<id>
      const g = String(out).match(/https?:\/\/sprite\.internal\/v1\/gateway\/[a-z0-9_-]+\/[A-Za-z0-9_-]+/);
      if (g) return res(g[0]);
      try { const j = JSON.parse(out); const u = pickUrl(j, name) || j.gateway_base_url || j.url; if (u) return res(u); } catch {}
      const m = String(out).match(/https?:\/\/[^\s"']+/);
      res(m ? m[0] : null);
    });
  });
}

async function fromList(name) {
  try {
    const r = await fetch(LIST_URL, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    return pickUrl(await r.json(), name);
  } catch { return null; }
}

// -> {mode, base, headers} ; cached, re-checked every 2 minutes while missing
async function route(name) {
  const p = PROVIDERS[name], c = found[name];
  if (c && (c.mode !== 'none' || Date.now() - c.at < 120000)) return c;
  let r;
  const override = process.env[name.toUpperCase() + '_GATEWAY_URL'];
  let gw = override || await fromSpriteEnv(name) || await fromList(name);
  if (gw && !override && !/^https?:\/\/sprite\.internal\//.test(gw)) gw = null; // never call the upstream without the gateway
  if (gw) r = { mode: 'gateway', base: gw.replace(/\/+$/, ''), headers: {} };
  else if (process.env[p.env]?.trim()) r = { mode: 'key', base: p.base, headers: { Authorization: p.prefix + ' ' + process.env[p.env].trim() } };
  else r = { mode: 'none' };
  r.at = Date.now();
  if (!c || c.mode !== r.mode) log(`${name}: ${r.mode === 'gateway' ? 'Sprites connector gateway' : r.mode === 'key' ? 'key from environment' : 'not available, using recorded lines'}`);
  found[name] = r;
  return r;
}

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

let calls = 0;
async function chat(model, messages) {
  const r = await route('adaption');
  if (r.mode === 'none') throw new HttpError(503, 'no model');
  calls++;
  const res = await fetch(r.base + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...r.headers },
    body: JSON.stringify({ model, max_tokens: 200, temperature: 1, reasoning_effort: 'none', messages }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new HttpError(res.status, 'model ' + res.status);
  const j = await res.json();
  log(`line via ${r.mode === 'gateway' ? 'connector gateway' : 'env key'} (${model})`);
  return String(j.choices?.[0]?.message?.content ?? '').trim();
}

// An MP3 must start with an ID3 tag or an MPEG frame sync. A gateway that
// mangled the bytes (for example by decoding them as text) fails this.
function looksLikeMp3(b) {
  return b.length > 512 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));
}

async function speak(text, model, speed) {
  const r = await route('deepgram');
  if (r.mode === 'none') throw new HttpError(503, 'no voice');
  const q = new URLSearchParams({ model, encoding: 'mp3', expressivity: '2', speed: String(speed) });
  const res = await fetch(r.base + '/v2/speak?' + q, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...r.headers },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new HttpError(res.status, 'voice ' + res.status + ': ' + (await res.text()).slice(0, 200));
  const b = Buffer.from(await res.arrayBuffer());
  if (!looksLikeMp3(b)) throw new HttpError(502, `voice came back broken (${b.length} bytes, ${res.headers.get('content-type')})`);
  log(`voice via ${r.mode === 'gateway' ? 'connector gateway' : 'env key'} (${model}, ${b.length} bytes)`);
  return b;
}

async function status() {
  const [a, d] = await Promise.all([route('adaption'), route('deepgram')]);
  return { commentary: a.mode, voice: d.mode, modelCalls: calls };
}

module.exports = { route, chat, speak, status, pickUrl, looksLikeMp3, HttpError, _reset: () => { for (const k in found) delete found[k]; } };
