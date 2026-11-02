const { google } = require('googleapis');
const config = require('./config');
const { sequenceEmail } = require('./sequence');

function getAuth() {
  const auth = new google.auth.OAuth2(
    config.GOOGLE_OAUTH_CLIENT_ID,
    config.GOOGLE_OAUTH_CLIENT_SECRET,
  );
  auth.setCredentials({ refresh_token: config.GOOGLE_OAUTH_REFRESH_TOKEN });
  return auth;
}

function encodeMessage(raw) {
  return Buffer.from(raw).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Non-ASCII subjects (accented business names) must be encoded for email headers.
const encodeHeader = v => (/^[\x20-\x7E]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v).toString('base64')}?=`);

// Plain text, or multipart/alternative when an HTML version is given (signature strip).
function buildEmail({ to, subject, body, html, inReplyTo }) {
  const headers = [
    `From: ${config.GMAIL_FROM}`,
    `To: ${to || ''}`,
    `Subject: ${encodeHeader(subject)}`,
    ...(inReplyTo ? [`In-Reply-To: ${inReplyTo}`, `References: ${inReplyTo}`] : []),
    'MIME-Version: 1.0',
  ];
  if (!html) {
    return [...headers, 'Content-Type: text/plain; charset=UTF-8', '', body].join('\r\n');
  }
  const boundary = `rr_${Date.now().toString(36)}`;
  return [
    ...headers,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    '',
    body,
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    html,
    `--${boundary}--`,
  ].join('\r\n');
}

// ─── Pre-draft checks ─────────────────────────────────────────────────────────
// Adapted from Harvey's pre-send gate (no model involved). Hard problems stop the
// draft; soft ones come back as warnings shown in the morning app.

const BANNED_PHRASES = [
  'act now', 'click here', 'limited time', 'special offer', 'risk-free', 'no obligation',
  '100% free', 'guaranteed results', 'i hope this finds you well', 'hope this email finds you',
  'i wanted to reach out', 'just circling back', 'touching base', 'game-changer', 'game changer',
  'revolutionize', 'unlock your', 'supercharge',
];
const UNDELIVERABLE = new Set(['invalid format', 'no mail server', 'bounced', 'invalid']);
const MAX_LINKS = 2;
const MAX_WORDS = 220;

function checkDraft(lead, { subject, body }) {
  const blockers = [];
  const warnings = [];
  const status = lead.email_status || '';

  if (!lead.email) warnings.push('No email address: draft has a blank To line.');
  if (UNDELIVERABLE.has(status)) blockers.push(`Email ${lead.email} looks undeliverable (${status}).`);

  const text = `${subject}\n${body}`;
  const lower = text.toLowerCase();
  const banned = BANNED_PHRASES.filter(p => lower.includes(p));
  if (banned.length) warnings.push(`Spammy phrases: ${banned.join(', ')}`);
  if (/\u2014/.test(text)) warnings.push('Contains an em dash.');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text)) warnings.push('Contains an emoji.');
  if (/\bundefined\b|\bnull\b|\{\{|\}\}/.test(text)) warnings.push('Looks like a merge field did not fill in.');
  const links = (body.match(/https?:\/\/\S+/g) || []).length;
  if (links > MAX_LINKS) warnings.push(`${links} links (more than ${MAX_LINKS} hurts inbox placement).`);
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) warnings.push(`${words} words (keep cold email under ${MAX_WORDS}).`);
  if (subject.length > 90) warnings.push('Subject over 90 characters.');
  if (!config.POSTAL_ADDRESS) warnings.push('No mailing address in the footer (CAN-SPAM requires one). Set POSTAL_ADDRESS in .env.');

  return { blockers, warnings };
}

// Email 1 of the sequence for an approved lead with score 4+. The audit is no longer
// sent up front: it is the reward for a reply (tracking.js).
async function createDraft(lead) {
  const score = Number(lead.lead_score) || 0;
  if (score < 4) return null;
  return saveDraft(lead, sequenceEmail(1, lead));
}

// Checks, then saves a Gmail draft. Pass threadId + inReplyTo to keep a
// follow-up in the same conversation as the first email.
async function saveDraft(lead, emailData, { threadId, inReplyTo } = {}) {
  const { blockers, warnings } = checkDraft(lead, emailData);
  if (blockers.length) {
    return { skipped: true, warnings: [...blockers, ...warnings], subject: emailData.subject };
  }

  const gmail = google.gmail({ version: 'v1', auth: getAuth() });
  const raw = buildEmail({
    to: lead.email || '',
    subject: emailData.subject,
    body: emailData.body,
    html: emailData.html,
    inReplyTo,
  });

  const message = { raw: encodeMessage(raw) };
  if (threadId) message.threadId = threadId;
  const res = await gmail.users.drafts.create({ userId: 'me', requestBody: { message } });

  return { draftId: res.data.id, subject: emailData.subject, body: emailData.body, warnings };
}

module.exports = { createDraft, saveDraft, checkDraft, buildEmail, getAuth };
