// `npm run kb:budget`: build twice on this machine (KB_SETS= none, then the enabled sets),
// measure, and judge with lib/kb/budget.mjs. Timings go to .next/kb-timings.json, never to out/.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { judgeBudget } from "./budget.mjs";
import { readRollout } from "./rollout.mjs";

const OUT = "out";
const TIMINGS = path.join(".next", "kb-timings.json");

const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    : [];
const bytes = (files) => files.map((f) => fs.statSync(f).size);
const total = (xs) => xs.reduce((a, b) => a + b, 0);
const rel = (f) => path.relative(OUT, f).split(path.sep).join("/");

function timed(command, env) {
  const start = process.hrtime.bigint();
  execSync(command, { stdio: "inherit", env: { ...process.env, ...env } });
  return Number(process.hrtime.bigint() - start) / 1e9;
}

/** One build and its measurements. KB_NEXT_CMD lets a checkout with a symlinked node_modules pass a turbopack root. */
function build(label, env) {
  fs.rmSync(OUT, { recursive: true, force: true });
  const seconds = timed(process.env.KB_NEXT_CMD ?? "npx next build", env);
  timed("npm run agent", env);
  const indexSeconds = timed("npm run index", env);
  const html = walk(OUT).filter((f) => f.endsWith(".html"));
  const outsideProjects = html.filter((f) => !rel(f).startsWith("projects/"));
  const entryFile = path.join(OUT, "pagefind", "pagefind-entry.json");
  const entry = fs.existsSync(entryFile) ? JSON.parse(fs.readFileSync(entryFile, "utf8")) : {};
  const indexedPages = Object.values(entry.languages ?? {}).reduce((n, l) => n + (l.page_count ?? 0), 0);
  const measured = {
    label,
    seconds,
    indexSeconds,
    pages: html.length,
    htmlSizes: bytes(html),
    htmlOutsideProjectsSizes: bytes(outsideProjects),
    kbHtmlSizes: bytes(html.filter((f) => rel(f).startsWith("kb/"))),
    pagefindBytes: total(bytes(walk(path.join(OUT, "pagefind")))),
    indexedPages,
  };
  return measured;
}

const slim = ({ htmlSizes, htmlOutsideProjectsSizes, kbHtmlSizes, ...rest }) => ({ ...rest, htmlFiles: htmlSizes.length, kbPages: kbHtmlSizes.length });

/** @returns {number} exit code */
export function runBudget(args = []) {
  const baselineOnly = args.includes("--baseline-only");
  if (!fs.existsSync(path.join("app", "kb"))) {
    console.error("kb:budget: app/kb does not exist: no KB pages to measure");
    return 1;
  }
  const sets = Object.keys(readRollout());
  if (!baselineOnly && sets.length === 0) {
    console.error("kb:budget: no set is enabled in content/kb/rollout.json: nothing to compare");
    return 1;
  }
  const baseline = build("baseline", { KB_SETS: "" });
  console.log(`kb:budget baseline: ${baseline.pages} html, ${baseline.seconds.toFixed(1)} s next build, ${baseline.pagefindBytes} pagefind bytes over ${baseline.indexedPages} pages`);
  fs.mkdirSync(path.dirname(TIMINGS), { recursive: true });
  if (baselineOnly) {
    fs.writeFileSync(TIMINGS, `${JSON.stringify({ baseline: slim(baseline) }, null, 2)}\n`);
    return 0;
  }
  const withKb = build("with-kb", { KB_SETS: sets.join(",") });
  const verdict = judgeBudget(baseline, withKb, withKb.kbHtmlSizes);
  fs.writeFileSync(TIMINGS, `${JSON.stringify({ baseline: slim(baseline), withKb: slim(withKb), verdict }, null, 2)}\n`);
  for (const p of verdict.problems) console.error(`kb:budget: ${p}`);
  for (const i of verdict.items) console.log(`kb:budget ${i.ok ? "pass" : "FAIL"} ${i.id}: ${i.actual.toFixed(2)} <= ${i.limit.toFixed(2)} (${i.detail})`);
  return verdict.ok ? 0 : 1;
}
