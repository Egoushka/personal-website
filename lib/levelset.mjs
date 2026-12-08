// The home panel's reading of a Levelset run against the live site (ADR 0002). Shared by scripts/levelset.mjs (which
// writes public/levelset.json) and lib/levelset.ts (which reads it at build), so both judge a file the same way.

export const LEVELSET_REPO = "Egoushka/levelset";
export const LIVE_URL = "https://hrabovskyi.online/levelset.json";
const SCHEMA = "levelset/v1";
const FAILS = new Set(["error", "warning"]);

/**
 * The checks the panel names, by Levelset check id. `category` set: the row is N/A while Levelset reports that
 * category as null (it found nothing to check, e.g. no MCP server, no route answering 402).
 */
export const ROWS = [
  { name: "llms.txt", ids: ["DISC-001"], target: "/llms.txt",
    means: "An agent reads a plain-text map of the site instead of guessing from the HTML.",
    fails: "An agent gets no plain-text map and has to guess the site from its HTML." },
  { name: "Markdown on request", ids: ["DISC-020"], target: "/ with Accept: text/markdown",
    means: "An agent that asks for Markdown gets Markdown, not a page of markup to strip.",
    fails: "An agent that asks for Markdown gets the HTML page and has to strip the markup itself." },
  { name: "MCP discovery", ids: ["MCP-001"], prefix: "MCP-", category: "mcp", target: "/.well-known/mcp.json",
    na: "No MCP server here, so none is advertised. Browser agents get the WebMCP tools instead." },
  { name: "WebMCP tools", ids: ["WM-002"], target: "document.modelContext", tools: true,
    means: "A browser agent calls the site's tools instead of scraping it.",
    fails: "A browser agent finds no tools to call and scrapes the pages instead." },
  { name: "x402", ids: [], prefix: "X4-", category: "x402", target: "HTTP 402 on a paid route",
    na: "Nothing here answers HTTP 402, so there is no paid route to check." },
  { name: "robots.txt", ids: ["DISC-010"], target: "/robots.txt", means: "Crawlers get the site's rules.",
    fails: "Crawlers get no rules from the site." },
  { name: "sitemap", ids: ["DISC-021"], target: "/sitemap.xml", means: "Every page is listed for a crawler to find.",
    fails: "A crawler finds pages only by following links." },
];

const str = (v) => typeof v === "string";
const findingOk = (f) => !!f && [f.id, f.severity, f.target, f.message].every(str) && (f.fix === undefined || f.fix === null || str(f.fix));

/** A reading the panel may show: anything else (missing, malformed, another schema) shows no reading. */
export function validReading(d) {
  const r = d?.report;
  return !!d && str(d.at) && !Number.isNaN(Date.parse(d.at)) && (d.run === null || (str(d.run) && d.run.startsWith("https://"))) &&
    !!d.levelset && str(d.levelset.repo) && (d.levelset.sha === null || str(d.levelset.sha)) &&
    !!r && r.schema === SCHEMA && str(r.url) && Number.isInteger(r.score) && r.score >= 0 && r.score <= 100 && str(r.grade) &&
    !!r.categories && typeof r.categories === "object" && Array.isArray(r.findings) && r.findings.every(findingOk) &&
    Array.isArray(r.passed) && r.passed.every(str);
}

/** The Action's report cut to what the panel shows; the fix keeps only its text. */
export function trimReport(r) {
  return {
    schema: r.schema, url: r.url, score: r.score, grade: r.grade, categories: r.categories,
    findings: (r.findings ?? []).map((f) => ({ id: f.id, severity: f.severity, target: f.target, message: f.message, fix: f.fix?.text ?? null })),
    passed: r.passed ?? [],
    browser: r.browser ?? null,
  };
}

/** One row per ROWS entry: "ok", "fail" (an error or warning with its id) or "na" (Levelset did not run it). */
export function rowsFrom(report) {
  const counts = (f) => FAILS.has(f.severity);
  return ROWS.map((row) => {
    const mine = (id) => row.ids.includes(id) || (row.prefix && id.startsWith(row.prefix));
    const out = { name: row.name, target: row.target };
    if (row.category && report.categories?.[row.category] == null) return { ...out, state: "na", code: "n/a", note: row.na };
    const failed = report.findings.filter((f) => mine(f.id) && counts(f));
    if (failed.length) {
      const f = failed[0];
      return { ...out, state: "fail", code: `${f.id} ${f.severity}`, note: `${row.fails} Levelset: ${f.message.replace(/\.?$/, ".")}`, fix: f.fix ?? null };
    }
    if (!report.passed.some(mine)) return { ...out, state: "na", code: "not run", note: "Levelset did not run this check on this reading." };
    if (row.tools) {
      const names = report.findings.filter((f) => f.id === "WM-001" && f.target.startsWith("tool:")).map((f) => f.target.slice(5));
      return { ...out, state: "ok", code: `${names.length} tools`, note: `${names.join(", ")}. ${row.means}` };
    }
    return { ...out, state: "ok", code: row.ids[0], note: row.means ?? "" };
  });
}

/** Errors and warnings no row names: the score counts them, so the panel lists them too. */
export function otherFindings(report) {
  const named = (id) => ROWS.some((r) => r.ids.includes(id) || (r.prefix && id.startsWith(r.prefix)));
  const by = new Map();
  for (const f of report.findings) {
    if (!FAILS.has(f.severity) || named(f.id)) continue;
    const k = `${f.id} ${f.severity}`;
    by.set(k, { id: f.id, severity: f.severity, message: f.message, count: (by.get(k)?.count ?? 0) + 1 });
  }
  return [...by.values()];
}

/** "2026-12-08 05:21 UTC": the panel states the time of the run, in UTC, whatever the build machine's zone. */
export function utc(iso) {
  return `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
