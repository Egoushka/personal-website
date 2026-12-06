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
