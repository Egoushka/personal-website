// The KB-xx assertions of docs/specs/2026-12-08-knowledge-base.md, run by check-build.mjs.
// They recount from the vendored COVERAGE.md with their own small parser: sharing lib/kb's
// parser would let one bug make the generator and its check agree on a wrong number. Only
// KB-01 imports lib/kb, and only to compare it against this parser.
//
// Page-level checks read out/kb. While app/kb does not exist they print "pending"; once it
// exists they are enforced. KB_STRICT=1 (or --kb) enforces them now, which is the red run.
import fs from "node:fs";
import path from "node:path";
import { CLASSES, readPrivateTerms, scanText } from "../lib/kb/private-patterns.mjs";
import { rolloutProblems, readRollout, enabledKinds } from "../lib/kb/rollout.mjs";
import { parseCoverage } from "../lib/kb/coverage.mjs";
import { judgeLeaves } from "../lib/kb/rules.mjs";

const SITEMAP_MAX_URLS = 50000; // derive: Google's published sitemap limit, the spec checks it in KB-03
const SITEMAP_MAX_BYTES = 50 * 1024 * 1024; // derive: Google's published sitemap limit (50 MB uncompressed)
const SITE_SET = "attest";
const COVERAGE_FILE = path.join("content", "kb", SITE_SET, "COVERAGE.md");
const MANIFEST_FILE = path.join("content", "kb", SITE_SET, "MANIFEST.json");
const HUB = `/kb/${SITE_SET}/`;

// ── Own reading of COVERAGE.md ───────────────────────────────────────────────

/** Raw table cells of every row under the `| Id |` header, plus the header's own counts. */
export function ownRows(text) {
  const lines = text.split("\n");
  const head = lines.findIndex((l) => l.startsWith("| Id |"));
  const rows = [];
  for (let i = head + 2; head >= 0 && i < lines.length && lines[i].startsWith("|"); i++) {
    const c = lines[i].split("|").slice(1, -1).map((s) => s.trim());
    rows.push({ id: c[0], verdict: c[4], sources: c[5], rev: Number(c[7]), nfp: c[8], gaps: c[9], international: !c[0].includes(".") });
  }
  const types = /^- Types: (\d+)/m.exec(text);
  const verdicts = /^- Coverage: (.+)$/m.exec(text);
  return {
    rows,
    stated: {
      types: types ? Number(types[1]) : null,
      verdicts: verdicts ? Object.fromEntries([...verdicts[1].matchAll(/(\w+) (\d+)/g)].map((m) => [m[1], Number(m[2])])) : {},
    },
  };
}

/** The thin-page rule from the spec, written again from its words: the ids that may be indexed. */
export function ownIndexable(rows) {
  const key = (r) => [r.verdict, r.sources.split(";").map((s) => s.trim()).filter(Boolean).sort().join("|"), r.gaps.split(/[,\s]+/).filter(Boolean).sort().join("|"), r.nfp, r.rev].join("#");
  const shared = new Map();
  for (const r of rows) shared.set(key(r), (shared.get(key(r)) ?? 0) + 1);
  const evidence = (r) => r.sources.trim() !== "" || r.gaps.trim() !== "" || r.nfp.includes("y") || r.rev > 1; // derive: spec rule 2, a revision above 1
  return new Set(rows.filter((r) => ["Full", "FormatOnly"].includes(r.verdict) && evidence(r) && shared.get(key(r)) === 1).map((r) => r.id));
}

/** Where a leaf lives: /kb/attest/<cc>/<kind>/ or /kb/attest/international/<id>/. */
export const leafUrl = (id) => (id.includes(".") ? `${HUB}${id.split(".")[0]}/${id.split(".")[1]}/` : `${HUB}international/${id}/`);

/** The (indexable, enabled) leaf ids the rollout turns on: kinds of country leaves, never international ones. */
export function expectedLeafIds(rows, indexable, kinds) {
  return rows.filter((r) => !r.international && indexable.has(r.id) && kinds.includes(r.id.split(".")[1])).map((r) => r.id);
}

// ── KB-01 helpers ────────────────────────────────────────────────────────────

/** Source text with comments, strings and template text removed, so only code literals remain. */
export function stripCommentsAndStrings(src) {
  let out = "";
  for (let i = 0; i < src.length; ) {
    const c = src[i];
    const two = src.slice(i, i + 2);
    if (two === "//") i = src.indexOf("\n", i) < 0 ? src.length : src.indexOf("\n", i);
    else if (two === "/*") i = src.indexOf("*/", i + 2) < 0 ? src.length : src.indexOf("*/", i + 2) + 2;
    else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === "\\" ? 2 : 1;
      out += '""';
      i = j + 1;
    } else out += src[i++];
  }
  return out;
}

/** Two-digit-or-longer numeric literals in code that equal one of the derived counts. */
export function hardCodedCounts(src, derived) {
  const hits = [];
  for (const m of stripCommentsAndStrings(src).matchAll(/(?<![\w.])\d{2,}(?![\w.])/g)) if (derived.has(Number(m[0]))) hits.push(m[0]);
  return hits;
}

const listKbSources = (root) =>
  ["lib/kb", "app/kb", "scripts"].flatMap((d) => {
    const dir = path.join(root, d);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { recursive: true })
      .map(String)
      .filter((f) => /\.(m?[jt]sx?)$/.test(f) && (d !== "scripts" || /^kb[^/]*\.mjs$/.test(f)))
      .map((f) => path.join(dir, f));
  });

// ── Sitemap ──────────────────────────────────────────────────────────────────

export function sitemapEntries(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: /<loc>([^<]*)<\/loc>/.exec(m[1])?.[1]?.trim() ?? "",
    lastmod: /<lastmod>([^<]*)<\/lastmod>/.exec(m[1])?.[1]?.trim(),
    priority: /<priority>/.test(m[1]),
    changefreq: /<changefreq>/.test(m[1]),
  }));
}

/** KB-03, the part that holds before any page exists. */
export function sitemapProblems(xml, bytes, origin, manifestIds) {
  const entries = sitemapEntries(xml);
  const out = [];
  if (entries.length > SITEMAP_MAX_URLS) out.push(`${entries.length} URLs, over the ${SITEMAP_MAX_URLS} one file may list: write a sitemap index`);
  if (bytes > SITEMAP_MAX_BYTES) out.push(`${bytes} bytes, over the ${SITEMAP_MAX_BYTES} one file may hold: write a sitemap index`);
  for (const e of entries) {
    const p = e.loc.startsWith(origin) ? e.loc.slice(origin.length) : e.loc;
    if (!p.startsWith("/kb/")) continue;
    if (e.priority || e.changefreq) out.push(`${p} carries priority or changefreq`);
    const id = [...Object.keys(manifestIds)].find((i) => leafUrl(i) === p);
    if (id && (!e.lastmod || new Date(e.lastmod).getTime() !== new Date(manifestIds[id].lastmod).getTime())) {
      out.push(`${p} lastmod is ${e.lastmod ?? "missing"}, the manifest says ${manifestIds[id].lastmod}`);
    }
  }
  return out;
}

// ── KB-08 ────────────────────────────────────────────────────────────────────

/** Post slugs, /writing/ and the topic pages must exist as built pages and as sitemap entries. */
export function writingProblems({ slugs, pageUrls, listed, topicUrls, topicsIndexRequired }) {
  const need = [`/writing/`, ...slugs.map((s) => `/writing/${s}/`), ...topicUrls, ...(topicsIndexRequired ? ["/topics/"] : [])];
  return need.flatMap((u) => [pageUrls.has(u) ? null : `${u} is not built`, listed.has(u) ? null : `${u} is not in sitemap.xml`]).filter(Boolean);
}

// ── Page-level checks ────────────────────────────────────────────────────────

const decodeText = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/<!-- -->/g, "");
const tagAttr = (html, re, attr) => {
  const tag = re.exec(html)?.[0];
  return tag ? decodeText(new RegExp(`${attr}="([^"]*)"`).exec(tag)?.[1] ?? "") : undefined;
};
const titleOf = (html) => decodeText(/<title\b[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "");
const descOf = (html) => tagAttr(html, /<meta\b[^>]*name="description"[^>]*>/i, "content");
const canonOf = (html) => tagAttr(html, /<link\b[^>]*rel="canonical"[^>]*>/i, "href");
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const graphOf = (blocks) => blocks.flatMap((b) => (Array.isArray(b["@graph"]) ? b["@graph"] : [b]));
const hrefsOf = (html, origin) =>
  [...html.matchAll(/<a\b[^>]*\shref="([^"#?]*)/gi)].map((m) => decodeText(m[1])).map((h) => (h.startsWith(origin) ? h.slice(origin.length) : h)).filter((h) => h.startsWith("/"));

/**
 * KB-01..05 and KB-07 over built pages.
 * @param kb `{ rows, indexable, expected: string[] (leaf ids), manifest }`
 * @param pages built pages `{ url, html, indexable }` (all of out/, not only KB)
 * @returns `[{ req, url, problem }]`
 */
export function pageProblems({ kb, pages, sitemap, origin }) {
  const out = [];
  const add = (req, url, problem) => out.push({ req, url, problem });
  const kbPages = pages.filter((p) => p.url.startsWith("/kb/"));
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const expectedUrls = new Set(kb.expected.map(leafUrl));
  const isLeaf = (u) => /^\/kb\/attest\/(?:international\/[^/]+|[a-z]{2}\/[a-z]+)\/$/.test(u);

  // KB-01: the leaves out/ makes indexable are exactly the ones the rule yields for the enabled kinds.
  const built = new Set(kbPages.filter((p) => isLeaf(p.url) && p.indexable).map((p) => p.url));
  for (const u of expectedUrls) if (!built.has(u)) add("KB-01", u, "expected an indexable page, none built");
  for (const u of built) if (!expectedUrls.has(u)) add("KB-01", u, "indexable page the rule does not allow");

  // Nothing built: every page-level check has nothing to look at, which is a failure, not a pass.
  if (kbPages.length === 0 && expectedUrls.size > 0) for (const req of ["KB-02", "KB-03", "KB-04", "KB-05", "KB-07"]) add(req, HUB, `no KB page in out/kb, ${expectedUrls.size} expected`);

  // KB-02: unique title and description, canonical equals the URL, manifest commit shown.
  const seen = { title: new Map(), desc: new Map() };
  for (const p of kbPages) {
    const t = titleOf(p.html);
    const d = descOf(p.html);
    if (!t) add("KB-02", p.url, "no title");
    else if (seen.title.has(t)) add("KB-02", p.url, `title repeats ${seen.title.get(t)}`);
    else seen.title.set(t, p.url);
    if (!d) add("KB-02", p.url, "no meta description");
    else if (seen.desc.has(d)) add("KB-02", p.url, `description repeats ${seen.desc.get(d)}`);
    else seen.desc.set(d, p.url);
    if (canonOf(p.html) !== `${origin}${p.url}`) add("KB-02", p.url, `canonical is ${canonOf(p.html)}, expected ${origin}${p.url}`);
    if (!p.html.includes(kb.manifest.commit)) add("KB-02", p.url, "does not show the manifest's source commit");
  }

  // KB-03: noindex pages stay out of the sitemap, indexable ones are in with the manifest's lastmod.
  const listed = new Map(sitemapEntries(sitemap).map((e) => [e.loc.startsWith(origin) ? e.loc.slice(origin.length) : e.loc, e]));
  for (const p of kbPages) {
    if (!p.indexable && listed.has(p.url)) add("KB-03", p.url, "noindex page is in sitemap.xml");
    if (p.indexable && !listed.has(p.url)) add("KB-03", p.url, "indexable page is not in sitemap.xml");
  }

  // KB-04: each evidence field the data holds is on the leaf page.
  for (const id of kb.expected) {
    const row = kb.rows.find((r) => r.id === id);
    const page = byUrl.get(leafUrl(id));
    if (!page) continue;
    const body = decodeText(page.html);
    for (const host of [...row.sources.matchAll(/@([^\s;]+) [A-Z]/g)].map((m) => m[1])) if (!body.includes(host)) add("KB-04", page.url, `source ${host} is not on the page`);
    for (const gap of row.gaps.split(/[,\s]+/).filter(Boolean)) if (!body.includes(gap)) add("KB-04", page.url, `gap ${gap} is not on the page`);
  }

  // KB-05: JSON-LD parses; BreadcrumbList and the Person @id on every KB page; TechArticle dateModified on leaves.
  for (const p of kbPages) {
    let graph;
    try {
      graph = graphOf(jsonLd(p.html));
    } catch (e) {
      add("KB-05", p.url, `JSON-LD does not parse: ${e.message}`);
      continue;
    }
    const types = (n) => [].concat(n["@type"] ?? []);
    if (!graph.some((n) => types(n).includes("BreadcrumbList"))) add("KB-05", p.url, "no BreadcrumbList");
    if (!JSON.stringify(graph).includes(`${origin}/#person`)) add("KB-05", p.url, "no Person @id");
    if (isLeaf(p.url) && p.indexable) {
      const art = graph.find((n) => types(n).includes("TechArticle"));
      const id = kb.expected.find((i) => leafUrl(i) === p.url);
      const mod = id ? kb.manifest.ids[id]?.lastmod : undefined;
      if (!art) add("KB-05", p.url, "leaf has no TechArticle");
      else if (!mod || new Date(art.dateModified).getTime() !== new Date(mod).getTime()) add("KB-05", p.url, `dateModified is ${art.dateModified}, lastmod is ${mod}`);
    }
  }

  // KB-07: leaf linked from its hub, links up to it, at most three clicks from /, and no indexable page orphaned.
  const links = new Map(pages.map((p) => [p.url, new Set(hrefsOf(p.html, origin))]));
  const depth = new Map([["/", 0]]);
  for (const queue = ["/"]; queue.length; ) {
    const u = queue.shift();
    for (const v of links.get(u) ?? []) if (byUrl.has(v) && !depth.has(v)) (depth.set(v, depth.get(u) + 1), queue.push(v));
  }
  const incoming = new Set([...links].flatMap(([from, set]) => [...set].filter((to) => to !== from)));
  const MAX_CLICKS = 3; // derive: spec, "a leaf is at most three clicks from /"
  for (const p of kbPages.filter((x) => x.indexable)) {
    if (!incoming.has(p.url)) add("KB-07", p.url, "no page links to it (orphan)");
    if (isLeaf(p.url)) {
      const hub = p.url.includes("/international/") ? HUB : p.url.replace(/[^/]+\/$/, "");
      if (!links.get(hub)?.has(p.url)) add("KB-07", p.url, `its hub ${hub} does not link to it`);
      if (!links.get(p.url)?.has(hub)) add("KB-07", p.url, `it does not link up to ${hub}`);
      if ((depth.get(p.url) ?? Infinity) > MAX_CLICKS) add("KB-07", p.url, `${depth.get(p.url) ?? "unreachable"} clicks from /, over ${MAX_CLICKS}`);
    }
  }
  return out;
}

// ── Runner ───────────────────────────────────────────────────────────────────

/**
 * @param ctx `{ root, out, origin, pages, fail(req, file, problem) }`; pages are `{ file, html, url, indexable }`
 * @returns names of the page-level checks that were pending (printed by the caller)
 */
export function runKbChecks({ root, out, origin, pages, fail, env = process.env, argv = process.argv }) {
  const strict = env.KB_STRICT === "1" || argv.includes("--kb");
  const appKb = fs.existsSync(path.join(root, "app", "kb"));
  const enforce = appKb || strict;
  const coverageText = fs.readFileSync(path.join(root, COVERAGE_FILE), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, MANIFEST_FILE), "utf8"));
  const { rows, stated } = ownRows(coverageText);
  const rollout = readRollout(root, env);
  const kinds = enabledKinds(rollout, SITE_SET);
  const indexable = ownIndexable(rows);
  const expected = expectedLeafIds(rows, indexable, kinds);
  const f = (req, file, problem) => fail(req, file, problem);
  const coverageFile = path.join(root, COVERAGE_FILE);

  // KB-01 (now): own recount against the header, and the generator against the own parser.
  const verdictCounts = {};
  for (const r of rows) verdictCounts[r.verdict] = (verdictCounts[r.verdict] ?? 0) + 1;
  if (stated.types !== rows.length) f("KB-01", coverageFile, `header states ${stated.types} types, the table has ${rows.length}`);
  for (const [v, n] of Object.entries(stated.verdicts)) if ((verdictCounts[v] ?? 0) !== n) f("KB-01", coverageFile, `header states ${v} ${n}, the table has ${verdictCounts[v] ?? 0}`);
  const generated = new Set(judgeLeaves(parseCoverage(coverageText).rows).filter((j) => j.indexable).map((j) => j.id));
  for (const id of new Set([...generated, ...indexable])) {
    if (generated.has(id) !== indexable.has(id)) f("KB-01", coverageFile, `${id}: lib/kb says ${generated.has(id) ? "indexable" : "not indexable"}, the check's own parser says the opposite`);
  }
  const derived = new Set([rows.length, indexable.size, expected.length, rows.length - indexable.size, ...Object.values(verdictCounts), rows.filter((r) => r.international).length, rows.filter((r) => !r.international).length]);
  for (const file of listKbSources(root)) {
    for (const hit of hardCodedCounts(fs.readFileSync(file, "utf8"), derived)) f("KB-01", file, `hard-coded ${hit}, a number derived from COVERAGE.md`);
  }

  // KB-03 (now): sitemap limits, no priority/changefreq on KB entries, lastmod equals the manifest.
  const sitemapFile = path.join(out, "sitemap.xml");
  const sitemap = fs.existsSync(sitemapFile) ? fs.readFileSync(sitemapFile, "utf8") : "";
  for (const p of sitemapProblems(sitemap, Buffer.byteLength(sitemap), origin, manifest.ids)) f("KB-03", sitemapFile, p);

  // KB-05 (now): no FAQPage anywhere in out/.
  for (const p of pages) if (/FAQPage/.test(p.html)) f("KB-05", p.file, "FAQPage markup (the spec rules it out)");

  // KB-06: no private pattern in content/kb or out/kb; layer two when `.private-terms` exists.
  const terms = readPrivateTerms(path.join(root, ".private-terms"));
  const scanDirs = [path.join(root, "content", "kb"), path.join(out, "kb")].filter((d) => fs.existsSync(d));
  for (const dir of scanDirs) {
    for (const rel of fs.readdirSync(dir, { recursive: true }).map(String)) {
      const file = path.join(dir, rel);
      if (!/\.(md|tsv|json|html|txt|xml|log)$/.test(rel) || !fs.statSync(file).isFile()) continue;
      for (const h of scanText(fs.readFileSync(file, "utf8"), terms)) f("KB-06", file, `line ${h.line}: ${h.class} "${h.match}"`);
    }
  }
  if (Object.keys(CLASSES).length === 0) f("KB-06", root, "the guard has no pattern class");

  // KB-08: posts, /writing/ and the topic pages exist and are listed.
  const postsDir = path.join(root, "content", "posts");
  const slugs = fs.existsSync(postsDir) ? fs.readdirSync(postsDir).filter((n) => n.endsWith(".md")).map((n) => n.slice(0, -3)) : [];
  const listed = new Set(sitemapEntries(sitemap).map((e) => (e.loc.startsWith(origin) ? e.loc.slice(origin.length) : e.loc)));
  const topicUrls = [...listed].filter((u) => /^\/topics\/[^/]+\/$/.test(u));
  const topicsIndexRequired = fs.existsSync(path.join(root, "app", "topics", "page.tsx")) || strict;
  for (const p of writingProblems({ slugs, pageUrls: new Set(pages.map((x) => x.url)), listed, topicUrls, topicsIndexRequired })) f("KB-08", sitemapFile, p);

  // KB-09: the rollout record.
  const logFile = path.join(root, "content", "kb", "rollout.log");
  const log = fs.existsSync(logFile) ? fs.readFileSync(logFile, "utf8") : "";
  for (const p of rolloutProblems(readRollout(root, {}), log)) f("KB-09", logFile, p);

  // Page-level: pending until app/kb exists.
  if (!enforce) return ["KB-01 (pages)", "KB-02", "KB-03 (pages)", "KB-04", "KB-05 (pages)", "KB-07"];
  const kb = { rows, indexable, expected, manifest };
  for (const p of pageProblems({ kb, pages, sitemap, origin })) f(p.req, path.join(out, p.url), p.problem);
  return [];
}
