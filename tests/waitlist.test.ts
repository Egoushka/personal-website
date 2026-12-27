import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PAY_MAX, WAITLIST, cleanPay, waitlistProduct } from "../lib/waitlist.ts";

test("three products, each with its own list and its own page", () => {
  assert.deepEqual(WAITLIST.map((p) => p.slug), ["postbox", "cooking-journal", "oura"]);
  assert.equal(new Set(WAITLIST.map((p) => p.uuid)).size, 3);
  assert.equal(new Set(WAITLIST.map((p) => p.event)).size, 3);
  for (const p of WAITLIST) {
    assert.match(p.uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    assert.ok(fs.existsSync(new URL(`../app/${p.slug}/page.tsx`, import.meta.url)), `app/${p.slug}/page.tsx`);
    assert.equal(waitlistProduct(p.slug), p);
  }
});

test("a waitlist does not reuse the newsletter or Mira list", () => {
  const others = ["8891b3f0-dcb2-4f0f-b92f-c40cb1f03118", "82a58395-1a03-4a3f-a33c-11f9df4dc3da"];
  for (const p of WAITLIST) assert.ok(!others.includes(p.uuid));
});

test("a page asks for interest only: no price, no buy button, noindex", async () => {
  // The one place the pages may say "buy": to say there is nothing to.
  const disclaimer = "There is nothing to buy and no price yet.";
  for (const p of WAITLIST) {
    const { default: Page, metadata } = await import(`../app/${p.slug}/page.tsx`).then((m) => (m.default.default ? m.default : m));
    assert.deepEqual(metadata.robots, { index: false, follow: false }, `${p.slug} is noindex`);
    const html = renderToStaticMarkup(createElement(Page));
    assert.ok(html.includes(disclaimer), `${p.slug} says there is nothing to buy`);
    assert.doesNotMatch(
      html.replaceAll(disclaimer, ""),
      /\$\s?\d|\d\s?(USD|EUR|UAH)|€|\bcheckout\b|paddle|\bbuy\b/i,
      `${p.slug} names a price or a buy path`,
    );
  }
});

test("the optional price answer is cleaned and capped", () => {
  assert.equal(cleanPay("  about 5 a month\n\u0000 "), "about 5 a month");
  assert.equal(cleanPay("x".repeat(PAY_MAX + 50)).length, PAY_MAX);
  assert.equal(cleanPay(""), "");
  assert.equal(cleanPay("5 a month, me@example.com"), "5 a month, [email removed]");
});
