import test from "node:test";
import assert from "node:assert/strict";
import { FEED, PRODUCTS, READ_AT, STATE_COUNTS } from "../lib/shop";

test("the dated figures were not read in the future, and the feed is newest first", () => {
  assert.ok(Date.parse(READ_AT) <= Date.now());
  for (let i = 1; i < FEED.length; i++) {
    assert.ok(Date.parse(FEED[i - 1].at) >= Date.parse(FEED[i].at), `${FEED[i].sha} is newer than the row above it`);
  }
});

test("every product state is counted and a parked product is not called building", () => {
  const total = Object.values(STATE_COUNTS).reduce((a, b) => a + b, 0);
  assert.equal(total, PRODUCTS.length);
  assert.equal(PRODUCTS.find((p) => p.id === "webmcp")?.state, "parked");
});
