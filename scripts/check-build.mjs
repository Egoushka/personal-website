#!/usr/bin/env node
// Assertions over the built site in ./out (`npm run check`, after `npm run build`).
// `next build` proves every route renders; it cannot see what the pages say, what
// the chunks carry or what the feeds link to, which is where the bugs this guards
// against lived. No dependencies: regexes over files that one build wrote.
//
// Every failure prints as `R-xx <path>: <problem>`, named after the requirement it
// protects in the 2026-09 audit brief: `git show 30ead5c:docs/audit-2026-09/BRIEF.md`.
import fs from "node:fs";
import path from "node:path";
import { runKbChecks } from "./kb-checks.mjs";
import { runThingChecks } from "./thing-checks.mjs";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const PRODUCTION_URL = "https://hrabovskyi.online";
// Read the way lib/site.ts reads it, so a prelive build is checked against its own origin.
const ORIGIN = process.env.SITE_URL ?? PRODUCTION_URL;

const failures = [];
const fail = (req, file, problem) =>
  failures.push(`${req} ${path.relative(ROOT, file) || file}: ${problem}`);

if (!fs.existsSync(path.join(OUT, "index.html"))) {
  console.error("ERROR out/index.html is missing — run `npm run build` first.");
  process.exit(1);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

const read = (f) => fs.readFileSync(f, "utf8");
const at = (...p) => path.join(OUT, ...p);

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] === "#"
      ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1))
      : (ENTITIES[e.toLowerCase()] ?? m),
  );

/** Attributes of one tag, values entity-decoded. */
const attrs = (tag) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)].slice(1).map((m) => [m[1].toLowerCase(), decode(m[2] ?? "")]),
  );

const meta = (html, key) =>
  [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map((m) => attrs(m[0]))
    .find((a) => a.name === key || a.property === key)?.content;

/**
 * React serialises `{n} days ago` as `4<!-- --> <!-- -->days<!-- --> ago`, so a text
 * assertion over raw HTML misses most of what it is looking for. Strip them first.
 */
const text = (html) => html.replace(/<!-- -->/g, "");

/** out/writing/foo/index.html → /writing/foo/ ; out/404.html → /404.html */
const urlPath = (file) => {
  const rel = path.relative(OUT, file).split(path.sep).join("/");
  return rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -10)}` : `/${rel}`;
};

const files = walk(OUT);
const pages = files
  .filter((f) => f.endsWith(".html"))
  .map((file) => {
    const html = read(file);
    const robots = meta(html, "robots") ?? "";
    return { file, html, url: urlPath(file), indexable: !/noindex/i.test(robots) };
  });

// ── Page structure (R-07) and metadata (R-11) ────────────────────────────────
for (const { file, html, url, indexable } of pages) {
  const mains = html.match(/<main\b[^>]*>/gi) ?? [];
  if (mains.length !== 1 || attrs(mains[0]).id !== "main") {
    fail("R-07", file, `expected exactly one <main id="main">, found ${mains.length ? mains.join(" ") : "none"}`);
  }
  const h1s = (html.match(/<h1\b/gi) ?? []).length;
  if (h1s !== 1) fail("R-07", file, `expected exactly one <h1>, found ${h1s}`);

  const start = html.search(/<main\b/i);
  const inside = start < 0 ? "" : html.slice(start, html.indexOf("</main>", start));
  if (/<header\b[^>]*class="[^"]*\bsite-header\b/i.test(inside)) {
    fail("R-07", file, "the site header is inside <main>");
  }
  if (/<footer\b/i.test(inside)) fail("R-07", file, "a <footer> is inside <main>");

  const titles = (html.slice(0, html.indexOf("</head>")).match(/<title\b/gi) ?? []).length;
  if (titles !== 1) fail("R-38", file, `expected exactly one <title> in <head>, found ${titles}`);

  if (!indexable) continue;
  const self = `${ORIGIN}${url}`;
  const canonical = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => attrs(m[0]))
    .find((a) => a.rel === "canonical")?.href;
  if (canonical !== self) fail("R-11", file, `canonical is ${canonical ?? "missing"}, expected ${self}`);
  if (!meta(html, "og:image")) fail("R-11", file, "no og:image");
  if (!meta(html, "twitter:image")) fail("R-11", file, "no twitter:image");
}

// 404 variants: their own title, not the site default (R-38).
for (const rel of ["404.html", "404/index.html", "_not-found/index.html"]) {
  const page = pages.find((p) => p.file === at(rel));
  const title = page && decode(page.html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1] ?? "");
  if (page && !/not found/i.test(title)) fail("R-38", page.file, `title is "${title}", expected the not-found title`);
}

// ── Sitemap = the set of indexable pages (R-39) ──────────────────────────────
const sitemapFile = at("sitemap.xml");
if (!fs.existsSync(sitemapFile)) {
  fail("R-39", sitemapFile, "missing");
} else {
  const listed = new Set();
  for (const [, loc] of read(sitemapFile).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = decode(loc).trim();
    if (!url.startsWith(`${ORIGIN}/`)) fail("R-39", sitemapFile, `${url} is not on ${ORIGIN}`);
    else listed.add(url.slice(ORIGIN.length));
  }
  const indexable = new Set(pages.filter((p) => p.indexable && p.file.endsWith("index.html")).map((p) => p.url));
  for (const url of listed) {
    if (!indexable.has(url)) fail("R-39", sitemapFile, `lists ${url}, which is not an indexable page in out/`);
  }
  for (const url of indexable) {
    if (!listed.has(url)) fail("R-39", sitemapFile, `omits ${url}, which is an indexable page`);
  }
}

// ── Feeds: parse, absolute item links, absolute links inside bodies (R-40) ───
const ABSOLUTE = /^https?:\/\//;
// A root-relative href/src inside a feed body: raw, CDATA-wrapped or entity-escaped.
const RELATIVE_IN_BODY = /\b(?:href|src)\s*=\s*(?:"|'|&quot;|&#34;|&#x22;)\/(?!\/)/i;

const feedJson = at("feed.json");
if (!fs.existsSync(feedJson)) fail("R-40", feedJson, "missing");
else {
  try {
    const feed = JSON.parse(read(feedJson));
    if (!Array.isArray(feed.items) || feed.items.length === 0) fail("R-40", feedJson, "no items");
    for (const item of feed.items ?? []) {
      if (!ABSOLUTE.test(item.url ?? "")) fail("R-40", feedJson, `item link "${item.url}" is not absolute`);
      if (RELATIVE_IN_BODY.test(item.content_html ?? "")) {
        fail("R-40", feedJson, `item ${item.url} has a root-relative link in its body`);
      }
    }
  } catch (e) {
    fail("R-40", feedJson, `does not parse: ${e.message}`);
  }
}

// The flying-website easter egg: its module is shipped, and the loader that fetches it is in the home page.
{
  if (!fs.existsSync(at("flying.js"))) fail("R-42", "flying.js", "missing");
  else if (!read(at("index.html")).includes("/flying.js")) fail("R-42", "index.html", "no loader for /flying.js");
}

// WebMCP: the tool data is built from the posts, and the registrar is shipped.
{
  const f = at("webmcp.json");
  const bodies = at("webmcp-posts.json");
  if (!fs.existsSync(f) || !fs.existsSync(bodies) || !fs.existsSync(at("webmcp.js"))) {
    fail("R-41", "webmcp", "webmcp.json, webmcp-posts.json or webmcp.js missing");
  } else {
    try {
      const m = JSON.parse(read(f));
      const b = JSON.parse(read(bodies));
      const feedCount = JSON.parse(read(feedJson)).items?.length;
      if (m.posts.length !== feedCount) fail("R-41", f, `${m.posts.length} posts, the feed has ${feedCount}`);
      for (const p of m.posts) if (!b[p.slug]) fail("R-41", bodies, `no body for ${p.slug}`);
    } catch (e) {
      fail("R-41", f, `does not parse: ${e.message}`);
    }
  }
}

for (const [name, itemTag, linkRe] of [
  ["feed.xml", "item", /<link>([^<]*)<\/link>/g],
  ["atom.xml", "entry", /<link\b[^>]*\bhref="([^"]*)"/g],
]) {
  const file = at(name);
  if (!fs.existsSync(file)) {
    fail("R-40", file, "missing");
    continue;
  }
  const items = [...read(file).matchAll(new RegExp(`<${itemTag}>([\\s\\S]*?)</${itemTag}>`, "g"))];
  if (items.length === 0) fail("R-40", file, `no <${itemTag}> elements`);
  for (const [, body] of items) {
    const links = [...body.matchAll(linkRe)].map((m) => decode(m[1]).trim());
    if (links.length === 0) fail("R-40", file, `an <${itemTag}> has no link`);
    for (const link of links) {
      if (!ABSOLUTE.test(link)) fail("R-40", file, `item link "${link}" is not absolute`);
    }
    if (RELATIVE_IN_BODY.test(body)) fail("R-40", file, `item ${links[0]} has a root-relative link in its body`);
  }
}

// ── What the client chunks carry (R-01, R-24) ────────────────────────────────
/**
 * Needles for "this module reached the browser": the longest run of plain ASCII in
 * each long string literal of lib/site.ts and in each icon path of lib/icons.ts. A
 * minifier re-quotes strings and may escape non-ASCII, but leaves such a run as is.
 */
function needles(source, min) {
  return [...source.matchAll(/"((?:[^"\\\n]|\\.){40,})"/g)]
    .map((m) => m[1].split(/[^\x20-\x7e]|["'`\\<>&]/).sort((a, b) => b.length - a.length)[0])
    .filter((s) => s.length >= min);
}
const siteTs = read(path.join(ROOT, "lib", "site.ts"));
const leaks = [
  ...needles(siteTs, 32).map((s) => ["lib/site.ts", s]),
  ...needles(read(path.join(ROOT, "lib", "icons.ts")), 32).map((s) => ["lib/icons.ts", s.slice(0, 48)]),
];

const chunks = files.filter((f) => f.endsWith(".js") && f.startsWith(at("_next", "static")));
for (const chunk of chunks) {
  const js = read(chunk);
  if (/Function\(\s*["'`]return import/.test(js)) {
    fail("R-01", chunk, "contains Function('return import — the eval loader the CSP blocks");
  }
  const found = leaks.filter(([, s]) => js.includes(s));
  for (const from of new Set(found.map(([f]) => f))) {
    const mine = found.filter(([f]) => f === from);
    fail("R-24", chunk, `carries ${mine.length} string(s) from ${from}, e.g. "${mine[0][1].slice(0, 40)}"`);
  }
}

// /projects/ hands its client filter only what it renders (B7), so no project's
// full description travels in that page's payload.
{
  const block = siteTs.slice(siteTs.indexOf("export const projects"), siteTs.indexOf("export type Skill"));
  const descriptions = [...block.matchAll(/\bdescription:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].slice(0, 40));
  const file = at("projects", "index.html");
  const html = fs.existsSync(file) ? read(file) : "";
  const shipped = descriptions.filter((d) => html.includes(d));
  if (shipped.length) fail("B7", file, `carries ${shipped.length} project description(s), e.g. "${shipped[0]}"`);
}

// ── Text in the HTML (R-03, R-04, R-17, R-38) ────────────────────────────────
// Cyrillic a reader sees must sit in an element with `lang` (lib/lang.ts). Scripts,
// <title>, code blocks and attributes are not page text, so they go first.
const CYRILLIC = /[\u0400-\u04FF]+/;
const unmarkedText = (html) =>
  decode(
    text(html)
      .replace(/<(script|style|title|pre)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<span lang="(?:uk|ru|be|mk|und)">[^<]*<\/span>/g, "")
      .replace(/<[^>]*>/g, ""),
  );
const RELATIVE_AGE = /\bdays? ago\b|\blatest (?:today|yesterday)\b/i;
for (const { file, html } of pages) {
  const age = text(html).match(RELATIVE_AGE);
  if (age) fail("R-03", file, `prints a build-time relative age ("${age[0]}")`);
  const leaked = (html.match(/node="\[object Object\]"/g) ?? []).length;
  if (leaked) fail("R-17", file, `node="[object Object]" on ${leaked} element(s)`);
  const cyrillic = unmarkedText(html).match(CYRILLIC);
  if (cyrillic) fail("R-38", file, `"${cyrillic[0]}" is Cyrillic with no lang: declare it (post frontmatter \`cyrillic\`, Project.cyrillic)`);
}

if (/not reporting/i.test(text(read(at("index.html"))))) {
  fail("R-04", at("index.html"), 'the static HTML says the box is "not reporting"');
}

// ── The home page gives a visitor something to use (R-43) ───────────────────
// Blocks that only report on the owner live elsewhere or nowhere: the coding time and the box
// are gone, and the download counts sit on /stats/ with what each one does and does not show.
{
  const homeHtml = read(at("index.html"));
  const home = text(homeHtml);
  // The removed panels were <h2> heads; the same words in a thing's living
  // paragraph ("The box has been rebuilt…") are content, not a panel.
  const homeHeads = [...homeHtml.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)]
    .map((m) => m[1].replace(/<[^>]*>/g, ""))
    .join(" ");
  for (const gone of ["Coding time", "What people pull", "The box", "Shipping, from GitHub"]) {
    if (homeHeads.includes(gone)) fail("R-43", at("index.html"), `the home page still has the "${gone}" panel`);
  }
  if (home.includes("lines of code")) fail("R-43", at("index.html"), 'the home page still has "lines of code"');
  if (!text(read(at("stats", "index.html"))).includes("What people pull")) {
    fail("R-43", at("stats", "index.html"), 'the "What people pull" panel is missing from /stats/');
  }
  // The wordmark is the name once, in words: no initials monogram beside it, on the home span or the link.
  for (const page of ["index.html", path.join("about", "index.html")]) {
    const html = read(at(page));
    const header = html.match(/<header\b[^>]*site-header[\s\S]*?<\/header>/)?.[0] ?? "";
    const names = header.split("Yehor Hrabovskyi").length - 1;
    if (names !== 1) fail("R-43", at(page), `the header names the owner ${names} times, expected once`);
    if (/>\s*YH\s*</.test(header)) fail("R-43", at(page), "the header still shows the YH monogram beside the name");
  }
  const html = read(at("about", "index.html"));
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
  if (!/href="\/stats\/"/.test(footer)) fail("R-43", at("about", "index.html"), "the footer does not link /stats/");
}

// ── Removed routes (R-02, R-08, R-19, R-20) ──────────────────────────────────
// R-20 is the three /lab/ prototypes deleted in 6dd83e9; /lab/ itself is the live lab page (#77).
for (const [req, dir] of [
  ["R-02", "admin"],
  ["R-08", "links"],
  ["R-19", "search"],
  ["R-20", "lab/monitor"],
  ["R-20", "lab/shell"],
  ["R-20", "lab/strata"],
]) {
  if (fs.existsSync(at(dir))) fail(req, at(dir), "still built");
}

// ── robots.txt (R-15) ────────────────────────────────────────────────────────
if (ORIGIN === PRODUCTION_URL) {
  const robots = at("robots.txt");
  if (!fs.existsSync(robots)) fail("R-15", robots, "missing");
  else if (/^\s*Disallow:\s*\/\s*$/im.test(read(robots))) fail("R-15", robots, "production build disallows everything");
}

// ── What agents read (A-01..A-05) ────────────────────────────────────────────
// scripts/agent-files.mjs writes /llms.txt and a Markdown file beside every docs
// page and post. The sitemap is the list of pages that exist, so it is the oracle:
// a docs page the index omits, or one with no Markdown, fails here.
{
  const llms = at("llms.txt");
  if (!fs.existsSync(llms)) fail("A-01", llms, "missing; run `npm run agent` after `next build`");
  else {
    const text = read(llms);
    if (!/^# \S/.test(text) || !/^> \S/m.test(text)) fail("A-01", llms, "needs an H1 and a blockquote summary (llmstxt.org)");
    if (!fs.existsSync(at("llms-full.txt"))) fail("A-01", at("llms-full.txt"), "missing");
    const sitemapLocs = fs.existsSync(sitemapFile) ? [...read(sitemapFile).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];
    for (const loc of sitemapLocs) {
      const rel = loc.slice(ORIGIN.length);
      const isDoc = /^\/projects\/[^/]+\/docs\/(?:[^/]+\/)?$/.test(rel);
      const isPost = /^\/writing\/[^/]+\/$/.test(rel);
      if (!isDoc && !isPost) continue;
      const md = rel.endsWith("/docs/") ? `${rel.slice(0, -1)}/index.md` : `${rel.slice(0, -1)}.md`;
      if (!fs.existsSync(at(md))) fail("A-02", at(md), `no Markdown for ${rel}`);
      if (!text.includes(`${ORIGIN}${md}`)) fail("A-03", llms, `does not list ${ORIGIN}${md}`);
    }
    // Every public product is named, with or without docs. Private ones are not.
    const publicSlugs = siteTs
      .split(/\n\s*slug: "/)
      .slice(1)
      .filter((chunk) => chunk.match(/visibility: "(public|private)"/)?.[1] === "public")
      .map((chunk) => chunk.slice(0, chunk.indexOf('"')));
    for (const slug of publicSlugs) {
      if (!text.includes(`${ORIGIN}/projects/${slug}/)`)) fail("A-04", llms, `does not list the public product ${slug}`);
    }
    const dossierMd = fs.readdirSync(at("projects")).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
    for (const slug of publicSlugs) if (!dossierMd.includes(slug)) fail("A-05", at(`projects/${slug}.md`), "a public project has no Markdown dossier");
    for (const slug of dossierMd) if (!publicSlugs.includes(slug)) fail("A-05", at(`projects/${slug}.md`), "a private project has a Markdown dossier");
    for (const [, slug] of text.matchAll(/\/projects\/([^/)\s]+)\.md\b/g)) {
      if (!publicSlugs.includes(slug)) fail("A-05", llms, `lists the Markdown dossier of ${slug}, which is not public`);
    }
  }
}

// ── Posts and projects (R-08, R-09, R-17, R-27) ──────────────────────────────
const email = siteTs.match(/\bemail:\s*"([^"]+)"/)?.[1];
const detail = pages.filter((p) => /^\/(?:writing|projects)\/[^/]+\/$/.test(p.url));
for (const { file, html } of detail) {
  const mailto = [...html.matchAll(/<a\b[^>]*href="mailto:([^"?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)].some(
    ([, to, inner]) => decode(to) === email && decode(inner.replace(/<[^>]+>/g, "")).includes(email),
  );
  if (!mailto) fail("R-08", file, `no byline with ${email} as the visible text of a mailto: link`);
}

// ── Subscribe block a plain double opt-in form on every post and on /writing/ ─
const NEWSLETTER_UUID = read(path.join(ROOT, "lib", "newsletter.ts")).match(/NEWSLETTER_LIST_UUID = "([^"]+)"/)?.[1];
for (const { file, html, url } of pages.filter((p) => /^\/writing\/(?:[^/]+\/)?$/.test(p.url))) {
  const form = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/gi)].find((m) => attrs(m[0]).action === "/subscription/form");
  if (!form) { fail("N-01", file, "no subscribe form posting to /subscription/form"); continue; }
  if (attrs(form[0]).method?.toLowerCase() !== "post") fail("N-01", file, "the subscribe form does not use method=post");
  const inputs = [...form[1].matchAll(/<input\b[^>]*>/gi)].map((m) => attrs(m[0]));
  if (!inputs.some((a) => a.name === "l" && a.value === NEWSLETTER_UUID)) fail("N-02", file, "the subscribe form does not carry the list UUID of lib/newsletter.ts");
  if (!inputs.some((a) => a.name === "email" && a.type === "email" && "required" in a && a.id)) fail("N-03", file, "no required email input with an id");
  const id = inputs.find((a) => a.name === "email")?.id;
  if (id && !new RegExp(`<label\\b[^>]*for="${id}"`).test(form[1])) fail("N-03", file, "the email input has no label");
  if (!/data-umami-event="subscribe"/.test(form[1])) fail("N-04", file, "the submit button carries no data-umami-event");
  if (inputs.some((a) => a.type === "checkbox")) fail("N-05", file, "the form has a second field: one field is the point");
}

// ── Demand-test waitlists (W-01..W-03): one unlisted page and one listmonk list per product, lib/waitlist.ts ──
{
  const wl = read(path.join(ROOT, "lib", "waitlist.ts"));
  for (const [, slug, uuid] of wl.matchAll(/slug: "([^"]+)",[\s\S]*?uuid: "([^"]+)"/g)) {
    const page = pages.find((p) => p.url === `/${slug}/`);
    if (!page) { fail("W-01", ROOT, `no page /${slug}/`); continue; }
    if (page.indexable) fail("W-01", page.file, "a waitlist page is noindex: it is reached by link only");
    const form = [...page.html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/gi)].find((m) => attrs(m[0]).action === "/subscription/form");
    if (!form) { fail("W-02", page.file, "no form posting to /subscription/form"); continue; }
    const inputs = [...form[1].matchAll(/<input\b[^>]*>/gi)].map((m) => attrs(m[0]));
    if (!inputs.some((a) => a.name === "l" && a.value === uuid)) fail("W-02", page.file, "the form does not carry this product's list UUID");
    if (!inputs.some((a) => a.name === "email" && a.type === "email" && "required" in a && a.id)) fail("W-02", page.file, "no required email input with an id");
    if (!/data-umami-event="waitlist-submit"/.test(form[1])) fail("W-03", page.file, "the submit button carries no data-umami-event");
  }
}

for (const { file, html, url } of pages.filter((p) => /^\/writing\/[^/]+\/$/.test(p.url))) {
  for (const pre of html.match(/<pre\b[^>]*>/gi) ?? []) {
    if (attrs(pre).tabindex !== "0") fail("R-17", file, `a <pre> is not keyboard-scrollable (no tabindex="0")`);
  }
  const ids = new Set([...html.matchAll(/\bid="([^"]*)"/g)].map((m) => decode(m[1])));
  const toc = html.match(/<ol\b[^>]*class="[^"]*\btoc\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/i)?.[1] ?? "";
  for (const [, href] of toc.matchAll(/href="#([^"]*)"/g)) {
    let id = decode(href);
    try {
      id = decodeURIComponent(id);
    } catch {}
    if (!ids.has(id)) fail("R-27", file, `contents link #${id} has no matching id on ${url}`);
  }
}

// R-28: every #fragment link on every page, in-page or to another page of the site,
// lands on an id there. The CI link checker (lychee --include-fragments) fails the
// deploy on the same thing, after the build; this fails it before.
{
  const idsOf = new Map(
    pages.map((p) => [p.url, new Set([...p.html.matchAll(/\b(?:id|name)="([^"]*)"/g)].map((m) => decode(m[1])))]),
  );
  for (const { file, html, url } of pages) {
    for (const [, raw] of html.matchAll(/<a\b[^>]*?\bhref="([^"]*#[^"]*)"/g)) {
      const href = decode(raw);
      const hash = href.indexOf("#");
      const target = href.slice(0, hash);
      let frag = href.slice(hash + 1);
      if (!frag) continue;
      try {
        frag = decodeURIComponent(frag);
      } catch {
        // not percent-encoded: look the fragment up as written
      }
      let ids;
      if (target === "") ids = idsOf.get(url);
      else if (target.startsWith("/") && !target.startsWith("//")) ids = idsOf.get(target.endsWith("/") ? target : `${target}/`);
      else continue;
      if (ids && !ids.has(frag)) fail("R-28", file, `link ${href} has no matching id`);
    }
  }
}

// Every project with a write-up links to it, and the post links back.
{
  const pairs = [...siteTs.matchAll(/\bwriteup:\s*"([^"]+)"/g)].map((m) => [
    [...siteTs.slice(0, m.index).matchAll(/\bslug:\s*"([^"]+)"/g)].pop()?.[1],
    m[1],
  ]);
  if (pairs.length === 0) fail("R-09", path.join(ROOT, "lib", "site.ts"), "no project declares a writeup");
  for (const [project, post] of pairs) {
    const projectPage = at("projects", project, "index.html");
    const postPage = at("writing", post, "index.html");
    if (!fs.existsSync(projectPage) || !read(projectPage).includes(`href="/writing/${post}/"`)) {
      fail("R-09", projectPage, `does not link its write-up /writing/${post}/`);
    }
    if (!fs.existsSync(postPage) || !read(postPage).includes(`href="/projects/${project}/"`)) {
      fail("R-09", postPage, `does not link its project /projects/${project}/`);
    }
  }
}

// ── Structured data (R-39) ───────────────────────────────────────────────────
for (const { file, html } of pages) {
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    if (json.includes("<")) fail("R-39", file, "a JSON-LD block contains a raw <");
    try {
      JSON.parse(json);
    } catch (e) {
      fail("R-39", file, `a JSON-LD block does not parse: ${e.message}`);
    }
  }
}

// ── /shipped/ (one feed: public commits, releases and posts, each dated and sourced) ──
{
  const file = at("shipped", "index.html");
  if (!fs.existsSync(file)) fail("SHIP-1", file, "missing");
  else {
    const html = read(file);
    for (const sec of html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)) {
      if (!/<time\b[^>]*datetime="\d{4}-\d\d-\d\d"/i.test(sec[1])) fail("SHIP-2", file, "a group has no dated <time>");
    }
    const rows = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]).filter((r) => r.includes("data-umami-event=\"shipped-click\""));
    for (const row of rows) {
      const href = row.match(/href="([^"]+)"/)?.[1] ?? "";
      if (!/^(\/writing\/|https:\/\/github\.com\/Egoushka\/)/.test(href)) fail("SHIP-3", file, `a row links outside the shipped sources: ${href}`);
    }
    if (rows.length === 0 && !/No source answered/.test(html)) fail("SHIP-4", file, "no rows and no empty-state wording");
    if (fs.existsSync(at("now", "index.html"))) fail("SHIP-1", at("now", "index.html"), "old /now/ page is still built");
  }
}

// ── What's new: a page per product, /changelog.xml, from content/changelog/releases.json ──
{
  const log = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "changelog", "releases.json"), "utf8"));
  const total = log.products.reduce((n, p) => n + p.releases.length, 0);
  if (fs.existsSync(at("changelog", "index.html"))) fail("CL-1", at("changelog", "index.html"), "the old changelog index is still built");
  for (const p of log.products) {
    const file = at(`changelog/${p.slug}/index.html`);
    if (!fs.existsSync(file)) {
      fail("CL-2", file, "missing");
      continue;
    }
    const html = read(file);
    const articles = (html.match(/<article\b/g) ?? []).length;
    if (articles !== p.releases.length) fail("CL-2", file, `${articles} <article> rows, expected ${p.releases.length}`);
    const noindex = /<meta name="robots" content="noindex/.test(html);
    if (noindex !== (p.releases.length === 0)) fail("CL-2", file, `noindex is ${noindex}, but the product has ${p.releases.length} releases`);
    const project = at(`projects/${p.slug}/index.html`);
    if (p.releases[0] && fs.existsSync(project) && !read(project).includes(`href="/changelog/${p.slug}/"`)) {
      fail("CL-3", project, "no latest-release link to its changelog page");
    }
  }
  const feed = at("changelog.xml");
  if (!fs.existsSync(feed)) fail("CL-4", feed, "missing");
  else {
    const items = [...read(feed).matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
    if (items.length !== total) fail("CL-4", feed, `${items.length} <entry> elements, releases.json has ${total}`);
    for (const [, body] of items) {
      const links = [...body.matchAll(/<link\b[^>]*\bhref="([^"]*)"/g)].map((m) => decode(m[1]).trim());
      if (links.length === 0) fail("CL-4", feed, "an <entry> has no link");
      for (const link of links) if (!ABSOLUTE.test(link)) fail("CL-4", feed, `entry link "${link}" is not absolute`);
      if (RELATIVE_IN_BODY.test(body)) fail("CL-4", feed, `entry ${links[0]} has a root-relative link in its body`);
    }
  }
}

// ── Knowledge base (KB-01..KB-09), scripts/kb-checks.mjs ─────────────────────
// Page-level checks stay pending until app/kb exists; KB_STRICT=1 enforces them now.
const kbPending = runKbChecks({ root: ROOT, out: OUT, origin: ORIGIN, pages, fail });
if (kbPending.length) console.log(`kb: pending until app/kb exists (KB_STRICT=1 enforces now): ${kbPending.join(", ")}`);

// ── Things and atoms (WB-1 to WB-5), scripts/thing-checks.mjs ────────────
runThingChecks({ root: ROOT, out: OUT, fail });

for (const f of failures) console.log(f);
const byReq = failures.reduce((acc, f) => ((acc[f.split(" ")[0]] = (acc[f.split(" ")[0]] ?? 0) + 1), acc), {});
console.log(
  failures.length
    ? `\n${failures.length} failure(s) over ${pages.length} pages and ${chunks.length} scripts: ${Object.entries(byReq)
        .map(([r, n]) => `${r} ×${n}`)
        .join(", ")}`
    : `check-build: ${pages.length} pages and ${chunks.length} scripts, all assertions hold.`,
);
process.exit(failures.length ? 1 : 0);
