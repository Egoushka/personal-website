// MANIFEST.json for a vendored Attest copy and the leaf list built from it.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { blameLines, newest } from "./blame.mjs";
import { KIND_SLUGS, parseCoverage } from "./coverage.mjs";
import { judgeLeaves } from "./rules.mjs";

export const SOURCE_FILES = {
  "COVERAGE.md": "docs/COVERAGE.md",
  "Provenance.tsv": "Attest/Registry/Provenance.tsv",
  "KNOWN-ISSUES.md": "KNOWN-ISSUES.md",
  "README.md": "README.md",
};
export const CORPUS_DIR = "Attest.Tests/corpus";
/** Files in the corpus directory that are not test vectors. */
export const CORPUS_SKIP = new Set(["README.md", "_pending.txt"]);

export const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const git = (repo, args) => execFileSync("git", args, { cwd: repo, encoding: "buffer", maxBuffer: 1 << 28 });

/** Every vendored file as { name (under content/kb/attest/), source path, bytes } at the commit. */
export function sourceFilesAt(repo, commit) {
  const files = Object.entries(SOURCE_FILES).map(([name, path]) => ({ name, path, bytes: git(repo, ["show", `${commit}:${path}`]) }));
  const listing = git(repo, ["ls-tree", "--name-only", `${commit}:${CORPUS_DIR}`]).toString("utf8").split("\n").filter(Boolean);
  for (const entry of listing.sort()) {
    if (CORPUS_SKIP.has(entry) || !entry.endsWith(".tsv")) continue;
    files.push({ name: `corpus/${entry}`, path: `${CORPUS_DIR}/${entry}`, bytes: git(repo, ["show", `${commit}:${CORPUS_DIR}/${entry}`]) });
  }
  return files;
}

/** Provenance ids: `cc:kind,kind` is cc.kind each; a bare id stands for itself. */
export function provenanceIds(field) {
  const [head, kinds] = field.split(":");
  if (kinds === undefined) return [head];
  return kinds.split(",").map((k) => `${head}.${k}`);
}

/** Lines of KNOWN-ISSUES.md grouped by KI id: the `- **KI-xx-n**` line and everything indented under it. */
export function issueBlocks(lines) {
  const blocks = new Map();
  let current = null;
  for (const l of lines) {
    const m = /^- \*\*(KI-[A-Z0-9]+-\d+)\*\*/.exec(l.text);
    if (m) {
      current = [];
      blocks.set(m[1], current);
    } else if (!/^\s/.test(l.text) && l.text.trim() !== "") current = null;
    if (current && l.text.trim() !== "") current.push(l);
  }
  return blocks;
}

/** Per id: the newest commit over its COVERAGE row, its Provenance lines and its gaps' KNOWN-ISSUES entries. */
export function lastmods(repo, commit) {
  const rows = parseCoverage(git(repo, ["show", `${commit}:${SOURCE_FILES["COVERAGE.md"]}`]).toString("utf8")).rows;
  const coverage = blameLines(repo, commit, SOURCE_FILES["COVERAGE.md"]);
  const provenance = blameLines(repo, commit, SOURCE_FILES["Provenance.tsv"]);
  const issues = issueBlocks(blameLines(repo, commit, SOURCE_FILES["KNOWN-ISSUES.md"]));
  const touching = new Map(rows.map((r) => [r.id, []]));
  for (const l of coverage) {
    const id = /^\| ([^ |]+) \|/.exec(l.text)?.[1];
    if (id && touching.has(id)) touching.get(id).push(l);
  }
  for (const l of provenance) {
    if (l.text.startsWith("#") || !l.text.trim()) continue;
    const field = l.text.split("\t")[1];
    if (!field) continue;
    for (const id of provenanceIds(field)) touching.get(id)?.push(l);
  }
  const out = {};
  for (const row of rows) {
    const lines = [...touching.get(row.id)];
    for (const gap of row.gaps) lines.push(...(issues.get(gap) ?? []));
    out[row.id] = newest(lines);
    if (!out[row.id]) throw new Error(`${row.id}: no blamed line mentions it`); // lastmod is never build time
  }
  return out;
}

/** The manifest of a repository at a commit. */
export function buildManifest(repo, commit, repoName) {
  const files = Object.fromEntries(sourceFilesAt(repo, commit).map((f) => [f.name, sha256(f.bytes)]));
  const mods = lastmods(repo, commit);
  return {
    repo: repoName,
    commit,
    files,
    ids: Object.fromEntries(Object.entries(mods).map(([id, m]) => [id, { lastmod: m.lastmod, sha: m.sha }])),
  };
}

/**
 * The leaves: one per COVERAGE row, with the thin-page verdict, `enabled` by the rollout
 * (kinds of country leaves; international leaves are not part of a batch) and counts
 * derived here, never typed.
 */
export function buildLeaves(coverageText, manifest, enabledKinds) {
  const { rows } = parseCoverage(coverageText);
  const judged = new Map(judgeLeaves(rows).map((j) => [j.id, j]));
  return rows.map((row) => {
    const j = judged.get(row.id);
    const kind = KIND_SLUGS[row.kind] ?? row.kind.toLowerCase();
    const international = row.country === null;
    const mod = manifest.ids[row.id];
    if (!mod) throw new Error(`${row.id} is not in MANIFEST.json`);
    return {
      id: row.id,
      name: row.name,
      kind,
      country: row.country,
      international,
      verdict: row.verdict,
      sources: row.sources,
      gaps: row.gaps,
      nfp: row.nfp,
      rev: row.rev,
      lastmod: mod.lastmod,
      lastmodSha: mod.sha,
      evidence: j.evidence,
      groupSize: j.groupSize,
      indexable: j.indexable,
      reasons: j.reasons,
      enabled: !international && enabledKinds.includes(kind),
    };
  });
}

export const counts = (leaves) => ({
  leaves: leaves.length,
  indexable: leaves.filter((l) => l.indexable).length,
  enabledIndexable: leaves.filter((l) => l.indexable && l.enabled).length,
});

/** Offline half of kb:verify: the vendored directory against its MANIFEST.json and the pin. */
export function localProblems(dir, set, pin) {
  const manifestPath = path.join(dir, "MANIFEST.json");
  if (!pin) return [`${set}: not in content/kb/sources.json`];
  if (!fs.existsSync(manifestPath)) return [`${set}: no MANIFEST.json (run npm run kb:pull -- ${set})`];
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const problems = [];
  if (manifest.commit !== pin.commit) problems.push(`${set}: MANIFEST.json is at ${manifest.commit}, sources.json pins ${pin.commit}`);
  for (const [name, hash] of Object.entries(manifest.files)) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) problems.push(`${set}/${name}: listed in MANIFEST.json, missing`);
    else if (sha256(fs.readFileSync(file)) !== hash) problems.push(`${set}/${name}: differs from MANIFEST.json`);
  }
  return problems;
}
