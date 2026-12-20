// Screenshots of the built interactive (dist/town served on a local port). Usage:
// node scripts/shoot-town.mjs <port> <outdir> <name> <width> <height> <query> [fullPage]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [port, outdir, name, w, h, q, full] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF || 1) });
page.on('pageerror', (e) => console.log('[page error]', e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html${q && q !== '-' ? '?' + q : ''}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
const err = await page.evaluate(() => window.__error);
if (err) console.log('ERROR', err);
await page.waitForTimeout(1500);
await page.screenshot({ path: `${outdir}/${name}.png`, fullPage: full === 'full' });
console.log('wrote', name);
await browser.close();
