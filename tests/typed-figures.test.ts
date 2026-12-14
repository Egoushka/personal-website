import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * The fixture detector. A figure about the world that moves (commits, pull
 * requests, downloads, containers) must come from a read that carries its own
 * time; lib/shop.ts may hold products, copy and dated *fallbacks the page labels*, but not these.
 * The names below are the ones that were typed by hand until 2026-12-14.
 */
const SHOP = fs.readFileSync(path.join(process.cwd(), "lib", "shop.ts"), "utf8");

test("lib/shop.ts holds no hand-typed feed, pull-request count or download count", () => {
  for (const name of ["FEED", "CHARGEHAND", "ATTEST_FALLBACK"]) {
    assert.doesNotMatch(SHOP, new RegExp(`export const ${name}\\b`), `${name} is a typed figure; read it in lib/live.mjs`);
  }
  assert.doesNotMatch(SHOP, /commitUrl\("[a-z0-9-]+", "[0-9a-f]{7}"\)/, "a product's last commit is typed; it comes from live.json");
  assert.doesNotMatch(SHOP, /usage: "\d[\d,]* NuGet downloads/, "a download count is typed in a product's usage line");
});

test("no page or component imports a typed figure", () => {
  const bad = /\b(FEED|CHARGEHAND|ATTEST_FALLBACK)\b/;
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
