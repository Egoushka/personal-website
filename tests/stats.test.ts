import { test } from "node:test";
import assert from "node:assert/strict";
import { validStats } from "../lib/stats.mjs";

const ok = { generated: "2026-12-06T12:00:00Z", repos: 27, stars: 3, release_downloads: 5, package_downloads: 9,
  top_repos: [{ name: "a", stars: 1 }], packages: [{ id: "A", downloads: 9, repo: "a" }] };

test("a counts-only aggregate is accepted", () => assert.equal(validStats(ok), true));
test("malformed or negative figures are refused", () => {
  assert.equal(validStats(null), false);
  assert.equal(validStats({ ...ok, stars: -1 }), false);
  assert.equal(validStats({ ...ok, packages: [{ id: "A" }] }), false);
});
