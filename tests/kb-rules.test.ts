import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseCoverage } from "../lib/kb/coverage.mjs";
import { evidenceFields, judgeLeaves } from "../lib/kb/rules.mjs";
import { buildLeaves, counts } from "../lib/kb/manifest.mjs";

const leaf = (over: Record<string, unknown> = {}) => ({
  id: "xx.vat",
  verdict: "Full",
  sources: [{ authority: "A", host: "a.example", kind: "A" }],
  gaps: [] as string[],
  nfp: "---",
  rev: 1,
  ...over,
});

test("kb rules: evidence fields are sources, gaps, native N/F/P and a revision above 1", () => {
  assert.deepEqual(evidenceFields(leaf({ sources: [] })), []);
  assert.deepEqual(evidenceFields(leaf()), ["sources"]);
  assert.deepEqual(evidenceFields(leaf({ sources: [], gaps: ["KI-XX-1"] })), ["gaps"]);
  assert.deepEqual(evidenceFields(leaf({ sources: [], nfp: "--y" })), ["nfp"]);
  assert.deepEqual(evidenceFields(leaf({ sources: [], rev: 2 })), ["rev"]);
  assert.deepEqual(evidenceFields(leaf({ gaps: ["KI-XX-1"], nfp: "yyy", rev: 3 })), ["sources", "gaps", "nfp", "rev"]);
});

test("kb rules: verdict decides rule 1, a lone fingerprint passes rule 3, a shared one fails the whole group", () => {
  const a = leaf({ id: "a.vat" });
  const b = leaf({ id: "b.vat" }); // same fingerprint as a: differs by name only
  const c = leaf({ id: "c.vat", sources: [{ authority: "Other", host: "o.example", kind: "A" }] });
  const d = leaf({ id: "d.vat", verdict: "NotCovered", sources: [] });
  const e = leaf({ id: "e.vat", verdict: "FormatOnly", gaps: ["KI-E-1"] });
  const out = Object.fromEntries(judgeLeaves([a, b, c, d, e]).map((j) => [j.id, j]));
  assert.equal(out["a.vat"].indexable, false);
  assert.deepEqual(out["a.vat"].reasons, ["shared-fingerprint"]);
  assert.equal(out["b.vat"].indexable, false);
  assert.equal(out["c.vat"].indexable, true);
  assert.deepEqual(out["d.vat"].reasons, ["verdict", "no-evidence"]);
  assert.equal(out["e.vat"].indexable, true);
});

test("kb rules: the same sources in another order, and the same gaps in another order, are one fingerprint", () => {
  const s1 = { authority: "A", host: "a.example", kind: "A" };
  const s2 = { authority: "B", host: "b.example", kind: "R" };
  const x = leaf({ id: "x.vat", sources: [s1, s2], gaps: ["KI-1", "KI-2"] });
  const y = leaf({ id: "y.vat", sources: [s2, s1], gaps: ["KI-2", "KI-1"] });
  assert.equal(judgeLeaves([x, y]).filter((j) => j.indexable).length, 0);
});

test("kb rules: a different authority on the same host is a different fingerprint", () => {
  const x = leaf({ id: "x.vat", sources: [{ authority: "Wikipedia EN", host: "w.example", kind: "S" }] });
  const y = leaf({ id: "y.vat", sources: [{ authority: "Wikipedia DE", host: "w.example", kind: "S" }] });
  assert.equal(judgeLeaves([x, y]).filter((j) => j.indexable).length, 2);
});

/**
 * The spec's rule applied to the raw table text, sharing no code with lib/kb:
 * split each row on pipes, key a leaf by its raw verdict, sources, revision, flags
 * and gaps cells.
 */
function independentCount(markdown: string) {
  const table = markdown
    .split("\n")
    .filter((l) => /^\| [a-z]/.test(l))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
  const key = (c: string[]) => [c[4], c[5].split(";").map((s) => s.trim()).filter(Boolean).sort().join(";"), c[7], c[8], c[9].split(/\s+/).filter(Boolean).sort().join(" ")].join("\u0001");
  const size = new Map<string, number>();
  for (const c of table) size.set(key(c), (size.get(key(c)) ?? 0) + 1);
  const pass = table.filter((c) => {
    const verdictOk = c[4] === "Full" || c[4] === "FormatOnly";
    const evidence = c[5] !== "" || c[9] !== "" || c[8].includes("y") || Number(c[7]) > 1;
    return verdictOk && evidence && size.get(key(c)) === 1;
  });
  return { all: table.length, verdictOnly: table.filter((c) => c[4] === "Full" || c[4] === "FormatOnly").length, indexable: pass.length };
}

test("kb rules: the derived indexable count on the real COVERAGE.md equals the rule applied independently, and sits in the spec's dry-run range", () => {
  const text = fs.readFileSync("content/kb/attest/COVERAGE.md", "utf8");
  const independent = independentCount(text);
  const derived = judgeLeaves(parseCoverage(text).rows).filter((j) => j.indexable).length;
  assert.equal(derived, independent.indexable);
  const { header } = parseCoverage(text);
  assert.equal(independent.all, header.types);
  assert.equal(independent.verdictOnly, header.verdicts!.Full + header.verdicts!.FormatOnly);
  // the spec's 2026-12-08 dry run on this pin: rule 1 leaves 437, the final count is 344 to 347; a later pin changes the data, so the range is a check on the pin it was written for
  assert.ok(derived >= 344 && derived <= 347, `derived ${derived}`);
  console.log(`kb: indexable ${derived} of ${independent.all} (rule 1 leaves ${independent.verdictOnly})`);
});

test("kb rules: leaves from the pinned data carry the rollout, and only enabled country leaves count as enabled", () => {
  const text = fs.readFileSync("content/kb/attest/COVERAGE.md", "utf8");
  const manifest = JSON.parse(fs.readFileSync("content/kb/attest/MANIFEST.json", "utf8"));
  const none = counts(buildLeaves(text, manifest, []));
  const vat = buildLeaves(text, manifest, ["vat"]);
  assert.equal(none.enabledIndexable, 0);
  assert.ok(vat.every((l) => !l.enabled || (l.kind === "vat" && !l.international)));
  const c = counts(vat);
  assert.equal(c.leaves, parseCoverage(text).rows.length);
  assert.equal(c.enabledIndexable, vat.filter((l) => l.kind === "vat" && !l.international && l.indexable).length);
  assert.ok(vat.every((l) => /^\d{4}-\d\d-\d\dT/.test(l.lastmod)));
});
