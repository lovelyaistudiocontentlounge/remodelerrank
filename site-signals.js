// Free website signals, adapted from Harvey's profile collector
// (github.com/ethanplusai/harvey, MIT). No API calls, no model calls: regex over
// the homepage we already download, plus sitemap.xml and one contact page.

const dns = require('dns').promises;

// ─── Agency credit ────────────────────────────────────────────────────────────
// Footer links that are never the site's agency.
const BENIGN_HOSTS = [
  'facebook.', 'instagram.', 'twitter.', 'x.com', 'linkedin.', 'youtube.',
  'tiktok.', 'pinterest.', 'yelp.', 'nextdoor.', 'threads.',
  'google.com', 'g.page', 'goo.gl', 'wa.me', 'bing.com', 'apple.com',
  'greensky', 'wellsfargo', 'synchrony', 'affirm', 'paypal', 'stripe.com',
  'bbb.org', 'angi.com', 'homeadvisor', 'houzz.', 'buildzoom', 'thumbtack',
  'porch.com', 'nari.org', 'trustpilot', 'birdeye', 'podium.com', 'guildquality',
  'accessibe', 'userway', 'audioeye', 'termly', 'iubenda', 'onetrust',
  'cloudflare', 'godaddy', 'wordpress.org', 'wix.com', 'squarespace.com',
  'shopify.com', 'webflow.com', 'duda.co', 'gtranslate', 'jquery',
  'gstatic', 'googleapis', 'cloudfront', 'w3.org', 'schema.org',
  'cslb.ca.gov', 'ca.gov', 'energystar.gov', 'nahb.org',
];

// Wording before the link decides confidence. Only 0.75+ is recorded: naming the
// wrong agency in an email is worse than saying nothing.
const STRONG_CREDIT = /\b(powered|website|site|web\s*design|designed|developed|built|created|marketing)\s+(by|&)\b/i;
const DESCRIPTIVE_CREDIT = /\b(web\s*design|website\s*design|digital\s*marketing|seo|marketing\s*agency|web\s*development)\b/i;

function stripCode(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function detectAgency(html, siteHost) {
  const cleaned = stripCode(html);
  const footer = cleaned.match(/<footer\b[\s\S]*?<\/footer>/i);
  const region = footer ? footer[0] : cleaned.slice(-12000);
  const own = siteHost.replace(/^www\./, '');

  let best = null;
  const linkRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = linkRe.exec(region))) {
    const href = m[1];
    const anchor = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!/^https?:/i.test(href) || !anchor || anchor.length > 80) continue;
    let host;
    try { host = new URL(href).hostname.toLowerCase().replace(/^www\./, ''); } catch { continue; }
    if (!host || host.endsWith(own) || own.endsWith(host)) continue;
    if (BENIGN_HOSTS.some(b => host.includes(b) || href.toLowerCase().includes(b))) continue;

    const context = region.slice(Math.max(0, m.index - 120), m.index).replace(/<[^>]+>/g, ' ');
    const blob = `${context} ${anchor}`;
    const conf = STRONG_CREDIT.test(blob) ? 0.9 : DESCRIPTIVE_CREDIT.test(anchor) ? 0.75 : 0.35;
    if (conf >= 0.75 && (!best || conf > best.confidence)) {
      best = { name: anchor, confidence: conf, url: href };
    }
  }
  return best;
}

// ─── Ads, tools, schema, booking ─────────────────────────────────────────────
const GOOGLE_ADS = [/googleadservices\.com/i, /gtag\/js\?id=AW-/i, /['"]AW-\d{6,}/i, /google_conversion/i];
const META_PIXEL = [/connect\.facebook\.net\/[^"']*fbevents\.js/i, /fbq\s*\(\s*['"]init/i];

const TOOL_SIGNATURES = {
  'Google Analytics': [/googletagmanager\.com\/gtag/i, /google-analytics\.com/i],
  'Google Tag Manager': [/googletagmanager\.com\/gtm\.js/i],
  CallRail: [/cdn\.callrail\.com/i],
  Podium: [/connect\.podium\.com/i],
  Birdeye: [/birdeye\.com\/embed|birdeye\.com\/widget/i],
  HubSpot: [/js\.hs-scripts\.com/i, /js\.hsforms\.net/i],
  Buildertrend: [/buildertrend\.net|buildertrend\.com/i],
  JobTread: [/jobtread\.com/i],
  Jobber: [/getjobber\.com/i],
  'Housecall Pro': [/housecallpro\.com/i],
  ServiceTitan: [/servicetitan/i],
  Calendly: [/calendly\.com/i],
};

const BOOKING_HINTS = [
  /calendly\.com/i, /acuityscheduling/i, /squareup\.com\/appointments/i, /setmore/i,
  /book(ing)?[-_ ]?(now|online|a[-_ ]consultation)/i,
  /schedule[-_ ](an?[-_ ])?(appointment|estimate|consultation)\s*online/i,
  /housecallpro/i, /getjobber\.com/i, /servicetitan/i,
];

const any = (html, patterns) => patterns.some(p => p.test(html));

function detectTools(html) {
  return Object.entries(TOOL_SIGNATURES)
    .filter(([, patterns]) => any(html, patterns))
    .map(([name]) => name);
}

// LocalBusiness-family schema is what Google and AI search read for "who, what, where".
function detectSchema(html) {
  const blocks = html.match(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || [];
  const text = blocks.join(' ');
  return {
    has_schema: /"@type"/.test(text),
    has_local_schema: /"@type"\s*:\s*\[?[^\]]*"(LocalBusiness|HomeAndConstructionBusiness|GeneralContractor|ProfessionalService|HousePainter|Plumber|Electrician|RoofingContractor|HVACBusiness)"/i.test(text),
  };
}

// ─── Sitemap freshness ───────────────────────────────────────────────────────
// Newest <lastmod> date in sitemap.xml. Returns days since then, or null.
function newestLastmod(xml) {
  const dates = (xml.match(/<lastmod>\s*(\d{4}-\d{2}-\d{2})/g) || [])
    .map(s => s.replace(/<lastmod>\s*/, ''));
  if (!dates.length) return null;
  const newest = dates.sort().pop();
  const days = Math.floor((Date.now() - new Date(newest).getTime()) / 86400000);
  return Number.isFinite(days) && days >= 0 ? { newest, days } : null;
}

// ─── Emails ──────────────────────────────────────────────────────────────────
const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const EMAIL_IN_TEXT = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const JUNK_EMAIL = /noreply|no-reply|donotreply|unsubscribe|example\.|domain\.com|email\.com|yourname|yourdomain|sentry|wixpress|\.(png|jpe?g|gif|webp|svg)$/i;

// mailto links first, then plain-text addresses. Addresses on the business's own
// domain beat outside ones (gmail etc. still count: many small contractors use them).
function extractEmails(html, siteHost) {
  const found = [];
  const add = e => {
    const clean = decodeURIComponent(e).split('?')[0].trim().toLowerCase();
    if (EMAIL_RE.test(clean) && !JUNK_EMAIL.test(clean) && !found.includes(clean)) found.push(clean);
  };
  for (const m of html.matchAll(/href=["']mailto:([^"']+)["']/gi)) add(m[1]);
  for (const m of stripCode(html).replace(/<[^>]+>/g, ' ').matchAll(EMAIL_IN_TEXT)) add(m[0]);
  const own = (siteHost || '').replace(/^www\./, '');
  return found.sort((a, b) => Number(b.endsWith('@' + own)) - Number(a.endsWith('@' + own)));
}

// Free email check. A home connection can't ask the mail server whether a mailbox
// exists (port 25 is blocked), so this checks format and that the domain takes mail.
// Real bounces are caught later by tracking.js.
async function checkEmail(email) {
  if (!email) return 'none';
  if (!EMAIL_RE.test(email)) return 'invalid format';
  const domain = email.split('@')[1];
  try {
    const mx = await dns.resolveMx(domain);
    return mx.length ? 'mail server ok' : 'no mail server';
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') return 'no mail server';
    return 'unchecked';
  }
}

// ─── Service pages ───────────────────────────────────────────────────────────
// The core remodeling services homeowners search for by name. A service "page"
// is an internal link whose URL or link text names the service.
const CORE_SERVICES = {
  'Kitchen remodeling': /kitchen/i,
  'Bathroom remodeling': /bath/i,
  'ADUs': /\badus?\b|accessory[- ]dwelling|granny|in-law/i,
  'Room additions': /addition/i,
  'Whole-home remodels': /whole[- ](home|house)|full[- ](home|house)/i,
};

// ─── Trades ──────────────────────────────────────────────────────────────────
// The pipeline started with remodelers; cabinet shops and millwork shops get their
// own service list and search wording so the emails fit their business.
const TRADES = {
  remodeler: {
    label: 'remodelers',
    searches: ['kitchen remodel', 'ADU builder'],
    categoryRe: /remodel/i,
    categoryHint: '"Kitchen remodeler" and "Bathroom remodeler"',
    services: CORE_SERVICES,
  },
  cabinet: {
    label: 'cabinet shops',
    searches: ['custom cabinets', 'kitchen cabinets'],
    categoryRe: /cabinet|woodwork|millwork/i,
    categoryHint: '"Cabinet maker" and "Kitchen remodeler"',
    services: {
      'Kitchen cabinets': /kitchen/i,
      'Bathroom vanities': /bath|vanit/i,
      'Built-ins': /built[- ]?in|entertainment|wall[- ]unit|librar/i,
      'Closets and pantries': /closet|pantr|wardrobe/i,
      'Home offices': /office/i,
    },
  },
};

// Cabinet, woodwork and millwork shops by name, notes or Google category.
function tradeOf(lead) {
  const text = [lead.name, lead.notes, lead.types, lead.gbp_details].filter(Boolean).join(' ');
  return /cabinet|woodwork|millwork|wood products/i.test(text) ? 'cabinet' : 'remodeler';
}

function detectServicePages(html, siteHost, trade = 'remodeler') {
  const own = (siteHost || '').replace(/^www\./, '');
  const links = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url;
    try { url = new URL(m[1], `https://${own}`); } catch { continue; }
    if (!url.hostname.replace(/^www\./, '').endsWith(own) || url.pathname === '/') continue;
    links.push(`${url.pathname} ${m[2].replace(/<[^>]+>/g, ' ')}`);
  }
  const has = [];
  const missing = [];
  for (const [name, re] of Object.entries(TRADES[trade].services)) (links.some(l => re.test(l)) ? has : missing).push(name);
  return { has, missing };
}

// Sheet cell text: "has: A, B | missing: C"
function servicePagesText({ has, missing }) {
  return `has: ${has.join(', ') || 'none'} | missing: ${missing.join(', ') || 'none'}`;
}

function parseServicePages(text) {
  const m = String(text || '').match(/has:\s*(.*?)\s*\|\s*missing:\s*(.*)$/);
  if (!m) return null;
  const list = v => (v === 'none' ? [] : v.split(',').map(x => x.trim()).filter(Boolean));
  return { has: list(m[1]), missing: list(m[2]) };
}

module.exports = {
  detectServicePages, servicePagesText, parseServicePages, CORE_SERVICES, TRADES, tradeOf,
  stripCode, detectAgency, detectTools, detectSchema, newestLastmod,
  extractEmails, checkEmail, any, GOOGLE_ADS, META_PIXEL, BOOKING_HINTS,
};
