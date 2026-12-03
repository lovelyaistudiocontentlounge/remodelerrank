# GS Fine Finishers

Trade-only cabinet shop in Pleasanton (CNC, cabinet builds, painted and stained finishing).
Started 2026-11-30 from Jennifer's "GS Fine Finishers: Trade Website Plan" (Nov 17, 2026).

## Files
- `mockup/` Phase 1 static prototype. NOT for deploy. Edit `mockup/src/*.html`, then run
  `node mockup/build.mjs` (writes the page files, shared header/footer, structured data,
  FAQ markup generated from each page's own FAQ headings, and shades every [PLACEHOLDER]).
  Pages: index, trade-partner, finishing, doors-and-finishes, for-designers, painted-doors.
  One stylesheet: `mockup/assets/gs.css`. Behavior: `mockup/assets/gs.js` (door filters,
  sample request carried into the form, prototype form confirmation, spec-line copy).
- `mockup/images/` Real photos go here under the filenames already in the HTML. Never rename them.
  Until a photo exists, its box shows the shot description from the shot list.
- `current-site/` Pages and images pulled from gsfinefinishers.com (reference only, photos unverified, do not use).
- `delivery-plan.html` Rollout plan for GS (schedule, deliverables, social, email, open questions).

## Design (ON HOLD at Gate 2, 2026-11-30)
The first prototype's look drifted into Ridgecrest's (off-white, charcoal, slate, serif with italic accents) and
skipped the repo process. Now following it: `audit/audit-dossier.md` -> `brand-dna/brand-dna.md` ->
`design-territories/three-territories.md` (A Finish Room, B Production Board, C Maker's Mark). Jennifer picks,
then the mockup's stylesheet is rebuilt from that territory. Copy and page structure carry over.

## Placeholders still needing an answer (owner interview)
Business basics (address, phone, email, est. 2006, owner Andy taken from their current site)
- [ ] Hours, CSLB license number, Andy's last name
- [ ] Logo files (wordmark is text-only until then)

Product and claims
- [ ] Current site says painted doors are one-piece MDF/HDF. Every painted door HDF, or some MDF?
- [ ] Current site lists laminate and wood-grain melamine, no staining. Does he stain?
- [ ] Homeowner services on the current site (cabinet painting, drawer replacements, gliding shelves, closets): stop or refer out?
- [ ] Which CNC quoting software trade partners use today; link it from the site?
- [ ] Finish warranty, especially against joint cracking
- [ ] Paint brand (system is 2K polyurethane per current site); sheens offered (matte / satin / semi-gloss assumed)
- [ ] Species stained (if any)
- [ ] Real door style menu, color names and edge profiles (gallery uses placeholders: Slim Shaker, Shaker,
      Flat Slab, Beaded Inset, Raised Panel, Fluted; Alabaster, Linen, Fog, Ink, Olive, Natural, Smoke, Walnut)
- [ ] Is there a Production line and a Custom line, or one menu? Counts of styles/colors in each
- [ ] Do GS boxes go out unlabeled (no GS name)?

Orders and terms
- [ ] Minimum order; finish-only minimum
- [ ] Lead times: production line, custom, finish-only (business days), quote turnaround, after the new machine
- [ ] Pricing floors: per painted door, kitchen package starting price, finish-only per sq ft or per door, volume tier
- [ ] Payment terms; first-order deposit
- [ ] Is the sample kit free to verified accounts? Starting kit count
- [ ] Delivery range; shipping yes/no/where; pickup range for finish-only work
- [ ] Prep grit required for finish-only parts; cure time before pickup

Relationships
- [ ] Does GS invoice designers directly, or only through a GC/shop? (For Designers page shows both paths)
- [ ] Can designers bring clients to the shop?
- [ ] Anonymous trade partner quote (role, region, years)
- [ ] What can be filmed in the shop, and is Andy willing to be on camera?
- [ ] 2027 booking: how many slots, what holds a slot, his trade contact list
- [ ] February 2027 machine delivery date

## Notes
- aeo-skill.md named in the brief was not found on this machine; structure followed the brief's own
  search rules (service + city titles and H1, real H2/H3, FAQ headings + FAQPage, LocalBusiness,
  Organization, Service, BreadcrumbList, one service-area list).
- Pages carry `noindex` while they are a prototype. Remove it at real launch.

## Photos on the preview (2026-11-30)
Homepage hero is an interim crop of the walnut drawers (images/walnut-drawer-fronts-brass-pulls.webp); swap to the
sample-door shot when it exists. New "Our own work" section on the homepage: walnut kitchen featured (02, 03, 05, 04)
plus 6 other projects. Not yet used: 01, 06, 07, 08, 13, 15 (in photos/final/). Every project needs Andy's
confirmation it is GS work, and the designer's OK where a designer is credited, before anything goes public.

## Round 3 (2026-12-01): Finish Room look, cabinets first, full sitemap
Jennifer: needs more pizzazz (motion, contrast); GS wants to sell more cabinets, less doors and finishing;
copy must say what and who in 5 seconds; sitemap was missing pages.
- Look rebuilt to Territory A: charcoal ground, cream "lights on" sections, sand accents, Bodoni Moda + Instrument Sans,
  GS monogram wordmark. Motion: hero headline rises line by line, hero photo settles in, sheen sweep across every photo,
  slow shop ticker, photo hover zoom. All of it turns off with reduced motion.
- Hero now reads "Cabinets built to your drawings. Done when we said." plus who it is for.
- Primary call to action changed from the sample kit (brief) to "Get a Cabinet Quote"; the kit is still on the same form.
- New pages: cabinets, cnc-machining, how-we-work, service-area (the 4 the brief listed and we had not built),
  plus our-work and about. Nav: Cabinets, CNC Machining, Finishing, Doors, Our Work, How We Work.
- Older pages (finishing, doors-and-finishes, painted-doors, for-designers) picked up the new look; copy not revisited yet.

## Round 4 (2026-12-01)
- Readability: Bodoni only on h1/h2 at weight 600, opsz 11; everything at reading size in Instrument Sans.
- Rhythm: `.sect-tint` is now cream (same as `.sect-ink`), so interior pages alternate dark and cream. New `.sect-sand` used once, for the home capacity section.
- Home: cut "Who we work with" (hero chips now link to those pages) and "Built and finished under one roof" (finishing de-emphasized; one-roof point moved into the What we do lede). Quiet partner is now a three-up on cream with no empty photo. New Showrooms section (placeholders), plus FAQ. Showroom details also on service-area.html#showrooms and for-designers.html.
- delivery-plan.html is now the six-month growth plan (Dec to Jun): tally, month-by-month grid, 17 listings, 12 answer-article ideas, 14 emails.
- perplexity-prompt-marketing.md: research prompt (photo sharing, capacity, homeowner referral program, reaching designers, showrooms).

## Round 5 (2026-12-01): delivery map and Ask the shop
- Delivery map (inspired by royalplywood.com's coverage map, GS's own design): `mockup/assets/bay-map.svg`, pre-drawn from US Census county shapes (us-atlas) by `mockup/make-bay-map.mjs` (needs d3-geo, topojson-client, us-atlas installed wherever it runs). Pulled into pages with `<!--include:bay-map-->`. On Home (Where we work) and Service Area. Three delivery tiers by county, 25 and 50 mile rings, shop pin. Zoom buttons, drag when zoomed, ctrl/cmd + scroll; plain scroll never gets trapped. Showroom pins go in once Andy names them.
- Ask the shop helper (inspired by Royal's AI assistant): every page. build.mjs collects every FAQ on the site into `assets/answers.js`; `assets/ask.js` matches questions to them and shows which question it answered. No match goes to the quote form. Prototype only, no AI or paid calls. A live AI version would need a server function and an API key (metered, confirm first).

## Round 6 (2026-12-01): full hero, motion by role, email fallback
- Home hero is now full-bleed (range wall, 01) with a left scrim and a slow push-in. Old split hero kept for comparison at `mockup/hero-option-split.html`. Band now uses the island kitchen (02); gallery lead is the built-in wall (08).
- Photo motion varies by role: hero push-in, gallery lead wipe-up, grid staggered rise, feature photos side reveal, band parallax (gs.js), Our Work cascade, builds tiles hover lift. Light sweep only on `.ph.sheen` (finishing, doors, painted doors).
- Ask the shop: unmatched questions (and "Not what you asked?") open an email form that sends the question to the shop. Prototype sends nothing; live it posts through the quote form's handler and keeps an unanswered-questions list.

## Round 7 (2026-12-01): production board and ballpark estimator
- `production-board.html` (Lead Times): weekly kitchen slots, booked vs open, the February machine jump, next open ship week, spring slots held, lead times, pick a week then Hold this week (prefills the quote form). Also a mini board in the home capacity section.
- `estimate.html` (Ballpark Estimate): 8 questions, live price range, line-item breakdown, earliest ship week from the board plus lead time, Send Drawings button prefills the quote form with the full summary. Sticky price bar on phones.
- All numbers live in `mockup/assets/tools.js` (GS_BOARD, GS_RATES) and are SAMPLES, labeled on both pages. Live: Andy updates a Google Sheet weekly; rates come from his price sheet.
- Both linked from the utility bar and mobile menu.

## Round 8 (2026-12-01): ready for a first conversation
- Preview pop-up (`mockup/assets/preview.js`, markup in build.mjs): on first visit Andy must click "Start looking". Four points: photos are GS's own from Instagram, every word is a first draft for the interview, every section has a job, some features are optional. Reopens from the corner "About this preview" button; `?note=1` forces it, `?jobs=1` turns on labels.
- "Show the job of each section": every home section (and the board and estimator pages) has a `data-job` label; optional features are tagged OPTIONAL.
- Estimator questions change by project type (vanity = width, linen towers, no island/panels/glass).
- Drawing claims flagged [CONFIRM] until we know whether GS draws. Interview list now asks how he runs jobs today (schedule, quoting, CRM, inbox, drawing software) so nothing new is added for him to manage.
- Plan: one-page summary up top (three phases, what Andy does, what changes), then every detail section folds open on tap.

## Hosted preview (2026-12-01)
- Live: https://gs-preview-remodelerrank.netlify.app (site) and /plan/ (growth plan). Netlify team JRo, site id 3bcda295-abe0-4e1a-8fc8-eeb9dcb5f2bd. Approved by Jennifer for Andy and Angie's review.
- Not in Google: noindex meta on every page, robots.txt Disallow all, X-Robots-Tag header. No password (Netlify password needs a paid plan). Take it down after the review if it is not needed.
- Update: `node build-preview.mjs` (builds mockup + copies to dist/ + wraps the plan), then
  `netlify deploy --prod --dir dist --site 3bcda295-abe0-4e1a-8fc8-eeb9dcb5f2bd`. Run from this folder, never from CONTENTsystem (that folder is linked to the AEO site).
- The plan exists twice: the hosted /plan/ and the Claude artifact. Edit delivery-plan.html once, then rebuild/deploy and republish the artifact.

## Case study draft (2026-12-02)
RemodelerRank portfolio page started at `~/Desktop/remodelerrank/work/gs-fine-finishers/` (Field Rebuild 005). It is a draft: noindexed, not linked from the Work page, with yellow placeholders for the live screenshot, photo permission, a designer quote and post-launch results.

## Case study hold (2026-12-03)
Renumbered to Field Rebuild 006 (DNA took 005). Stays hidden and off the Work page until photo rights are
cleared: the project photos came from GS's Instagram and may belong to the designers or a photographer.
Ask Andy who shot them and get an OK (with credit), or rebuild the case study without those photos.

## Session 2026-12-03
- Business paperwork drafted in business/: agreement-website-2026-12.html and invoice-RR-0151.html (Gliding Shelves LLC dba GS Fine Finishers, Andy Bertenshaw, Solano County, $50/hr, checks to Jennifer Rocha). Not yet sent or reviewed by an accountant.
- OUTSTANDING.md is the full open-items list. Urgent: confirm domain and hosting control (old provider Lost Highway Media gone since July 2026).
- Case study draft: ~/Desktop/remodelerrank/work/gs-fine-finishers/ (noindexed, unlinked).
- Prospecting list of the old provider's clients: ~/Desktop/remodelerrank/prospecting/lost-highway-media-clients.csv. Outreach not started.
