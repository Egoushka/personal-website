#!/usr/bin/env node
// Weekly numbers for hrabovskyi.online: analytics from Waymark (overview, events, business),
// GitHub traffic and NuGet downloads for what the site links to.
// Analytics come from Waymark's read-only MCP endpoint; bot dropping and owner exclusion happen
// at ingest (see docs/explanation/human-visitor.md for the old Umami history).
//   node scripts/weekly-report.mjs [--days 30] [--weeks 4] [--json] [--nuget-state FILE] [--no-github]
// Env: WAYMARK_MCP_URL (default https://waymark.lab.hrabovskyi.online/api/mcp),
//      WAYMARK_MCP_TOKEN (read token; required unless --no-waymark).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OWNER = "Egoushka";
const NUGET_OWNER = "red_tar";
const WAYMARK_DAYS = [7, 30, 90];

/** Map --weeks to the nearest window Waymark's overview accepts. */
export function daysFor(weeks) {
  const wanted = weeks * 7;
  return WAYMARK_DAYS.reduce((best, d) => (Math.abs(d - wanted) < Math.abs(best - wanted) ? d : best), 30);
}

/** MCP returns tools/call content as a text block; the tools themselves return JSON text. */
export function parseMcpText(response) {
  if (response.error) throw new Error(`Waymark MCP error: ${JSON.stringify(response.error)}`);
  const text = response.result?.content?.[0]?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return { text };
  }
}

async function mcpCall(url, token, name, args) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  });
  if (!res.ok) throw new Error(`Waymark MCP HTTP ${res.status}`);
  return parseMcpText(await res.json());
}

async function waymark(days) {
  const url = process.env.WAYMARK_MCP_URL || "https://waymark.lab.hrabovskyi.online/api/mcp";
  const token = process.env.WAYMARK_MCP_TOKEN;
  if (!token) throw new Error("WAYMARK_MCP_TOKEN is required (or pass --no-waymark)");
  const [overview, events, business] = await Promise.all([
    mcpCall(url, token, "overview", { days }),
    mcpCall(url, token, "list_events", { days }),
    mcpCall(url, token, "business_overview", { days }),
  ]);
  return { overview, events, business };
}

function run(cmd, args) {
  // derive: a ceiling well above any `gh api` reply; past maxBuffer spawnSync kills the child
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(" ")} failed: ${(r.stderr || r.stdout).slice(0, 300)}`);
  return r.stdout;
}

/** GitHub repos and NuGet packages the site links to, read from its own source so the list cannot drift. */
export function linkedTargets() {
  const hits = { repos: new Set(), packages: new Set() };
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else if (/\.(tsx?|mdx?|mjs|json)$/.test(f.name)) {
        const s = fs.readFileSync(p, "utf8");
        for (const m of s.matchAll(new RegExp(`github\\.com/${OWNER}/([A-Za-z0-9_.-]+)`, "g"))) hits.repos.add(m[1].replace(/\.git$/, ""));
        for (const m of s.matchAll(/nuget\.org\/packages\/([A-Za-z0-9_.-]+)/g)) hits.packages.add(m[1]);
      }
    }
  };
  for (const d of ["app", "components", "content", "lib"]) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));
  return { repos: [...hits.repos].sort(), packages: [...hits.packages].sort() };
}

const gh = (p) => JSON.parse(run("gh", ["api", p]));

function github(repos) {
  const rows = [];
  for (const repo of repos) {
    try {
      const info = gh(`repos/${OWNER}/${repo}`);
      if (info.private) continue;
      const row = { repo, stars: info.stargazers_count, views: null, uniques: null, clones: null, cloneUniques: null };
      try {
        const v = gh(`repos/${OWNER}/${repo}/traffic/views`);
        const c = gh(`repos/${OWNER}/${repo}/traffic/clones`);
        Object.assign(row, { views: v.count, uniques: v.uniques, clones: c.count, cloneUniques: c.uniques });
      } catch { /* traffic needs push access; stars still print */ }
      rows.push(row);
    } catch (e) { rows.push({ repo, error: String(e.message).slice(0, 80) }); }
  }
  return rows;
}

async function nuget(linked, stateFile) {
  const j = await (await fetch(`https://azuresearch-usnc.nuget.org/query?q=owner:${NUGET_OWNER}&take=100`)).json();
  const now = Object.fromEntries(j.data.map((d) => [d.id, d.totalDownloads]));
  let prev = {};
  if (stateFile && fs.existsSync(stateFile)) prev = JSON.parse(fs.readFileSync(stateFile, "utf8")).totals ?? {};
  if (stateFile) fs.writeFileSync(stateFile, JSON.stringify({ at: new Date().toISOString(), totals: now }, null, 1));
  return Object.entries(now)
    .map(([id, total]) => ({ id, total, delta: id in prev ? total - prev[id] : null, linked: linked.includes(id) }))
    .sort((a, b) => b.total - a.total);
}

export function analyticsLines(data) {
  const L = [];
  const { overview, events, business } = data;
  L.push(`## Site report, last ${overview.days} days (UTC)`, "");
  L.push("Waymark drops bots and the owner's browsers at ingest; counts are people, visits and pageviews after that.", "");
  L.push("| People | Visits | Pageviews | Actions | Bounce rate |", "|---|---|---|---|---|");
  L.push(`| ${overview.totals.people} | ${overview.totals.visits} | ${overview.totals.pageviews} | ${overview.totals.events} | ${overview.totals.bounceRate}% |`);
  L.push("", "### Top pages", "");
  for (const p of overview.topPages) L.push(`- ${p.path} — ${p.views} views, ${p.people} people`);
  L.push("", "### Sources", "");
  for (const s of overview.topSources) L.push(`- ${s.source} — ${s.visits} visits`);
  L.push("", "### Actions", "");
  for (const e of events.summary) L.push(`- ${e.name || "pageview"} — ${e.count} (${e.people} people)`);
  L.push("", "### Business", "");
  for (const p of business.products) L.push(`- ${p.name}: ${p.steps.map((s) => `${s.label} ${s.people}`).join(", ")}`);
  L.push(`- Newsletter: ${business.newsletter.map((s) => `${s.label} ${s.people}`).join(", ")}`);
  L.push(`- Identified leads: ${business.totals.identified}, confirmed: ${business.totals.confirmed}, price answers: ${business.totals.priceAnswers}`);
  return L;
}

function md(data, days) {
  const L = data.waymark ? analyticsLines(data.waymark) : [`## Site report, last ${days} days`, "", "Waymark analytics skipped."];
  if (data.github) {
    L.push("", "### GitHub (last 14 days, public repos the site links to)", "", "| Repo | Stars | Views (uniques) | Clones (uniques) |", "|---|---|---|---|");
    for (const r of data.github) L.push(r.error ? `| ${r.repo} | ${r.error} | | |` : `| ${r.repo} | ${r.stars} | ${r.views ?? "n/a"} (${r.uniques ?? "n/a"}) | ${r.clones ?? "n/a"} (${r.cloneUniques ?? "n/a"}) |`);
  }
  L.push("", "### NuGet (red_tar, total downloads; change since the last run of this script)", "", "| Package | Total | Change | On site |", "|---|---|---|---|");
  for (const p of data.nuget) L.push(`| ${p.id} | ${p.total} | ${p.delta ?? "n/a"} | ${p.linked ? "yes" : ""} |`);
  return L.join("\n");
}

async function main() {
  const a = process.argv.slice(2);
  const val = (f, d) => (a.includes(f) ? a[a.indexOf(f) + 1] : d);
  const days = a.includes("--days") ? Number(val("--days", "30")) : daysFor(Number(val("--weeks", "4")));
  if (!WAYMARK_DAYS.includes(days)) throw new Error("--days must be 7, 30 or 90");
  const linked = linkedTargets();
  const data = {
    waymark: a.includes("--no-waymark") ? null : await waymark(days),
    github: a.includes("--no-github") ? null : github(linked.repos),
    nuget: await nuget(linked.packages, val("--nuget-state", "") || undefined),
  };
  console.log(a.includes("--json") ? JSON.stringify(data, null, 1) : md(data, days));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main().catch((e) => { console.error(e.message); process.exit(1); });
