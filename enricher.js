const axios = require('axios');
const cheerio = require('cheerio');
const Anthropic = require('@anthropic-ai/sdk');
const config = require('./config');
const log = require('./logger');
const { scoringPrompt } = require('./prompts');
const signals = require('./site-signals');

const client = config.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: config.ANTHROPIC_API_KEY }) : null;

// ─── Website Analysis ─────────────────────────────────────────────────────────

const PLATFORM_SIGNATURES = {
  GoDaddy:     ['godaddy', 'secureserver', 'websites.godaddy'],
  Wix:         ['wix.com', 'wixstatic'],
  Squarespace: ['squarespace'],
  Weebly:      ['weebly'],
  Duda:        ['irp.cdn-website.com'],
  Webflow:     ['assets.website-files.com', 'data-wf-domain'],
  WordPress:   ['wp-content', 'wp-includes', 'wordpress'],
};

function detectPlatform(html, websiteUrl) {
  const lower = (html + websiteUrl).toLowerCase();
  for (const [platform, sigs] of Object.entries(PLATFORM_SIGNATURES)) {
    if (sigs.some(s => lower.includes(s))) return platform;
  }
  return 'Custom/Unknown';
}

function extractFooterYear(html) {
  const match = html.match(/©\s*(20\d{2})/);
  return match ? parseInt(match[1], 10) : null;
}

const EMPTY_SITE = {
  has_contact_form: false, footer_year: null, is_mobile_friendly: false, portfolio_buried: false,
  scraped_email: '', agency: '', agency_url: '', running_google_ads: false, running_meta_ads: false,
  site_tools: '', has_schema: false, has_local_schema: false, has_online_booking: false,
  newest_update: '', content_age_days: null, service_pages: '',
};

const CONTACT_PATHS = ['/contact', '/contact-us', '/about', '/about-us'];

async function fetchPage(url, timeout = 8000) {
  try {
    const res = await axios.get(url, {
      timeout,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RemodelerRankBot/1.0)' },
      maxRedirects: 5,
      validateStatus: s => s === 200,
      responseType: 'text',
    });
    return typeof res.data === 'string' ? res.data : '';
  } catch { return ''; }
}

async function analyseWebsite(url, trade = 'remodeler') {
  if (!url) return { ...EMPTY_SITE, website_platform: 'None' };

  try {
    const { data: html, request } = await axios.get(url, {
      timeout: 8000,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RemodelerRankBot/1.0)' },
      maxRedirects: 5,
    });

    const $ = cheerio.load(html);
    const platform = detectPlatform(html, url);
    const hasViewport = $('meta[name="viewport"]').length > 0;
    const hasContactForm = $('form').length > 0 || html.toLowerCase().includes('contact');
    const footerYear = extractFooterYear(html);

    const portfolioKeywords = ['gallery', 'portfolio', 'projects', 'our work', 'photo'];
    const homepageText = $('body').text().toLowerCase();
    const homepageLinks = $('a').map((_, el) => $(el).attr('href') || '').get().join(' ').toLowerCase();
    const navLinks = $('nav a, header a').map((_, el) => $(el).text().toLowerCase()).get().join(' ');
    const hasPortfolioNav = portfolioKeywords.some(kw => navLinks.includes(kw));
    const hasPortfolioOnPage = portfolioKeywords.some(kw => homepageText.includes(kw));
    const hasPortfolioLink = portfolioKeywords.some(kw => homepageLinks.includes(kw));
    const portfolio_buried = (hasPortfolioOnPage || hasPortfolioLink) && !hasPortfolioNav;

    // Free signals ported from Harvey (site-signals.js)
    const finalUrl = request?.res?.responseUrl || url;
    const origin = new URL(finalUrl).origin;
    const host = new URL(finalUrl).hostname;
    const agency = signals.detectAgency(html, host);
    const schema = signals.detectSchema(html);

    let emails = signals.extractEmails(html, host);
    if (!emails.length) {
      for (const path of CONTACT_PATHS) {
        const page = await fetchPage(origin + path, 6000);
        emails = page ? signals.extractEmails(page, host) : [];
        if (emails.length) break;
      }
    }

    const sitemap = await fetchPage(origin + '/sitemap.xml', 6000);
    const fresh = sitemap ? signals.newestLastmod(sitemap) : null;

    return {
      website_platform: platform,
      is_mobile_friendly: hasViewport,
      has_contact_form: hasContactForm,
      footer_year: footerYear,
      portfolio_buried,
      scraped_email: emails[0] || '',
      agency: agency ? agency.name : '',
      agency_url: agency ? agency.url : '',
      running_google_ads: signals.any(html, signals.GOOGLE_ADS),
      running_meta_ads: signals.any(html, signals.META_PIXEL),
      site_tools: signals.detectTools(html).join(', '),
      has_schema: schema.has_schema,
      has_local_schema: schema.has_local_schema,
      has_online_booking: signals.any(html, signals.BOOKING_HINTS),
      newest_update: fresh ? fresh.newest : '',
      content_age_days: fresh ? fresh.days : null,
      service_pages: signals.servicePagesText(signals.detectServicePages(html, host, trade)),
    };
  } catch {
    return { ...EMPTY_SITE, website_platform: 'Unknown' };
  }
}

// ─── Apollo Enrichment ────────────────────────────────────────────────────────

async function enrichWithApollo(domain) {
  if (!domain || !config.APOLLO_API_KEY) return { owner_name: '', email: '' };

  try {
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const res = await axios.post('https://api.apollo.io/v1/people/match', {
      domain: cleanDomain,
      reveal_personal_emails: false,
      reveal_phone_number: false,
    }, {
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': config.APOLLO_API_KEY },
      timeout: 8000,
    });

    const person = res.data?.person;
    return {
      owner_name: person?.name || '',
      email: person?.email || '',
    };
  } catch {
    return { owner_name: '', email: '' };
  }
}

// ─── GBP Scoring ─────────────────────────────────────────────────────────────

function scoreGBP(lead) {
  let score = 0;
  if (lead.phone)                               score++;
  if (lead.website)                             score++;
  if (lead.has_hours)                           score++;
  if (lead.rating)                              score++;
  if (lead.rating >= 4.0)                       score++;
  if (lead.review_count >= 10)                  score++;
  if (lead.review_count >= 50)                  score++;
  if (lead.photo_count > 0)                     score++;
  if (lead.business_status === 'OPERATIONAL')   score++;
  if (lead.description)                         score++;
  return score;
}

// ─── Findability Scoring ──────────────────────────────────────────────────────

async function scoreFindability(lead) {
  const checks = {
    gbp_claimed: false,
    gbp_complete: false,
    yelp_active: false,
    houzz_profile: false,
    bbb_accredited: false,
    buildzoom_active: false,
    facebook_page: false,
  };

  // GBP: place_id proves the listing exists on Google Maps; every Outscraper result has one.
  // rating > 0 was wrong: a new or unreviewed business still has a GBP.
  // Imported or hand-added leads (IMPORT_/MANUAL_ ids) have no Google listing on record.
  const realPlace = lead.place_id && !/^(IMPORT|MANUAL)_/.test(lead.place_id);
  checks.gbp_claimed = !!(realPlace || lead.business_status === 'OPERATIONAL');
  checks.gbp_complete = (lead.review_count >= 5 && lead.has_hours && lead.photo_count > 0);

  // Lightweight checks via platform search pages.
  // Build a distinctive multi-word fragment from the business name, skipping generic
  // contractor terms that appear in every search page header (remodeling, construction, etc.)
  // and would cause false positives for any contractor on Houzz/BuildZoom/Yelp.
  const GENERIC_TERMS = new Set([
    'remodeling', 'remodel', 'remodels', 'construction', 'contractor', 'contractors',
    'builder', 'builders', 'building', 'home', 'homes', 'house', 'kitchen', 'bath',
    'bathroom', 'renovation', 'renovations', 'services', 'service', 'company', 'corp',
    'inc', 'llc', 'dba', 'general', 'design', 'designs', 'residential', 'custom',
    'licensed', 'professional', 'group', 'team', 'works', 'solutions', 'enterprises',
  ]);

  const allWords = lead.name.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
  const distinctiveWords = allWords.filter(w => w.length > 2 && !GENERIC_TERMS.has(w));

  // Prefer 2 distinctive words joined (much harder to false-positive than a single word).
  // Fall back to first 2 words from the full name if nothing distinctive found.
  const nameFragment = distinctiveWords.length >= 2
    ? distinctiveWords.slice(0, 2).join(' ')
    : distinctiveWords.length === 1
      ? distinctiveWords[0]
      : allWords.filter(w => w.length > 2).slice(0, 2).join(' ');

  // Returns the search URL when the business name fragment is found in the response HTML.
  // Note: Houzz is a JS-rendered SPA, so matches are less reliable; treat as a signal, not a fact.
  const checkPresence = async (url) => {
    try {
      const res = await axios.get(url, {
        timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
        maxRedirects: 3,
        validateStatus: s => s < 500,
      });
      const body = res.data?.toLowerCase() || '';
      // Reject bot-challenge pages (Cloudflare, etc.) which never contain the business name
      if (body.includes('just a moment') || body.includes('checking your browser')) return null;
      return body.includes(nameFragment) ? url : null;
    } catch { return null; }
  };

  const [yelp, houzz, bbb, buildzoom] = await Promise.allSettled([
    checkPresence(`https://www.yelp.com/search?find_desc=${encodeURIComponent(lead.name)}&find_loc=${encodeURIComponent(lead.city || 'CA')}`),
    checkPresence(`https://www.houzz.com/professionals/search?query=${encodeURIComponent(lead.name)}`),
    checkPresence(`https://www.bbb.org/search?find_country=USA&find_text=${encodeURIComponent(lead.name)}`),
    checkPresence(`https://www.buildzoom.com/search?q=${encodeURIComponent(lead.name)}`),
  ]);

  const yelpUrl      = yelp.status      === 'fulfilled' ? yelp.value      : null;
  const houzzUrl     = houzz.status     === 'fulfilled' ? houzz.value     : null;
  const bbbUrl       = bbb.status       === 'fulfilled' ? bbb.value       : null;
  const buildzoomUrl = buildzoom.status === 'fulfilled' ? buildzoom.value : null;

  checks.yelp_active      = !!yelpUrl;
  checks.houzz_profile    = !!houzzUrl;
  checks.bbb_accredited   = !!bbbUrl;
  checks.buildzoom_active = !!buildzoomUrl;

  const score =
    (checks.gbp_claimed   ? 3 : 0) +
    (checks.gbp_complete  ? 1 : 0) +
    (checks.yelp_active   ? 2 : 0) +
    (checks.houzz_profile ? 1 : 0) +
    (checks.bbb_accredited? 1 : 0) +
    (checks.buildzoom_active ? 1 : 0) +
    (checks.facebook_page ? 1 : 0);

  return {
    findability_score: Math.min(score, 10),
    findability_breakdown: checks,
    yelp_url:       yelpUrl      || '',
    houzz_url:      houzzUrl     || '',
    bbb_url:        bbbUrl       || '',
    buildzoom_url:  buildzoomUrl || '',
  };
}

// ─── CSLB License Check ───────────────────────────────────────────────────────

async function checkCSLB(businessName) {
  const searchUrl = 'https://www.cslb.ca.gov/OnlineServices/CheckLicenseII/CheckLicense.aspx';
  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; RemodelerRankBot/1.0)',
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  try {
    const { data: pageHtml, headers: resHeaders } = await axios.get(searchUrl, { timeout: 10000, headers });
    const $page = cheerio.load(pageHtml);
    const viewState       = $page('input[name="__VIEWSTATE"]').attr('value') || '';
    const viewStateGen    = $page('input[name="__VIEWSTATEGENERATOR"]').attr('value') || '';
    const eventValidation = $page('input[name="__EVENTVALIDATION"]').attr('value') || '';
    const cookie          = resHeaders['set-cookie']?.map(c => c.split(';')[0]).join('; ') || '';

    const params = new URLSearchParams({
      '__VIEWSTATE': viewState,
      '__VIEWSTATEGENERATOR': viewStateGen,
      '__EVENTVALIDATION': eventValidation,
      'ctl00$MainContent$NextName': businessName,
      'ctl00$MainContent$Contractor_Business_Name_Button': '',
    });

    const { data: resultHtml } = await axios.post(searchUrl, params.toString(), {
      timeout: 10000,
      headers: { ...headers, Cookie: cookie },
      maxRedirects: 5,
    });

    const $ = cheerio.load(resultHtml);
    const cellTexts = [];
    $('table td').each((_, el) => cellTexts.push($(el).text().trim().replace(/\s+/g, ' ')));

    const licenseIdx = cellTexts.findIndex(t => t === 'License');
    const statusIdx  = cellTexts.findIndex(t => t === 'Status');
    if (licenseIdx === -1) return { cslb_license: '', license_status: 'Not Found' };

    const licenseNum = cellTexts[licenseIdx + 1] || '';
    const status     = statusIdx !== -1 ? cellTexts[statusIdx + 1] : '';
    if (!licenseNum || !/^\d+$/.test(licenseNum)) return { cslb_license: '', license_status: 'Not Found' };

    return {
      cslb_license: licenseNum,
      license_status: status.toLowerCase().includes('active') ? 'Active' : status || 'Unknown',
    };
  } catch {
    return { cslb_license: '', license_status: 'Error' };
  }
}

// ─── Rule-based scoring (free) ────────────────────────────────────────────────
// Same point rubric as scoringPrompt() in prompts.js, plus the free website signals.
// Every point carries its reason so the sheet shows why a lead scored what it did.

const WEAK_PLATFORMS = new Set(['GoDaddy', 'Wix', 'Weebly', 'Squarespace', 'Duda']);

function scoreWithRules(lead) {
  const reasons = [];
  let score = 2;
  const reviews = Number(lead.review_count) || 0;
  const rating = Number(lead.rating) || 0;

  // Imported without a website on the list: unknown, not "no website".
  const siteUnknown = !lead.website && lead.google_checked === false;
  if (siteUnknown) reasons.push('website not known');
  else if (!lead.website) { score += 3; reasons.push('no website'); }
  else if (WEAK_PLATFORMS.has(lead.website_platform)) { score += 2; reasons.push(`${lead.website_platform} site`); }
  // Leads imported without Google Maps data: don't count unknown reviews as zero.
  const googleKnown = lead.google_checked !== false;
  if (!googleKnown) reasons.push('Google profile not checked yet');
  if (googleKnown && reviews < 20) { score += 2; reasons.push(`${reviews} reviews`); }
  if (googleKnown && Number(lead.gbp_score) < 6) { score += 2; reasons.push(`Google profile ${lead.gbp_score}/10`); }
  if (config.PRIME_CITIES.some(c => (lead.city || '').toLowerCase() === c.toLowerCase())) { score += 2; reasons.push(`prime city (${lead.city})`); }
  if (googleKnown && rating >= 3.5 && rating <= 4.5) { score += 1; reasons.push(`${rating} rating, room to improve`); }
  if (lead.running_google_ads || lead.running_meta_ads) { score += 1; reasons.push('already paying for ads'); }
  if (lead.website && lead.website_platform !== 'Unknown' && !lead.has_local_schema) { score += 1; reasons.push('no business schema for Google/AI search'); }
  if (lead.content_age_days !== null && lead.content_age_days !== undefined && lead.content_age_days > 365) { score += 1; reasons.push('site not updated in over a year'); }

  score = Math.max(1, Math.min(10, score));
  const priority = score >= 8 ? 'hot' : score >= 6 ? 'warm' : 'cold';
  return {
    score,
    priority,
    score_reason: reasons.length ? `Base 2 + ${reasons.join(', ')}` : 'Base 2, no gaps found',
    best_hook: pickHook(lead),
  };
}

// One true, specific observation for the D0 email. Second person, no em dashes.
function pickHook(lead) {
  const reviews = Number(lead.review_count) || 0;
  const city = lead.city || 'your area';
  const month = d => new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const googleKnown = lead.google_checked !== false;
  if (!lead.website && !googleKnown) return '';
  if (!lead.website && reviews > 0) {
    return `${lead.name} has ${reviews} Google reviews but no website, so homeowners who want to see your work before calling have nowhere to go.`;
  }
  if (!lead.website) {
    return `${lead.name} has a Google listing but no website for homeowners to check out your work.`;
  }
  // If the site could not be read, say nothing about what is on it.
  const siteRead = lead.website_platform !== 'Unknown';
  if (siteRead && lead.running_google_ads && !lead.has_local_schema) {
    return `You are paying for Google Ads, but the site those clicks land on is missing the business info Google and AI search tools read to recommend contractors in ${city}.`;
  }
  if (siteRead && lead.content_age_days > 365 && lead.newest_update) {
    return `The newest update on your site is from ${month(lead.newest_update)}, so your recent projects are not showing up where homeowners look.`;
  }
  if (siteRead && !lead.has_local_schema) {
    return `Your site is missing the behind-the-scenes business info that Google and ChatGPT read when they recommend remodelers in ${city}.`;
  }
  if (googleKnown && reviews < 20) {
    return `${lead.name} has ${reviews} Google reviews, which is light for a contractor homeowners are trusting with a five-figure project.`;
  }
  const year = Number(lead.footer_year);
  if (siteRead && year && year < new Date().getFullYear() - 1) {
    return `The copyright on your site still says ${year}, which makes homeowners wonder if you are still active.`;
  }
  return '';
}

// ─── Claude Scoring ───────────────────────────────────────────────────────────

async function scoreWithClaude(lead) {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 256,
    messages: [{ role: 'user', content: scoringPrompt(lead) }],
  });

  const text = message.content[0].text.trim();
  try {
    return JSON.parse(text);
  } catch {
    const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  }
}

// ─── Main enrichLead ──────────────────────────────────────────────────────────

// opts.skipApollo: imported lists already carry contacts, and Apollo uses paid credits.
async function enrichLead(lead, opts = {}) {
  const [websiteData, cslbData, apolloData, findabilityData] = await Promise.all([
    analyseWebsite(lead.website, signals.tradeOf(lead)),
    checkCSLB(lead.name),
    opts.skipApollo ? { owner_name: '', email: '' } : enrichWithApollo(lead.website),
    scoreFindability(lead),
  ]);

  const gbp_score = scoreGBP(lead);

  const enriched = {
    ...lead,
    ...websiteData,
    gbp_score,
    ...cslbData,
    ...findabilityData,
    email:      lead.email || apolloData.email || websiteData.scraped_email || '',
    owner_name: lead.owner_name || apolloData.owner_name || '',
    email_found: !!(lead.email || apolloData.email || websiteData.scraped_email),
    email_source: lead.email_source || (lead.email ? 'google' : apolloData.email ? 'apollo' : websiteData.scraped_email ? 'website' : ''),
  };
  // Keep a status the source list already verified (e.g. Outscraper's email validator).
  enriched.email_status = (lead.email && lead.email_status) || await signals.checkEmail(enriched.email);

  if (enriched.license_status === 'Expired' || enriched.license_status === 'Inactive') {
    return { ...enriched, lead_score: 0, priority: 'cold', score_reason: 'CSLB license expired or inactive. Do not contact.', best_hook: '' };
  }
  if (enriched.license_status === 'Not Found') {
    enriched.license_status = 'Unverified';
  }

  const claudeScore = config.USE_CLAUDE_SCORING && config.ANTHROPIC_API_KEY
    ? await scoreWithClaude(enriched)
    : scoreWithRules(enriched);

  const best_hook = enriched.portfolio_buried
    ? 'Your project photos are impressive, but they are buried where homeowners never find them.'
    : claudeScore.best_hook;

  return {
    ...enriched,
    lead_score:   claudeScore.score,
    priority:     claudeScore.priority,
    score_reason: claudeScore.score_reason,
    best_hook,
  };
}

// ─── Batch enrichment ─────────────────────────────────────────────────────────

async function enrichBatch(leads, concurrency = 5) {
  const results = [];
  for (let i = 0; i < leads.length; i += concurrency) {
    const chunk = leads.slice(i, i + concurrency);
    const settled = await Promise.allSettled(chunk.map(enrichLead));
    for (let j = 0; j < settled.length; j++) {
      if (settled[j].status === 'fulfilled') {
        results.push(settled[j].value);
      } else {
        log.error(`Enrichment failed for "${chunk[j].name}": ${settled[j].reason?.message}`);
        results.push(chunk[j]);
      }
    }
    log.info(`Enriched ${Math.min(i + concurrency, leads.length)}/${leads.length}`);
  }
  return results;
}

module.exports = { enrichLead, enrichBatch, analyseWebsite, scoreGBP, checkCSLB, enrichWithApollo, scoreFindability, scoreWithRules, pickHook };
