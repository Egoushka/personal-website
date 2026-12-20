import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("docs actions send the action, page and AI tool", () => {
  const src = read("components/DocActions.tsx");
  for (const name of ["doc-copy-md", "doc-view-md", "doc-ask-ai", "doc-report"]) {
    assert.match(src, new RegExp(`data-umami-event="${name}"`), name);
  }
  assert.match(src, /data-umami-event-from=\{href\}/);
  assert.match(src, /data-umami-event-with="chatgpt"/);
  assert.match(src, /data-umami-event-with="claude"/);
});

test("forms count a submit and listmonk acceptance separately", () => {
  const subscribe = read("components/SubscribeForm.tsx");
  assert.match(subscribe, /data-umami-event="subscribe"/);
  assert.match(subscribe, /if \(res\.ok\) \{[\s\S]*?track\("subscribe-sent", \{ from \}\);[\s\S]*?identify\(email\);/);

  const waitlist = read("components/WaitlistForm.tsx");
  assert.match(waitlist, /data-umami-event="waitlist-submit"/);
  assert.match(waitlist, /track\("waitlist-signup", \{ product: product\.event \}\)/);
  assert.match(waitlist, /track\("waitlist-pay", \{ product: product\.event, answer: pay \}\)/);
  assert.match(waitlist, /identify\(email\)/);
  assert.doesNotMatch(waitlist, /track\("waitlist-submit"/);

  const mira = read("components/MiraForm.tsx");
  assert.match(mira, /track\("mira-submit"\)/);
  assert.match(mira, /if \(res\.ok\) \{[\s\S]*?track\("mira-sent"\);[\s\S]*?identify\(email\);/);
  assert.doesNotMatch(mira, /data-umami-event="mira-submit"/);
});

test("the radar checker reports the manifest shape once and never its text", () => {
  const src = read("components/RadarChecker.tsx");
  assert.match(src, /waymark\?\.track\(/);
  assert.match(src, /"radar-check",\s*\{ kind: result\.kind, packages: result\.packages\.length, hits: result\.hits\.length \},/s);
  assert.match(src, /reported\.current = true/);
  assert.doesNotMatch(src, /radar-check",[^}]*text/);
});

test("filters report the chosen filter value", () => {
  const posts = read("components/PostFilter.tsx");
  assert.match(posts, /data-umami-event="filter-posts"/);
  assert.match(posts, /data-umami-event-sort|data-umami-event="sort-posts"/);
  const projects = read("components/ProjectFilter.tsx");
  assert.match(projects, /data-umami-event="filter-projects"/);
  assert.match(projects, /data-umami-event="filter-projects-public"/);
  const products = read("components/ProductList.tsx");
  assert.match(products, /data-umami-event="filter-products"/);
});
