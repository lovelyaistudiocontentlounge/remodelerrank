// Outreach tracking through Gmail (free). Idea borrowed from Harvey's reply handler.
//
// For every lead with status "Contacted" and an email address:
//   1. Finds the emails you actually sent them and fills Email 1-5 Sent.
//   2. Bounce from the mail server  -> Status "Bounced", Email Status "bounced".
//   3. "no" / "unsubscribe" reply   -> Status "Opted Out". Nothing else is sent.
//   4. Any other reply              -> Status "Replied". Builds the audit (Claude API,
//      a few cents) and saves "here is your audit" as a Gmail DRAFT in their thread,
//      then lists them in the morning app as "mockup offered".
//   5. Otherwise, when the next email is due, saves it as a Gmail DRAFT.
//   6. A week after email 5 with no reply -> Status "No Reply".
// Nothing is ever sent automatically. You review and send every draft.
//
// Needs the gmail.readonly permission: re-run `node get-token.js` once.
// Run by hand with `npm run track`.

const axios = require('axios');
const { google } = require('googleapis');
const config = require('./config');
const log = require('./logger');
const { getLeadsByStatus, updateLeadField } = require('./sheets');
const { saveDraft, getAuth } = require('./gmail');
const { sequenceEmail, auditReply, isOptOut, GAPS } = require('./sequence');

const DAY_MS = 86400000;
const SENT_FIELDS = ['email_1_sent', 'email_2_sent', 'email_3_sent', 'email_4_sent', 'email_5_sent'];
const isoDate = ms => new Date(Number(ms)).toISOString().slice(0, 10);
const daysSince = date => Math.floor((Date.now() - new Date(date).getTime()) / DAY_MS);

async function search(gmail, q, maxResults = 20) {
  const res = await gmail.users.messages.list({ userId: 'me', q, maxResults });
  return res.data.messages || [];
}

async function getMeta(gmail, id) {
  const res = await gmail.users.messages.get({
    userId: 'me', id, format: 'metadata', metadataHeaders: ['Message-ID', 'Subject'],
  });
  const header = name => (res.data.payload?.headers || []).find(h => h.name.toLowerCase() === name)?.value;
  return {
    threadId: res.data.threadId,
    date: Number(res.data.internalDate),
    messageId: header('message-id'),
    subject: header('subject') || '',
    snippet: res.data.snippet || '',
  };
}

// Free Google PageSpeed mobile score (0-100) for email 3. null when unavailable.
async function mobileScore(url) {
  if (!url) return null;
  try {
    const { data } = await axios.get('https://www.googleapis.com/pagespeedonline/v5/runPagespeed', {
      params: { url, strategy: 'mobile', category: 'performance', ...(config.PAGESPEED_API_KEY && { key: config.PAGESPEED_API_KEY }) },
      timeout: 90000,
    });
    const score = data?.lighthouseResult?.categories?.performance?.score;
    return typeof score === 'number' ? Math.round(score * 100) : null;
  } catch (err) {
    log.warn(`PageSpeed check failed for ${url}: ${err.message}`);
    return null;
  }
}

async function handleReply(lead, reply, changes) {
  if (isOptOut(reply.snippet)) {
    changes.status = 'Opted Out';
    return;
  }
  changes.status = 'Replied';
  if (!config.AUTO_AUDIT_ON_REPLY) return;

  try {
    const { generateReport } = require('./reports');
    const report = await generateReport(lead);
    changes.audit_url = report.driveLink;
    changes.grader_generated = isoDate(Date.now());
    const draft = await saveDraft(lead, auditReply({ ...lead, reply_subject: reply.subject }, report.driveLink), {
      threadId: reply.threadId, inReplyTo: reply.messageId,
    });
    if (draft.skipped) log.warn(`${lead.name}: audit reply not drafted - ${draft.warnings.join(' ')}`);
    else log.done(`${lead.name}: replied, audit reply saved to Gmail drafts`);
  } catch (err) {
    log.error(`${lead.name}: replied, but the audit failed (${err.message}). Answer this one by hand.`);
  }
}

// Returns the sheet fields to update for one lead.
async function syncLead(gmail, lead) {
  const email = lead.email.trim().toLowerCase();
  const changes = {};

  const sent = await Promise.all((await search(gmail, `in:sent to:${email}`)).map(m => getMeta(gmail, m.id)));
  if (!sent.length) return changes; // approved and drafted, but not sent yet
  sent.sort((a, b) => a.date - b.date);

  SENT_FIELDS.forEach((field, i) => {
    if (sent[i] && !lead[field]) changes[field] = lead[field] = isoDate(sent[i].date);
  });

  const after = Math.floor(sent[0].date / 1000);

  const bounces = await search(gmail, `from:(mailer-daemon OR postmaster) "${email}" after:${after}`, 1);
  if (bounces.length) {
    changes.status = 'Bounced';
    changes.email_status = 'bounced';
    return changes;
  }

  const replies = await search(gmail, `from:${email} after:${after}`, 1);
  if (replies.length) {
    const reply = await getMeta(gmail, replies[0].id);
    changes.reply_received = isoDate(reply.date);
    await handleReply(lead, reply, changes);
    return changes;
  }

  // Next email due? Step N is due GAPS[N] days after step N-1 was sent.
  const drafted = lead.followup_drafted || '';
  const lastSent = SENT_FIELDS.reduce((n, f, i) => (lead[f] ? i + 1 : n), 0);
  const step = lastSent + 1;
  if (step > 5) {
    // Sequence finished: a week after email 5 with no reply, close it out.
    if (daysSince(lead.email_5_sent) >= 7) changes.status = 'No Reply';
    return changes;
  }
  if (drafted.includes(`E${step}`)) return changes;
  if (daysSince(lead[SENT_FIELDS[lastSent - 1]]) < GAPS[step]) return changes;

  const extra = step === 3 ? { mobileScore: await mobileScore(lead.website) } : undefined;
  const result = await saveDraft(lead, sequenceEmail(step, lead, extra));
  if (result.skipped) {
    log.warn(`${lead.name}: email ${step} skipped - ${result.warnings.join(' ')}`);
  } else {
    const stamp = `E${step} ${isoDate(Date.now())}`;
    changes.followup_drafted = drafted ? `${drafted}; ${stamp}` : stamp;
    log.info(`${lead.name}: email ${step} saved to Gmail drafts`);
  }

  return changes;
}

let trackingRunning = false;

async function trackOutreach() {
  if (trackingRunning) return;
  trackingRunning = true;
  try {
    const gmail = google.gmail({ version: 'v1', auth: getAuth() });
    const leads = (await getLeadsByStatus('Contacted')).filter(l => l.email);
    log.info(`Tracking ${leads.length} contacted lead(s) in Gmail`);

    for (const lead of leads) {
      try {
        const changes = await syncLead(gmail, lead);
        for (const [field, value] of Object.entries(changes)) {
          await updateLeadField(lead.place_id, field, value);
        }
        if (changes.status) log.done(`${lead.name}: ${changes.status}`);
      } catch (err) {
        if (err.code === 403 || /insufficient/i.test(err.message)) {
          log.error('Gmail read permission missing. Run `node get-token.js`, then update GOOGLE_OAUTH_REFRESH_TOKEN in .env.');
          return;
        }
        log.error(`Tracking failed for ${lead.name}: ${err.message}`);
      }
    }
  } finally {
    trackingRunning = false;
  }
}

if (require.main === module) {
  trackOutreach().catch(err => { log.error(err.message); process.exit(1); });
}

module.exports = { trackOutreach, syncLead, mobileScore };
