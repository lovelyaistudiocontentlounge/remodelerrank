// Builds the private review site for Netlify into ./dist (site + growth plan).
// Only finished pages and assets are copied; src/, build scripts and the split-hero test page stay local.
// Every page is noindex, robots.txt blocks crawlers, and _headers adds X-Robots-Tag for good measure.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const mock = path.join(here, 'mockup'), dist = path.join(here, 'dist');
execSync('node build.mjs', { cwd: mock, stdio: 'inherit' });
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'plan'), { recursive: true });
for (const f of fs.readdirSync(mock)) {
  if (f.endsWith('.html') && f !== 'hero-option-split.html') fs.copyFileSync(path.join(mock, f), path.join(dist, f));
}
fs.cpSync(path.join(mock, 'assets'), path.join(dist, 'assets'), { recursive: true, filter: (s) => !s.endsWith('.svg') });
fs.cpSync(path.join(mock, 'images'), path.join(dist, 'images'), { recursive: true, filter: (s) => !/\.(png|jpg|jpeg)$/i.test(s) || !fs.statSync(s).isFile() || fs.statSync(s).size < 3e6 });
// Plan: the artifact file is a fragment; give it a full document so it renders in standards mode.
const plan = fs.readFileSync(path.join(here, 'delivery-plan.html'), 'utf8');
const cut = plan.indexOf('<div class="page">');
fs.writeFileSync(path.join(dist, 'plan', 'index.html'),
  '<!doctype html>\n<html lang="en" class="hosted">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="robots" content="noindex, nofollow">\n' +
  plan.slice(0, cut) + '\n</head>\n<body>\n' + plan.slice(cut) + '\n</body>\n</html>\n');
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(dist, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log('dist ready:', count(dist), 'files');
