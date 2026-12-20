// Copy the two builds into docs/ for GitHub Pages: the academic version at the root, the public version at docs/public/.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
rmSync('docs', { recursive: true, force: true });
cpSync('dist/town', 'docs', { recursive: true });
cpSync('dist/town-public', 'docs/public', { recursive: true });
writeFileSync('docs/.nojekyll', '');
console.log('docs/ ready for GitHub Pages');
