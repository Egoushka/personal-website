import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { buildManifest, issueBlocks, localProblems, provenanceIds, sha256 } from "../lib/kb/manifest.mjs";

const COVERAGE = (rows: string[]) =>
  [
    "# Coverage",
    "",
    `- Types: ${rows.length}`,
    "- Coverage: Full 1",
    "",
    "| Id | Name | Kind | Country | Coverage | Sources | Verified | Rev | N/F/P | Gaps |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
  ].join("\n");

const row = (id: string, gap = "") => `| ${id} | ${id} name | Vat | ${id.slice(0, 2).toUpperCase()} | Full | Org@org.example A | null | 1 | --- | ${gap} |`;

/** A repository whose history is written by hand: [date, files] per commit. */
function fixture(commits: [string, Record<string, string>][]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kb-fixture-"));
  const git = (args: string[], date?: string) =>
    execFileSync("git", args, {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" },
    }).trim();
  git(["init", "-q", "-b", "main"]);
  git(["config", "user.name", "t"]);
  git(["config", "user.email", "t@example.com"]);
  const shas: string[] = [];
  for (const [date, files] of commits) {
    for (const [name, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      fs.writeFileSync(path.join(dir, name), content);
    }
    git(["add", "-A"], date);
    git(["commit", "-q", "-m", `c ${date}`], date);
    shas.push(git(["rev-parse", "HEAD"]));
  }
  return { dir, shas };
}

const PROV = (lines: string[]) => ["# header", ...lines, ""].join("\n");
const KI = (extra = "") => `# Known\n\n## Aaa\n\n- **KI-AA-1** a gap\n  - *Not fixed:* text${extra}\n\n- **KI-BB-1** other gap\n  - *Won't fix:* text\n`;
const base = (cov: string[], prov: string[], ki = KI()) => ({
  "docs/COVERAGE.md": COVERAGE(cov),
  "Attest/Registry/Provenance.tsv": PROV(prov),
  "KNOWN-ISSUES.md": ki,
  "README.md": "readme\n",
  "Attest.Tests/corpus/README.md": "skip\n",
  "Attest.Tests/corpus/_pending.txt": "skip\n",
  "Attest.Tests/corpus/aa.vat.tsv": "vector\n",
});

test("kb manifest: a provenance field expands to every id it names, a bare id stands for itself", () => {
  assert.deepEqual(provenanceIds("ad:company,taxcode"), ["ad.company", "ad.taxcode"]);
  assert.deepEqual(provenanceIds("iban"), ["iban"]);
});

test("kb manifest: a KNOWN-ISSUES entry owns the indented lines under it and no others", () => {
  const lines = KI().split("\n").map((text, i) => ({ text, sha: "x", time: i }));
  const blocks = issueBlocks(lines);
  assert.deepEqual([...blocks.keys()], ["KI-AA-1", "KI-BB-1"]);
  assert.equal(blocks.get("KI-AA-1")!.length, 2);
});

test("kb manifest: lastmod is the newest commit over the id's row, its provenance line and its gap entry; other ids stay put", () => {
  const first = "2026-01-01T00:00:00Z";
  const second = "2026-02-01T00:00:00Z";
  const third = "2026-03-01T00:00:00Z";
  const fourth = "2026-04-01T00:00:00Z";
  const s1 = "S\taa:vat\tOrg\thttps://org.example/a\tA\t2026-01-01\tAuthority";
  const s2 = "S\tbb:vat\tOrg\thttps://org.example/b\tB\t2026-01-01\tAuthority";
  const repo = fixture([
    [first, base([row("aa.vat", "KI-AA-1"), row("bb.vat")], [s1, s2])],
    // a Provenance line for bb changes: only bb moves
    [second, { "Attest/Registry/Provenance.tsv": PROV([s1, s2.replace("2026-01-01", "2026-02-01")]) }],
    // the KNOWN-ISSUES entry of aa's gap changes: only aa moves
    [third, { "KNOWN-ISSUES.md": KI(" and more") }],
    // a line aa does not own changes (the header): nobody moves
    [fourth, { "Attest/Registry/Provenance.tsv": PROV([s1, s2.replace("2026-01-01", "2026-02-01")]).replace("# header", "# header edited") }],
  ]);
  try {
    const m = buildManifest(repo.dir, repo.shas[3], "x/y");
    assert.equal(m.ids["aa.vat"].lastmod, third);
    assert.equal(m.ids["aa.vat"].sha, repo.shas[2]);
    assert.equal(m.ids["bb.vat"].lastmod, second);
    assert.equal(m.ids["bb.vat"].sha, repo.shas[1]);
    assert.deepEqual(Object.keys(m.files).sort(), ["COVERAGE.md", "KNOWN-ISSUES.md", "Provenance.tsv", "README.md", "corpus/aa.vat.tsv"]);
    assert.equal(m.files["corpus/aa.vat.tsv"], sha256(Buffer.from("vector\n")));
  } finally {
    fs.rmSync(repo.dir, { recursive: true, force: true });
  }
});

test("kb verify: a changed byte, a missing file and a different pin each fail the offline check", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kb-local-"));
  try {
    fs.writeFileSync(path.join(dir, "a.md"), "one");
    fs.writeFileSync(path.join(dir, "MANIFEST.json"), JSON.stringify({ commit: "c1", files: { "a.md": sha256(Buffer.from("one")) } }));
    assert.deepEqual(localProblems(dir, "s", { commit: "c1" }), []);
    fs.writeFileSync(path.join(dir, "a.md"), "two");
    assert.match(localProblems(dir, "s", { commit: "c1" })[0], /differs from MANIFEST/);
    fs.rmSync(path.join(dir, "a.md"));
    assert.match(localProblems(dir, "s", { commit: "c1" })[0], /missing/);
    assert.match(localProblems(dir, "s", { commit: "c2" })[0], /pins c2/);
    assert.match(localProblems(dir, "s", undefined)[0], /not in content\/kb\/sources.json/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("kb pull: the vendored copy in the repository matches its manifest and its pin", () => {
  const sources = JSON.parse(fs.readFileSync("content/kb/sources.json", "utf8"));
  assert.match(sources.attest.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(localProblems(path.join("content", "kb", "attest"), "attest", sources.attest), []);
});
