import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// PostEnhancements ships in every post's first-load JS (the R-24 budget in
// scripts/smoke.mjs), so a handler only docs pages use loads on its first click.
const source = fs.readFileSync(new URL("../components/PostEnhancements.tsx", import.meta.url), "utf8");

test("Copy as Markdown is a lazy import, not part of every post's first-load JS", () => {
  assert.doesNotMatch(source, /^import .*copy-page/m);
  assert.match(source, /import\("@\/lib\/copy-page"\)/);
  assert.doesNotMatch(source, /navigator\.clipboard\) return say\("Copy failed", "Copy failed"\)/);
});
