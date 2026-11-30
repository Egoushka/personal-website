# Analytics with an opt-in cookie

Owner ask, 2026-11-27. Decision: [ADR 0013](../adr/0013-visitor-cookie-is-opt-in.md). Built in PRs 120 to 125; this spec states
what must stay true and how each point is checked.

## Acceptance

| # | Claim | Check |
|---|---|---|
| 1 | No cookie is set by default | `tests/analytics-cookies.test.ts`: `document.cookie =` appears only in `RememberMe.tsx` and `RememberPrompt.tsx`, inside click handlers; live: `GET /` has no `Set-Cookie` |
| 2 | The cookie is first party, 13 months, Secure, Lax, random UUID | same test on `visitorCookie()` |
| 3 | A click both sets the cookie and calls `umami.identify` | same test on the component source |
| 4 | "Forget me" removes it | same test: `visitorCookie(null)` has `Max-Age=0` |
| 5 | The card is not a modal and a "No thanks" is kept | same test: no `role="dialog"`, `aria-modal`; declining writes localStorage only |
| 6 | `/privacy/` names `visitor-id` and its life | same test on `app/privacy/page.tsx` |
| 7 | Events arrive live, and consented visitors carry `distinct_id` | Umami DB: `website_event` rows in the last 24 h, `session.distinct_id` not null for opt-ins |

Verified live 2026-11-30: 41 events in 24 h (8 named: scroll, time, outbound and more), 4 sessions in 14 days with `distinct_id`, `/` sets no cookie.

## Compliance notes

Consent is a clear affirmative act, as freely refusable as given ("No thanks" is the same size), and withdrawable in the footer.
Without the click the site stores nothing. No data goes to third parties except the email service named on `/privacy/`.
