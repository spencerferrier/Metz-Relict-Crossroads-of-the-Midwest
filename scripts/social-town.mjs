// Six 1080 x 1350 social images, one per rendering. Usage: node scripts/social-town.mjs <port> <outdir>
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [port, outdir] = process.argv.slice(2);
mkdirSync(outdir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
await page.evaluate(() => document.fonts.ready);
const names = { A: '1849', B: '1854', C: '1880', D: '1950', E: '1985', F: 'today' };
for (const k of Object.keys(names)) {
  const url = await page.evaluate((key) => window.__social(key), k);
  const f = `${outdir}/metz-${k}-${names[k]}.png`;
  writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', f);
}
await browser.close();
