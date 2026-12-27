// Copy the two builds into docs/ for GitHub Pages: the academic version at the root, the public version at docs/public/.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
rmSync('docs', { recursive: true, force: true });
cpSync('dist/town', 'docs', { recursive: true });
cpSync('dist/town-public', 'docs/public', { recursive: true });
// what a shared link shows: title, one line, and a picture of the school as drawn in the walk
const SITE = 'https://spencerferrier.github.io/Metz-Relict-Crossroads-of-the-Midwest/', IMG = 'preview/metz-school-1951.jpg';
cpSync('src/preview', 'docs/preview', { recursive: true });
const PAGES = {
  'index.html': ['Metz, Indiana: A Crossroads in Time', 'A scale model of the village in 3D. Slide from 1849 to today, look inside the brick school built in 1915–16 and its gym, and walk the streets.'],
  'school.html': ['Metz Consolidated School', 'Look inside the school built in 1915–16 and its 1936 gym in Metz, Indiana.'],
  'walk.html': ['Walk through Metz, Indiana', 'Walk the streets or fly above the village in different years.'],
};
for (const dir of ['', 'public/']) for (const [f, [t, d]] of Object.entries(PAGES)) {
  const path = `docs/${dir}${f}`, html = readFileSync(path, 'utf8'), at = html.indexOf('</title>') + 8;
  if (at < 8) throw new Error(`no title in ${path}`);
  const tags = [['og:type', 'website'], ['og:title', t], ['og:description', d], ['og:url', SITE + dir + (f === 'index.html' ? '' : f)], ['og:image', SITE + IMG], ['og:image:width', '1200'], ['og:image:height', '630'], ['og:image:alt', 'The Metz school and its gym, drawn in 3D']];
  writeFileSync(path, html.slice(0, at) + tags.map(([k, v]) => `\n<meta property="${k}" content="${v}">`).join('') + '\n<meta name="twitter:card" content="summary_large_image">' + html.slice(at));
}
writeFileSync('docs/.nojekyll', '');
console.log('docs/ ready for GitHub Pages');
