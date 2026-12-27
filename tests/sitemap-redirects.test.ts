import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import sitemap from "../app/sitemap";
import { site } from "../lib/site";

// Search Console reports a sitemap URL that redirects as "Page with redirect".
// scripts/caddy-test.sh lists every old address Caddy moves with `moved FROM TO`.
const redirectSources = [...readFileSync("scripts/caddy-test.sh", "utf8").matchAll(/^moved (\/\S+) \/\S+/gm)].map((m) => m[1]);

test("the sitemap lists no address Caddy redirects", () => {
  assert.ok(redirectSources.includes("/uses/"), "the scan finds the moved addresses");
  const urls = new Set(sitemap().map((entry) => entry.url));
  assert.ok(urls.has(`${site.url}/journey/`), "the sitemap is built");
  for (const from of redirectSources) {
    assert.ok(!urls.has(`${site.url}${from}`), `${from} redirects, so it must not be in the sitemap`);
  }
});
