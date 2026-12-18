// Writes public/live.json before `next build`: the remote half of the shipped
// feed (lib/live.mjs). GitHub unreachable or rate-limited -> the last deployed
// file from the live site -> an empty feed the page words honestly.
// LIVE_OFFLINE=1 skips the network (local builds, tests).
import fs from "node:fs";
import path from "node:path";
import { collectLive, validLive } from "../lib/live.mjs";

const OUT = path.join(process.cwd(), "public", "live.json");
const LIVE = "https://hrabovskyi.online/live.json";

async function fetchJson(url) {
  const headers = { "user-agent": "hrabovskyi.online-build", accept: "application/json" };
  // The Actions token only raises the rate limit; what is kept is decided by
  // the public-repository list, not by what the token could see.
  if (url.startsWith("https://api.github.com") && process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

let previous = null;
try {
  const old = await fetchJson(LIVE);
  if (validLive(old)) previous = old;
} catch {
  // no earlier file: an offline build is still valid
}

async function main() {
  if (process.env.LIVE_OFFLINE === "1" || process.env.NOW_OFFLINE === "1") {
    return { doc: previous, how: previous ? "previous deploy" : "offline" };
  }
  try {
    const { doc, errors } = await collectLive({ fetchJson, previous, releases: true, wanted: ["levelset", "handrail", "chargehand", "x402-mcp-dotnet", "attest", "oura-platform"] });
    for (const e of errors) console.warn(`live: ${e}`);
    return { doc, how: "github" };
  } catch (e) {
    console.warn(`live: GitHub unavailable (${e.message}); trying the last deployed file`);
  }
  if (previous) return { doc: previous, how: "previous deploy" };
  return { doc: null, how: "empty" };
}

const { doc, how } = await main();
if (doc) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
} else if (!fs.existsSync(OUT)) {
  // No source and no earlier file: leave none, lib/live.ts reads that as an empty feed.
}
console.log(`live: ${doc?.feed?.rows?.length ?? 0} commits, ${doc?.releases?.rows?.length ?? 0} releases from ${how}`);
