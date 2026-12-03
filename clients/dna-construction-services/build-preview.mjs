// Builds the private review site for Netlify into ./dist (draft site + proposal).
// Same pattern as the GS Fine Finishers preview: only finished pages and assets are copied, every page is
// noindex, robots.txt blocks crawlers, and _headers adds X-Robots-Tag.
// Run from this folder: node build-preview.mjs, then
// netlify deploy --prod --dir dist --site <DNA preview site id>  (never from CONTENTsystem)
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const mock = path.join(here, 'mockup'), dist = path.join(here, 'dist');
execSync('node build.mjs', { cwd: mock, stdio: 'inherit' });
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'proposal'), { recursive: true });
for (const f of fs.readdirSync(mock)) if (f.endsWith('.html')) fs.copyFileSync(path.join(mock, f), path.join(dist, f));
fs.cpSync(path.join(mock, 'assets'), path.join(dist, 'assets'), { recursive: true });
fs.cpSync(path.join(mock, 'images'), path.join(dist, 'images'), { recursive: true });
for (const f of ['sitemap.xml', 'llms.txt']) fs.copyFileSync(path.join(mock, f), path.join(dist, f));
fs.copyFileSync(path.join(here, 'proposal.html'), path.join(dist, 'proposal', 'index.html'));
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(dist, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log('dist ready:', count(dist), 'files');
