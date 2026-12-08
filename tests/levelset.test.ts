import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { otherFindings, rowsFrom, trimReport, utc, validReading } from "../lib/levelset.mjs";

// A real report: Levelset against the live site on 2026-12-08, before this change (score 94, grade A).
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "levelset-report.json"), "utf8"));
const reading = (report = trimReport(raw), over: object = {}) => ({
  at: "2026-12-08T05:21:09.123Z",
  levelset: { repo: "Egoushka/levelset", sha: "71090f9ace555799a0d5899046c4279b7a9d6ead" },
  run: "https://github.com/Egoushka/personal-website/actions/runs/1",
  report,
  ...over,
});
const row = (rows: { name: string }[], name: string) => rows.find((r) => r.name === name) as any;

test("rows come from the check ids of a real report", () => {
  const rows = rowsFrom(trimReport(raw));
  assert.deepEqual(
    rows.map((r: any) => [r.name, r.state]),
    [
      ["llms.txt", "ok"],
      ["Markdown on request", "fail"],
      ["MCP discovery", "na"],
      ["WebMCP tools", "ok"],
      ["x402", "na"],
      ["robots.txt", "ok"],
      ["sitemap", "ok"],
    ],
  );
});

test("a DISC-020 warning fails the Markdown row and carries Levelset's fix", () => {
  const md = row(rowsFrom(trimReport(raw)), "Markdown on request");
  assert.equal(md.code, "DISC-020 warning");
  assert.match(md.note, /^An agent that asks for Markdown gets the HTML page/);
  assert.match(md.fix, /Content-Type: text\/markdown/);
});

test("WebMCP passes on WM-002 and names the registered tools; WM-013/014/022 warnings do not fail it", () => {
  const wm = row(rowsFrom(trimReport(raw)), "WebMCP tools");
  assert.equal(wm.state, "ok");
  assert.equal(wm.code, "5 tools");
  assert.match(wm.note, /^search_site, list_posts, get_post, get_status, contact\./);
  const others = otherFindings(trimReport(raw));
  assert.deepEqual(
    others.map((o: any) => [o.id, o.count]),
    [["WM-013", 8], ["WM-014", 4], ["WM-022", 1]],
  );
});

test("null mcp and x402 categories are N/A; a 402 found by Levelset makes x402 count", () => {
  const r = trimReport(raw);
  assert.equal(row(rowsFrom(r), "x402").state, "na");
  assert.match(row(rowsFrom(r), "MCP discovery").note, /WebMCP/);
  const paid = { ...r, categories: { ...r.categories, x402: 40 }, findings: [...r.findings, { id: "X4-002", severity: "error", target: "/paid", message: "no accepts", fix: null }] };
  assert.equal(row(rowsFrom(paid), "x402").state, "fail");
  const paidOk = { ...r, categories: { ...r.categories, x402: 100 }, passed: [...r.passed, "X4-001"] };
  assert.equal(row(rowsFrom(paidOk), "x402").state, "ok");
});

test("an id Levelset neither passed nor flagged is shown as not run, not as a pass", () => {
  const r = trimReport(raw);
  const without = { ...r, passed: r.passed.filter((id: string) => id !== "DISC-021") };
  assert.equal(row(rowsFrom(without), "sitemap").state, "na");
});

test("validReading takes a real reading and refuses missing, malformed or other-schema files", () => {
  assert.equal(validReading(reading()), true);
  assert.equal(validReading(null), false);
  assert.equal(validReading({}), false);
  assert.equal(validReading(reading({ ...trimReport(raw), schema: "levelset/v0" })), false);
  assert.equal(validReading(reading({ ...trimReport(raw), score: 101 })), false);
  assert.equal(validReading(reading(undefined, { at: "yesterday" })), false);
  assert.equal(validReading(reading(undefined, { run: "javascript:alert(1)" })), false);
  assert.equal(validReading(reading(raw)), false, "an untrimmed report (fix as an object) is not a reading");
});

test("the run time is shown in UTC", () => {
  assert.equal(utc("2026-12-08T05:21:09.123Z"), "2026-12-08 05:21 UTC");
  assert.equal(utc("2026-12-08T07:21:09+02:00"), "2026-12-08 05:21 UTC");
});

test("the home page has no hand-typed check list left", () => {
  const shop = fs.readFileSync(path.join(__dirname, "..", "lib", "shop.ts"), "utf8");
  assert.doesNotMatch(shop, /SELF_CHECK/);
});
