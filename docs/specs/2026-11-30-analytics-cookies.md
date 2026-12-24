# Analytics with an opt-in cookie

Owner ask, 2026-11-27. Decision: [ADR 0013](../adr/0013-visitor-cookie-is-opt-in.md). Built in PRs 120 to 125; this spec states
what must stay true and how each point is checked.

## Acceptance

| # | Claim | Check |
|---|---|---|
| 1 | No cookie is set by default | `tests/analytics-cookies.test.ts`: `document.cookie =` appears only in `RememberMe.tsx` and `RememberPrompt.tsx`, inside click handlers; live: `GET /` has no `Set-Cookie` |
| 2 | The cookie is first party, 13 months, Secure, Lax, random UUID | same test on `visitorCookie()` |
| 3 | A click both sets the cookie and calls `waymark.identify` | same test on the component source |
| 4 | "Forget me" removes it | same test: `visitorCookie(null)` has `Max-Age=0` |
| 5 | The card is not a modal and a "No thanks" is kept | same test: no `role="dialog"`, `aria-modal`; declining writes localStorage only |
| 6 | `/privacy/` names `visitor-id` and its life | same test on `app/privacy/page.tsx` |
| 7 | Events arrive live, and consented visitors join across days | Waymark: overview/list_events via MCP or dashboard show events and one person for a remembered browser |

Verified live on Umami on 2026-11-30: named events arrived, consented sessions carried `distinct_id` and `/` set no
cookie. Moved to Waymark on 2026-12-20 with the same cookie contract; the tracker reads `visitor-id` on ingest and
`identify(uuid)` joins earlier cookieless visits. `node scripts/weekly-report.mjs` prints current Waymark traffic,
action and business figures (it needs `WAYMARK_MCP_TOKEN`); it does not re-check the `distinct_id` or cookie points
above.

## Compliance notes

Consent is a clear affirmative act, as freely refusable as given ("No thanks" is the same size), and withdrawable in the footer.
Without the click the site stores nothing. No data goes to third parties except the email service named on `/privacy/`.
