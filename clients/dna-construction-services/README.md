# DNA Construction Services (lead, Dave)

Homeowner-facing licensed GC: kitchens, baths, room additions. No website, a Facebook that brings in little,
an outdated Yelp page. 98% referrals, calls slowing, crew he wants to keep busy. Interview: interview-2026-12-02.md.
Owner Dave McCalmon, wife Angie (CFO). Vacaville. CSLB 887704, licensed 2006. 30+ years: 15+ as a framing foreman,
5+ as PM for a Suisun City custom home builder. Source: his Facebook About + bio (Jennifer pasted 2026-12-02).
His FB About says "reasonable rates, pass on the savings"; interview says "not cheapest". Site reconciles as
"no middleman, low overhead, your money goes into the work". Confirm with him.

## Draft site (2026-12-02)
- Built on the GS Fine Finishers prototype system: src/*.html with a meta block -> `node mockup/build.mjs`
  writes the pages, shared header/footer, GeneralContractor + Service + Breadcrumb + FAQPage schema, shades every
  [PLACEHOLDER], and turns every page FAQ into answers for the "Ask Dave" helper.
- Same review layer as GS: first-visit "About this preview" note for Dave, section job labels (`?jobs=1`), optional tags.
- Look is new, not GS's: blueprint blue, drafting paper, carpenter-pencil yellow; Bricolage Grotesque + Source Sans 3
  (neither used by another client); dimension-line device; hero kitchen elevation that pencils itself in.
- Pages: index, kitchen-remodeling, bathroom-remodeling, room-additions, how-we-work, about, our-work,
  service-area, start-a-project.
- Built around his interview: "not the cheapest, best job" (lowest bid vs DNA section, six questions to ask
  any contractor), owner on site 95% (meter), 2 to 3 jobs at a time + booked 3 months out (booking calendar,
  sample numbers in assets/dna.js), design and selections included, workers' comp/active license/no claims.
- Start a Project form asks type, budget and timing up front, with a fit check that flags low budgets kindly.
  Live: texts Dave the summary (he works by call/text).
- Prototype only, noindex. It imitates a real business: never publish as a Claude artifact. Hosted preview only
  with Jennifer's OK, from this folder (same pattern as GS build-preview.mjs).

## Answers needed from Dave
- [ ] City list / travel radius; name of the Suisun City live-work project
- [ ] Phone, email, CSLB class
- [ ] Logo (wordmark is text-only), Facebook and Yelp URLs, domain
- [ ] Photos: permission to use Facebook photos; which jobs; before/afters; a portrait of Dave on site
- [ ] Real price ranges for kitchens, baths, additions; budget thresholds for the form's fit check
- [ ] Typical durations; fixed price or not; walkthrough free or paid
- [ ] Exact wording for "no claims"; crew tenure; which trades are subbed
- [ ] Permits: does he pull them; who draws addition plans; does he build ADUs
- [ ] Cabinet sources, shower waterproofing system
- [ ] 3 past clients willing to leave a review (he gets them when he asks)

## Photos (2026-12-02)
74 Facebook screenshots from ~/Desktop/DNA Construction Services -> photos/raw (numbered, source-map.tsv), cleaned
(edge bars and Facebook carousel arrows trimmed, light exposure/contrast) -> photos/final/*.webp. 28 picked into
mockup/images with descriptive names. About 12 projects, mostly kitchens; baths 05, 10, 34, 50-57, 61. NO room addition
photos: the Room Additions card and page still show "NEEDED FROM DAVE". 40 skipped (couch in frame).
Home hero: the drawing pencils in, then lifts away to the blue-gray kitchen (01).

## Facebook rewrite
facebook-rewrite.md: keyword-led page name, intro, About and service area. Same text for Yelp and Google.

## Round 3 (2026-12-02): full-width heroes, Dave, real reviews
- Jennifer prefers full-width hero images. Home: full-bleed kitchen photo; the drawing pencils in on a blueprint panel,
  then lifts. Interior pages (.pfull) are full-bleed too. Room Additions is full-width blueprint until an addition photo exists.
- Dave's portrait (images/dave-mccalmon.webp, from his FB profile photo; sunglasses at an event). Used on the home
  on-site section and as a round badge on About. A jobsite photo of him would be stronger.
- Real Facebook recommendations (2017 to 2022), first name + last initial, quoted verbatim with trims marked "...":
  home 6 cards (Leslie C., Darren G., Michelle and Dean C., Jennifer R., Lucinda M., Kim H.); Kitchens (Jennifer R.,
  Tiffany N.); Bathrooms (Michelle and Dean C.); Room Additions (Darren G., 345 sq ft suite); How We Work (Diane H.,
  Lucinda M.); About (Ken L., Dave H.). Ask Dave before launch if he is fine quoting them by first name and initial.
- facebook-rewrite.md now notes the "$" price range on his page (signals budget) and no recommendations since 2022.

## Round 4 (2026-12-02): copy test, high-end look, proposal
- copy-audit.md: draft 1 FAILED the RemodelerRank copy rules (features, not homeowner fears). Home rewritten around six
  worries, each answered with a real client quote; "why we are not the cheapest bid" now says what the price buys.
  Interior pages still carry draft 1 copy apart from their reviews.
- Look: walnut, limestone, espresso and oak (from the walnut islands in his own kitchens), Newsreader + Hanken Grotesk.
- Photos: free grade (white balance, highlight rolloff, clarity) in photos/graded, applied to mockup/images.
  AI upscale/relight would be paid (Higgsfield credits); not done. Never let AI change the work itself.
- Our Work overlap fixed (gallery figures are flex columns now).
- outreach-freebie.md: first message with three free fixes (Facebook, Google Business Profile, Yelp) + caption shape.
- proposal.md: $1,000 site ($500 deposit) + 6 months findable-not-flooded; open: months 1-6 price, what "the portal" is.
- intake-notes.md: trust levers filled from what we know.
- All work for this client lives here in remodelerrank/clients/ (private: _redirects 404s /clients/*).

## Round 5 (2026-12-02)
- copy-audit.md: Ridgecrest copy analysis (what works, what does not, what DNA borrows). Home copy tightened to
  that rhythm: short promise beats, italic second lines, "who we work best with", starting prices per service.
- photos/chatgpt-cleanup-prompts.md + photos/for-chatgpt/ (28 numbered JPGs): Jennifer runs cleanup in ChatGPT,
  saves to photos/chatgpt-returned/ with the same names; Claude swaps them in. Rule: fix the camera, never the work.
- Proposal: $1,500 including six months of support and content (Jennifer, 2026-12-02). Split assumed $750/$750.
- Hosting the preview: approved, after a little more cleanup.
- Jennifer wants a RemodelerRank client portal (clients feed photos/notes, she updates sites and makes content).
  Separate project, not Content OS. Not started.

## Round 6 (2026-12-02): Jennifer's palette, addition stand-in, AEO ready
- Palette from Jennifer's screenshot (brand/palette-screenshot-2026-12-02.png): Black Pearl #001524 (dark sections,
  text), Papaya Whip #FFECD1 (tints), Brandy #78290F (buttons on light), Stormy Teal #15616D (accents, answer boxes).
  Vivid Tangerine #FF7D00 softened to #F4A259 and used only small (stars, hero italic, buttons on dark): full-strength
  orange reads hardware-store, not high end. Newsreader + Hanken Grotesk kept.
- Room additions use the large blue-island open kitchen as a STAND-IN (Jennifer's call). Not confirmed as an addition:
  swap when Dave sends a real one.
- AEO: GeneralContractor + Person (Dave, @id #dave) + WebSite + Service + FAQPage + Breadcrumb on every page; Article
  schema on guides (author Dave). "The short answer" box under every interior hero. guides.html + 3 guides (kitchen
  cost, bathroom timeline, addition permits) in RR's guide pattern (question H1, answer first, byline, Common
  questions). build.mjs writes sitemap.xml, llms.txt and robots.txt (prototype: Disallow all) + robots.launch.txt
  (allows search and AI crawlers; use at launch). Ask Dave now answers from 27 FAQs.
- Palette REPLACED (Jennifer did not like the screenshot palette): colors sampled from Dave's hero kitchen
  (dna-01): pendant black #1F2326 / #1C2023 dark sections, painted white #F6F5F1 / #E9E7E1, blue-gray cabinet
  #46586A buttons, walnut #6B4C36 accent on light and #B89272 on dark. Finish borrowed from Ridgecrest: square
  uppercase buttons, thin serif (weight 400), flat cards, no shadows. Screenshot palette kept in brand/ for reference only.

## Round 7 (2026-12-02): motion pass ("wow him")
Borrowed from the Squarespace contractors page (analysis in chat; services logged in
remodelerrank/services-under-consideration.md):
- Six worries: sticky photo panel that swaps to match the worry you are reading (01/06 counter); inactive worries
  dim. Phones: each worry gets its own photo inline.
- Review marquee "In their own words": all 15 Facebook recommendations in two rows drifting opposite ways,
  pause on hover. Repeat-client cards and service cards rise one after another.
- Photos: gallery and portrait wipe in from the top; gallery photos zoom slowly on hover.
- Glimmer: one light sweep across key words (hero line, proof bar, "What actually happened", "not done cheap"),
  once, timed after the hero drawing lifts.
- All motion turns off with reduced-motion settings (marquee becomes a static wrap).

## Round 8 (2026-12-02): purpose check, first ChatGPT photos
- Dave is wary of websites: every section must earn its place. Cut: home "Clients hire us again" (duplicated the
  review marquee; its point moved into the marquee header), About values grid trimmed to the 3 About-only points,
  Service Area filler city boxes replaced by a town list. Job labels now ON by default in the preview note.
- site-purpose-map.md: one page for Dave, every part's job (Filter / Prove / Get found / Start) and what it earns him.
- ChatGPT photos 01, 02, 03, 05 swapped in; 04 (shower) held, tile looked redrawn. See photos/chatgpt-returned/STATUS.md.

## Upscaling (2026-12-02)
`photos/upscale.sh`: free and local, using Upscayl's engine (/Applications/Upscayl.app), model upscayl-standard-4x
(high-fidelity-4x left smudges on flat ceilings in testing). 4x, then resized to 2560px long edge, webp q85.
Only for ChatGPT-cleaned photos (Jennifer): ./photos/upscale.sh <site-name> ... Originals saved to photos/pre-upscale/.
Never on dave-mccalmon. Upscaled so far: blue-gray-kitchen-walnut-island, blue-island-open-kitchen,
leathered-stone-island, white-double-vanity-sconces, pantry-pull-out-shelves,
range-herringbone-backsplash, washed-oak-double-vanity.

## Photo trim (2026-12-02)
Removed (moved to photos/removed/): double-vanity-window (unused spare), fireplace-media-wall, built-in-shelving-wall,
laundry-stacked-units (off-service: the site says kitchens, baths and additions only). ChatGPT list is now 24.

## Hosted preview (2026-12-02, approved by Jennifer)
- Live: https://dna-preview-remodelerrank.netlify.app (draft site) and /proposal/ (proposal page, from proposal.html).
  Netlify team JRo (slug hilovely), site id 7a4f7146-2cba-4b13-8ffe-62fb60a48819. Not linked to any folder.
- Hidden from search: noindex meta, robots.txt Disallow all, X-Robots-Tag on every file (verified).
- Update: `node build-preview.mjs` then `netlify deploy --prod --dir dist --site 7a4f7146-2cba-4b13-8ffe-62fb60a48819`,
  run from this folder, never from CONTENTsystem. Take it down if Dave passes.
- Proposal page: $1,500 incl. six months; $500 down / $1,000 at launch (Jennifer, 2026-12-02); Google profile not claimed. Links to the four live
  Field Rebuilds (Coda, Arnold + Egan, SW, AF). GS case study not linked: it returns 404 (draft, noindexed).
- Worry #1 photo swapped to blue-island-pendants (the dark-island kitchen had a couch in frame). Remaining photos fly as is.

## Case study (2026-12-03)
Field Rebuild 005 at `work/dna-construction-services/` in the RR site, linked from the Work page after Coda.
Jennifer's rule: concept redesigns of non-clients are fine to feature, showing the problem and how she would
solve it, no results. Closing quote is a public Facebook recommendation (Jennifer R.). Not committed or
deployed; goes live when Jennifer commits and pushes the RR site.

## License check (2026-12-03, Jennifer on CSLB)
CSLB 887704: active, Class B General Building. Workers' comp: current policy as of 11/16/26, so the
"Workers' comp on every crew member" line stays. Class B left off the site on purpose (not useful to homeowners).
Phone live on the site: 707-301-8897.
