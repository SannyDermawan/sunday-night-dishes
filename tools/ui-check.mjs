// Screenshots of the live product at the three reference sizes, for the
// side-by-side check against the approved design. Needs Playwright + Chromium.
//   BASE=https://dishes-red-cavkk.sprites.app OUT=public/ui-check node tools/ui-check.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8080';
const OUT = process.env.OUT || 'ui-check';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sizes = [[1440, 900], [900, 800], [390, 844]];
const log = [];
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const t0 = Date.now();
  await page.goto(BASE + '/');
  await page.waitForSelector('#tv.live, #tv.flat', { timeout: 60000 });
  const live = await page.evaluate(() => document.querySelector('#tv').classList.contains('live'));
  log.push(`${w}x${h} landing ready in ${((Date.now() - t0) / 1000).toFixed(1)}s, 3D ${live ? 'on' : 'off'}`);
  await sleep(4000);
  await page.screenshot({ path: `${OUT}/${w}-hero.png`, timeout: 180000 });
  for (const [sel, name] of [['.how', 'how'], ['.pan', 'pan'], ['.homes', 'homes'], ['.pod', 'pod'], ['.faq', 'faq'], ['footer', 'footer']]) {
    await page.locator(sel).scrollIntoViewIfNeeded(); await sleep(700);
    await page.screenshot({ path: `${OUT}/${w}-${name}.png`, timeout: 180000 });
  }
  // league: lobby, match, VAR, result
  await page.goto(BASE + '/league.html');
  await page.waitForFunction(() => /^Code /.test(document.querySelector('#jst')?.textContent || ''), null, { timeout: 30000 });
  await sleep(2500);
  await page.screenshot({ path: `${OUT}/${w}-league-lobby.png`, timeout: 180000 });
  const t1 = Date.now();
  await page.click('#lobby .go .btn');
  await page.waitForSelector('#phones:not([hidden]) iframe.on', { timeout: 15000 }).catch(() => {});
  await sleep(3000);
  const phone = page.frameLocator('#phones iframe.on');
  const tab = async n => { const b = page.locator(`#phones .tabs button:has-text("${n}")`); if (await b.count() && await b.isVisible()) await b.click(); await sleep(800); };
  await tab('Mom'); await phone.locator('#items button:has-text("Glasses")').click(); await sleep(3500);
  await page.screenshot({ path: `${OUT}/${w}-league-match.png`, timeout: 180000 });
  await tab('Kai'); await phone.locator('#var').click(); await sleep(400);
  const pick = phone.locator('#who button:has-text("Mom")'); if (await pick.count()) await pick.click();
  await sleep(2500);
  await page.screenshot({ path: `${OUT}/${w}-league-var.png`, timeout: 180000 });
  await phone.locator('#own').click(); await sleep(2000);
  for (const [n, its] of [['Mom', ['Glasses', 'Plates', 'Cutlery', 'Frying pan']], ['Kai', ['Shirts', 'Trousers', 'Towels', 'Socks']], ['Dad', ['Pillows', 'Table', 'Shelves', 'Floor']]]) { await tab(n); for (const it of its) { await phone.locator(`#items button:has-text("${it}")`).click(); await sleep(600); } }
  await page.waitForSelector('#tv .result', { timeout: 60000 });
  log.push(`${w}x${h} league match from Aprons on to result: ${((Date.now() - t1) / 1000).toFixed(1)}s, label "${await page.locator('.ctl .lbl').textContent()}"`);
  await sleep(2500);
  await page.screenshot({ path: `${OUT}/${w}-end.png`, timeout: 180000 });
  if (w === 390) { await page.goto(BASE + '/phone.html?l=' + JSON.parse(await page.evaluate(() => localStorage.sndHome)).code); await sleep(1500); await page.screenshot({ path: `${OUT}/390-phone-join.png`, timeout: 180000 }); }
  const sw = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  log.push(`${w}x${h} sideways scroll: ${sw ? 'YES' : 'no'}; page errors: ${errs.length ? errs.slice(0, 5).join(' | ') : 'none'}`);
  await ctx.close();
}
fs.writeFileSync(`${OUT}/log.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
await browser.close();
