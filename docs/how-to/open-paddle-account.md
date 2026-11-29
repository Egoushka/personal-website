# Open the Paddle account (owner-only, about 20 minutes)

Paddle is the merchant of record for the $19 Mira pack ([PAYMENTS.md](../PAYMENTS.md)). The account needs his identity, so
an agent cannot do it. Everything after the paste is prepared: draft PR "Mira checkout: paste Paddle values" (CI stays red
until the two placeholders are replaced).

Status 2026-11-29: no account (UNKNOWN whether one was started after 2026-11-22). Ukraine is not on Paddle's unsupported
list (only Crimea, Donetsk, Kherson, Luhansk, Zaporizhzhia), but no Paddle page states Ukrainian payouts; the only evidence is a
2025 forum thread where one user says a FOP USD account works. Source: https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle
Fee 5% + $0.50, payout by wire or Payoneer, monthly, $100 threshold. Not legal or tax advice.

## 1. Sandbox first (no identity check, 3 minutes)

1. Open <https://sandbox-vendors.paddle.com/signup>, sign up with `egorgrabovskij@gmail.com`.
2. **Catalog > Products > New**: name `Mira's AI Automation Starter Pack`, tax category `Standard digital goods`.
3. On it, **New price**: one-time, `19.00 USD`. Copy the price id (`pri_...`).
4. **Developer tools > Authentication > Client-side tokens > New**: copy the token (`test_...`). It is public, not a secret.
5. **Developer tools > Notifications > New destination**: URL `https://pay.hrabovskyi.online/paddle/webhook`, event
   `transaction.completed`. Copy the destination secret to the paddle-fulfil SOPS file only (never into chat or git).
6. **Developer tools > Authentication > API keys**: a read-only key (customers), same SOPS file.

Paste into the draft PR `payments/config.json`: `clientToken` = the `test_...` token, `priceId` = the `pri_...` id. Then
`paddle-fulfil/products.json` gets the same price id (see PAYMENTS.md "Go live").

## 2. Live (identity check, then the same steps)

1. <https://vendors.paddle.com/signup>. Fields: name, email, country Ukraine, business type individual / sole trader (FOP),
   website `https://hrabovskyi.online`, what you sell: digital download (workflow templates and prompts).
2. **Paddle > Get started**: personal details and ID check (about 10 minutes, longer if manual). Business verification is
   skipped for individuals and sole proprietors.
3. **My account > Settings > Website approval**: add `hrabovskyi.online`. Paddle checks the public Terms, Privacy and
   Refund pages (live at `/mira/terms/`, `/mira/privacy/`) and that prices match the catalog.
4. **Payout**: wire to the FOP USD or EUR account, or Payoneer (USD). A $15 fee applies when the currency differs from the
   bank's country; conversion margin up to 1.5% (Paddle payout pages, read 2026-11-29).
5. Repeat sandbox steps 2 to 6 in the live dashboard; use the `live_...` token and the live `pri_...`; set
   `environment` to `production`.

If Paddle declines Ukraine: Creem lists Ukraine (3.9% + $0.40, bank payout). Stripe, Lemon Squeezy (closed to new sellers,
processing ends 2027-03-31), Polar and GitHub Sponsors are not available to Ukraine. Details: `context/business/2026-W49-money-map.md`.
