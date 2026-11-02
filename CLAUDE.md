# RemodelerRank Lead Pipeline
## CLAUDE.md — Authoritative Operating Manual
*Last updated: May 2026 — reflects actual build status + all session decisions*

---

## What This Project Is

Automated overnight lead generation, scoring, and outreach pipeline for **RemodelerRank**, a marketing agency serving remodeling contractors across Northern California.

**Owner:** Jennifer
**Email:** hey@remodelerrank.com
**Phone:** 707-208-6399
**Site:** remodelerrank.com (separate repo: Desktop/RemodelerRank)
**Calendly:** https://calendly.com/hey-remodelerrank/review-meeting-15-minutes

---

> **Oct 2026:** the pipeline files now live in the repo root, beside the website files
> (the nested `remodelerrank/` folder below is gone). OpenPhone is paused. The correct
> phone is 707-208-6399. See "Free upgrades (Oct 2026)" near the end.

## Two Separate Repos — Know Which One You Are In

```
Desktop/RemodelerRank/          <- WEBSITE REPO (Netlify)
  index.html                    <- homepage
  checklist.html                <- daily ops checklist
  thank-you.html                <- form confirmation page
  audits/                       <- client grader reports
  images/                       <- jennifer.png + other site images
  CONTENT/                      <- content calendar assets

Desktop/RemodelerRank/remodelerrank/   <- THIS REPO (pipeline)
  scraper.js, enricher.js, etc.
```

Never mix files between repos. Site files go in the website repo. Pipeline code stays here.

---

## Actual File Structure (verified May 23 2026)

```
/remodelerrank/
  CLAUDE.md                     <- this file
  .env                          <- secrets (never commit)
  .gitignore
  config.js                     <- all env vars, constants, city list, search terms
  database.js                   <- SQLite dedup + query rotation tracking
  ecosystem.config.js           <- PM2 config
  enricher.js                   <- website, GBP, CSLB, Apollo, findability, Claude score
  get-token.js                  <- Google OAuth helper
  gmail.js                      <- Gmail draft creation (never auto-send)
  index.js                      <- scheduler + nightly scrape + approval watcher
  leads.db                      <- SQLite database
  logger.js                     <- file logger -> logs/pipeline.log
  openphone.js                  <- OpenPhone SMS module - sendText, textD0, textD4 (Session 9)
  package.json
  prompts.js                    <- ALL Claude prompts + email templates D0/D3/D7
  reports.js                    <- HTML audit report generation + Drive upload
  scraper.js                    <- Outscraper API calls
  server.js                     <- morning web app + Watch/AddLead/OpenPhone text modal (Sessions 6+9)
  sheets.js                     <- Google Sheets read/write (36 columns A-AJ)
  remodelerrank-build-instructions.md  <- session build specs

  /automations/
    grader-completion.md        <- step-by-step grader completion flow (Session 8)

  /skills/
    /ad-creative/
      SKILL.md                  <- brand identity, 4 ad formats, GBP photos, tool routing (Session 10)
    /mini-site/
      SKILL.md                  <- prospect mockup builder skill (Session 7)
    /monthly-report/
      SKILL.md                  <- client monthly report builder (Session 10)
    /onboarding/
      SKILL.md                  <- client intake process (Session 9)
    /photo-filename-protection/
      SKILL.md                  <- MANDATORY: never rename image files in HTML (Session 9)
    /photo-pipeline/
      SKILL.md                  <- photo naming, sizing, WebP conversion (Session 9)
    /pre-launch/
      SKILL.md                  <- 36-item pre-launch checklist (Session 9)
    /seo-build/
      SKILL.md                  <- post-approval SEO layer (Session 9)

  /templates/
    client-deliverable-system.md  <- master data collection + platform buildout checklist
    content-calendar.md           <- 6-week launch content schedule
    email-d0.md                   <- Day 0 outreach template
    email-d3.md                   <- Day 3 follow-up template
    email-d7.md                   <- Day 7 close template

  /logs/                        <- pipeline.log lives here
```

## Scripts

| Script | Purpose |
|---|---|
| scripts/process-photos.sh | Batch convert + resize client photos to WebP. Usage: `./scripts/process-photos.sh [client-slug] [source-folder]` |
| scripts/photo-factory/export_crops.py | One clean master into the 8 marketing ratios. Auto-orients first. Usage: `python3 scripts/photo-factory/export_crops.py MASTER OUTDIR --name SLUG` |
| scripts/photo-factory/beforeafter.py | Before/after side-by-side panel from two real photos. Usage: `python3 scripts/photo-factory/beforeafter.py BEFORE AFTER OUT.jpg` |
| scripts/photo-factory/contactsheet.py | Numbered, captioned approval grid of a folder. Usage: `python3 scripts/photo-factory/contactsheet.py FOLDER OUT.jpg --cols 4 --title "..."` |

## Files Still To Build

Humanizer skill not yet built. (Front-end design skill built Sep 2026 - see
design-territories in the Skills Status table below.)

## Portfolio/Lookbook Project (started Sep 2026)

New sales asset in progress: a client-portfolio site + physical lookbook + iPad
sales presentation, spec'd in the website repo at
`CONTENT/contractor-portfolio-lookbook-master-brief.md`. Architecture, schemas, and
backlog are in this repo at `portfolio-project-backlog.md` (new
`templates/audit-dossier-template.md`, `brand-dna-template.md`,
`design-territory-template.md`, `portfolio-case-study-schema.md`). Four items from
that brief were also ported into the everyday client flow (not just the one-off
portfolio project): target-buyer + voice capture added to
`templates/client-deliverable-system.md` 1.5/1.6, design territories as its own
skill (above), an anti-cloning check added to both `skills/mini-site/SKILL.md` and
`client-deliverable-system.md` 2.2, and a "does this channel actually matter to
this business" judgment call added to the lead-scoring prompt in `prompts.js`
(affects nightly automated scoring, watch the next scrape's `best_hook` output).

---

## Environment Variables (.env)

```bash
# Agency
AGENCY_NAME=RemodelerRank
AGENCY_EMAIL=hey@remodelerrank.com
AGENCY_PHONE=7072086399
AGENCY_SITE=remodelerrank.com
CALENDLY_URL=https://calendly.com/hey-remodelerrank/review-meeting-15-minutes

# Anthropic
ANTHROPIC_API_KEY=

# Outscraper
OUTSCRAPER_API_KEY=
LEADS_PER_NIGHT=120
QUERIES_PER_NIGHT=20

# Apollo (owner name + email enrichment)
APOLLO_API_KEY=

# Google
GOOGLE_SHEETS_ID=1wftfFfXnUcRJCGfn59RphyU5dYnPs4mojzBv5V9fdUE
GOOGLE_OAUTH_CLIENT_ID=
GOOGLE_OAUTH_CLIENT_SECRET=
GOOGLE_OAUTH_REFRESH_TOKEN=
SHEET_TAB_NAME=Leads
REPORTS_DRIVE_FOLDER_ID=1sLwrl43xmfZUT9m1Da3jQLrI8D9zmL_o

# Gmail
GMAIL_FROM=hey@remodelerrank.com

# OpenPhone
OPENPHONE_API_KEY=
OPENPHONE_NUMBER_ID=PNkSJ6WM4F  # Jennifer's OpenPhone number - confirmed May 2026
JENNIFER_PHONE=7072086399

# App
PORT=3000
```

---

## Geography — 57 Target Cities

Full list lives in config.js SEARCH_CITIES. Counties covered:
- Contra Costa (20 cities)
- Alameda (10 cities)
- Solano (7 cities)
- Marin (7 cities)
- Yolo (3 cities)
- Santa Clara northern edge (4 cities)
- San Mateo northern (6 cities)

---

## Search Terms — 16 Rotating

Full list in config.js SEARCH_TERMS. Includes:
kitchen remodeling contractor, bathroom remodeling contractor, home remodeling contractor,
general contractor remodeling, kitchen and bath contractor, home renovation contractor,
ADU contractor, room addition contractor, whole home remodel, kitchen renovation company,
bathroom renovation company, residential remodeling contractor, home improvement contractor,
design build contractor, custom home remodeling, licensed remodeling contractor

**Rotation:** 20 city+term combos per night. 912 total combinations. Full cycle every ~46 nights.

---

## Google Sheet Columns (A-AJ, 36 columns)

```
A=Date Added, B=Lead Score, C=Findability Score, D=Priority,
E=Business Name, F=Owner Name, G=Phone, H=Email, I=Email Found,
J=Website URL, K=Platform, L=City, M=County, N=Google Rating,
O=Review Count, P=GBP Score, Q=CSLB License, R=License Status,
S=Portfolio Buried, T=Best Hook, U=Findability Breakdown, V=Status,
W=Email D0 Sent, X=Email D3 Sent, Y=Email D7 Sent,
Z=Text D0 Sent, AA=Text D4 Sent, AB=Reply Received,
AC=Audit URL, AD=Grader Generated, AE=Notes, AF=Place ID,
AG=Yelp URL, AH=Houzz URL, AI=BBB URL, AJ=BuildZoom URL
```

Platform URL columns (AG-AJ): populated with the search URL when the business is detected on
that platform; blank when not found. Clickable in Google Sheets for quick verification.

Status values: New -> Approved -> Watch -> Skipped -> Contacted -> Replied -> Meeting -> Client

**Watch** = flagged for later review. Stays in the sheet, removed from the daily queue. Use for prospects that look interesting but need more research or timing isn't right.

---

## Outreach Score Tiers

```
Score 8-10 (HOT):   HTML grader + Gmail draft + Calendly link
Score 6-7 (WARM):   HTML grader + Gmail draft + Calendly link
Score 4-5 (MEDIUM): Generic Gmail draft only, no grader
Score < 4:          Nothing generated, flagged Skip
```

---

## Scoring Rules (in prompts.js)

- Score honestly. A WordPress site with real project photos, BBB accreditation, and an active CSLB license is a C+, not a D. Reserve F grades for zero schema, zero reviews, or no website.
- `portfolio_buried: true` when project photos only exist on a secondary nav page (Gallery, Portfolio), not visible on homepage
- When `portfolio_buried` is true, best_hook = "Your project photos are impressive - they are just buried where most homeowners never find them."
- No emoji anywhere in any scored output field
- No em dashes anywhere - use plain hyphen or rewrite

**Scoring prompt must return:**
```json
{
  "score": 7,
  "grade": "C+",
  "score_reason": "one sentence",
  "priority": "hot|warm|cold",
  "best_hook": "one specific true observation",
  "portfolio_buried": true,
  "platform": "WordPress|Wix|GoDaddy|Squarespace|Custom|None"
}
```

---

## Grader Report Design (RemodelerRank sage palette)

All grader reports use RemodelerRank's own branding - NOT the client's brand.

**CSS variables (required in every report):**
```css
:root {
  --white: #FFFFFF; --off-white: #FAFAF8; --warm-sage-tint: #EEF2EF;
  --sage: #8BA89A; --sage-dark: #6E8E7E; --sage-deeper: #4A6E5E;
  --charcoal: #2C2C2C; --body-text: #4A4A4A;
  --muted-sage: #7A8A80; --faint-sage: #B0BDB5; --border: #DDE6E1;
  --red: #C0392B; --amber: #D4801A; --green: #2D7A4F;
}
```

**Grade colors:** A=#55c490, B=#8BC48A, C=#D4801A, D=#c0601a, F=#C0392B

**Typography:** Lora (serif headlines) + Karla (body) - load from Google Fonts

**Required sections in order:**
1. Header (RemodelerRank branding + business name + grade badge)
2. Stats strip (6 data pills with colored dots)
3. Revenue banner (missed revenue estimate + math block)
4. Before/after comparison (screenshot placeholders - filled manually)
5. 14-point score grid (2-column)
6. 3 priority wins (urgent/medium/quick)
7. CTA section (charcoal bg, Calendly link)
8. Footer

---

## RemodelerRank Social Profiles

- Facebook: https://www.facebook.com/remodelerrank
- Instagram: https://www.instagram.com/remodelerrank/

Include both URLs in the `sameAs` array of any LocalBusiness JSON-LD schema written for RemodelerRank pages.

---

## RemodelerRank Brand Assets — Logo Files

Logo files live in the **website repo** at `Desktop/RemodelerRank/images/`.

| File | Dimensions | Use when |
|---|---|---|
| `logo.svg` | 340x60 | Light/white surfaces - white background rect baked in |
| `logo-reversed.svg` | 340x60 | Dark surfaces - transparent bg, white text. Use in nav and footer. |
| `logo-icon.svg` | 100x100 | Icon-only contexts - charcoal square with "RR" in white + sage underline |

**Usage rules:**
- Nav (dark bg) and footer (dark bg): always `logo-reversed.svg`
- Article header, light-bg sections, email: `logo.svg`
- Favicon contexts (PWA, social): `logo-icon.svg` is the source for all PNG exports
- SVG preferred over PNG - no quality loss at any size
- `img` tag: `<img src="images/logo-reversed.svg" alt="RemodelerRank" height="30" width="auto">` (or `height="26"` in footer)
- Never inline or modify the SVG source. Reference as external file.

**Favicon files** (website repo root - added May 2026):
```
favicon.ico, favicon.svg, favicon-96x96.png, apple-touch-icon.png,
web-app-manifest-192x192.png, web-app-manifest-512x512.png, site.webmanifest
```

**Standard favicon link block** (paste into every new HTML page):
```html
<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="RR">
<link rel="manifest" href="/site.webmanifest">
```

---

## Mini-Site Mockups (Client's Brand, NOT RemodelerRank)

The mini-site skill (skills/mini-site/SKILL.md) builds mockups in the PROSPECT'S palette.

Key rules from the skill:
- Extract dominant colors from their logo + site screenshot
- If bright yellow-gold: shift to muted brass #C9A96E
- Builder Funnel structure: Info bar -> Nav -> Hero -> Trust bar -> Pain -> Services -> Process -> Reviews -> Mid CTA -> Areas -> Final CTA -> Footer
- No emoji anywhere - use typographic markers (rules, numbered lists, dashes)
- Logo as img tag with onerror fallback - SVG preferred, PNG fallback
- Save to /clients/[slug]/mockup/index.html
- After generating: tell Jennifer to screenshot at 1280px wide, top 900px

**Mockup protection:** Never deploy mockups to Netlify or create public URLs without explicit instruction. Screenshots only for the grader report.

---

## Before/After Images — Always Manual

Never attempt to auto-screenshot. The process:
1. Jennifer screenshots prospect's current site
2. Claude Code generates mini-site mockup
3. Jennifer screenshots the mockup
4. Both embedded as base64 in the grader HTML
5. Grader pushed to remodelerrank.com/audits/[slug].html

See automations/grader-completion.md for the full step-by-step (target: under 20 min per prospect).

---

## Photo Filename Rule — MANDATORY

**Never rename, modify, or guess image filenames when writing HTML.**

If Jennifer says the file is jennifer.png - use jennifer.png exactly.
If a UUID filename exists - keep the UUID exactly.
If filename is unknown - use REPLACE_WITH_ACTUAL_FILENAME.jpg and ask.

This rule exists because renaming a file in code breaks the image silently and wastes significant time debugging.

Full rules in: skills/photo-filename-protection/SKILL.md

---

## Email Rules

- No em dashes ANYWHERE - not in subjects, bodies, prompts, code comments, or reports
- No emoji in any prospect-facing output
- Never auto-send - always stage as Gmail drafts only
- Calendly link in every email draft
- Subject format: "[Business Name] - quick question" (plain hyphen)
- Sequence: D0, D3, D7 - all templates in prompts.js

---

## Guides (remodelerrank.com/guides/)

Long-form SEO and AEO content for contractor education. Each guide is a standalone page at a clean URL with no .html extension.

**URL structure:** `/guides/[slug]/index.html` - example: `remodelerrank.com/guides/ai-search-remodeling-contractors/`
**Not linked from main nav yet** - waiting until there are 3+ guides. A `/guides/` index page will be built then.
**Image paths:** always root-relative (`/images/filename.png`) - never relative (`../../images/`) since guides are two levels deep.
**Old /articles/ path:** replaced with meta-refresh redirects pointing to /guides/. Do not create new files in /articles/.

**Published guides:**
- `/guides/ai-search-remodeling-contractors/` - "What AI Search Looks For When Recommending a Remodeling Contractor" (May 2026)

**Each guide includes:** Article + FAQPage + BreadcrumbList schema, merged GA4 + Ads tag, Lora + Karla fonts, sage palette, author byline with jennifer.png, charcoal nav (logo + Get a Free Audit CTA), footer with /guides/ link.

---

## Content System (New - Added May 2026)

RemodelerRank has a 6-pillar content framework. Files in /templates/content-calendar.md.

**6 Pillars:**
1. Projects as Content Goldmines - "I have great photos, now what?"
2. Better Leads Not More Leads - "I'm sick of tire kickers"
3. The Google Gap - "My competitor shows up and I don't"
4. Trust Before the Estimate - "Homeowners need to trust me before they call"
5. The Referral Bridge - "Referrals are great but drying up"
6. The AI-Ready Contractor - "What even is AI search?"

**Key content pieces (high virality):**
- "Great projects, bad photos? 5-minute cleanup" reel (Week 1 Day 3)
- DIY trap carousel - give the Claude prompt, show why it still won't rank (Week 3 Day 4)

**Visual rule:** Always pair content with beautiful project photography. Sage is the frame, the project is the hero. Never solid green backgrounds alone.

---

## Client Deliverable System (New - Added May 2026)

Full spec in /templates/client-deliverable-system.md.

Three phases:
1. Data Collection (verified NAP, services, brand voice, assets)
2. Build + Approval (site built, client approves)
3. Launch + Platform Buildout (GBP, Yelp, Houzz, Apple Maps, Facebook, Instagram, BuildZoom)

**Critical rule:** All platform data (GBP, Yelp, Houzz, etc.) must be copy-pasted from the verified data collection doc - never retyped from memory. NAP consistency is non-negotiable.

---

## Skills Status

| Skill | Status | Location |
|---|---|---|
| ad-creative | Built | skills/ad-creative/SKILL.md |
| design-territories | Built (Sep 2026) | skills/design-territories/SKILL.md - three art-direction concepts before a real client build, ported from the contractor-portfolio-lookbook brief. Real builds only (Active/Growth tier or portfolio-featured), not the fast grader mockup. Fills "Files Still To Build: Front-end design skill" gap noted below. |
| mini-site | Built | skills/mini-site/SKILL.md |
| monthly-report | Built | skills/monthly-report/SKILL.md |
| onboarding | Built | skills/onboarding/SKILL.md |
| photo-pipeline | Built | skills/photo-pipeline/SKILL.md — SEO naming rules + conversion guide |
| portfolio-recovery | Built | skills/portfolio-recovery/SKILL.md - messy photos to portfolio sets, grade/cull/orient/crop/before-after + generation cards |
| pre-launch | Retired to checklist | Items moved to checklist.html Site Fixes tab — Pre-Launch section |
| proposal | Built | skills/proposal/SKILL.md + skills/proposal/agreement-template.md |
| seo-build | Built | skills/seo-build/SKILL.md |

---

## Build Status (Actual - Verified May 23 2026)

- [x] Session 1: scraper.js - Outscraper API
- [x] Session 2: database.js + sheets.js
- [x] Session 3: enricher.js - website, GBP, CSLB, Apollo, findability, Claude scoring
- [x] Session 4: reports.js + gmail.js
- [x] Session 5: Scheduling + PM2 (ecosystem.config.js)
- [x] Immediate updates: 57 cities, 16 terms, Apollo, findability, HTML reports, score tiers, email templates
- [x] Session 6: Morning web app - server.js (localhost:3000, npm run morning)
- [x] Session 7 partial: mini-site/SKILL.md written
- [x] Session 8: automations/grader-completion.md
- [x] Session 9: openphone.js + OPENPHONE_NUMBER_ID wired (PNkSJ6WM4F confirmed); 5 skills added; 5 templates added; Watch status + manual lead entry added to morning app; sheet header extended to 36-column schema (A-AJ)
- [x] Session 10: monthly-report skill built; ad-creative skill completed (merged strategy + execution); 325 leads scraped; platform URL columns AG-AJ live; demo monthly report built for Coda Construction
- [x] Session 11: proposal skill built (skills/proposal/SKILL.md + agreement-template.md); /onboarding/access page built (website repo); Google Ads ID corrected to AW-18182654739 throughout; checklist updated with Ads daily check, email setup, business setup, and Calendly items

**Pending (next session):**
- Wire text D4 follow-up scheduler (openphone.js textD4() is ready, needs cron in index.js that checks text_d0_sent date >= 4 days, no reply, status = Contacted)
- Reply detection - poll OpenPhone API for inbound messages and mark AB=Reply Received + update status to Replied
- Morning app: add a "Texts Due" indicator (like the follow-up bar) showing leads where D4 text is due today
- Review scoring on 325 live leads in sheet
- Morning app: sort by lead quality (built - sort selector added to header)

---

## Decision Authority

**Claude Code can act autonomously on:**
- Reading and analyzing websites and data
- Generating draft content (reports, emails, copy, code)
- Creating files in /clients/ and /templates/
- Populating templates with prospect data
- Running site audits and scoring

**Claude Code must STOP and ask before:**
- Sending any email or message
- Modifying or deleting any existing client file
- Making any API call that costs money
- Taking any action that affects a live site
- Anything involving credentials or login info

---

## Golden Rules (All 14)

1. Never touch a live site without a backup.
2. Never store passwords in repo or Drive. Use environment variables.
3. Never send to a prospect without Jennifer's review. Drafts only.
4. Domain ownership stays with the client. Always.
5. Get the details verification signed before building anything.
6. Preserve existing URL structure. Generate redirect map if URLs change.
7. Photos first. No remodeling site ranks or converts without project photography.
8. Brand voice runs before any copy is written. No exceptions.
9. Cold outreach only from sending domain, never from hey@remodelerrank.com.
10. Pre-launch SEO checklist must be completed before every DNS switch.
11. Monthly reports send on the 1st. Primary churn prevention tool.
12. No emoji anywhere in any prospect-facing output. Premium product.
13. Honest grades. Decent site with real flaws = C+, not a D. Never manufacture urgency.
14. Before/after images are always manual. Never attempt to auto-screenshot.

---

## Pricing (May 2026)

| Tier | Site Build | Monthly | Notes |
|---|---|---|---|
| Launch | $2,500 once | $0 | Website + GBP + listings, no retainer |
| Presence | $2,500 once | $497/mo | 3-month min, then month-to-month |
| Active | $2,500 once | $897/mo | Most popular |
| Growth | $2,500 once | $1,497/mo | Full domination |

---

## Free upgrades (Oct 2026, branch harvey-free-upgrades)

Ideas ported from Harvey (github.com/ethanplusai/harvey, MIT). All $0 to run.

- **site-signals.js**: website agency credit (footer "Website by"), Google Ads / Meta pixel,
  tools (CallRail, Buildertrend, etc.), LocalBusiness schema, online booking, newest sitemap
  date, emails from homepage or /contact, and a free email check (format + domain has a mail
  server). Port 25 is blocked on a home connection, so mailboxes can't be confirmed; real
  bounces are caught by tracking.js.
- **Scoring is rule-based by default** (enricher.js `scoreWithRules` + `pickHook`), same rubric
  as the prompt plus ads/schema/stale-site points; Score Reason is saved to the sheet.
  `USE_CLAUDE_SCORING=true` in .env switches back to the paid Claude call.
- **gmail.js `checkDraft`**: blocks drafts to undeliverable/bounced emails; warns on spammy
  phrases, em dashes, emoji, unfilled merge fields, too many links or words.
- **sequence.js: 5-email value sequence** replaces D0/D3/D7. 1 Google profile tips with what we
  saw, 2 service pages has/missing, 3 two free Google tools + PageSpeed mobile score, 4 competitor
  in the subject (map rank + top 3 from the same Outscraper search), 5 last email offering the
  audit. Asks for replies, not clicks; no Calendly. Plain text + HTML twin; the HTML adds the
  project photo strip (images/email/project-strip.jpg, built by scripts/email-strip.py) from
  email 2 on. Footer has POSTAL_ADDRESS (CAN-SPAM) + reply "no" opt-out.
- **Approval no longer builds the audit.** Approve = Gmail draft of email 1.
- **tracking.js** (hourly 7am-7pm, or `npm run track`): fills Email 1-5 Sent from Gmail Sent,
  drafts the next email when due (gaps 3/4/5/6 days), Bounced, Opted Out ("no", "unsubscribe"),
  No Reply (7 days after email 5). Any other reply: Replied + audit built (Claude, cents) and
  drafted as the answer in their thread, offering a free homepage mockup (mini-site skill).
  Audits now save as view-only Google Docs (anyone with link). Needs gmail.readonly.
- Sheet columns AK-AX added: Agency (Site Footer), Running Ads, Site Signals, Email Status,
  Email Source, Follow-up Drafted, Score Reason, Search Query, Map Rank, Competitors,
  GBP Details, Service Pages, Email 4 Sent, Email 5 Sent. W-Y renamed Email 1/2/3 Sent.
- **The whole repo deploys to remodelerrank.com.** Internal docs, pipeline code, clients/,
  skills/, templates/ etc. were publicly readable until the `404!` rules in `_redirects`.
  New private files or folders must be added there too.
- Sending domain + DNS checklist: SETUP-sending-and-dns.md.
- **Trades** (site-signals.js `TRADES`, `tradeOf`): cabinet/woodwork/millwork shops get their own
  service-page list and search wording in the emails; everyone else is a remodeler.
- **import-leads.js** imports your own lists (JSON, `--dry-run` first). Existing rows only gain a
  blank owner name or a better verified email; new rows get the free checks and score. Skips
  anyone with a folder in clients/ or work/. Leads with no Google data carry
  `google_checked: false`, so unknown reviews/website never count as zero/none.
- Never import Cimino's accounts (check names against the Zoho export first). Nov 2 2026:
  18 cabinet shops on Jennifer's April lists matched Zoho and were held back.
- OpenPhone paused: text drafts only show when OPENPHONE_API_KEY is set.
- Only remaining costs: Outscraper (scraping), Apollo (optional, skipped without a key),
  Claude API for the audit report on approved leads with score 6+.
