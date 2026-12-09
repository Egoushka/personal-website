import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { judgeBudget, median } from "../lib/kb/budget.mjs";
import { runBudget } from "../lib/kb/budget-run.mjs";

const baseline = { seconds: 40, pages: 400, htmlSizes: [], htmlOutsideProjectsSizes: [100, 120, 140], pagefindBytes: 3000, indexedPages: 100 };
// A build with 50 KB pages added: 4 s more (0.08 s a page vs 0.1 baseline), 1000 more pagefind bytes (20 a page vs 30).
const withKb = { ...baseline, seconds: 44, pages: 450, pagefindBytes: 4000, indexedPages: 150 };

test("median", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
});

test("budget passes when every KB page is cheaper than the baseline page", () => {
  const verdict = judgeBudget(baseline, withKb, Array(50).fill(90));
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
  assert.equal(verdict.items.length, 3);
});

test("budget fails on build seconds, html size and pagefind bytes, each alone", () => {
  const slow = judgeBudget(baseline, { ...withKb, seconds: 60 }, Array(50).fill(90));
  assert.deepEqual(slow.items.filter((i: { ok: boolean }) => !i.ok).map((i: { id: string }) => i.id), ["build-seconds"]);
  const heavy = judgeBudget(baseline, withKb, Array(50).fill(500));
  assert.deepEqual(heavy.items.filter((i: { ok: boolean }) => !i.ok).map((i: { id: string }) => i.id), ["html-median"]);
  const fat = judgeBudget(baseline, { ...withKb, pagefindBytes: 9000 }, Array(50).fill(90));
  assert.deepEqual(fat.items.filter((i: { ok: boolean }) => !i.ok).map((i: { id: string }) => i.id), ["pagefind-bytes"]);
});

test("budget refuses to pass with nothing measured", () => {
  assert.equal(judgeBudget(baseline, withKb, []).ok, false);
  assert.equal(judgeBudget({ ...baseline, seconds: 0 }, withKb, [1]).ok, false);
  assert.equal(judgeBudget({ ...baseline, indexedPages: 0 }, withKb, [1]).ok, false);
});

test("runner fails fast while app/kb does not exist", () => {
  const dir = fs.mkdtempSync(`${os.tmpdir()}/kb-budget-`);
  const script = `import { runBudget } from ${JSON.stringify(new URL("../lib/kb/budget-run.mjs", import.meta.url).href)}; process.exit(runBudget([]));`;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: dir, encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /app\/kb does not exist: no KB pages to measure/);
  assert.equal(typeof runBudget, "function");
});
