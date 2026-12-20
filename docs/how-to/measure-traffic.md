# Measure traffic: Waymark and Search Console

Analytics live in self-hosted [Waymark](https://github.com/Egoushka/waymark), served first-party on this origin at
`/track.js` and `/api/track` and proxied to the tailnet-only dashboard `https://waymark.lab.hrabovskyi.online`. Read
[human-visitor.md](../explanation/human-visitor.md) for why raw counts mislead; Waymark drops bots and the owner's
browsers at ingest, so the dashboard counts are the numbers to read.

The source of truth for a periodic summary is `node scripts/weekly-report.mjs` (needs `WAYMARK_MCP_URL` and
`WAYMARK_MCP_TOKEN`, so run it on the devbox with a Waymark read token). Go to the dashboard for the live view:
Overview for people, visits, pageviews and sources; Events for actions such as `subscribe`, `waitlist-signup` and
`outbound`; People for identified emails and notes; Business for waitlist funnels, price answers and the newsletter;
Content for posts and drafts; Site for live checks. The owner's visits are already out through `/waymark-off/` (and
the legacy `/umami-off/` name is gone; Waymark's ingest still ignores an old `umami-off=1` cookie).

## Waymark: reading the numbers

- **Overview** gives a 7, 30 or 90 day window: totals, daily series, top pages and top sources.
- **People** lists each visitor and person, with email, stage, devices, visits and last seen; open one for notes and
  timeline. A person is identified only when they submit a tracked form (the site calls `window.waymark.identify`);
  otherwise visitors are a monthly rotating HMAC of network address and browser, with no raw address stored.
- **Events** sums tracked actions and shows recent hits. Scroll depth, visible time, outbound/download/copy clicks,
  searches and form actions arrive automatically from `/track.js`; `data-umami-event` attributes authored before the
  swap are still read.
- **Business** builds the waitlist, newsletter and lead funnels from those events.
- **Content** and **Site** read the mounted site repo and the live public site.

GTM/MCP: read tools are available at `https://waymark.lab.hrabovskyi.online/api/mcp` with `MCP_TOKEN`; write tools
need `MCP_WRITE_TOKEN` and `confirm: true`.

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
