// Screenshots of the built walk page. node scripts/shoot-walk.mjs <port> <outdir> <width> <height> <touch 0|1> name=query ...
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [port, out, w, h, touch, ...jobs] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, hasTouch: touch === '1', isMobile: touch === '1', deviceScaleFactor: +(process.env.DSF || 1) });
await Promise.all(jobs.map(async (j) => {
  const i = j.indexOf('='), page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('[page error]', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/walk.html?shot&${j.slice(i + 1)}`); await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/${j.slice(0, i)}.png` }); console.log('wrote', j.slice(0, i), await page.evaluate(() => { const r = window.__walk?.renderer.info.render; return r ? `${r.calls} calls ${r.triangles} triangles` : window.__error; }));
}));
await browser.close();
