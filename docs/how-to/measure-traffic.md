# Measure traffic: Umami human segment and Search Console

Read [human-visitor.md](../explanation/human-visitor.md) first: it defines a human visitor and why raw counts mislead.
The source of truth is `node scripts/weekly-report.mjs` (needs `lab`, so run it on the devbox). This page puts the same
rule where the Umami dashboard can use it, and finishes Search Console. Status 2026-11-29: Umami has 5 goals and 3
funnels and no segment; Search Console is not verified (the signed-in browser landed on the sign-in page).

## Umami: a "Human visitors" segment (3 minutes, in the Umami UI)

Umami cannot count pageviews per session in a filter, so the segment is the headless-and-wave half of the rule. It is a
wider net than the report's "human" count (it keeps one-page readers), and it is the number to read on the dashboard.

1. Open Umami, then the site `hrabovskyi.online`, then **Segments**, then **Create segment**.
2. Name: `Human visitors (no headless, no CN/SG/HK)`.
3. Add filters, all must match:

| Field | Operator | Value |
|---|---|---|
| Screen | is not | `800x600` |
| Browser | is not | (empty) |
| Country | is not | `CN`, `SG`, `HK` |

4. Save, and apply it from the filter bar when reading Overview, Realtime and Sessions.

Why these three: 52 of 56 sessions at `800x600` in 60 days were crawlers, and 0 of 103 sessions from CN, SG and HK in 28
days were human (human-visitor.md, Evidence). The owner's visits are already out through the `/umami-off/` cookie.
Revisit if the weekly split shifts without a new source.

## Google Search Console (one click after the sign-in)

Needs his Google account, so it cannot be done from the devbox.

1. Sign in at <https://search.google.com/search-console>, choose **Add property**, the left box (**Domain**), enter
   `hrabovskyi.online`, press **Continue**.
2. Google shows a TXT value `google-site-verification=...`. In Cloudflare, `hrabovskyi.online`, **DNS**, **Add record**:
   Type `TXT`, Name `@`, Content that whole value, TTL Auto, Save. Back in Search Console press **Verify**.
3. **Sitemaps**: submit `sitemap.xml`. **URL Inspection**: paste `https://hrabovskyi.online/`, press **Request indexing**.
4. Bing: **Import from Google Search Console** at <https://www.bing.com/webmasters>.

If DNS is a nuisance, the file route also works for a URL-prefix property `https://hrabovskyi.online/`: Google gives a
file `google<hex>.html`; put it, with the content Google shows, in `public/` and merge (the static export copies `public/`
to the root). Domain property via DNS is still better (it covers subdomains and survives rebuilds).

Data appears after 3 to 7 days. Until then impressions and clicks are UNKNOWN, not zero.
