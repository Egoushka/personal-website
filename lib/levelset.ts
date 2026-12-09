import fs from "node:fs";
import path from "node:path";
import { otherFindings, rowsFrom, validReading } from "./levelset.mjs";

export type LevelsetFinding = { id: string; severity: string; target: string; message: string; fix: string | null };
export type LevelsetReport = {
  schema: string;
  url: string;
  score: number;
  grade: string;
  categories: Record<string, number | null>;
  findings: LevelsetFinding[];
  passed: string[];
  browser: { mode: string; chrome?: string | null } | null;
};
/** public/levelset.json, written by scripts/levelset.mjs from the Deploy workflow's Levelset step. */
export type LevelsetReading = {
  at: string;
  levelset: { repo: string; sha: string | null };
  run: string | null;
  report: LevelsetReport;
};
export type CheckRow = { name: string; target: string; state: "ok" | "fail" | "na"; code: string; note: string; fix?: string | null };
export type OtherFinding = { id: string; severity: string; message: string; count: number };

/** Build time only. Absent or malformed means "no reading in this build", never an error and never a typed-in list. */
export function getLevelset(): { reading: LevelsetReading; rows: CheckRow[]; others: OtherFinding[] } | null {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "levelset.json"), "utf8"));
    if (!validReading(d)) return null;
    return { reading: d as LevelsetReading, rows: rowsFrom(d.report) as CheckRow[], others: otherFindings(d.report) };
  } catch {
    return null;
  }
}
