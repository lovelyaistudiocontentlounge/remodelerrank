// Builds the GS Fine Finishers prototype pages from src/*.html.
// Each src file starts with <!--meta {json} --> then the page body.
// Shared: utility bar, header, footer, Organization + LocalBusiness, BreadcrumbList,
// and FAQPage markup generated from the page's own .faq-item headings (so they never drift).
// Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'https://www.gsfinefinishers.com';
const AREA = ['Pleasanton', 'Tri-Valley', 'East Bay', 'South Bay', 'Greater Bay Area'];

const NAV = [
  ['cabinets.html', 'Cabinets'],
  ['cnc-machining.html', 'CNC Machining'],
  ['finishing.html', 'Finishing'],
  ['doors-and-finishes.html', 'Doors'],
  ['our-work.html', 'Our Work'],
  ['how-we-work.html', 'How We Work'],
];
const CTA = ['trade-partner.html#kit-form', 'Get a Cabinet Quote'];

const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function graph(meta, body) {
  const g = [
    {
      '@type': 'Organization', '@id': `${BASE}/#org`, name: 'GS Fine Finishers', url: `${BASE}/`,
      logo: `${BASE}/images/gs-fine-finishers-logo.svg`, telephone: '+1-925-699-0611', email: 'info@gsfinefinishers.com', foundingDate: '2006',
    },
    {
      '@type': 'LocalBusiness', '@id': `${BASE}/#shop`, name: 'GS Fine Finishers',
      description: 'Custom cabinets built to drawings, with CNC machining and painted and stained finishing in house, for designers, remodelers, installers and cabinet shops. Trade only.',
      parentOrganization: { '@id': `${BASE}/#org` }, url: `${BASE}/`, telephone: '+1-925-699-0611', email: 'info@gsfinefinishers.com', foundingDate: '2006',
      image: `${BASE}/images/gs-shop-exterior.jpg`,
      address: { '@type': 'PostalAddress', streetAddress: '7059 Commerce Cir., Ste. E and F', addressLocality: 'Pleasanton', addressRegion: 'CA', postalCode: '94588', addressCountry: 'US' },
      areaServed: AREA.map((n) => ({ '@type': 'Place', name: n })),
      openingHours: '[HOURS]',
      hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'license', name: 'CSLB License [LICENSE NO.]' },
      serviceType: ['Cabinet builds', 'CNC machining', 'Cabinet finishing', 'Painted cabinet doors', 'Dovetail drawer boxes'],
    },
  ];
  const crumbs = [['index.html', 'Home'], ...(meta.crumbs || [])];
  if (meta.file !== 'index.html') {
    g.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([f, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${BASE}/${f === 'index.html' ? '' : f}` })),
    });
  }
  for (const s of meta.services || []) {
    g.push({ '@type': 'Service', name: s.name, serviceType: s.type || s.name, description: s.description,
      provider: { '@id': `${BASE}/#shop` }, areaServed: AREA.map((n) => ({ '@type': 'Place', name: n })),
      audience: { '@type': 'BusinessAudience', audienceType: 'Designers, remodelers, general contractors, installers and cabinet shops' } });
  }
  const faqs = [...body.matchAll(/<div class="faq-item[^"]*">\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
  if (faqs.length) {
    g.push({ '@type': 'FAQPage', mainEntity: faqs.map((m) => ({ '@type': 'Question', name: strip(m[1]),
      acceptedAnswer: { '@type': 'Answer', text: strip(m[2]) } })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }, null, 2);
}

function crumbsHtml(meta) {
  if (meta.file === 'index.html') return '';
  const items = [['index.html', 'Home'], ...(meta.crumbs || [])];
  return `<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>${items.map(([f, n], i) =>
    i === items.length - 1 ? `<li aria-current="page">${n}</li>` : `<li><a href="${f}">${n}</a></li>`).join('')}</ol></nav>`;
}

function page(meta, body) {
  const ld = graph(meta, body);
  // Shade every [BRACKETED PLACEHOLDER] in visible copy, whether or not the source wrapped it.
  body = body
    .replace(/<span class="ask">(\[[^\]]+\])<\/span>/g, '$1')
    .replace(/\[([A-Z0-9$][A-Z0-9$ .,:\/+\-'&;]*)\]/g, '<span class="ask">[$1]</span>');
  const nav = NAV.map(([f, n]) => `<a href="${f}"${f === meta.file ? ' aria-current="page"' : ''}>${n}</a>`).join('\n        ');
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
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/gs.css">
<script type="application/ld+json">
${ld}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="utility">
  <div class="wrap">
    <span>Trade only. <span class="u-long">Cabinets for designers, remodelers and contractors.</span></span>
    <span class="u-links"><a href="production-board.html">Lead Times</a><a href="estimate.html">Ballpark Estimate</a><a href="for-designers.html">For Designers</a><a href="service-area.html">Service Area</a><a href="about.html">About the Shop</a></span>
  </div>
</div>
<header class="masthead">
  <div class="wrap">
    <a class="wordmark" href="index.html" aria-label="GS Fine Finishers, home"><span class="mono" aria-hidden="true">GS</span><span class="wm"><b>GS Fine Finishers</b><span>TRADE CABINET SHOP</span></span></a>
    <nav class="nav" aria-label="Main">
        ${nav}
        <a class="btn" href="${CTA[0]}">${CTA[1]}</a>
    </nav>
    <details class="menu">
      <summary>Menu</summary>
      <div class="menu-panel">
        ${NAV.map(([f, n]) => `<a href="${f}">${n}</a>`).join('\n        ')}
        <a href="production-board.html">Lead Times</a>
        <a href="estimate.html">Ballpark Estimate</a>
        <a href="for-designers.html">For Designers</a>
        <a href="service-area.html">Service Area</a>
        <a href="about.html">About the Shop</a>
        <a href="${CTA[0]}">${CTA[1]}</a>
      </div>
    </details>
  </div>
</header>
${crumbsHtml(meta)}
<main id="main">
${body.trim()}
</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <a class="wordmark" href="index.html"><span class="mono" aria-hidden="true">GS</span><span class="wm"><b>GS Fine Finishers</b><span>TRADE CABINET SHOP</span></span></a>
        <p class="trade-note">Cabinets built to your drawings and finished in house, for the trade only. Your name on the project, not ours.</p>
      </div>
      <div>
        <h4>SERVICES</h4>
        <ul>
          <li><a href="cabinets.html">Cabinet builds</a></li>
          <li><a href="cnc-machining.html">CNC machining</a></li>
          <li><a href="finishing.html">Cabinet finishing</a></li>
          <li><a href="doors-and-finishes.html">Doors and drawer fronts</a></li>
          <li><a href="cabinets.html#drawers">Dovetail drawer boxes</a></li>
        </ul>
      </div>
      <div>
        <h4>FOR THE TRADE</h4>
        <ul>
          <li><a href="how-we-work.html">How we work with the trade</a></li>
          <li><a href="our-work.html">Our work</a></li>
          <li><a href="for-designers.html">Spec GS on your project</a></li>
          <li><a href="painted-doors.html">Why our painted doors last</a></li>
          <li><a href="service-area.html">Service area</a></li>
          <li><a href="about.html">About the shop</a></li>
          <li><a href="trade-partner.html">Become a trade partner</a></li>
        </ul>
      </div>
      <div>
        <h4>THE SHOP</h4>
        <ul>
          <li>7059 Commerce Cir., Suites E and F<br>Pleasanton, CA 94588<br>Shop visits by appointment</li>
          <li>(925) 699-0611</li>
          <li>info@gsfinefinishers.com</li>
          <li>CSLB <span class="ask">[LICENSE NO.]</span></li>
        </ul>
        <p class="trade-note">Serving Pleasanton, the Tri-Valley, the East Bay, the South Bay and the greater Bay Area.</p>
      </div>
    </div>
    <div class="foot-base">
      <span class="redirect">Homeowners: ask your designer or contractor about GS Fine Finishers.</span>
      <span>&copy; 2026 GS Fine Finishers. Trade only.</span>
    </div>
  </div>
</footer>
<button type="button" class="review-tag" data-preview-open>About this preview</button>
<dialog class="preview-note" aria-labelledby="pn-t">
  <span class="pn-k">FOR ANDY AND ANGIE, BEFORE YOU CLICK AROUND</span>
  <h2 id="pn-t">A starting point for our conversation.</h2>
  <ol>
    <li><b>The photos are yours.</b> They come from GS's Instagram, cleaned up for the web. The live site uses your originals or a new shop shoot.</li>
    <li><b>Every word is a first draft.</b> We rework all of it with you in the interview, in your words. Highlighted brackets are answers we still need from you.</li>
    <li><b>Every section has a job.</b> Each one answers a question your customers ask, builds trust or starts a quote. Turn on the labels below to see the job of each section.</li>
    <li><b>Some features are optional.</b> The delivery map, the Ask the shop helper, the production board and the ballpark estimator are extras. Keep them, change them or drop them.</li>
  </ol>
  <label class="pn-toggle"><input type="checkbox" data-jobs-toggle> Show the job of each section</label>
  <div class="pn-row"><button type="button" class="btn" data-preview-close>Start looking</button><a class="tlink pn-plan" href="plan/">Read the growth plan</a></div>
</dialog>
<script src="assets/preview.js" defer></script>
<button class="ask-orb" type="button" aria-expanded="false" aria-controls="ask-panel"><span class="orb" aria-hidden="true"></span><span class="ask-orb-l">Ask the shop</span></button>
<div class="ask-panel" id="ask-panel" role="dialog" aria-label="Ask GS Fine Finishers" hidden>
  <div class="ask-head"><span class="orb" aria-hidden="true"></span><div><b>Ask the shop</b><span>Answers from GS Fine Finishers' own pages</span></div><button class="ask-x" type="button" aria-label="Close">&times;</button></div>
  <div class="ask-log" aria-live="polite"></div>
  <form class="ask-form"><input type="text" name="q" placeholder="Lead times, minimums, delivery..." autocomplete="off" aria-label="Your question"><button type="submit" aria-label="Send">&rarr;</button></form>
  <p class="ask-fine">Answers come from the shop's published FAQs. Anything else is emailed to the shop. Check specs before ordering.</p>
</div>
<script src="assets/answers.js" defer></script>
<script src="assets/gs.js" defer></script>
<script src="assets/ask.js" defer></script>
<script src="assets/tools.js" defer></script>
</body>
</html>
`;
}

const src = path.join(dir, 'src');
// Includes: <!--include:name--> pulls assets/<name>.svg inline (the delivery map).
const include = (body) => body.replace(/<!--include:([a-z0-9-]+)-->/g, (_, n) => fs.readFileSync(path.join(dir, 'assets', n + '.svg'), 'utf8'));
// Ask the shop: every published FAQ on every page becomes an answer, so the helper never says
// anything the site does not say.
const answers = [];
for (const f of fs.readdirSync(src).filter((x) => x.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(src, f), 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->/);
  if (!m) throw new Error(`${f}: missing <!--meta {...} --> block`);
  const meta = { file: f, ...JSON.parse(m[1]) };
  const body = include(raw.slice(m[0].length));
  for (const q of body.matchAll(/<div class="faq-item[^"]*">\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)) {
    const qq = strip(q[1]);
    if (!answers.some((a) => a.q === qq)) answers.push({ q: qq, a: strip(q[2]), page: f, title: meta.crumbs ? meta.crumbs[meta.crumbs.length - 1][1] : 'Home' });
  }
  fs.writeFileSync(path.join(dir, f), page(meta, body));
  console.log('built', f);
}
fs.writeFileSync(path.join(dir, 'assets', 'answers.js'), '// Generated by build.mjs from every page FAQ. Do not edit by hand.\nwindow.GS_ANSWERS = ' + JSON.stringify(answers, null, 1) + ';\n');
console.log('answers', answers.length);
