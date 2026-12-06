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

const repo = { name: "a", stars: 1, forks: 0, release_downloads: 0, packages: [], views: 4, visitors: 3, clones: 9, cloners: 5, since: "2026-11-01" };
const full = { ...ok, views: 4, visitors: 3, clones: 9, since: "2026-11-01", all_repos: [repo], forks: [] };

test("per-repo traffic is accepted, or a stated reason instead of figures", () => {
  assert.equal(validStats(full), true);
  const { views: _v, ...bare } = repo;
  assert.equal(validStats({ ...full, all_repos: [{ ...bare, no_data: "refused" }] }), true);
  assert.equal(validStats({ ...full, all_repos: [bare] }), false);
  assert.equal(validStats({ ...full, all_repos: [{ ...repo, views: -1 }] }), false);
});

test("a bad forks list, since or clones reason falls back instead of building", () => {
  assert.equal(validStats({ ...full, forks: [{ name: 3 }] }), false);
  assert.equal(validStats({ ...full, since: 5 }), false);
  assert.equal(validStats({ ...full, all_repos: [{ ...repo, since: 5 }] }), false);
  assert.equal(validStats({ ...full, all_repos: [{ ...repo, clones: null, cloners: null, clones_no_data: "refused" }] }), true);
  assert.equal(validStats({ ...full, all_repos: [{ ...repo, clones: null }] }), false);
});
