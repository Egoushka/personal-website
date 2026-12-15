import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  byLength,
  collectionsOf,
  getAllCollections,
  nextInPath,
  parseCollection,
  type CollectionMeta,
} from "../lib/collections";
import { getAllPosts } from "../lib/posts";
import { getAllMethods } from "../lib/methods";
import sitemap from "../app/sitemap";

const meta = (slug: string, posts: string[], over: Partial<CollectionMeta> = {}): CollectionMeta => ({
  slug,
  title: slug,
  question: "q",
  description: "d",
  posts: posts.map((p) => ({ slug: p, note: `why ${p}` })),
  methods: [],
  ...over,
});

// ── the loader (lib/collections.ts) ─────────────────────────────────────────

test("collections: a file reads as written, and a missing list reads as empty", () => {
  const c = parseCollection(
    "own-server",
    ['---', 'title: "Own server"', 'question: "Can I?"', 'description: "Two posts."', "posts:", "  - slug: a", '    note: "First."', "  - slug: b", '    note: "Second."', 'methods: ["m"]', "---", "", "Body."].join("\n"),
  );
  assert.deepEqual(
    { ...c, content: c.content.trim() },
    {
      slug: "own-server",
      title: "Own server",
      question: "Can I?",
      description: "Two posts.",
      posts: [{ slug: "a", note: "First." }, { slug: "b", note: "Second." }],
      methods: ["m"],
      content: "Body.",
    },
  );
  const bare = parseCollection("x", "---\ntitle: X\n---\n");
  assert.deepEqual([bare.posts, bare.methods, bare.question], [[], [], ""]);
});

test("collections: the post after this one on the path, nothing at the end or off the path", () => {
  const c = meta("c", ["a", "b", "c"]);
  assert.equal(nextInPath(c, "a")?.slug, "b");
  assert.equal(nextInPath(c, "b")?.note, "why c");
  assert.equal(nextInPath(c, "c"), undefined);
  assert.equal(nextInPath(c, "zzz"), undefined);
});

test("collections: a post sits in every collection that lists it; the longer path comes first", () => {
  const short = meta("short", ["a", "b"]);
  const long = meta("long", ["a", "b", "c"]);
  assert.deepEqual(collectionsOf("a", [short, long]).map((c) => c.slug), ["short", "long"]);
  assert.deepEqual(collectionsOf("c", [short, long]).map((c) => c.slug), ["long"]);
  assert.deepEqual(collectionsOf("none", [short, long]), []);
  assert.deepEqual([short, long].sort(byLength).map((c) => c.slug), ["long", "short"]);
});

// ── the real files ──────────────────────────────────────────────────────────

test("collections: every published post is on a path, and every path entry and method exists", () => {
  const all = getAllCollections();
  assert.ok(all.length > 0);
  const slugs = new Set(getAllPosts().map((p) => p.slug));
  const methods = new Set(getAllMethods().map((m) => m.slug));
  const listed = new Set(all.flatMap((c) => c.posts.map((e) => e.slug)));
  for (const s of slugs) assert.ok(listed.has(s), `${s} is in no collection`);
  for (const c of all) {
    for (const e of c.posts) assert.ok(slugs.has(e.slug), `${c.slug}: ${e.slug} is not a post`);
    for (const m of c.methods) assert.ok(methods.has(m), `${c.slug}: ${m} is not a method`);
  }
});

test("collections: each collection page is in the sitemap", () => {
  const urls = sitemap().map((e) => e.url);
  for (const c of getAllCollections()) {
    assert.ok(urls.some((u) => u.endsWith(`/collections/${c.slug}/`)), `${c.slug} is not in the sitemap`);
  }
});

// ── the validator's collection rules, over fixture trees ────────────────────

const VALIDATOR = path.resolve("scripts/validate-content.mjs");
const TOPICS_TS = fs.readFileSync("lib/topics.ts", "utf8");
const HIGHLIGHT_TS = fs.readFileSync("lib/highlight.ts", "utf8");
const FILLER = Array.from({ length: 320 }, (_, i) => `word${i}`).join(" ");
const SITE_TS = ["export const projects: Project[] = [", "  {", '    slug: "chronicle",', "  },", "];", ""].join("\n");
const post = (title: string) =>
  `---\ntitle: "${title}"\ndate: "2026-01-10"\ndescription: "D."\nkind: "incident"\nproject: "chronicle"\ntopics: ["debugging"]\n---\n\n## Found\n\n${FILLER} [home](/)\n`;

const collection = (over: Record<string, string> = {}) => {
  const front: Record<string, string> = {
    title: '"Two stories"',
    question: '"Why?"',
    description: '"Two posts."',
    posts: '[{slug: one, note: "Start here."}, {slug: two, note: "Then this."}]',
    methods: "[]",
    ...over,
  };
  return `---\n${Object.entries(front).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n`;
};

function validate(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "collections-"));
  try {
    const tree = {
      "lib/topics.ts": TOPICS_TS,
      "lib/highlight.ts": HIGHLIGHT_TS,
      "lib/site.ts": SITE_TS,
      "content/posts/one.md": post("One"),
      "content/posts/two.md": post("Two"),
      ...files,
    };
    for (const [file, text] of Object.entries(tree)) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), text);
    }
    const run = spawnSync(process.execPath, [VALIDATOR], { cwd: dir, encoding: "utf8" });
    return { code: run.status, out: run.stdout + run.stderr };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const fails = (over: Record<string, string>, message: RegExp) => {
  const r = validate({ "content/collections/pair.md": collection(over) });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, message);
};

test("validator: a collection of two published posts, each with a note, passes", () => {
  const r = validate({ "content/collections/pair.md": collection() });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\+ 1 collection\(s\) checked/);
});

test("validator: a collection has a question, a short description and two or more posts that exist", () => {
  fails({ question: '""' }, /needs a question/);
  fails({ description: `"${"x".repeat(161)}"` }, /description is 161 characters/);
  fails({ posts: '[{slug: one, note: "Only."}]' }, /lists fewer than two posts/);
  fails({ posts: '[{slug: one, note: "A."}, {slug: ghost, note: "B."}]' }, /lists "ghost", which is not a published post/);
  fails({ posts: '[{slug: one, note: "A."}, {slug: one, note: "B."}]' }, /lists "one" twice/);
});

test("validator: every post has a note, and a note is one line", () => {
  fails({ posts: '[{slug: one, note: "A."}, {slug: two}]' }, /"two" needs a note/);
  fails({ posts: `[{slug: one, note: "A."}, {slug: two, note: "${"n".repeat(141)}"}]` }, /note for "two" is 141 characters/);
});

test("validator: a collection names methods that exist", () => {
  fails({ methods: '["nope"]' }, /lists method "nope", which does not exist/);
});

test("validator: once collections exist, a post outside all of them fails", () => {
  const r = validate({
    "content/posts/three.md": post("Three"),
    "content/collections/pair.md": collection(),
  });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /content\/posts\/three\.md: is in no collection/);
});

// ── the validator's page-purpose rules ──────────────────────────────────────

const registry = (...rows: string[]) =>
  ["| Route | Job | Reader | Next step | Evidence |", "|---|---|---|---|---|", ...rows].join("\n");
const row = (route: string, ...cells: string[]) => `| \`${route}\` | ${(cells.length ? cells : ["j", "r", "n", "e"]).join(" | ")} |`;
const SITE_FILES = { "app/page.tsx": "", "app/about/page.tsx": "", "app/writing/[slug]/page.tsx": "" };

test("validator: every route has a row, and a registry that matches the routes passes", () => {
  const r = validate({ ...SITE_FILES, "docs/page-purposes.md": registry(row("/"), row("/about"), row("/writing/[slug]")) });
  assert.equal(r.code, 0, r.out);
});

test("validator: a route with no row, a row for a missing route and an empty cell each fail", () => {
  const missing = validate({ ...SITE_FILES, "docs/page-purposes.md": registry(row("/"), row("/about")) });
  assert.equal(missing.code, 1, missing.out);
  assert.match(missing.out, /no row for \/writing\/\[slug\]/);

  const stale = validate({ ...SITE_FILES, "docs/page-purposes.md": registry(row("/"), row("/about"), row("/writing/[slug]"), row("/gone")) });
  assert.match(stale.out, /the row for \/gone names a page that does not exist/);

  const empty = validate({ ...SITE_FILES, "docs/page-purposes.md": registry(row("/"), row("/about", "j", "", "n", "e"), row("/writing/[slug]")) });
  assert.match(empty.out, /the row for \/about has an empty cell/);

  const none = validate({ ...SITE_FILES });
  assert.match(none.out, /docs\/page-purposes\.md is missing/);
});
