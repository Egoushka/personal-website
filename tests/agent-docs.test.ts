import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteLinks, docMarkdown, fullPath, llmsFullTxt, llmsTxt, mdPath } from "../lib/agent-docs.mjs";
import { applyWaivers, docSetGaps } from "../lib/doc-set.mjs";

const origin = "https://example.test";
const source = { repo: "o/tool", path: "docs/guide", ref: "main", commit: "a".repeat(40), pulled: "2026-12-01" };
const project = { slug: "tool", name: "Tool" };

test("agent docs: a docs page's Markdown URL sits beside its HTML URL", () => {
  assert.equal(mdPath("/projects/tool/docs/"), "/projects/tool/docs/index.md");
  assert.equal(mdPath("/projects/tool/docs/quickstart/"), "/projects/tool/docs/quickstart.md");
  assert.equal(fullPath("tool"), "/projects/tool/docs/llms-full.txt");
});

test("agent docs: links become absolute, code is left alone", () => {
  const out = absoluteLinks(
    ["See [ref](reference.md#x) and `[no](reference.md)`.", "```md", "[no](reference.md)", "```", "[def]: other.md"].join("\n"),
    (h) => `ABS(${h})`,
  );
  assert.equal(
    out,
    ["See [ref](ABS(reference.md#x)) and `[no](reference.md)`.", "```md", "[no](reference.md)", "```", "[def]: ABS(other.md)"].join("\n"),
  );
});

test("agent docs: a page says where it is from and resolves its relative links like the site does", () => {
  const md = docMarkdown({
    origin,
    project,
    source,
    page: { page: "quickstart", href: "/projects/tool/docs/quickstart/", title: "Quickstart", description: "Run it." },
    body: "Next: [reference](reference.md) and [code](../../src/a.cs) and [here](#top).\n",
  });
  assert.match(md, /^# Quickstart\n\n> Run it\./);
  assert.match(md, /Source: https:\/\/github\.com\/o\/tool\/blob\/a{40}\/docs\/guide\/quickstart\.md \(commit aaaaaaa, pulled 2026-12-01\)/);
  assert.match(md, /\]\(https:\/\/example\.test\/projects\/tool\/docs\/reference\/\)/);
  assert.match(md, /\]\(https:\/\/github\.com\/o\/tool\/blob\/a{40}\/src\/a\.cs\)/);
  assert.match(md, /\]\(https:\/\/example\.test\/projects\/tool\/docs\/quickstart\/#top\)/);
});

const model = {
  origin,
  title: "Site",
  summary: "Summary.",
  products: [
    { slug: "tool", name: "Tool", summary: "A tool.", pages: [{ page: "index", href: "/projects/tool/docs/", title: "Overview", description: "What." }] },
    { slug: "bare", name: "Bare", summary: "No docs.", pages: [] },
  ],
  posts: [{ slug: "p", title: "Post", description: "About." }],
};

test("agent docs: llms.txt is an H1, a blockquote and links, and lists every docs page and post as Markdown", () => {
  const out = llmsTxt(model);
  assert.match(out, /^# Site\n\n> Summary\.\n/);
  assert.match(out, /- \[Overview\]\(https:\/\/example\.test\/projects\/tool\/docs\/index\.md\): What\./);
  assert.match(out, /- \[Post\]\(https:\/\/example\.test\/writing\/p\.md\): About\./);
  assert.match(out, /- \[Bare\]\(https:\/\/example\.test\/projects\/bare\/\): No docs\.$/m);
  assert.ok(!out.includes("## Bare docs"));
});

test("agent docs: the full file holds every page of the product it is for", () => {
  const read = (slug: string, page: string) => `# ${slug}/${page}`;
  assert.match(llmsFullTxt(model, read), /# tool\/index/);
  assert.match(llmsFullTxt(model, read, "tool"), /^# Tool: full documentation/);
});

test("doc set: each question a stranger asks needs its page, with sections", () => {
  const ok = [
    { page: "index", content: "x" },
    { page: "quickstart", content: "## Install\n" },
    { page: "reference", content: "## Flags\n" },
    { page: "troubleshooting", content: "## It hangs\n" },
  ];
  assert.deepEqual(docSetGaps(ok), []);
  assert.deepEqual(docSetGaps(ok.filter((p) => p.page !== "troubleshooting")).map((g) => g.id), ["troubleshooting"]);
  assert.deepEqual(docSetGaps(ok.map((p) => (p.page === "quickstart" ? { ...p, content: "text only" } : p))).map((g) => g.id), ["quickstart"]);
  assert.deepEqual(docSetGaps(ok.map((p) => (p.page === "reference" ? { ...p, page: "configuration" } : p))), []);
});

test("doc set: a waiver covers a real gap with a reason and an issue, and a closed gap's waiver is an error", () => {
  const gaps = [{ id: "troubleshooting", label: "t", problem: "p" }];
  const w = { why: "being written", issue: "o/tool#1" };
  assert.deepEqual(applyWaivers(gaps, { troubleshooting: w }), { open: [], stale: [], bad: [] });
  assert.deepEqual(applyWaivers(gaps, { quickstart: w }).stale, ["quickstart"]);
  assert.deepEqual(applyWaivers(gaps, { troubleshooting: { why: "", issue: "" } as never }).bad, ["troubleshooting"]);
});
