// Records the real product for the video: the landing, a quick-trial league
// match played through the docked phones, VAR, and the result. Writes webm clips
// and a JSON log of every line Rudy and Bam said (with its voice ids and time),
// so compose.mjs can lay the real voices under the picture.
// Run where Chromium can run: npm i -D playwright && npx playwright install --with-deps chromium
//   BASE=https://your-sprite.sprites.app node tools/video/record.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8080';
const OUT = process.env.OUT || 'video-out';
const W = +process.env.W || 1280, H = +process.env.H || 720;
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });

async function clip(name, fn) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const t0 = Date.now(), said = [];
  page.on('websocket', ws => ws.on('framereceived', f => {
    try { const m = JSON.parse(f.payload); if (m.k === 'say') said.push({ t: (Date.now() - t0) / 1000, lines: m.lines, ids: m.ids, ai: m.ai }); if (m.k === 'ev') said.push({ t: (Date.now() - t0) / 1000, ev: m.e }); } catch {}
  }));
  await fn(page);
  const v = page.video();
  await ctx.close();
  fs.renameSync(await v.path(), `${OUT}/${name}.webm`);
  fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(said, null, 1));
  console.log('clip', name, ((Date.now() - t0) / 1000).toFixed(1) + 's', said.filter(s => s.lines).length, 'lines');
}

await clip('landing', async page => {
  await page.goto(BASE + '/');
  await page.waitForSelector('#tv.live, #tv.flat', { timeout: 30000 });
  await sleep(4000);
  await page.click('#play');
  await sleep(26000);
});

await clip('match', async page => {
  await page.goto(BASE + '/league.html');
  await page.waitForFunction(() => /^Code /.test(document.querySelector('#jst')?.textContent || ''), null, { timeout: 30000 });
  await sleep(3000);
  await page.click('#lobby .go .btn');
  await page.waitForSelector('#phones:not([hidden]) iframe.on');
  const phone = () => page.frameLocator('#phones iframe.on');
  const tab = n => page.click(`#phones .tabs button:has-text("${n}")`);
  const tap = async (n, item) => { await tab(n); await sleep(700); await phone().locator(`#items button:has-text("${item}")`).click(); };
  await sleep(2500);
  await tap('Mom', 'Glasses'); await sleep(5000);
  await tap('Kai', 'Shirts'); await sleep(5000);
  await tap('Dad', 'Pillows'); await sleep(4000);
  await tap('Mom', 'Plates'); await sleep(3000);
  await tap('Mom', 'Cutlery'); await sleep(3000);
  await tap('Mom', 'Frying pan'); await sleep(3000);
  await tab('Kai'); await sleep(700);
  await phone().locator('#var').click(); await sleep(400);
  const pick = phone().locator('#who button:has-text("Mom")');
  if (await pick.count()) await pick.click();
  await sleep(5000);
  await phone().locator('#own').click(); await sleep(5000);
  for (const [n, items] of [['Kai', ['Trousers', 'Towels', 'Socks']], ['Dad', ['Table', 'Shelves', 'Floor']], ['Mom', ['Frying pan']]]) for (const it of items) { await tap(n, it); await sleep(2200); }
  await page.waitForSelector('#tv .result', { timeout: 60000 });
  await sleep(6000);
});

await browser.close();
