# Sending setup checklist

Everything here is free unless marked. Do the steps in order.

## 1. Fix remodelerrank.com email DNS (10 minutes, do first)

Checked Oct 23 2026: DKIM is set up, but there is **no SPF and no DMARC record**.
Without them, Gmail and Yahoo are likely to send your email to spam.

Netlify > Domains > remodelerrank.com > DNS records > Add new record:

| Type | Name | Value |
|---|---|---|
| TXT | `@` (leave blank if Netlify wants that) | `v=spf1 include:_spf.google.com ~all` |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:hey@remodelerrank.com` |

`p=none` only monitors. Nothing gets blocked. After a few clean weeks it can move to `p=quarantine`.

Check it worked (give it an hour): ask Claude to "check remodelerrank.com SPF and DMARC".

## 2. Separate sending domain

Cold email goes out from a second domain, so if it gets flagged, hey@remodelerrank.com
stays clean (Golden Rule 9).

**Cheapest way: a Google Workspace "alias domain"** (domain about $12/year, no extra user fee).
Mail sent as jennifer@NEWDOMAIN shows the new domain, and replies land in your
hey@ inbox, so the pipeline keeps using the same Google login.

1. Buy a close variation, e.g. `getremodelerrank.com` or `remodelerrankhq.com`
   (Netlify, Namecheap or Google). Never a misspelling.
2. Google Admin > Account > Domains > Manage domains > Add a domain > **User alias domain**.
   Verify it with the TXT record Google gives you.
3. DNS for the new domain:
   - MX: `smtp.google.com` priority 1
   - TXT `@`: `v=spf1 include:_spf.google.com ~all`
   - DKIM: Google Admin > Apps > Google Workspace > Gmail > Authenticate email >
     pick the new domain > Generate new record > add the TXT it shows > Start authentication
   - TXT `_dmarc`: `v=DMARC1; p=none; rua=mailto:hey@remodelerrank.com`
   - Forward the new domain's website to https://remodelerrank.com
4. In Gmail (signed in as hey@): Settings > Accounts > Send mail as > Add
   `jennifer@NEWDOMAIN`. Check that you can pick it in the From menu.
5. In `.env`: `GMAIL_FROM=jennifer@NEWDOMAIN`

(If you want a fully separate mailbox instead, that is a new Workspace user, about $7/month.
Then sign in as that user in step 4 of section 4 below, and share the Leads sheet and the
reports Drive folder with it.)

**Warm up the new domain.** Send only a few a day at first, by hand from your drafts:

| Week | Cold emails per day |
|---|---|
| 1 | 5 |
| 2 | 10 |
| 3 | 15 |
| 4+ | 20 to 30, never more |

## 3. Add to `.env`

```
# Required for cold email (CAN-SPAM): a real mailing address. A PO box or virtual mailbox works.
POSTAL_ADDRESS=RemodelerRank, PO Box ..., City, CA ZIP

# Free: lets email 3 include their real mobile speed score.
# Google Cloud console (same project as the OAuth client) > APIs & Services >
# Enable "PageSpeed Insights API" > Credentials > Create credentials > API key.
PAGESPEED_API_KEY=

# Optional: one TRUE line about a client result for email 5. Leave blank if unsure.
CASE_STUDY_LINE=

# Optional: set to false to stop building audits automatically when someone replies.
# AUTO_AUDIT_ON_REPLY=false
```

## 4. Turn the pipeline back on

1. `node get-token.js` (adds Gmail read permission), click Allow, paste the new
   `GOOGLE_OAUTH_REFRESH_TOKEN` into `.env`
2. Deploy the `harvey-free-upgrades` branch (this also publishes the signature photo
   strip at remodelerrank.com/images/email/project-strip.jpg and hides private files)
3. `pm2 delete remodelerrank morning-review && pm2 start ecosystem.config.js && pm2 save`

## How the sequence runs

| Email | Sent | Topic |
|---|---|---|
| 1 | when you approve the lead | 5 things on their Google profile, with what we saw |
| 2 | 3 days later | the service pages their site has and is missing |
| 3 | 4 days later | 2 free Google tools, with their mobile score |
| 4 | 5 days later | competitor in the subject line: who outranks them on Google Maps |
| 5 | 6 days later | last email, offers the free audit |

Every one is a Gmail **draft**. You read it and press send. A reply stops the sequence;
the audit is built and drafted as your answer, and the morning app lists them under
"Replied". "No" or "unsubscribe" marks them Opted Out.
