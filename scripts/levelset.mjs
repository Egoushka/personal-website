// Writes public/levelset.json before `next build`: the home panel's Levelset reading of the live site.
// In Deploy, LEVELSET_REPORT names the report the Levelset step just wrote; elsewhere (CI, prelive, a local build)
// there is none, so the reading is the one the live site already serves. Never fails the build: no report -> the file
// already here -> the previous deploy's file -> no file, and the panel says there is no reading. LEVELSET_OFFLINE=1
// skips the network.
import fs from "node:fs";
import path from "node:path";
import { LEVELSET_REPO, LIVE_URL, trimReport, validReading } from "../lib/levelset.mjs";

const OUT = path.join(process.cwd(), "public", "levelset.json");
const { LEVELSET_REPORT: report, LEVELSET_RUN_URL: run, LEVELSET_SHA: sha, LEVELSET_OFFLINE: offline } = process.env;

const read = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch {
    return null;
  }
};
async function live() {
  try {
    const res = await fetch(LIVE_URL, { headers: { "user-agent": "hrabovskyi.online-build" }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`${res.status} ${LIVE_URL}`);
    return await res.json();
  } catch (e) {
    console.warn(`levelset: previous deploy unavailable (${e.message})`);
    return null;
  }
}

let doc = null;
let how = "none";
if (report) {
  const r = read(report);
  const d = r && { at: new Date().toISOString(), levelset: { repo: LEVELSET_REPO, sha: sha || null }, run: run || null, report: trimReport(r) };
  if (validReading(d)) [doc, how] = [d, "this run"];
  else console.warn(`levelset: ${report} is missing or not a levelset/v1 report`);
}
if (!doc && validReading(read(OUT))) how = "kept";
else if (!doc && offline !== "1") {
  const d = await live();
  if (validReading(d)) [doc, how] = [d, "previous deploy"];
}
if (doc) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
}
const shown = doc ?? (how === "kept" ? read(OUT) : null);
console.log(`levelset: ${shown ? `${shown.report.score}/100 at ${shown.at} (${how})` : "no reading"}`);
