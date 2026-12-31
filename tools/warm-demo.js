// Makes and caches the voice of every demo-match line once, so visitors to the
// landing page never wait for (or spend) a fresh voice call. Run on the server.
//   node tools/warm-demo.js http://localhost:8080
const BASE = process.argv[2] || 'http://localhost:8080';
const fs = require('node:fs');
const LAGA = JSON.parse(fs.readFileSync(__dirname + '/../public/laga.js', 'utf8').replace(/^[\s\S]*?const LAGA=/, '').replace(/;\s*$/, ''));
const jobs = [];
for (const n of Object.keys(LAGA)) LAGA[n].events.forEach((e, k) => (e.lines || []).forEach((l, j) => {
  const who = l.startsWith('BOTH:') ? ['rudy', 'bam'] : [l.startsWith('BAM:') ? 'bam' : 'rudy'];
  for (const w of who) jobs.push(`/voice/d${n}.${k}.${j}?w=${w}`);
}));
(async () => {
  let ok = 0, bad = 0;
  const run = async () => { while (jobs.length) { const u = jobs.shift(); try { const r = await fetch(BASE + u); await r.arrayBuffer(); r.ok ? ok++ : bad++; } catch { bad++; } } };
  await Promise.all([run(), run()]);
  console.log('cached', ok, 'failed', bad);
})();
