import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS, READ_AT, STATE_COUNTS } from "../lib/shop";

test("the dated figures were not read in the future", () => {
  assert.ok(Date.parse(READ_AT) <= Date.now());
});

test("every product state is counted and a parked product is not called building", () => {
  const total = Object.values(STATE_COUNTS).reduce((a, b) => a + b, 0);
  assert.equal(total, PRODUCTS.length);
  assert.equal(PRODUCTS.find((p) => p.id === "webmcp")?.state, "parked");
});
