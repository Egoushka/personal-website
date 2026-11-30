# One opt-in visitor cookie, set only by a click

Status: accepted, 2026-11-30 (owner, 2026-11-27: "let's add cookies too", "lift that rule - we go minting user data ... with respect"). Records the cookie rule that [ADR 0011](./0011-the-site-may-be-an-app.md) left open. The workspace decision is D-next-visitor-analytics-may-use-an-opt-in-first-party-co in `context/ai-setup/decisions/`.

The site's analytics (self-hosted Umami) were cookieless. Umami's session id is a monthly hash, so a return visit after
a month looks new, and the owner wants to see people come back.

## Decision

- One first-party cookie, `visitor-id`: a random UUID, 13 months, `Path=/; SameSite=Lax; Secure`. Not HttpOnly, because the tracker reads it to call `umami.identify`.
- **Only a click sets it.** The footer button "Remember me", or the first-visit card (bottom corner, never modal, after 6 seconds, once). "Forget me" removes it. "No thanks" is a local-storage flag, not a cookie.
- Nothing else is stored: no cookie by default, no third party, no advertising. The owner's own visits stay out through `umami-off`.
- `/privacy/` states the cookie, its purpose, its lifetime and how to remove it. Changing any of that changes the page in the same PR.
- A second cookie needs its own decision.

## Cost accepted

Remembered visitors are personal data under GDPR, with consent as the basis (the click). Withdrawal is one click. The data stays in the private Umami database.
