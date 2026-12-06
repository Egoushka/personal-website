import fs from "node:fs";
import path from "node:path";
import { validStats } from "./stats.mjs";

export type PublicStats = {
  generated: string;
  repos: number;
  stars: number;
  release_downloads: number;
  package_downloads: number;
  top_repos: { name: string; stars: number }[];
  packages: { id: string; downloads: number; repo: string | null }[];
  /** Accumulated from the daily snapshots, so past GitHub's 14-day window. Absent in a file older than the per-repo page. */
  views?: number;
  visitors?: number;
  clones?: number;
  since?: string | null;
  all_repos?: RepoStats[];
  forks?: { name: string }[];
};

export type RepoStats = {
  name: string;
  stars: number;
  forks: number;
  release_downloads: number;
  packages: { id: string; registry: string; downloads: number }[];
  views: number;
  visitors: number;
  /** null with clones_no_data when the clones read failed: zero would be a claim. */
  clones: number | null;
  cloners: number | null;
  clones_no_data?: string;
  since: string | null;
  no_data?: string;
};

/** Build time only: public/stats.json is written by scripts/stats.mjs. Absent or malformed means no panel, never an error. */
export function getStats(): PublicStats | null {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "stats.json"), "utf8"));
    return validStats(d) ? (d as PublicStats) : null;
  } catch {
    return null;
  }
}
