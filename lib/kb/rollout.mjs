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
