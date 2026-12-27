import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as shop from "../lib/shop";

/**
 * The fixture detector. A figure about the world that moves (commits, pull
 * requests, downloads, containers) must come from a read that carries its own
 * time; lib/shop.ts may hold products, states and copy, not these. The names
 * below are the ones that were typed by hand until 2026-12-14.
 */
/** Every string lib/shop.ts exports, however deep. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
}

test("lib/shop.ts holds no hand-typed feed, pull-request count or download count", () => {
  for (const name of ["FEED", "CHARGEHAND", "ATTEST_FALLBACK", "SELF_CHECK"]) {
    assert.ok(!(name in shop), `${name} is a typed figure; read it in lib/live.mjs`);
  }
  assert.ok(shop.PRODUCTS.length > 0, "the products are read");
  for (const text of strings({ ...shop })) {
    assert.doesNotMatch(text, /\/commit\/[0-9a-f]{7,40}\b/, "a product's last commit is typed; it comes from live.json");
    assert.doesNotMatch(text, /\d[\d,]* NuGet downloads/, "a download count is typed; it comes from live.json");
  }
});

test("no page or component imports a typed figure", () => {
  const bad = /\b(FEED|CHARGEHAND|ATTEST_FALLBACK|SELF_CHECK)\b/;
  const hits: string[] = [];
  for (const dir of ["app", "components"]) {
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && bad.test(fs.readFileSync(p, "utf8"))) hits.push(p);
      }
    };
    walk(path.join(process.cwd(), dir));
  }
  assert.deepEqual(hits, []);
});
