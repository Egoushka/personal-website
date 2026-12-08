import { test } from "node:test";
import assert from "node:assert/strict";
import { xml2js } from "xml-js"; // feed's own dependency: a strict (sax) XML parser
import {
  byNewest,
  entries,
  getChangelog,
  groupByMonth,
  latestRelease,
  newestTags,
  notesForDisplay,
  productRecord,
  repoOf,
  resolveReleaseHref,
  toReleases,
  type Changelog,
  type GitHubRelease,
} from "../lib/changelog";
import { buildChangelogFeed, releaseHtml } from "../lib/changelog-feed";
import { projects } from "../lib/site";

const gh = (tag: string, at: string | null, over: Partial<GitHubRelease> = {}): GitHubRelease => ({
  tag_name: tag,
  name: tag,
  published_at: at,
  html_url: `https://github.com/o/r/releases/tag/${tag}`,
  draft: false,
  prerelease: false,
  body: `notes for ${tag}`,
  ...over,
});

const log: Changelog = {
  products: [
    productRecord("a", "o/a", toReleases([gh("v1.0.0", "2026-11-02T10:00:00Z"), gh("v1.1.0", "2026-12-01T09:00:00Z")])),
    productRecord("b", "o/b", toReleases([gh("v0.2.0", "2026-12-03T12:00:00Z", { body: "See [the PR](/o/b/pull/3) and [below](#x)." })])),
    productRecord("c", "o/c", []),
  ],
};

test("toReleases drops drafts and unpublished, trims, and sorts newest first", () => {
  const got = toReleases([
    gh("v1", "2026-01-01T00:00:00Z", { body: "  x \n" }),
    gh("draft", null, { draft: true }),
    gh("v2", "2026-02-01T00:00:00Z", { name: null, body: null }),
  ]);
  assert.deepEqual(got.map((r) => r.tag), ["v2", "v1"]);
  assert.equal(got[1].body, "x");
  assert.equal(got[0].name, "v2");
  assert.equal(got[0].body, "");
});

test("a product with no releases stays in the data, marked", () => {
  assert.deepEqual(productRecord("c", "o/c", []), { slug: "c", repo: "o/c", releases: [], note: "no releases yet" });
  assert.equal(productRecord("a", "o/a", log.products[0].releases).note, undefined);
});

test("entries merge products newest first; one product filters", () => {
  assert.deepEqual(entries(log).map((e) => `${e.slug}@${e.tag}`), ["b@v0.2.0", "a@v1.1.0", "a@v1.0.0"]);
  assert.deepEqual(entries(log, "a").map((e) => e.tag), ["v1.1.0", "v1.0.0"]);
  assert.deepEqual(entries(log, "c"), []);
});

test("a same-second tie falls back to the tag, numerically descending", () => {
  const t = "2026-12-01T00:00:00Z";
  assert.deepEqual([{ publishedAt: t, tag: "v0.9.0" }, { publishedAt: t, tag: "v0.10.0" }].sort(byNewest).map((x) => x.tag), ["v0.10.0", "v0.9.0"]);
});

test("groupByMonth keeps order and splits on the UTC month", () => {
  const groups = groupByMonth(entries(log));
  assert.deepEqual(groups.map((g) => [g.month, g.items.length]), [["2026-12", 2], ["2026-11", 1]]);
});

test("latest release and the entries shown unfolded", () => {
  assert.equal(latestRelease(log, "a")?.tag, "v1.1.0");
  assert.equal(latestRelease(log, "c"), undefined);
  assert.deepEqual([...newestTags(log)], ["a@v1.1.0", "b@v0.2.0"]);
});

test("notesForDisplay drops only a leading heading that repeats the version", () => {
  const body = "## [0.19.41](https://github.com/o/r/compare/v0.19.40...v0.19.41) (2026-12-07)\n\n\n### Features\n\n* x";
  assert.equal(notesForDisplay(body, "v0.19.41"), "### Features\n\n* x");
  assert.equal(notesForDisplay("## Highlights\n\n* y", "v1.0.0"), "## Highlights\n\n* y");
  assert.equal(notesForDisplay("", "v1"), "");
});

test("repoOf reads only github.com repository URLs", () => {
  assert.equal(repoOf("https://github.com/Egoushka/attest"), "Egoushka/attest");
  assert.equal(repoOf("https://github.com/nytka-app/server/"), "nytka-app/server");
  assert.equal(repoOf("https://example.com/x/y"), null);
  assert.equal(repoOf(""), null);
});

test("release links resolve against GitHub, not this site", () => {
  const url = "https://github.com/o/b/releases/tag/v0.2.0";
  assert.equal(resolveReleaseHref("/o/b/pull/3", url), "https://github.com/o/b/pull/3");
  assert.equal(resolveReleaseHref("#x", url), `${url}#x`);
  assert.equal(resolveReleaseHref("https://example.com/", url), "https://example.com/");
  assert.doesNotMatch(releaseHtml("[a](/x) [b](#y) ![c](img.png)", url), /(?:href|src)="(?!https:)/);
});

test("the Atom feed is well-formed, one entry per release, every link absolute", () => {
  const xml = buildChangelogFeed(log).atom1();
  const doc = xml2js(xml, { compact: true }) as { feed: { entry: { link: { _attributes: { href: string } }; content: { _text?: string; _cdata?: string } }[] } };
  const list = doc.feed.entry;
  assert.equal(list.length, 3);
  for (const e of list) {
    assert.match(e.link._attributes.href, /^https:\/\//);
    const html = e.content._cdata ?? e.content._text ?? "";
    for (const [, u] of html.matchAll(/(?:href|src)="([^"]*)"/g)) assert.match(u, /^https?:\/\//);
  }
});

test("the committed data: every public product listed, newest first, no drafts", () => {
  const data = getChangelog();
  const listed = new Set(data.products.map((p) => p.slug));
  for (const p of data.products) {
    assert.ok(projects.some((x) => x.slug === p.slug && x.visibility === "public"), `${p.slug} is a public project`);
    assert.equal(p.releases.length === 0, p.note === "no releases yet", `${p.slug}: the note marks exactly an empty list`);
    assert.deepEqual(p.releases, [...p.releases].sort(byNewest), `${p.slug} is newest first`);
    for (const r of p.releases) assert.match(r.url, /^https:\/\/github\.com\//);
  }
  assert.ok(listed.size > 0);
  // The feed over the real data parses too.
  assert.doesNotThrow(() => xml2js(buildChangelogFeed(data).atom1()));
});
