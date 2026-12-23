import { test } from "node:test";
import assert from "node:assert/strict";
import { LINKS } from "../components/Footer";
import { SECTIONS } from "../components/Nav";
import { yearFraction, yearFractionEnd } from "../lib/dates";

test("an inclusive end month runs to the start of the next one", () => {
  assert.equal(yearFractionEnd("2024-06"), yearFraction("2024-07"));
  assert.equal(yearFractionEnd("2024-12"), yearFraction("2025-01"));
  // A one-month role is one month long, not zero.
  assert.ok(Math.abs(yearFractionEnd("2024-09") - yearFraction("2024-09") - 1 / 12) < 1e-9);
});

test("the header names things and field notes, and leaves stories to them", () => {
  assert.deepEqual(
    SECTIONS.map((s) => `${s.label} ${s.href}`),
    [
      "Things /projects/",
      "Field notes /notes/",
      "Shop /shop/",
      "Partner /partner/",
      "Docs /docs/",
      "About /about/",
      "Journey /journey/",
    ],
  );
});

test("the footer links field notes and stories", () => {
  const at = Object.fromEntries(LINKS.map((l) => [l.label, l.href]));
  assert.equal(at["Field notes"], "/notes/");
  assert.equal(at.Stories, "/writing/");
  assert.ok(!("Writing" in at));
});
