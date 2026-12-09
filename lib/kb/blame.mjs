// Per-line commit dates from git history, for the `lastmod` of each page.
import { execFileSync } from "node:child_process";

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 });

/** Blame `file` at `commit` in the repository at `repo`: [{ text, sha, time }] (time = committer time, epoch seconds). */
export function blameLines(repo, commit, file) {
  const out = git(repo, ["blame", "--line-porcelain", commit, "--", file]);
  const lines = [];
  let sha = "";
  let time = 0;
  for (const raw of out.split("\n")) {
    const head = /^([0-9a-f]{40}) \d+ \d+/.exec(raw);
    if (head) sha = head[1];
    else if (raw.startsWith("committer-time ")) time = Number(raw.slice("committer-time ".length));
    else if (raw.startsWith("\t")) lines.push({ text: raw.slice(1), sha, time });
  }
  return lines;
}

export const isoTime = (epoch) => new Date(epoch * 1000).toISOString().replace(".000Z", "Z");

/** The newest of several blamed lines. */
export function newest(lines) {
  let best = null;
  for (const l of lines) if (!best || l.time > best.time) best = l;
  return best && { sha: best.sha, lastmod: isoTime(best.time) };
}
