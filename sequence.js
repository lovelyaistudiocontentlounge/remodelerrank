// The 5-email value sequence. Every email gives one free, specific tip built from
// the lead's own data, and asks only for a reply. A reply triggers the full audit
// (tracking.js). No em dashes, no emoji, plain wording.
//
//   1. Google profile: 5 things to check, with what we saw on theirs
//   2. Service pages: which ones their site has and which it is missing
//   3. Two free Google tools, with their mobile speed score when available
//   4. Competitors: who outranks them on Google Maps (competitor in the subject)
//   5. Last email: offer the free audit, no call needed

const config = require('./config');
const { parseServicePages, TRADES, tradeOf } = require('./site-signals');

// Days to wait after the previous email was sent before drafting the next one.
const GAPS = { 2: 3, 3: 4, 4: 5, 5: 6 };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function firstName(lead) {
  const n = (lead.owner_name || '').trim();
  return n ? n.split(/\s+/)[0] : 'there';
}

// "Acme Remodeling, Inc. | Kitchens & Baths" -> "Acme Remodeling"
function shortName(name) {
  let n = String(name || '').split(/\s+[|:\u2013\u2014-]\s+/)[0];
  n = n.replace(/,?\s+(llc|inc\.?|corp\.?|co\.?|ltd\.?)$/i, '').trim();
  return n.length > 40 ? n.slice(0, 40).replace(/\s+\S*$/, '') : n;
}

function domainOf(lead) {
  try { return new URL(lead.website).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function parseJSON(v, fallback) {
  if (!v) return fallback;
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { return fallback; }
}

function stars(c) {
  const bits = [];
  if (c.rating) bits.push(`${c.rating} stars`);
  if (c.reviews !== undefined && c.reviews !== null && c.reviews !== '') bits.push(`${c.reviews} reviews`);
  return bits.length ? ` (${bits.join(', ')})` : '';
}

// ["Kitchen remodeling", "ADUs", "Room additions"] -> "kitchen remodeling, ADUs and room additions"
function listServices(names) {
  const lower = names.map(n => (n === 'ADUs' ? n : n.charAt(0).toLowerCase() + n.slice(1)));
  return lower.length > 1 ? `${lower.slice(0, -1).join(', ')} and ${lower[lower.length - 1]}` : lower.join('');
}

// "kitchen remodeling contractor Walnut Creek CA" -> "kitchen remodeling contractor Walnut Creek"
const cleanQuery = q => String(q || '').replace(/\s+CA$/i, '').trim();

// ─── Signature + footer ──────────────────────────────────────────────────────

function signatureText() {
  return [
    '',
    config.SENDER_NAME,
    `RemodelerRank | ${config.AGENCY_PHONE_DISPLAY}`,
    config.AGENCY_SITE,
  ].join('\n');
}

function footerText() {
  return [
    '',
    config.POSTAL_ADDRESS,
    'Not interested? Reply "no" and I will not email again.',
  ].filter((l, i) => i === 0 || l).join('\n');
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// HTML twin of the plain-text email, plus the project photo strip under the
// signature from email STRIP_FROM_STEP on. Email 1 stays image-free for inbox placement.
function toHtml(body, step) {
  const paras = body.split(/\n{2,}/).map(p => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
  const strip = step >= config.STRIP_FROM_STEP && config.SIGNATURE_STRIP_URL
    ? `<p style="margin:4px 0 14px"><a href="${config.WORK_URL}"><img src="${config.SIGNATURE_STRIP_URL}" width="600" height="150" alt="Recent RemodelerRank client projects" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></p>`
    : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#2C2C2C">\n${paras}\n${strip}</div>`;
}

// Puts the strip between the signature and the footer. Replies to someone who
// wrote back skip the cold-email footer.
function assemble(step, subject, main, { footer = true } = {}) {
  const sig = signatureText();
  const foot = footer ? footerText() : '';
  const text = foot ? `${main}\n${sig}\n${foot}` : `${main}\n${sig}`;
  const footHtml = foot ? toHtml(foot.trim(), 0).replace('color:#2C2C2C', 'color:#7A8A80;font-size:12px') : '';
  return { subject, body: text, html: toHtml(`${main}\n${sig}`, step) + footHtml };
}

// ─── Email 1: Google profile ─────────────────────────────────────────────────

function email1(lead) {
  const trade = TRADES[tradeOf(lead)];
  const gbp = parseJSON(lead.gbp_details, null);
  const reviews = Number(lead.review_count) || 0;
  const reviewsKnown = ![undefined, null, ''].includes(lead.review_count);
  const rating = lead.rating;
  const items = [];

  if (gbp) {
    items.push(gbp.has_description
      ? 'Business description: written, good. Make sure it names the cities you work in.'
      : 'Business description: missing on yours. Two or three sentences on what you build and where.');
    items.push(gbp.has_hours
      ? 'Hours: set, good. Google favors complete profiles.'
      : 'Hours: not set on yours. Google favors complete profiles.');
    items.push(gbp.photo_count
      ? `Photos: about ${gbp.photo_count} on yours. Add a few new project photos every month.`
      : 'Photos: none that I could see. Project photos are the first thing homeowners click.');
  } else {
    items.push('Business description: two or three sentences on what you build and the cities you serve.');
    items.push('Hours: set them, even "by appointment." Google favors complete profiles.');
    items.push('Photos: add a few new project photos every month.');
  }

  if (!reviewsKnown) {
    items.push('Reviews: ask every client the week you wrap, with a direct review link.');
  } else {
    items.push(reviews
      ? `Reviews: ${reviews} at ${rating} stars. Ask every client the week you wrap, with a direct review link.`
      : 'Reviews: none yet. Ask every client the week you wrap, with a direct review link.');
  }

  const cats = gbp && gbp.categories ? String(gbp.categories) : '';
  if (trade.categoryRe.test(cats)) {
    items.push('Categories: yours already match what you do, good. Add every service you want to be found for.');
  } else if (cats) {
    items.push(`Categories: yours show "${cats.split(',')[0].trim()}". Adding ${trade.categoryHint} helps you show up for those searches.`);
  } else {
    items.push(`Categories: add a secondary category for each service, like ${trade.categoryHint.split(' and ')[0]}.`);
  }

  const main = `Hi ${firstName(lead)},

I help Bay Area ${trade.label} get found online, so I look at a lot of Google profiles. Here are 5 things worth checking on ${shortName(lead.name)}'s, ${gbp ? 'with what I saw' : 'in order of impact'}:

${items.map((t, i) => `${i + 1}. ${t}`).join('\n')}

Each one takes under 10 minutes. If you want the step-by-step for any of them, just reply and I'll send it.`;

  return assemble(1, `${shortName(lead.name)}'s Google profile`, main);
}

// ─── Email 2: Service pages ──────────────────────────────────────────────────

function email2(lead) {
  const trade = TRADES[tradeOf(lead)];
  const city = lead.city || 'your city';
  const domain = domainOf(lead);
  const pages = parseServicePages(lead.service_pages);
  const allServices = listServices(Object.keys(trade.services));
  let finding;

  // Imported leads with no site on record: we don't know, so don't say they have none.
  const siteUnknown = !lead.website && /not checked/i.test(lead.score_reason || '');
  if (siteUnknown) {
    finding = `Worth checking on your site: do you have a separate page for each of these? ${allServices.charAt(0).toUpperCase() + allServices.slice(1)}.`;
  } else if (!lead.website) {
    finding = `${shortName(lead.name)} doesn't have a website yet. When you build one, start with a page for each service you offer: ${allServices}.`;
  } else if (pages && pages.missing.length && pages.has.length) {
    finding = `On ${domain} I found pages for ${listServices(pages.has)}. I didn't find pages for ${listServices(pages.missing)}. If you do that work, a page for each one is one of the highest-value things you can add.`;
  } else if (pages && pages.missing.length) {
    finding = `On ${domain} I didn't find separate pages for ${listServices(pages.missing)}. If you do that work, a page for each one is one of the highest-value things you can add.`;
  } else if (pages) {
    finding = `${domain} already has a page for each core service, which puts you ahead of most ${trade.label}. Next step: add the cities you serve and two or three real project photos to each page.`;
  } else {
    finding = `Worth checking on ${domain || 'your site'}: do you have a separate page for each of these? ${allServices.charAt(0).toUpperCase() + allServices.slice(1)}.`;
  }

  const main = `Hi ${firstName(lead)},

Another free tip. Homeowners don't search for a company type. They search "${trade.searches[0]} ${city}" or "${trade.searches[1]} ${city}," and Google tends to show a page that matches the search over a general Services page.

${finding}

Each page should name the cities you serve and show real project photos. Want the outline I use for a service page? Reply and I'll send it.`;

  const subject = lead.website ? `the pages Google looks for on ${domain}` : `${shortName(lead.name)} and Google search`;
  return assemble(2, subject, main);
}

// ─── Email 3: Free Google tools ──────────────────────────────────────────────

function email3(lead, { mobileScore } = {}) {
  const domain = domainOf(lead);

  if (!lead.website) {
    const main = `Hi ${firstName(lead)},

A free tool you already have: the Performance tab in your Google Business Profile. Search "${shortName(lead.name)}" on Google while signed in and click Performance. It shows how many people found you, how many called, and which searches they used.

Check the searches list. If people find you by your name but not by "${TRADES[tradeOf(lead)].searches[0]} ${lead.city || 'near me'}," that's the gap ${/not checked/i.test(lead.score_reason || '') ? 'worth closing first' : 'a website closes'}.

If any of it is confusing, reply and I'll walk you through it.`;
    return assemble(3, `a free Google tool for ${shortName(lead.name)}`, main);
  }

  // Site Signals (sheet column AM) says "business schema" or "no business schema".
  const sig = lead.site_signals || '';
  const schemaLine = !sig ? '' : /no business schema/.test(sig) ? " Yours doesn't have this yet." : ' Yours has it, nice.';
  const scoreLine = mobileScore !== undefined && mobileScore !== null
    ? ` I ran ${domain} and it scored ${mobileScore}/100 on mobile.`
    : '';

  const main = `Hi ${firstName(lead)},

Google has two free tools that show what it sees on your site. No sign-up needed:

1. PageSpeed Insights (pagespeed.web.dev) shows how fast your site loads on a phone.${scoreLine} Most homeowners look you up on their phone, and a slow site loses them before the photos load.

2. Rich Results Test (search.google.com/test/rich-results) shows whether your site tells Google your business name, services and service area in a format it can read.${schemaLine}

Two minutes each. If anything comes back red and you're not sure what it means, reply and I'll translate.`;

  const subject = scoreLine ? `${domain} scored ${mobileScore}/100 on mobile` : `2 free Google tools for ${domain}`;
  return assemble(3, subject, main);
}

// ─── Email 4: Competitors ────────────────────────────────────────────────────

function email4(lead) {
  const biz = shortName(lead.name);
  const comps = parseJSON(lead.competitors, []).filter(c => c && c.name);
  const rank = Number(lead.map_rank) || 0;
  const query = cleanQuery(lead.search_query);
  const tools = `Two free ways to see what they're doing:

- Google Ads Transparency Center (adstransparency.google.com): type in their name and see every Google ad they're running.
- Meta Ad Library (facebook.com/ads/library): the same for Facebook and Instagram ads.

Also worth comparing: their review count and how recent their project photos are.`;

  let subject;
  let finding;
  if (comps.length && rank > 1) {
    const top = shortName(comps[0].name);
    subject = `${top} is showing up ahead of ${biz}`;
    if (subject.length > 70) subject = `${top} vs ${biz}`;
    finding = `When I searched Google Maps for "${query}," ${biz} came up #${rank}. The top spots went to:

${comps.map(c => `${c.rank}. ${shortName(c.name)}${stars(c)}`).join('\n')}`;
  } else if (comps.length && rank === 1) {
    subject = `${biz} is #1 for "${query}"`;
    finding = `When I searched Google Maps for "${query}," ${biz} came up #1. Nice work. Here's who is right behind you:

${comps.map(c => `${c.rank}. ${shortName(c.name)}${stars(c)}`).join('\n')}`;
  } else {
    subject = `who's showing up ahead of ${biz}?`;
    finding = `Try this: open a private browser window and search Google Maps for "${TRADES[tradeOf(lead)].searches[0]} ${lead.city || 'near me'}." Note the top 3 and where ${biz} lands.`;
  }

  const main = `Hi ${firstName(lead)},

${finding}

${tools}

If you want, reply and I'll put together a side-by-side of ${biz} and the top 3.`;

  return assemble(4, subject, main);
}

// ─── Email 5: Last one ───────────────────────────────────────────────────────

function email5(lead) {
  const caseLine = config.CASE_STUDY_LINE ? `\n\n${config.CASE_STUDY_LINE}` : '';
  const main = `Hi ${firstName(lead)},

This is my last email. I hope at least one of the tips was useful.${caseLine}

If you ever want a free audit of ${shortName(lead.name)}'s Google profile and website, reply "audit" and I'll send it over. No call needed.

Either way, good luck with the rest of the year.`;
  return assemble(5, `closing the loop, ${firstName(lead) === 'there' ? shortName(lead.name) : firstName(lead)}`, main);
}

// ─── Reply: the audit ────────────────────────────────────────────────────────

function auditReply(lead, auditUrl) {
  const main = `Thanks ${firstName(lead)}.

Here is the full audit for ${shortName(lead.name)}: ${auditUrl}

It covers your Google profile, your site and how you compare with the top ${TRADES[tradeOf(lead)].label} in ${lead.city || 'your area'}, plus what I would fix first.

If it's useful, I can also mock up what your homepage could look like with your own project photos. No charge. Want me to?`;
  const { body, html } = assemble(6, '', main, { footer: false });
  return { subject: `Re: ${lead.reply_subject || shortName(lead.name)}`.replace(/^Re:\s+Re:/i, 'Re:'), body, html };
}

const OPT_OUT = /\b(unsubscribe|remove me|take me off|stop emailing|not interested|no thanks|no thank you|don'?t (email|contact))\b/i;
const isOptOut = text => OPT_OUT.test(text || '') || /^\s*(no|stop)\W*$/i.test(text || '');

function sequenceEmail(step, lead, extra) {
  return [null, email1, email2, email3, email4, email5][step](lead, extra);
}

module.exports = { sequenceEmail, auditReply, isOptOut, shortName, GAPS };
