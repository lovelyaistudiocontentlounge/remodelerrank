// Builds the DNA Construction Services prototype pages from src/*.html.
// Same build pattern as the GS Fine Finishers prototype: each src file starts with
// <!--meta {json} --> then the page body. Shared: utility bar, header, footer,
// GeneralContractor structured data, BreadcrumbList, Service, and FAQPage markup generated
// from the page's own FAQ headings (so they never drift). Every [BRACKETED PLACEHOLDER]
// is shaded. Ask Dave answers are collected from every page FAQ.
// Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'https://www.dnaconstructionservices.com'; // [DOMAIN TBD]
const AREA = ['Vacaville', 'Fairfield', 'Dixon', 'Suisun City', 'Davis', 'Winters', 'Vallejo', 'Benicia'];

const NAV = [
  ['kitchen-remodeling.html', 'Kitchens'],
  ['bathroom-remodeling.html', 'Bathrooms'],
  ['room-additions.html', 'Room Additions'],
  ['how-we-work.html', 'How We Work'],
  ['about.html', 'About Dave'],
];
const CTA = ['start-a-project.html', 'Start a Project'];

const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function graph(meta, body) {
  const g = [{
    '@type': 'GeneralContractor', '@id': `${BASE}/#biz`, name: 'DNA Construction Services', legalName: 'DNA Construction Services, Inc.', url: `${BASE}/`,
    description: 'Licensed general contractor for kitchen remodels, bathroom remodels and room additions in Vacaville and Solano County. Design and product selection included. The owner is on the job.',
    telephone: '+1-707-301-8897', foundingDate: '2006', founder: { '@id': `${BASE}/#dave` }, employee: [{ '@id': `${BASE}/#dave` }, { '@type': 'Person', name: 'Angie McCalmon', jobTitle: 'CFO' }],
    image: `${BASE}/images/blue-gray-kitchen-walnut-island.webp`, priceRange: '$$$',
    knowsAbout: ['Kitchen remodeling', 'Bathroom remodeling', 'Room additions', 'Framing', 'Remodel design and product selection'],
    address: { '@type': 'PostalAddress', addressLocality: 'Vacaville', addressRegion: 'CA', addressCountry: 'US' },
    areaServed: AREA.map((n) => ({ '@type': 'City', name: n })),
    hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'license', name: 'CSLB License 887704' },
    sameAs: ['[FACEBOOK URL]', '[YELP URL]'],
  }, {
    '@type': 'Person', '@id': `${BASE}/#dave`, name: 'Dave McCalmon', jobTitle: 'Owner and licensed general contractor',
    worksFor: { '@id': `${BASE}/#biz` }, image: `${BASE}/images/dave-mccalmon.webp`, homeLocation: { '@type': 'Place', name: 'Vacaville, CA' },
    description: 'Licensed California general contractor since 2006 (CSLB 887704). 30 years in construction, including 15 years as a framing foreman and five as a project manager for a Suisun City custom home builder.',
  }, {
    '@type': 'WebSite', '@id': `${BASE}/#site`, url: `${BASE}/`, name: 'DNA Construction Services', publisher: { '@id': `${BASE}/#biz` },
  }];
  if (meta.article) {
    g.push({ '@type': 'Article', headline: meta.article.headline || meta.title, description: meta.description,
      datePublished: meta.article.published, dateModified: meta.article.modified || meta.article.published,
      author: { '@id': `${BASE}/#dave` }, publisher: { '@id': `${BASE}/#biz` }, image: `${BASE}/images/${meta.article.image}`,
      mainEntityOfPage: `${BASE}/${meta.file}`, about: meta.article.about });
  }
  const crumbs = [['index.html', 'Home'], ...(meta.crumbs || [])];
  if (meta.file !== 'index.html') {
    g.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([f, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${BASE}/${f === 'index.html' ? '' : f}` })) });
  }
  for (const s of meta.services || []) {
    g.push({ '@type': 'Service', name: s.name, serviceType: s.name, description: s.description, provider: { '@id': `${BASE}/#biz` }, areaServed: AREA.map((n) => ({ '@type': 'City', name: n })) });
  }
  const faqs = [...body.matchAll(/<div class="faq-item[^"]*">\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
  if (faqs.length) g.push({ '@type': 'FAQPage', mainEntity: faqs.map((m) => ({ '@type': 'Question', name: strip(m[1]), acceptedAnswer: { '@type': 'Answer', text: strip(m[2]) } })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }, null, 2);
}

function crumbsHtml(meta) {
  if (meta.file === 'index.html') return '';
  const items = [['index.html', 'Home'], ...(meta.crumbs || [])];
  return `<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>${items.map(([f, n], i) =>
    i === items.length - 1 ? `<li aria-current="page">${n}</li>` : `<li><a href="${f}">${n}</a></li>`).join('')}</ol></nav>`;
}

const LOGO = `<span class="mk" aria-hidden="true">DNA</span><span class="nm">DNA Construction<span>KITCHENS · BATHS · ADDITIONS</span></span>`;

function page(meta, body) {
  const ld = graph(meta, body);
  body = body
    .replace(/<span class="ask">(\[[^\]]+\])<\/span>/g, '$1')
    .replace(/\[([A-Z0-9$][A-Z0-9$ .,:\/+\-'&;%]*)\]/g, '<span class="ask">[$1]</span>');
  const nav = NAV.map(([f, n]) => `<a href="${f}"${f === meta.file ? ' aria-current="page"' : ''}>${n}</a>`).join('\n      ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<meta name="description" content="${meta.description}">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${BASE}/${meta.file === 'index.html' ? '' : meta.file}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Hanken+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/dna.css">
<script type="application/ld+json">
${ld}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="util"><div class="wrap">
  <span class="u-l">Licensed general contractor, CSLB <span class="ask">887704</span>. Workers' comp on every crew member.</span>
  <span class="u-r"><a href="guides.html">Guides</a><a href="service-area.html">Service Area</a><a href="our-work.html">Our Work</a><a class="tel" href="tel:+17073018897">Call or text Dave: 707-301-8897</a></span>
</div></div>
<header class="mast"><div class="wrap">
  <a class="logo" href="index.html" aria-label="DNA Construction Services, home">${LOGO}</a>
  <nav class="nav" aria-label="Main">
      ${nav}
      <a class="btn" href="${CTA[0]}">${CTA[1]}</a>
  </nav>
  <details class="menu"><summary>Menu</summary><div class="menu-panel">
    ${NAV.map(([f, n]) => `<a href="${f}">${n}</a>`).join('\n    ')}
    <a href="our-work.html">Our Work</a>
    <a href="guides.html">Guides</a>
    <a href="service-area.html">Service Area</a>
    <a href="${CTA[0]}">${CTA[1]}</a>
  </div></details>
</div></header>
${crumbsHtml(meta)}
<main id="main">
${body.trim()}
</main>
<footer class="foot"><div class="wrap">
  <div class="foot-g">
    <div>
      <a class="logo" href="index.html">${LOGO}</a>
      <p style="margin-top:18px">Kitchen remodels, bathroom remodels and room additions in Vacaville and Solano County. Designed with you, built by a small crew, with the licensed owner on the job.</p>
    </div>
    <div><h4>Remodeling</h4><ul>
      <li><a href="kitchen-remodeling.html">Kitchen remodeling</a></li>
      <li><a href="bathroom-remodeling.html">Bathroom remodeling</a></li>
      <li><a href="room-additions.html">Room additions</a></li>
      <li><a href="how-we-work.html#design">Design and selections</a></li>
    </ul></div>
    <div><h4>Company</h4><ul>
      <li><a href="about.html">About Dave</a></li>
      <li><a href="how-we-work.html">How we work</a></li>
      <li><a href="our-work.html">Our work</a></li>
      <li><a href="guides.html">Homeowner guides</a></li>
      <li><a href="service-area.html">Service area</a></li>
      <li><a href="start-a-project.html">Start a project</a></li>
    </ul></div>
    <div><h4>Contact</h4><ul>
      <li>Call or text Dave: 707-301-8897</li>
      <li><span class="ask">[EMAIL]</span></li>
      <li>Vacaville, CA</li>
      <li>CSLB <span class="ask">887704</span>, <span class="ask">[CLASS]</span></li>
    </ul></div>
  </div>
  <div class="foot-b"><span>&copy; 2026 DNA Construction Services, Inc. Family owned since 2006. Licensed, insured, workers' comp on every crew member.</span><span><a href="[FACEBOOK URL]">Facebook</a> &middot; <a href="[YELP URL]">Yelp</a></span></div>
</div></footer>
<button type="button" class="review-tag" data-preview-open>About this preview</button>
<dialog class="preview-note" aria-labelledby="pn-t">
  <span class="pn-k">FOR DAVE, BEFORE YOU CLICK AROUND</span>
  <h2 id="pn-t">A first draft, built from our conversation.</h2>
  <ol>
    <li><b>Every word is a first draft.</b> It comes from what you told me: kitchens, baths and additions, not the cheapest bid, you on the job, a few projects at a time. We rework it together in your words. Highlighted brackets are answers I still need from you.</li>
    <li><b>The photo boxes are waiting for your work.</b> Each one says which shot goes there. We pull the best from your Facebook and your phone, or set up a short photo day on a finished job.</li>
    <li><b>The site is built to bring you better jobs, not more calls.</b> It explains why you are not the lowest bid, and the project form asks budget and timing up front, so the leads that reach you are worth a call back.</li>
    <li><b>Nothing here is decoration.</b> Every section has one job: answer a worry, prove a claim, help Google find you, or start a project. The dark labels show each job. Untick the box below to hide them. Anything marked OPTIONAL can go.</li>
  </ol>
  <label class="pn-toggle"><input type="checkbox" data-jobs-toggle checked> Show the job of each section</label>
  <div class="cta-row"><button type="button" class="btn" data-preview-close>Start looking</button><a class="tlink" href="proposal/">Read the proposal</a></div>
</dialog>
<button class="ask-orb" type="button" aria-expanded="false" aria-controls="ask-panel"><span class="dot" aria-hidden="true">?</span>Ask Dave</button>
<div class="ask-panel" id="ask-panel" role="dialog" aria-label="Ask DNA Construction" hidden>
  <div class="ask-head"><div><b>Ask Dave</b>Answers from this site's own FAQs</div><button class="ask-x" type="button" aria-label="Close">&times;</button></div>
  <div class="ask-log" aria-live="polite"></div>
  <form class="ask-form"><input type="text" name="q" placeholder="Cost, timing, permits..." autocomplete="off" aria-label="Your question"><button type="submit" aria-label="Send">&rarr;</button></form>
  <p class="ask-fine">Anything not covered here goes to Dave by email.</p>
</div>
<script src="assets/answers.js" defer></script>
<script src="assets/dna.js" defer></script>
</body>
</html>
`;
}

const src = path.join(dir, 'src');
const answers = [];
for (const f of fs.readdirSync(src).filter((x) => x.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(src, f), 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->/);
  if (!m) throw new Error(`${f}: missing <!--meta {...} --> block`);
  const meta = { file: f, ...JSON.parse(m[1]) };
  const body = raw.slice(m[0].length);
  for (const q of body.matchAll(/<div class="faq-item[^"]*">\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)) {
    const qq = strip(q[1]);
    if (!answers.some((a) => a.q === qq)) answers.push({ q: qq, a: strip(q[2]), page: f, title: meta.crumbs ? meta.crumbs[meta.crumbs.length - 1][1] : 'Home' });
  }
  fs.writeFileSync(path.join(dir, f), page(meta, body));
  console.log('built', f);
}
fs.writeFileSync(path.join(dir, 'assets', 'answers.js'), '// Generated by build.mjs from every page FAQ. Do not edit by hand.\nwindow.DNA_ANSWERS = ' + JSON.stringify(answers, null, 1) + ';\n');
console.log('answers', answers.length);

// AEO files. Prototype: robots blocks everything; the launch version below is written alongside for go-live.
const pages = fs.readdirSync(src).filter((x) => x.endsWith('.html')).sort();
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map((f) => `  <url><loc>${BASE}/${f === 'index.html' ? '' : f}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(dir, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(dir, 'robots.launch.txt'), '# Use at launch: search engines and AI assistants welcome.\nUser-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ' + BASE + '/sitemap.xml\n');
const metaOf = (f) => JSON.parse(fs.readFileSync(path.join(src, f), 'utf8').match(/^<!--meta\s*([\s\S]*?)-->/)[1]);
const line = (f) => `- [${metaOf(f).title.split(' | ')[0]}](${BASE}/${f === 'index.html' ? '' : f}): ${metaOf(f).description}`;
fs.writeFileSync(path.join(dir, 'llms.txt'), `# DNA Construction Services, Inc.

> Licensed general contractor (CSLB 887704) for kitchen remodels, bathroom remodels and room additions in Vacaville and Solano County, California. Family owned by Dave and Angie McCalmon since 2006. Dave has 30 years in construction, including 15 years as a framing foreman, and is on each job about 95% of the time. The company takes two or three projects at a time and includes design and product selection.

Service area: ${AREA.join(', ')}.
Contact: call or text Dave at 707-301-8897. Project requests: ${BASE}/start-a-project.html

## Services
${['kitchen-remodeling.html', 'bathroom-remodeling.html', 'room-additions.html'].map(line).join('\n')}

## Homeowner guides
${pages.filter((f) => metaOf(f).article).map(line).join('\n')}

## About
${['about.html', 'how-we-work.html', 'our-work.html', 'service-area.html'].map(line).join('\n')}

## Questions and answers
${answers.map((a) => `- ${a.q} ${a.a}`).join('\n')}
`);
console.log('sitemap, robots, llms.txt written');
