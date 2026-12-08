// Which sets and kinds are enabled (content/kb/rollout.json). KB_SETS overrides the
// set list for one build: "attest", or empty for none (the budget baseline).
import fs from "node:fs";
import path from "node:path";

export const ROLLOUT = path.join("content", "kb", "rollout.json");

export function readRollout(root = process.cwd(), env = process.env) {
  const file = path.join(root, ROLLOUT);
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  if (env.KB_SETS === undefined) return all;
  const wanted = new Set(env.KB_SETS.split(",").map((s) => s.trim()).filter(Boolean));
  return Object.fromEntries(Object.entries(all).filter(([set]) => wanted.has(set)));
}

/** Kinds enabled in a set; none when the set is not enabled. */
export const enabledKinds = (rollout, set) => rollout[set]?.kinds ?? [];

/** Every enabled (set, kind) pair: a batch each. */
export const enabledBatches = (rollout) => Object.entries(rollout).flatMap(([set, v]) => (v.kinds ?? []).map((kind) => `${set}/${kind}`));

/**
 * Problems in the rollout record (content/kb/rollout.log, KB-09). Batches are the enabled
 * (set, kind) pairs in rollout.json order. A batch after the first is allowed only when the
 * log holds `<date> <previous batch> extend`. Lines are `<date> <set>/<kind> extend|hold`;
 * `#` starts a comment.
 */
export function rolloutProblems(rollout, logText = "") {
  const entries = logText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split(/\s+/));
  const problems = [];
  for (const e of entries) {
    if (e.length !== 3 || !/^\d{4}-\d{2}-\d{2}$/.test(e[0]) || !["extend", "hold"].includes(e[2])) problems.push(`malformed rollout.log line: ${e.join(" ")}`);
  }
  const batches = enabledBatches(rollout);
  const verdicts = new Map(entries.filter((e) => e.length === 3).map((e) => [e[1], e[2]]));
  for (let i = 1; i < batches.length; i++) {
    const prev = batches[i - 1];
    if (verdicts.get(prev) !== "extend") problems.push(`${batches[i]} is enabled but rollout.log has no "${prev} extend" line`);
  }
  return problems;
}
