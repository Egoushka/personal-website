import { test } from "node:test";
import assert from "node:assert/strict";
import { THREADS, PROJECT_THREAD, threadOf, threadBySlug, threadHref, projectsInThread, siblingsOf } from "../lib/project-threads";
import { projects } from "../lib/site";
import { getBench } from "../lib/things";

test("threads: every project belongs to exactly one known thread", () => {
  const known = new Set(THREADS.map((t) => t.slug));
  const slugs = projects.map((p) => p.slug);
  assert.deepEqual(Object.keys(PROJECT_THREAD).sort(), [...slugs].sort(), "thread map must match lib/site.ts exactly");
  for (const slug of slugs) {
    const thread = PROJECT_THREAD[slug];
    assert.ok(known.has(thread), `${slug} has unknown thread ${thread}`);
  }
  const placed = THREADS.flatMap((t) => projectsInThread(t.slug).map((p) => p.slug));
  assert.deepEqual([...placed].sort(), [...slugs].sort(), "threads must partition the projects");
  assert.equal(new Set(placed).size, placed.length, "no project may appear in two threads");
});

test("threads: siblings stay in the same thread, exclude self, and prefer shared topics", () => {
  const project = projects.find((p) => p.slug === "switchboard")!;
  const siblings = siblingsOf(project, 4);
  assert.equal(siblings.length, 4);
  assert.ok(siblings.every((s) => s.slug !== project.slug));
  assert.ok(siblings.every((s) => PROJECT_THREAD[s.slug] === PROJECT_THREAD[project.slug]));
  const shared = siblings.map((s) => s.topics.filter((t) => project.topics.includes(t)).length);
  assert.deepEqual(shared, [...shared].sort((a, b) => b - a));
  assert.equal(threadOf(project.slug)?.slug, "agents");
  assert.equal(threadOf("not-a-project"), undefined);
});

test("threads: each thread has a static page path and slug lookup", () => {
  for (const thread of THREADS) {
    assert.equal(threadBySlug(thread.slug)?.slug, thread.slug);
    assert.equal(threadHref(thread.slug), `/projects/threads/${thread.slug}/`);
  }
  assert.equal(threadBySlug("not-a-thread"), undefined);
});

test("bench: a lane per thread, in the threads' order, with every project once and three in front", () => {
  const bench = getBench();
  assert.deepEqual(bench.map((l) => l.thread.slug), THREADS.map((t) => t.slug));
  for (const { thread, front, shelf } of bench) {
    assert.equal(front.length, 3, thread.name);
    for (const t of [...front, ...shelf]) {
      assert.equal(t.kind, "project", "a method is not on the bench");
      assert.equal(PROJECT_THREAD[t.slug], thread.slug);
    }
  }
  assert.deepEqual(
    bench.flatMap((l) => [...l.front, ...l.shelf].map((t) => t.slug)).sort(),
    projects.map((p) => p.slug).sort(),
  );
});
