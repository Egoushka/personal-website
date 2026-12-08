import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseCoverage, parseSources } from "../lib/kb/coverage.mjs";

const HEAD = "| Id | Name | Kind | Country | Coverage | Sources | Verified | Rev | N/F/P | Gaps |\n|---|---|---|---|---|---|---|---|---|---|\n";

test("kb coverage: sources read as authority, host and kind, and an odd one fails loudly", () => {
  assert.deepEqual(parseSources("OECD@oecd.org O; Govern d'Andorra@impostos.ad A"), [
    { authority: "OECD", host: "oecd.org", kind: "O" },
    { authority: "Govern d'Andorra", host: "impostos.ad", kind: "A" },
  ]);
  assert.deepEqual(parseSources(""), []);
  assert.throws(() => parseSources("OECD oecd.org O"), /cannot read the source/);
  assert.throws(() => parseSources("OECD@oecd.org Z"), /cannot read the source/);
});

test("kb coverage: a row gives its columns, an international type has no country, gaps split", () => {
  const { rows } = parseCoverage(
    `- Types: 2\n${HEAD}| ad.vat | Andorra VAT | Vat | AD | Full | OECD@oecd.org O | null | 2 | y-- | KI-AD-1 KI-AD-2 |\n| iban | IBAN | BankAccount |  | Full |  | null | 1 | --- |  |\n`,
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], {
    id: "ad.vat",
    name: "Andorra VAT",
    kind: "Vat",
    country: "AD",
    verdict: "Full",
    sources: [{ authority: "OECD", host: "oecd.org", kind: "O" }],
    verified: null,
    rev: 2,
    nfp: "y--",
    gaps: ["KI-AD-1", "KI-AD-2"],
  });
  assert.equal(rows[1].country, null);
  assert.deepEqual(rows[1].gaps, []);
});

test("kb coverage: a changed column list, a short row, a wrong count or a duplicate id throws", () => {
  const row = "| ad.vat | A | Vat | AD | Full |  | null | 1 | --- |  |\n";
  assert.throws(() => parseCoverage(HEAD.replace("Gaps", "Issues") + row), /columns changed/);
  assert.throws(() => parseCoverage(HEAD + "| ad.vat | A | Vat | AD | Full |\n"), /columns, expected 10/);
  assert.throws(() => parseCoverage(`- Types: 5\n${HEAD}${row}`), /states 5 types but the table has 1/);
  assert.throws(() => parseCoverage(HEAD + row + row), /duplicate ids/);
  assert.throws(() => parseCoverage("no table"), /no table header/);
});

test("kb coverage: the pinned COVERAGE.md parses and its own header counts agree with the rows", () => {
  const { rows, header } = parseCoverage(fs.readFileSync("content/kb/attest/COVERAGE.md", "utf8"));
  assert.equal(rows.length, header.types);
  const byVerdict: Record<string, number> = {};
  for (const r of rows) byVerdict[r.verdict] = (byVerdict[r.verdict] ?? 0) + 1;
  for (const [verdict, stated] of Object.entries(header.verdicts!)) assert.equal(byVerdict[verdict] ?? 0, stated, verdict);
});
