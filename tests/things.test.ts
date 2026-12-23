import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readingsIn } from "../lib/evidence.mjs";
import type { Changelog } from "../lib/changelog";
import type { LiveDoc } from "../lib/live.mjs";
import { getMethodSlugs } from "../lib/methods";
import { getAllPosts, getProjectPosts } from "../lib/posts";
import { projects } from "../lib/site";
import {
  atomHref,
  compareAtoms,
  getAllAtoms,
  getAllThings,
  getAtoms,
  getBench,
  getHeadline,
  getProofs,
  getThing,
  getThingStories,
  lastChange,
  type Atom,
} from "../lib/things";
import { PROJECT_THREAD, THREADS } from "../lib/project-threads";

const NOTHING: { changelog: Changelog; live: LiveDoc | null } = { changelog: { products: [] }, live: null };

test("things: every project has an index.md, and no slug is both a project and a method", () => {
  const methods = getMethodSlugs();
  for (const { slug } of projects) {
    assert.ok(fs.existsSync(path.join("content", "things", slug, "index.md")), slug);
    assert.ok(!methods.includes(slug), `${slug} is also a method`);
    assert.ok(getThing(slug)?.question && getThing(slug)?.body, `${slug} asks something and says where it stands`);
  }
  assert.equal(getAllThings().length, projects.length + methods.length);
  assert.equal(getThing("nowhere"), undefined);
  assert.equal(getThing(methods[0])?.kind, "method");
});

test("things: exactly three on the bench in each thread", () => {
  for (const { thread, front, shelf } of getBench()) {
    assert.equal(front.filter((t) => t.bench).length, 3, thread.name);
    assert.equal(shelf.filter((t) => t.bench).length, 0, thread.name);
  }
});

test("things: every headline resolves, and leads its own proofs", () => {
  for (const thing of getAllThings().filter((t) => t.headline)) {
    const headline = getHeadline(thing.slug);
    assert.ok(headline?.figure, thing.slug);
    if (headline.from.kind === "live") assert.match(headline.from.read, /^\d{4}-\d{2}-\d{2}$/);
    else assert.equal(getProofs(thing.slug)[0].label, headline.from.label, thing.slug);
  }
  assert.equal(getHeadline("tin"), undefined);
});

test("things: one with no headline has an open question to show instead", () => {
  for (const thing of getAllThings().filter((t) => t.kind === "project" && !t.headline)) {
    assert.ok(getAtoms(thing.slug).some((a) => a.type === "question" && a.state === "open"), thing.slug);
  }
});

test("things: the script and the site read the same readings", () => {
  assert.deepEqual(
    readingsIn(fs.readFileSync("lib/site.ts", "utf8")),
    projects.flatMap((p) => p.readings.map(({ label, value, source }) => ({ project: p.slug, label, value, source }))),
  );
});

test("things: proofs are the headline, then atoms newest first, then readings in file order", () => {
  const proofs = getProofs("chargehand");
  const atoms = proofs.filter((p) => p.kind === "proof").map((p) => p.atom.slug);
  assert.deepEqual(atoms, ["blind-rerun", "blind-first-run"]);
  assert.deepEqual(
    proofs.filter((p) => p.kind === "reading").map((p) => p.label),
    projects.find((p) => p.slug === "chargehand")!.readings.map((r) => r.label),
  );
});

test("things: an atom shows on its home and on what it names in also, and links to its home", () => {
  const shared = getAllAtoms().find((a) => a.slug === "days-without-a-deploy")!;
  assert.deepEqual(shared.also, ["checks-that-fail-silently"]);
  for (const slug of [shared.thing, ...shared.also]) assert.ok(getAtoms(slug).some((a) => a.slug === shared.slug), slug);
  assert.equal(atomHref(shared), "/projects/homelab-gitops/#proof-days-without-a-deploy");
  const method = getAtoms("going-public-is-a-new-repository")[0];
  assert.match(atomHref(method), /^\/methods\/going-public-is-a-new-repository\/#/);
});

test("things: open before answered, standing before reversed, then newest, then slug", () => {
  const base = { thing: "t", also: [], body: "", type: "question" as const };
  const list: Atom[] = [
    { ...base, slug: "d", date: "2026-03-01", state: "answered" },
    { ...base, slug: "c", date: "2026-01-01", state: "open" },
    { ...base, slug: "b", date: "2026-02-01", state: "open" },
    { ...base, slug: "a", date: "2026-02-01", state: "open" },
  ];
  assert.deepEqual([...list].sort(compareAtoms).map((a) => a.slug), ["a", "b", "c", "d"]);
  const decisions = list.map((a) => ({ ...a, type: "decision" as const, state: undefined, status: a.slug === "d" ? ("reversed" as const) : ("standing" as const) }));
  assert.equal(decisions.sort(compareAtoms).at(-1)?.slug, "d");
});

test("things: a project's stories lead with its write-up, a method's follow its own list", () => {
  assert.deepEqual(getThingStories("chronicle"), getProjectPosts("chronicle", "chronicle"));
  assert.deepEqual(getThingStories("checks-that-fail-silently").map((p) => p.slug), ["silent-deploys"]);
  assert.deepEqual(getThingStories("pin-it-to-a-commit"), []);
});

test("last change: the newest of atoms, stories, release and commit, the same for the same input", () => {
  const release = { tag: "v9.0.0", name: "v9.0.0", publishedAt: "2027-01-02T10:00:00Z", url: "https://example.com/r", prerelease: false, body: "" };
  const commit = { repo: "chronicle", sha: "abc1234", message: "feat: later still", at: "2027-01-03T10:00:00Z" };
  const changelog: Changelog = { products: [{ slug: "chronicle", repo: "Egoushka/chronicle", releases: [release] }] };
  const live: LiveDoc = { generated: "2027-01-04T00:00:00Z", feed: { at: "2027-01-04T00:00:00Z", rows: [], latest: { chronicle: commit } } };

  const quiet = lastChange("chronicle", NOTHING);
  const newest = [...getAtoms("chronicle").map((a) => a.date), ...getThingStories("chronicle").map((p) => p.updated ?? p.date)].sort().at(-1);
  assert.equal(quiet?.date, newest);
  assert.deepEqual(quiet, lastChange("chronicle", NOTHING));

  assert.equal(lastChange("chronicle", { changelog, live: null })?.kind, "release");
  const pushed = lastChange("chronicle", { changelog, live });
  assert.deepEqual(pushed, {
    date: "2027-01-03",
    kind: "commit",
    text: "feat: later still",
    href: "https://github.com/Egoushka/chronicle/commit/abc1234",
  });
});

test("last change: a private project never shows a commit or a release", () => {
  const shut = projects.filter((p) => p.visibility === "private");
  assert.ok(shut.length > 0);
  for (const p of shut) {
    const at = "2027-01-03T10:00:00Z";
    const commit = { repo: p.slug, sha: "abc1234", message: "secret subject", at };
    const release = { tag: "v9", name: "v9", publishedAt: at, url: "https://example.com/r", prerelease: false, body: "" };
    const change = lastChange(p.slug, {
      changelog: { products: [{ slug: p.slug, repo: `Egoushka/${p.slug}`, releases: [release] }] },
      live: { generated: at, feed: { at, rows: [commit], latest: { [p.slug]: commit } } },
    });
    assert.ok(change?.kind !== "commit" && change?.kind !== "release", p.slug);
  }
});

test("things: every story named by an atom is a published post", () => {
  const slugs = new Set(getAllPosts().map((p) => p.slug));
  for (const a of getAllAtoms()) if (a.story) assert.ok(slugs.has(a.story), `${a.thing}/${a.slug}`);
});
