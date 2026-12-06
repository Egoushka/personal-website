// Writes public/stats.json before `next build`: the homepage stats panel. Source is the counts-only aggregate that the
// workspace's github-stats Action publishes from `ws stats` (branch stats-public of this repo). Never fails the build:
// source down -> the last deployed file -> no file, and the panel says nothing. STATS_OFFLINE=1 skips the network.
import fs from "node:fs";
import path from "node:path";
import { STATS_URL, validStats } from "../lib/stats.mjs";

const OUT = path.join(process.cwd(), "public", "stats.json");
const LIVE = "https://hrabovskyi.online/stats.json";

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "hrabovskyi.online-build" }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

let doc = null;
let how = "none";
if (process.env.STATS_OFFLINE !== "1") {
  for (const [name, url] of [["stats-public", STATS_URL], ["previous deploy", LIVE]]) {
    try {
      const d = await get(url);
      if (validStats(d)) { doc = d; how = name; break; }
    } catch (e) {
      console.warn(`stats: ${name} unavailable (${e.message})`);
    }
  }
}
if (doc) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
} else if (!fs.existsSync(OUT)) {
  // no data and no earlier file: leave none; lib/stats.ts reads that as "no panel"
}
console.log(`stats: ${doc ? `${doc.repos} repos from ${how}` : "no data"}`);
