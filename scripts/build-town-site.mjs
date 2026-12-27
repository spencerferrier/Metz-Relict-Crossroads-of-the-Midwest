// Bundle the interactive crossroads plate (and the school cutaway it links to) into dist/town/,
// a folder of plain files ready to publish: index.html, town.js, school.html, school.js, data, fonts.
import { build } from 'esbuild';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
const V = process.argv[2] === 'public' ? 'public' : 'academic';
const out = V === 'public' ? 'dist/town-public' : 'dist/town';
rmSync(out, { recursive: true, force: true });
const cp = (a, b) => { mkdirSync(dirname(`${out}/${b}`), { recursive: true }); copyFileSync(a, `${out}/${b}`); };
await build({ entryPoints: { town: 'src/town.js', school: 'src/school.js', walk: 'src/walk.js' }, bundle: true, format: 'esm', minify: true, outdir: out, target: 'es2020', legalComments: 'none' });
const pin = (h) => (V === 'public' ? h.replace('<head>', `<head>\n<script>globalThis.__STF_VERSION='public'</script>`) : h);
writeFileSync(`${out}/index.html`, pin(readFileSync('src/town.html', 'utf8')));
cp('src/town.css', 'town.css');
writeFileSync(`${out}/walk.html`, pin(readFileSync('src/walk.html', 'utf8')));
cp('src/walk.css', 'walk.css');
for (const f of ['cases/metz/case.json', `cases/metz/text/${V}.json`, `text/${V}.json`, 'cases/metz/geo/town.json', 'cases/metz/geo/hinterland.json', 'cases/metz/geo/county.json', 'cases/metz/geo/walk.json', 'cases/metz/geo/cover.png']) cp(`src/${f}`, f);
for (const f of ['leaves.webp', 'leaves_a.webp', 'bark.webp', 'ground.webp', 'ground_n.webp']) cp(`src/tex/${f}`, `tex/${f}`);   // the walk's trees and ground
const F = 'node_modules/@fontsource';
const fonts = {
  'archivo-400.woff2': 'archivo/files/archivo-latin-400-normal.woff2', 'archivo-700.woff2': 'archivo/files/archivo-latin-700-normal.woff2',
  'source-serif-4-400.woff2': 'source-serif-4/files/source-serif-4-latin-400-normal.woff2', 'source-serif-4-400-italic.woff2': 'source-serif-4/files/source-serif-4-latin-400-italic.woff2',
  'space-mono-400.woff2': 'space-mono/files/space-mono-latin-400-normal.woff2', 'space-mono-700.woff2': 'space-mono/files/space-mono-latin-700-normal.woff2',
  'alfa-slab-one-400.woff2': 'alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2',
  'ibm-plex-sans-condensed-400.woff2': 'ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-400-normal.woff2',
  'ibm-plex-sans-condensed-500.woff2': 'ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-500-normal.woff2',
  'ibm-plex-sans-condensed-600.woff2': 'ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-600-normal.woff2',
};
for (const [a, b] of Object.entries(fonts)) cp(`${F}/${b}`, `fonts/${a}`);
// the cutaway page: local fonts, phone scaling, a way back
let s = readFileSync('src/school.html', 'utf8');
s = s.replace(/url\('\.\.\/node_modules\/@fontsource\/[^/]+\/files\/([a-z0-9-]+)-latin-(\d+)-normal\.woff2'\)/g, (m, fam, w) => `url('./fonts/${fam}-${w}.woff2')`);
s = s.replace(/<meta name="viewport"[^>]*>/, '').replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1">');
s = s.replace(/<script type="module" src="[^"]+"><\/script>/, '<script type="module" src="./school.js"></script>');
s = s.replace('<body>', '<body>\n<a id="back" href="./index.html?year=1951" style="position:fixed;left:14px;top:3px;z-index:5;font-family:\'IBM Plex Sans Condensed\';font-size:15px;color:#1C2529;background:#ECEFE8;padding:4px 8px;border:1px solid #1C2529;text-decoration:none"></a>\n<script>if(window.name==="over")document.getElementById("back").remove()</script>');
writeFileSync(`${out}/school.html`, pin(s));
// the Ferrier mills page, with the same way back
const back = JSON.parse(readFileSync(`src/cases/metz/text/${V}.json`, 'utf8')).town.ui.back;
writeFileSync(`${out}/mills.html`, readFileSync('src/mills.html', 'utf8').replace('<!--back-->', `<a id="back" href="./index.html?year=1880">${back}</a>\n<script>if(window.name==="over")document.getElementById("back").remove()</script>`));
console.log('built', out);
