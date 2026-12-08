#!/usr/bin/env node
// Writes content/changelog/releases.json from each public product's GitHub
// releases (`npm run changelog -- [slug]`). Committed, like content/docs/sources.json:
// the build reads the file and never calls GitHub.
//
//   npm run changelog              every public, unarchived project in lib/site.ts
//   npm run changelog -- <slug>    that one project; the others stay as they are
//   npm run changelog -- --verify  network: fails when the file lags GitHub's latest
//                                  release for any project, or lists a different set.
//                                  A note to run by hand, not a CI gate: a release
//                                  elsewhere should not turn this repo red.
//
// Needs `gh` signed in (the public API rate limit is too low for a full read).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { projects } from "../lib/site.ts";
import { productRecord, repoOf, toReleases } from "../lib/changelog.ts";

const FILE = path.join(process.cwd(), "content", "changelog", "releases.json");
const args = process.argv.slice(2);
const verify = args.includes("--verify");
const only = args.find((a) => !a.startsWith("--"));

const gh = (...a) => JSON.parse(execFileSync("gh", ["api", ...a], { encoding: "utf8", maxBuffer: 1 << 28 }));

/** Public projects with a GitHub repository that is not archived. */
function candidates() {
  return projects.flatMap((p) => {
    const repo = p.visibility === "public" ? repoOf(p.href) : null;
    if (!repo) return [];
    if (gh(`repos/${repo}`).archived) return [];
    return [{ slug: p.slug, repo }];
  });
}

const fetchReleases = (repo) => toReleases(gh("--paginate", "--slurp", `repos/${repo}/releases?per_page=100`).flat());

const current = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { products: [] };

if (verify) {
  const problems = [];
  const want = candidates();
  const have = new Map(current.products.map((p) => [p.slug, p]));
  for (const { slug, repo } of want) {
    const listed = have.get(slug);
    if (!listed) {
      problems.push(`${slug}: not in the file`);
      continue;
    }
    const latest = toReleases(gh(`repos/${repo}/releases?per_page=10`))[0];
    const ours = listed.releases[0];
    if (latest?.tag !== ours?.tag) problems.push(`${slug}: GitHub's latest is ${latest?.tag ?? "none"}, the file has ${ours?.tag ?? "none"}`);
  }
  for (const slug of have.keys()) if (!want.some((w) => w.slug === slug)) problems.push(`${slug}: in the file, no longer a public unarchived project`);
  for (const p of problems) console.log(p);
  console.log(problems.length ? `\n${problems.length} problem(s): run \`npm run changelog\`.` : `changelog: ${want.length} projects match GitHub.`);
  process.exit(problems.length ? 1 : 0);
}

const want = candidates().filter((c) => only === undefined || c.slug === only);
if (only && want.length === 0) {
  console.error(`No public, unarchived project with a GitHub repository is called "${only}".`);
  process.exit(1);
}
const order = projects.map((p) => p.slug);
const bySlug = new Map((only ? current.products : []).map((p) => [p.slug, p]));
for (const { slug, repo } of want) {
  const releases = fetchReleases(repo);
  bySlug.set(slug, productRecord(slug, repo, releases));
  console.log(`${slug}: ${releases.length} release(s)`);
}
const products = [...bySlug.values()].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
fs.mkdirSync(path.dirname(FILE), { recursive: true });
fs.writeFileSync(FILE, `${JSON.stringify({ products }, null, 2)}\n`);
console.log(`wrote ${path.relative(process.cwd(), FILE)}: ${products.length} projects`);
