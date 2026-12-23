import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { xml2js } from "xml-js"; // feed's own dependency: a real, strict (sax) XML parser
import { buildFeed } from "../lib/feed";
import { getAllPosts } from "../lib/posts";
import { getAllAtoms, lastChange } from "../lib/things";
import { getChangelog } from "../lib/changelog";
import { getTopicUsage } from "../lib/readings";
import { site } from "../lib/site";
import { topicName } from "../lib/topics";
import sitemap from "../app/sitemap";
import { buildShipped } from "../lib/live";

/** Every href/src in an HTML body that a feed reader could not resolve on its own. */
function relativeLinks(html: string): string[] {
  return [...html.matchAll(/(?:href|src)="([^"]*)"/g)]
    .map((m) => m[1])
    .filter((u) => !/^(https?:|mailto:)/.test(u));
}

const posts = getAllPosts();
const feed = buildFeed();

test("RSS parses, carries every post in full, with absolute links", () => {
  const items = [xml2js(feed.rss2(), { compact: true }) as any].flatMap((d) => d.rss.channel.item);
  assert.equal(items.length, posts.length);
  for (const item of items) {
    assert.ok(item.link._text.startsWith(`${site.url}/writing/`), item.link._text);
    assert.match(item.author._text, /^\S+@\S+ \(.+\)$/);
    const body: string = item["content:encoded"]._cdata;
    // A note has no headings (ADR 0009); every other kind does.
    const post = posts.find((p) => item.link._text.startsWith(`${site.url}/writing/${p.slug}/`));
    if (post?.kind !== "note") assert.ok(body.includes("<h2"), item.link._text);
    assert.deepEqual(relativeLinks(body), [], item.link._text);
  }
});

test("Atom parses; published is the post date, updated is updated ?? date", () => {
  const entries = (xml2js(feed.atom1(), { compact: true }) as any).feed.entry;
  assert.equal(entries.length, posts.length);
  entries.forEach((entry: any, i: number) => {
    const post = posts[i];
    assert.equal(entry.link._attributes.href, `${site.url}/writing/${post.slug}/?utm_source=feed&utm_medium=rss`);
    assert.equal(entry.published._text.slice(0, 10), post.date);
    assert.equal(entry.updated._text.slice(0, 10), post.updated ?? post.date);
  });
});

test("JSON Feed parses, with absolute urls and bodies", () => {
  const json = JSON.parse(feed.json1());
  assert.equal(json.items.length, posts.length);
  for (const item of json.items) {
    assert.ok(item.url.startsWith(`${site.url}/writing/`), item.url);
    assert.deepEqual(relativeLinks(item.content_html), [], item.url);
  }
});

test("the sitemap lists no thin hub and no /links/", () => {
  const urls = sitemap().map((e) => e.url.replace(site.url, ""));
  assert.ok(!urls.includes("/links/"));
  for (const t of getTopicUsage()) {
    assert.equal(urls.includes(`/topics/${t.slug}/`), t.total >= 2, t.slug);
  }
  for (const p of posts) assert.ok(urls.includes(`/writing/${p.slug}/`), p.slug);
  assert.ok(urls.includes("/notes/"), "Field notes is listed whatever the number of notes");
});

// ── notes (ADR 0009), over fixture trees ────────────────────────────────────

const note = (date: string) =>
  `---\ntitle: "A note"\ndate: "${date}"\ndescription: "One finding."\nkind: note\ntopics: ["dotnet"]\n---\n\nThe number, then its output.\n`;

/**
 * The site's posts other than its notes, plus these, as /notes/, the sitemap and the feeds see them.
 * lib/posts.ts reads content/posts under the working directory once, at import,
 * so a child process moves into a temporary tree before it loads anything. The
 * real posts come along: lib/site.ts reads one of them at import.
 */
function withPosts(extra: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "notes-"));
  try {
    const into = path.join(dir, "content", "posts");
    fs.mkdirSync(into, { recursive: true });
    // Real notes stay out, so the fixture notes are the only ones these tests count.
    for (const file of fs.readdirSync("content/posts")) {
      const text = fs.readFileSync(path.join("content/posts", file), "utf8");
      if (!/^kind:\s*note\s*$/m.test(text)) fs.writeFileSync(path.join(into, file), text);
    }
    for (const [slug, text] of Object.entries(extra)) fs.writeFileSync(path.join(into, `${slug}.md`), text);
    // The sitemap lists the changelog pages from this file.
    fs.cpSync("content/changelog", path.join(dir, "content", "changelog"), { recursive: true });
    // And Field notes and the dossiers, dated by their atoms.
    for (const d of ["things", "methods"]) fs.cpSync(path.join("content", d), path.join(dir, "content", d), { recursive: true });
    const load = (file: string) => `require(${JSON.stringify(path.resolve(file))})`;
    const run = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "--eval",
        `process.chdir(${JSON.stringify(dir)});
        const feed = ${load("lib/feed.ts")}.buildFeed();
        console.log(JSON.stringify({
          notes: ${load("lib/posts.ts")}.getAllPosts().filter((p) => p.kind === "note").map((p) => p.slug),
          sitemap: ${load("app/sitemap.ts")}.default(),
          json: JSON.parse(feed.json1()).items,
          rss: feed.rss2(),
        }));`,
      ],
      { encoding: "utf8" },
    );
    assert.equal(run.status, 0, run.stderr);
    return JSON.parse(run.stdout) as {
      notes: string[];
      sitemap: { url: string; lastModified?: string }[];
      json: { url: string; tags?: string[] }[];
      rss: string;
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const twoNotes = withPosts({ "first-note": note("2026-01-10"), "second-note": note("2026-02-01") });
const listed = (r: ReturnType<typeof withPosts>) => r.sitemap.find((e) => e.url === `${site.url}/notes/`);

test("field notes: the sitemap lists /notes/ with no note post, dated by the newest atom", () => {
  const newest = getAllAtoms().map((a) => a.date).sort().at(-1);
  const none = withPosts({});
  assert.deepEqual(none.notes, []);
  assert.equal(listed(none)?.lastModified, newest);
  assert.deepEqual(twoNotes.notes, ["second-note", "first-note"]);
  assert.equal(listed(twoNotes)?.lastModified, newest, "a note is a story: it does not date Field notes");
});

test("the sitemap dates a dossier by its newest atom, story or release", () => {
  const entry = sitemap().find((e) => e.url === `${site.url}/projects/chronicle/`);
  assert.ok(entry?.lastModified);
  assert.equal(entry.lastModified, lastChange("chronicle", { changelog: getChangelog(), live: null })?.date);
});

test("notes: every feed carries a note with its kind as a category", () => {
  const tags = Object.fromEntries(twoNotes.json.map((item) => [item.url.replace(site.url, "").split("?")[0], item.tags]));
  assert.deepEqual(tags["/writing/first-note/"], ["Note", topicName("dotnet")]);
  for (const p of posts) assert.ok(!tags[`/writing/${p.slug}/`]?.includes("Note"), `${p.slug} is not a note`);
  const items = [xml2js(twoNotes.rss, { compact: true }) as any].flatMap((d) => d.rss.channel.item);
  const item = items.find((i: any) => i.link._text === `${site.url}/writing/second-note/?utm_source=feed&utm_medium=rss`);
  assert.deepEqual([item.category].flat().map((c: any) => c._text), ["Note", topicName("dotnet")]);
});

// ── one shipped feed (S3) ─────────────────────────────────────────────────────

const LIVE_NOW = new Date("2026-12-14T12:00:00Z");
const liveDoc = {
  generated: "2026-12-14T12:00:00Z",
  feed: {
    at: "2026-12-14T12:00:00Z",
    rows: [
      { repo: "chargehand", sha: "aaaaaaa", message: "feat: newest commit", at: "2026-12-14T11:00:00Z" },
      { repo: "attest", sha: "bbbbbbb", message: "fix: older commit", at: "2026-12-10T09:00:00Z" },
      { repo: "attest", sha: "ccccccc", message: "fix: outside the window", at: "2026-10-01T09:00:00Z" },
    ],
    latest: {},
  },
  releases: {
    at: "2026-12-14T12:00:00Z",
    rows: [
      {
        repo: "chargehand",
        tag: "v0.19.60",
        name: "0.19.60",
        at: "2026-12-13T08:00:00Z",
        url: "https://github.com/Egoushka/chargehand/releases/tag/v0.19.60",
      },
    ],
  },
};

test("shipped feed: commits, releases and posts form one sorted, dated list", () => {
  const items = buildShipped({
    live: liveDoc,
    posts: [
      { slug: "silent-deploys", title: "Sixteen silent deploys", date: "2026-12-12" },
      { slug: "old-post", title: "An old post", date: "2026-10-01" },
    ],
    now: LIVE_NOW,
    days: 30,
    limit: 40,
  });
  assert.deepEqual(
    items.map((i) => `${i.kind}:${i.date}:${i.title}`),
    [
      "commit:2026-12-14:feat: newest commit",
      "release:2026-12-13:v0.19.60 — 0.19.60",
      "post:2026-12-12:Sixteen silent deploys",
      "commit:2026-12-10:fix: older commit",
    ],
  );
  assert.equal(items[0].href, "https://github.com/Egoushka/chargehand/commit/aaaaaaa");
  assert.equal(items[1].href, "https://github.com/Egoushka/chargehand/releases/tag/v0.19.60");
  assert.equal(items[2].href, "/writing/silent-deploys/");
  assert.ok(!items.some((i) => i.title === "fix: outside the window" || i.title === "An old post"));
});

test("shipped feed: getShipped reads public/live.json and adds the site's posts", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "live-feed-"));
  try {
    fs.mkdirSync(path.join(dir, "public"), { recursive: true });
    fs.writeFileSync(path.join(dir, "public", "live.json"), JSON.stringify(liveDoc));
    fs.symlinkSync(path.resolve("content"), path.join(dir, "content"), "dir");
    const run = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "--eval",
        `process.chdir(${JSON.stringify(dir)});
        const live = require(${JSON.stringify(path.resolve("lib/live.ts"))});
        console.log(JSON.stringify(live.getShipped(new Date("2026-12-14T12:00:00Z"))));`,
      ],
      { encoding: "utf8" },
    );
    assert.equal(run.status, 0, run.stderr);
    const items = JSON.parse(run.stdout) as { kind: string; href: string; date: string }[];
    assert.ok(items.some((i) => i.kind === "commit" && i.href.includes("/Egoushka/chargehand/commit/")));
    assert.ok(items.some((i) => i.kind === "release" && i.href.includes("/releases/tag/v0.19.60")));
    assert.ok(items.some((i) => i.kind === "post" && i.href.startsWith("/writing/")));
    const dates = items.map((i) => i.date);
    assert.deepEqual(dates, [...dates].sort().reverse());
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("shipped feed: the generator is wired, /shipped/ reads it, old pages are gone", () => {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(pkg.scripts.live, "node scripts/live.mjs");
  assert.match(pkg.scripts.build, /npm run live/);
  const gen = fs.readFileSync("scripts/live.mjs", "utf8");
  assert.match(gen, /api\.github\.com/);
  assert.match(gen, /releases: true/);
  assert.match(gen, /"live\.json"/);
  const shipped = fs.readFileSync("app/shipped/page.tsx", "utf8");
  assert.match(shipped, /getShipped/);
  assert.match(shipped, /ShippedFeed/);
  assert.match(fs.readFileSync("app/page.tsx", "utf8"), /<Bench \/>/);
  for (const old of ["app/now/page.tsx", "app/lab/page.tsx", "app/changelog/page.tsx", "scripts/now.mjs"]) {
    assert.equal(fs.existsSync(old), false, `${old} is gone`);
  }
});

test("shipped feed: /now, /changelog and /lab redirect to /shipped/ at the edge", () => {
  const caddy = fs.readFileSync("deploy/Caddyfile", "utf8");
  assert.match(caddy, /handle \/now\* \{\s*redir \* \/shipped\/ permanent\s*\}/);
  assert.match(caddy, /@oldchangelog path \/changelog \/changelog\/\s*handle @oldchangelog \{\s*redir \* \/shipped\/ permanent\s*\}/);
  assert.match(caddy, /handle \/lab\* \{\s*redir \* \/shipped\/ permanent\s*\}/);
  const ctest = fs.readFileSync("scripts/caddy-test.sh", "utf8");
  for (const from of ["/now/", "/changelog/", "/lab/"]) assert.ok(ctest.includes(`moved ${from} /shipped/`));
});

test("the names on the page redirect to the addresses that hold them", () => {
  const caddy = fs.readFileSync("deploy/Caddyfile", "utf8");
  const ctest = fs.readFileSync("scripts/caddy-test.sh", "utf8");
  for (const [names, to] of [
    ["/things /things/", "/projects/"],
    ["/field-notes /field-notes/", "/notes/"],
    ["/stories /stories/", "/writing/"],
  ]) {
    assert.match(caddy, new RegExp(`(@\\w+) path ${names}\\s*handle \\1 \\{\\s*redir \\* ${to} permanent\\s*\\}`));
    for (const from of names.split(" ")) assert.ok(ctest.includes(`moved ${from} ${to}`), from);
  }
  for (const [from, to] of [["things", "projects"], ["stories", "writing"]]) {
    assert.match(
      caddy,
      new RegExp(`@(\\w+) path_regexp \\1 \\^/${from}/\\(\\.\\+\\)\\$\\s*handle @\\1 \\{\\s*redir \\* /${to}/\\{re\\.\\1\\.1\\} permanent\\s*\\}`),
    );
    assert.match(ctest, new RegExp(`moved /${from}/[\\w-]+/ /${to}/`));
  }
});
