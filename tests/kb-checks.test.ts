import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ownRows, ownIndexable, leafUrl, hardCodedCounts, sitemapProblems, writingProblems, pageProblems, runKbChecks } from "../scripts/kb-checks.mjs";
import { parseCoverage } from "../lib/kb/coverage.mjs";
import { judgeLeaves } from "../lib/kb/rules.mjs";

const ORIGIN = "https://example.test";
const table = (rows: string[]) =>
  [
    "- Types: " + rows.length,
    "- Coverage: Full " + rows.length,
    "",
    "| Id | Name | Kind | Country | Coverage | Sources | Verified | Rev | N/F/P | Gaps |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...rows,
  ].join("\n");
const row = (id: string, src: string, gaps = "") => `| ${id} | N | Vat | ${id.slice(0, 2).toUpperCase()} | Full | ${src} | null | 1 | --- | ${gaps} |`;

test("kb checks: the own parser and the generator agree on the pinned COVERAGE.md", () => {
  const text = fs.readFileSync("content/kb/attest/COVERAGE.md", "utf8");
  const own = ownIndexable(ownRows(text).rows);
  const gen = new Set(judgeLeaves(parseCoverage(text).rows).filter((j: any) => j.indexable).map((j: any) => j.id));
  assert.deepEqual([...own].sort(), [...gen].sort());
  assert.ok(own.size > 0);
});

test("kb checks: own thin-page rule drops a shared fingerprint and a leaf with no evidence", () => {
  const rows = ownRows(table([row("aa.vat", "A@a.test A"), row("bb.vat", "A@a.test A"), row("cc.vat", "C@c.test A"), row("dd.vat", "")])).rows;
  assert.deepEqual([...ownIndexable(rows)], ["cc.vat"]);
});

test("kb checks: a hard-coded derived count fails, in code only", () => {
  const derived = new Set([347, 515]);
  assert.deepEqual(hardCodedCounts("const n = 347;", derived), ["347"]);
  assert.deepEqual(hardCodedCounts('// 347 leaves\nconst s = "515"; /* 347 */ const x = 1347;', derived), []);
  assert.deepEqual(hardCodedCounts("const u = `https://x/${515}`;", derived), []);
});

test("kb checks: sitemap limits, priority and lastmod against the manifest", () => {
  const ids = { "aa.vat": { lastmod: "2026-11-11T03:23:14Z" } };
  const entry = (loc: string, extra = "", lastmod = "2026-11-11T03:23:14Z") => `<url><loc>${ORIGIN}${loc}</loc><lastmod>${lastmod}</lastmod>${extra}</url>`;
  const xml = (...e: string[]) => `<urlset>${e.join("")}</urlset>`;
  assert.deepEqual(sitemapProblems(xml(entry("/kb/attest/aa/vat/")), 100, ORIGIN, ids), []);
  assert.equal(sitemapProblems(xml(entry("/kb/attest/aa/vat/", "<priority>0.5</priority>")), 100, ORIGIN, ids).length, 1);
  assert.equal(sitemapProblems(xml(entry("/kb/attest/aa/vat/", "<changefreq>daily</changefreq>")), 100, ORIGIN, ids).length, 1);
  assert.equal(sitemapProblems(xml(entry("/kb/attest/aa/vat/", "", "2026-12-01")), 100, ORIGIN, ids).length, 1);
  assert.deepEqual(sitemapProblems(xml(entry("/projects/", "<priority>1</priority>")), 100, ORIGIN, ids), []);
  assert.equal(sitemapProblems(xml(), 60 * 1024 * 1024, ORIGIN, ids).length, 1);
  assert.equal(sitemapProblems(xml(...Array.from({ length: 50001 }, (_, i) => entry(`/p${i}/`))), 100, ORIGIN, ids).length, 1);
});

test("kb checks: posts, /writing/ and topics must be built and listed", () => {
  const ok = { slugs: ["a"], pageUrls: new Set(["/writing/", "/writing/a/", "/topics/t/"]), listed: new Set(["/writing/", "/writing/a/", "/topics/t/"]), topicUrls: ["/topics/t/"], topicsIndexRequired: false };
  assert.deepEqual(writingProblems(ok), []);
  assert.equal(writingProblems({ ...ok, listed: new Set(["/writing/"]) }).length, 2);
  assert.equal(writingProblems({ ...ok, pageUrls: new Set(["/writing/"]) }).length, 2);
  assert.equal(writingProblems({ ...ok, topicsIndexRequired: true }).length, 2);
});

// A synthetic site: one enabled indexable leaf, its country hub, the set hub and /.
const manifest = { commit: "c0ffee", ids: { "aa.vat": { lastmod: "2026-11-11T03:23:14Z" } } };
const kb = () => {
  const rows = ownRows(table([row("aa.vat", "Auth@auth.test A", "KI-AA-1"), row("bb.vat", "Twin@twin.test A"), row("cc.vat", "Twin@twin.test A")])).rows;
  const indexable = ownIndexable(rows);
  return { rows, indexable, expected: ["aa.vat"], manifest };
};
const ld = (graph: unknown[]) => `<script type="application/ld+json">${JSON.stringify({ "@graph": graph })}</script>`;
const crumbs = { "@type": "BreadcrumbList" };
const person = { "@type": "Person", "@id": `${ORIGIN}/#person` };
const page = (url: string, over: { body?: string; graph?: unknown[]; title?: string; desc?: string; canon?: string; indexable?: boolean } = {}) => ({
  url,
  indexable: over.indexable ?? true,
  html: `<title>${over.title ?? url}</title><meta name="description" content="${over.desc ?? "d " + url}"><link rel="canonical" href="${over.canon ?? ORIGIN + url}">${ld(over.graph ?? [crumbs, person])}<p>c0ffee</p>${over.body ?? ""}`,
});
const leafGraph = [crumbs, person, { "@type": "TechArticle", dateModified: "2026-11-11T03:23:14Z" }];
const goodSite = () => [
  { url: "/", indexable: true, html: `<a href="/kb/attest/">kb</a>` },
  page("/kb/attest/", { body: `<a href="/kb/attest/aa/">aa</a>` }),
  page("/kb/attest/aa/", { body: `<a href="/kb/attest/aa/vat/">leaf</a>` }),
  page("/kb/attest/aa/vat/", { graph: leafGraph, body: `<a href="/kb/attest/aa/">up</a> auth.test KI-AA-1` }),
];
const sitemapOf = (urls: string[]) => `<urlset>${urls.map((u) => `<url><loc>${ORIGIN}${u}</loc><lastmod>2026-11-11T03:23:14Z</lastmod></url>`).join("")}</urlset>`;
const goodMap = sitemapOf(["/kb/attest/", "/kb/attest/aa/", "/kb/attest/aa/vat/"]);
const run = (pages: any[], sitemap = goodMap) => pageProblems({ kb: kb(), pages, sitemap, origin: ORIGIN });

test("kb checks: a good synthetic site passes every page-level check", () => {
  assert.deepEqual(run(goodSite()), []);
});

test("kb checks: each page-level check fails on its own kind of bad page", () => {
  const withLeaf = (over: any) => goodSite().map((p) => (p.url === "/kb/attest/aa/vat/" ? page(p.url, { graph: leafGraph, body: `<a href="/kb/attest/aa/">up</a> auth.test KI-AA-1`, ...over }) : p));
  const reqs = (pages: any[], map?: string) => new Set(run(pages, map).map((p) => p.req));
  assert.ok(reqs(goodSite().filter((p) => p.url !== "/kb/attest/aa/vat/")).has("KB-01"));
  assert.ok(reqs([...goodSite(), page("/kb/attest/zz/vat/")]).has("KB-01"));
  assert.ok(reqs(withLeaf({ canon: "https://elsewhere.test/" })).has("KB-02"));
  assert.ok(reqs(withLeaf({ title: "/kb/attest/" })).has("KB-02"));
  assert.ok(reqs(goodSite(), sitemapOf(["/kb/attest/"])).has("KB-03"));
  assert.ok(reqs(withLeaf({ body: `<a href="/kb/attest/aa/">up</a> KI-AA-1` })).has("KB-04"));
  assert.ok(reqs(withLeaf({ body: `<a href="/kb/attest/aa/">up</a> auth.test` })).has("KB-04"));
  assert.ok(reqs(withLeaf({ graph: [crumbs, person] })).has("KB-05"));
  assert.ok(reqs(withLeaf({ graph: [crumbs, person, { "@type": "TechArticle", dateModified: "2020-01-01" }] })).has("KB-05"));
  assert.ok(reqs(withLeaf({ graph: [crumbs, { "@type": "TechArticle", dateModified: "2026-11-11T03:23:14Z" }] })).has("KB-05"));
  assert.ok(reqs(withLeaf({ body: `auth.test KI-AA-1` })).has("KB-07"), "no link up");
  assert.ok(reqs(goodSite().map((p) => (p.url === "/kb/attest/aa/" ? page(p.url) : p))).has("KB-07"), "hub does not link the leaf");
  assert.ok(reqs(goodSite().map((p) => (p.url === "/" ? { ...p, html: "" } : p))).has("KB-07"), "unreachable from /");
});

test("kb checks: the real tree is green by default and red under KB_STRICT while app/kb is absent", () => {
  const root = process.cwd();
  if (fs.existsSync("app/kb")) return;
  const failures: string[] = [];
  const base = { root, out: "/nonexistent-out", origin: ORIGIN, pages: [], fail: (r: string, f: string, p: string) => failures.push(`${r} ${p}`) };
  const pending = runKbChecks({ ...base, env: { KB_STRICT: "" } as unknown as NodeJS.ProcessEnv, argv: [] });
  assert.equal(pending.length, 6);
  assert.deepEqual(failures.filter((f) => /^KB-0[1-9]/.test(f) && !/^KB-08/.test(f)), []);
  failures.length = 0;
  runKbChecks({ ...base, env: { KB_STRICT: "1" } as unknown as NodeJS.ProcessEnv, argv: [] });
  for (const req of ["KB-01", "KB-02", "KB-03", "KB-04", "KB-05", "KB-07"]) assert.ok(failures.some((f) => f.startsWith(req)), `${req} not red`);
});
