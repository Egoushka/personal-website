import { test } from "node:test";
import assert from "node:assert/strict";
import { THREADS, PROJECT_THREAD, threadOf, threadBySlug, threadHref, projectsInThread, siblingsOf } from "../lib/project-threads";
import { SELECTED_WORK } from "../lib/editorial";
import { projects } from "../lib/site";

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

test("editorial: selected work names real projects, two from each thread, with a note on each", () => {
  const slugs = new Set(projects.map((p) => p.slug));
  const picked = SELECTED_WORK.map((x) => x.slug);
  assert.equal(new Set(picked).size, picked.length, "no duplicate picks");
  for (const { slug, note } of SELECTED_WORK) {
    assert.ok(slugs.has(slug), `${slug} is not a project`);
    assert.ok(note.trim().length > 30, `${slug} needs a real note`);
  }
  for (const thread of THREADS) {
    const count = SELECTED_WORK.filter((x) => PROJECT_THREAD[x.slug] === thread.slug).length;
    assert.equal(count, 2, `${thread.name} should have two selected projects`);
  }
});
