#!/usr/bin/env node
// The knowledge base's data comes from public repositories at a pinned commit
// (docs/specs/2026-12-08-knowledge-base.md, same pattern as docs:pull, ADR 0006).
//   npm run kb:pull -- attest [ref]   copy the files into content/kb/attest/ and write MANIFEST.json
//   npm run kb:verify                 fail when a copy, the manifest or a lastmod differs from its commit
//   npm run kb:manifest               print the leaves and the counts derived from the vendored copy
//   npm run kb:budget [-- --baseline-only]   the build budget (see lib/kb/budget.mjs)
// Pull and verify need network: `git ls-remote`, then a blobless clone, because
// `lastmod` comes from `git blame` and a tarball has no history. The build never runs them.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { buildLeaves, buildManifest, counts, localProblems, sha256, sourceFilesAt } from "../lib/kb/manifest.mjs";
import { enabledKinds, readRollout } from "../lib/kb/rollout.mjs";

const ROOT = process.cwd();
const KB = path.join(ROOT, "content", "kb");
const SOURCES = path.join(KB, "sources.json");
const SET_DIR = (set) => path.join(KB, set);
const [command, ...rest] = process.argv.slice(2);
const positional = rest.filter((a) => !a.startsWith("--"));

const readSources = () => (fs.existsSync(SOURCES) ? JSON.parse(fs.readFileSync(SOURCES, "utf8")) : {});
const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();
const stable = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** A history-bearing clone with file contents fetched on demand. KB_REPO_URL points a test at a local repository. */
function clone(repo, commit) {
  const url = process.env.KB_REPO_URL ?? `https://github.com/${repo}.git`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kb-"));
  git(dir, ["clone", "--quiet", "--filter=blob:none", "--no-checkout", url, "repo"]);
  const repoDir = path.join(dir, "repo");
  try {
    git(repoDir, ["cat-file", "-e", `${commit}^{commit}`]);
  } catch {
    git(repoDir, ["fetch", "--quiet", "origin", commit]);
  }
  return { repoDir, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

function resolveCommit(repo, ref) {
  if (/^[0-9a-f]{40}$/.test(ref)) return ref;
  const url = process.env.KB_REPO_URL ?? `https://github.com/${repo}.git`;
  const line = git(ROOT, ["ls-remote", url, ref]).split("\n")[0];
  const sha = line?.split("\t")[0];
  if (!sha) throw new Error(`${repo}: ref ${ref} not found`);
  return sha;
}

function write(set, files, manifest) {
  const dir = SET_DIR(set);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const f of files) {
    const target = path.join(dir, f.name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, f.bytes);
  }
  fs.writeFileSync(path.join(dir, "MANIFEST.json"), stable(manifest));
}

async function pull() {
  const [set, refArg] = positional;
  if (set !== "attest") throw new Error("usage: kb:pull -- attest [ref]");
  const sources = readSources();
  const repo = sources[set]?.repo ?? "Egoushka/attest";
  const ref = refArg ?? sources[set]?.ref ?? "main";
  const stored = /^[0-9a-f]{40}$/.test(ref) ? (sources[set]?.ref ?? "main") : ref; // a pinned sha is not a ref worth remembering
  const commit = resolveCommit(repo, ref);
  const { repoDir, done } = clone(repo, commit);
  try {
    const manifest = buildManifest(repoDir, commit, repo);
    write(set, sourceFilesAt(repoDir, commit), manifest);
    sources[set] = { repo, ref: stored, commit, pulled: new Date().toISOString().slice(0, 10) };
    fs.mkdirSync(KB, { recursive: true });
    fs.writeFileSync(SOURCES, stable(sources));
    console.log(`kb:pull ${set}: ${repo}@${commit.slice(0, 10)}, ${Object.keys(manifest.files).length} files, ${Object.keys(manifest.ids).length} ids`);
  } finally {
    done();
  }
}

async function verify() {
  const sources = readSources();
  const sets = Object.keys(sources);
  if (sets.length === 0) throw new Error("content/kb/sources.json is empty");
  const problems = [];
  for (const set of sets) {
    problems.push(...localProblems(SET_DIR(set), set, sources[set]));
    const { repo, commit } = sources[set];
    const { repoDir, done } = clone(repo, commit);
    try {
      const want = buildManifest(repoDir, commit, repo);
      const have = JSON.parse(fs.readFileSync(path.join(SET_DIR(set), "MANIFEST.json"), "utf8"));
      for (const f of sourceFilesAt(repoDir, commit)) {
        const file = path.join(SET_DIR(set), f.name);
        if (!fs.existsSync(file)) problems.push(`${set}/${f.name}: missing, upstream has it at ${commit.slice(0, 10)}`);
        else if (sha256(fs.readFileSync(file)) !== sha256(f.bytes)) problems.push(`${set}/${f.name}: differs from ${repo}@${commit.slice(0, 10)}`);
      }
      for (const name of Object.keys(have.files)) {
        if (!(name in want.files)) problems.push(`${set}/${name}: not in ${repo}@${commit.slice(0, 10)}`);
      }
      for (const [id, m] of Object.entries(want.ids)) {
        if (have.ids[id]?.lastmod !== m.lastmod || have.ids[id]?.sha !== m.sha) problems.push(`${set}: ${id} lastmod is ${have.ids[id]?.lastmod}, history says ${m.lastmod}`);
      }
      for (const id of Object.keys(have.ids)) if (!(id in want.ids)) problems.push(`${set}: ${id} is in MANIFEST.json but not upstream`);
    } finally {
      done();
    }
  }
  if (problems.length) {
    console.error(`kb:verify: ${problems.length} problem(s)\n${problems.slice(0, 40).map((p) => `  ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`kb:verify: ${sets.join(", ")} match their pinned commits`);
}

function manifestCommand() {
  const rollout = readRollout(ROOT);
  const set = "attest";
  const manifest = JSON.parse(fs.readFileSync(path.join(SET_DIR(set), "MANIFEST.json"), "utf8"));
  const text = fs.readFileSync(path.join(SET_DIR(set), "COVERAGE.md"), "utf8");
  const leaves = buildLeaves(text, manifest, enabledKinds(rollout, set));
  console.log(JSON.stringify({ set, commit: manifest.commit, ...counts(leaves) }, null, 2));
}

const commands = { pull, verify, manifest: manifestCommand };
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  if (command === "budget") {
    const { runBudget } = await import("../lib/kb/budget-run.mjs");
    process.exit(await runBudget(rest));
  }
  if (!commands[command]) {
    console.error("usage: kb.mjs pull|verify|manifest|budget");
    process.exit(2);
  }
  await commands[command]();
}
