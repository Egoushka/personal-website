import assert from "node:assert/strict";
import { test } from "node:test";
import { figureParts } from "../components/bench/Readouts";

const figures = (value: string) => figureParts(value).filter((p) => p.figure).map((p) => p.text);

test("every measured figure in a value is a figure, whatever its length", () => {
  assert.deepEqual(figures("197"), ["197"]);
  assert.deepEqual(figures("0 of 8"), ["0 of 8"]);
  assert.deepEqual(figures("681,331 messages · 487 chats"), ["681,331", "487"]);
  assert.deepEqual(figures("3 or more interface changes in 5 minutes"), ["3"]);
  assert.deepEqual(figures("every 10 seconds"), ["10"]);
  assert.deepEqual(figures("F1 0.773 → 0.890"), ["0.773 → 0.890"]);
  assert.deepEqual(figures("USD 0.05 per draft"), ["0.05"]);
  assert.deepEqual(figures("1, 2 and 4 of 8"), ["1, 2 and 4 of 8"]);
  assert.deepEqual(figures("v0.1.0 and v0.1.1"), ["v0.1.0 and v0.1.1"]);
  assert.deepEqual(figures("$0.237 → $0.092, projected, while it ran"), ["$0.237 → $0.092"]);
});

test("a value with no measured figure stays words", () => {
  for (const value of ["encrypted in git", "nuget.org/packages/Attest", "macOS 14 or newer", "git tag only"]) {
    assert.deepEqual(figureParts(value), [{ text: value, figure: false }]);
  }
});

test("the parts are the value, with nothing dropped", () => {
  for (const value of ["681,331 messages · 487 chats", "1 — me", "22: 19 read, 3 write behind an admin token", "F1 0.773 → 0.890"]) {
    assert.equal(figureParts(value).map((p) => p.text).join(""), value);
  }
});
