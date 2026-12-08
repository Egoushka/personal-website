import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const caddyfile = readFileSync("deploy/Caddyfile", "utf8");
const feedsMatcher = caddyfile.match(/@feeds \{\s*path ([^\n]+)/)?.[1].split(/\s+/) ?? [];

// A feed route handler under app/ that is missing from @feeds is served with
// no Cache-Control at the edge.
const feedRoutes = readdirSync("app", { withFileTypes: true })
  .filter((d) => d.isDirectory() && /\.(xml|json)$/.test(d.name) && readdirSync(`app/${d.name}`).includes("route.ts"))
  .map((d) => `/${d.name}`);

test("each feed route is in the Caddy @feeds matcher", () => {
  assert.ok(feedRoutes.includes("/changelog.xml"), "the scan finds /changelog.xml");
  for (const route of feedRoutes) {
    assert.ok(feedsMatcher.includes(route), `${route} is missing from @feeds in deploy/Caddyfile`);
  }
});
