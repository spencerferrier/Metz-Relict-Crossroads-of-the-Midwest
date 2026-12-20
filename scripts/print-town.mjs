// Print the built interactive to PDF (one rendering per page), the way a browser's print does.
// Usage: node scripts/print-town.mjs <port> <out.pdf>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [port, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(`http://127.0.0.1:${port}/index.html?print`);
await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
await page.evaluate(() => document.body.classList.remove('printview'));
await page.emulateMedia({ media: 'print' });
await page.pdf({ path: out, format: 'Letter', printBackground: true, preferCSSPageSize: true });
console.log('wrote', out);
await browser.close();
