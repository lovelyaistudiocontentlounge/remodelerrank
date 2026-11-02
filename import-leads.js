// Import a list of businesses (your own lists, not the nightly scrape) into the Leads sheet.
//
//   node import-leads.js list.json --dry-run   preview what would change
//   node import-leads.js list.json             write to the sheet
//
// list.json is an array of leads using the sheet's field names, e.g.
//   { "name", "owner_name", "email", "email_status", "email_source", "phone", "website",
//     "address", "city", "notes", "place_id", "rating", "review_count", "photo_count",
//     "has_hours", "description", "types", "business_status", "google_checked" }
// place_id: the Google place id when known, otherwise "IMPORT_<slug>".
// google_checked: false when the list has no Google Maps data (reviews etc. stay unknown).
//
// Already in the sheet (same place id or same name): fills a blank owner name, and
// replaces the email only when the list has a better one (a verified address for a
// named person beats a blank, unverified or info@-style address). Never deletes data.
// Not in the sheet: free website/license/directory checks, rule-based score, added as New.
// Costs nothing: no Outscraper, Apollo or Claude calls.

const fs = require('fs');
const config = require('./config');
const log = require('./logger');
const { appendLeads, ensureHeader, getSheets, COLUMNS, HEADER_ROW } = require('./sheets');
const { enrichLead } = require('./enricher');
const { markSeen } = require('./database');
const { checkEmail } = require('./site-signals');
const path = require('path');

const norm = s => String(s || '').toLowerCase().replace(/’/g, "'")
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\b(inc|llc|co|corp|the|and)\b/g, ' ').replace(/\s+/g, ' ').trim();
const ROLE_EMAIL = /^(info|office|contact|hello|admin|sales|service|support|team|mail|inquiries|estimates|frontdesk)@/i;
const GOOD_STATUS = /^(verified|mail server ok)/i;

// Your clients (a folder in clients/ or work/) are never imported as cold leads.
function clientSlugs() {
  const slugs = new Set();
  for (const dir of ['clients', 'work']) {
    try {
      for (const d of fs.readdirSync(path.join(__dirname, dir), { withFileTypes: true })) if (d.isDirectory()) slugs.add(d.name);
    } catch { /* folder missing */ }
  }
  return slugs;
}
const slug = name => norm(name).replace(/\s+/g, '-');

const colLetter = i => (i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(65 + i - 26));

async function readSheetRows() {
  const res = await getSheets().spreadsheets.values.get({
    spreadsheetId: config.GOOGLE_SHEETS_ID,
    range: `${config.SHEET_TAB_NAME}!A:AZ`,
  });
  const [header, ...rows] = res.data.values || [];
  const idx = Object.fromEntries((header || []).map((h, i) => [h.trim(), i]));
  const get = (row, field) => row[idx[HEADER_ROW[COLUMNS.indexOf(field)]]] || '';
  return { idx, rows: rows.map((row, i) => ({ rowNumber: i + 2, get: f => get(row, f) })) };
}

// Field changes for a lead that is already in the sheet.
function improvements(existing, lead) {
  const changes = {};
  if (!existing.get('owner_name') && lead.owner_name) changes.owner_name = lead.owner_name;

  const oldEmail = existing.get('email').toLowerCase();
  const newEmail = (lead.email || '').toLowerCase();
  if (newEmail && newEmail !== oldEmail && lead.email_status !== 'invalid') {
    const oldWeak = !oldEmail || ROLE_EMAIL.test(oldEmail) || !GOOD_STATUS.test(existing.get('email_status'));
    const newStrong = GOOD_STATUS.test(lead.email_status || '') && !ROLE_EMAIL.test(newEmail);
    if (oldWeak && (newStrong || !oldEmail)) {
      changes.email = lead.email;
      changes.email_status = lead.email_status || '';
      changes.email_source = lead.email_source || 'import';
    }
  }
  if (newEmail && newEmail === oldEmail && lead.email_status && lead.email_status !== existing.get('email_status')) {
    changes.email_status = lead.email_status;
  }
  return changes;
}

async function main() {
  const file = process.argv[2];
  const dryRun = process.argv.includes('--dry-run');
  if (!file) throw new Error('Usage: node import-leads.js list.json [--dry-run]');
  const clients = clientSlugs();
  const leads = JSON.parse(fs.readFileSync(file, 'utf8')).filter(l => {
    if (clients.has(slug(l.name))) { log.warn(`${l.name}: skipped, this is a client`); return false; }
    return true;
  });
  for (const l of leads) if (l.email && !l.email_status) l.email_status = await checkEmail(l.email);

  if (!dryRun) await ensureHeader();
  const { idx, rows } = await readSheetRows();
  const byPlace = new Map(rows.map(r => [r.get('place_id'), r]).filter(([k]) => k));
  const byName = new Map(rows.map(r => [norm(r.get('name')), r]));

  const updates = [];
  const additions = [];
  for (const lead of leads) {
    const existing = byPlace.get(lead.place_id) || byName.get(norm(lead.name));
    if (existing) {
      const changes = improvements(existing, lead);
      if (Object.keys(changes).length) updates.push({ existing, lead, changes });
      else log.info(`${lead.name}: already in sheet, nothing better to add`);
    } else {
      additions.push(lead);
    }
  }

  for (const { lead, changes } of updates) {
    log.info(`${lead.name}: update ${Object.entries(changes).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  }

  const enriched = [];
  for (const lead of additions) {
    const e = await enrichLead({ status: 'New', ...lead }, { skipApollo: true });
    enriched.push(e);
    log.info(`${lead.name}: new, score ${e.lead_score} (${e.priority}) - ${e.score_reason}`);
  }

  if (dryRun) {
    log.done(`Dry run: ${updates.length} to update, ${enriched.length} to add. Nothing written.`);
    return { updates, enriched };
  }

  const data = [];
  for (const { existing, changes } of updates) {
    for (const [field, value] of Object.entries(changes)) {
      const col = idx[HEADER_ROW[COLUMNS.indexOf(field)]];
      if (col !== undefined) data.push({ range: `${config.SHEET_TAB_NAME}!${colLetter(col)}${existing.rowNumber}`, values: [[value]] });
    }
  }
  if (data.length) {
    await getSheets().spreadsheets.values.batchUpdate({
      spreadsheetId: config.GOOGLE_SHEETS_ID,
      requestBody: { valueInputOption: 'RAW', data },
    });
  }
  if (enriched.length) await appendLeads(enriched);
  for (const e of enriched) if (e.place_id && !e.place_id.startsWith('IMPORT_')) markSeen(e.place_id, e.name);

  log.done(`Import done: ${updates.length} updated, ${enriched.length} added.`);
  return { updates, enriched };
}

if (require.main === module) {
  main().catch(err => { log.error(err.message); process.exit(1); });
}

module.exports = { main, improvements, clientSlugs };
