import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Search Console reports a sitemap URL that redirects as "Page with redirect".
// scripts/caddy-test.sh lists every old address Caddy moves with `moved FROM TO`.
const redirectSources = [...readFileSync("scripts/caddy-test.sh", "utf8").matchAll(/^moved (\/\S+) \/\S+/gm)].map((m) => m[1]);
const sitemap = readFileSync("app/sitemap.ts", "utf8");

test("the sitemap lists no address Caddy redirects", () => {
  assert.ok(redirectSources.includes("/uses/"), "the scan finds the moved addresses");
  for (const from of redirectSources) {
    assert.ok(!sitemap.includes(`${"${base}"}${from}\``), `${from} redirects, so it must not be in app/sitemap.ts`);
  }
});
