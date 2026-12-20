import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VISITOR_COOKIE, visitorCookie } from "../lib/waymark";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

test("the visitor cookie is first party, 13 months, Secure and Lax", () => {
  const c = visitorCookie(ID);
  assert.match(c, new RegExp(`^${VISITOR_COOKIE}=${ID};`));
  assert.match(c, /Max-Age=34128000/);
  assert.match(c, /Path=\/; SameSite=Lax; Secure$/);
  assert.doesNotMatch(c, /Domain=/);
});

test("forgetting removes the cookie", () => {
  assert.match(visitorCookie(null), /Max-Age=0/);
});

test("only the two consent components write document.cookie, and only in click handlers", () => {
  for (const f of ["components/RememberMe.tsx", "components/RememberPrompt.tsx"]) {
    const src = read(f);
    assert.match(src, /const remember = \(\) => \{[^}]*document\.cookie = visitorCookie\(/s, f);
    assert.match(src, /waymark\??\.identify\??\.\(/, f);
    const useEffectBody = src.match(/useEffect\(([\s\S]*?)\n  \}, \[\]\)|useEffect\(\(\) => [^\n]*/)?.[0] ?? "";
    assert.doesNotMatch(useEffectBody, /document\.cookie\s*=/, f);
  }
});

test("the card is never modal and declining writes no cookie", () => {
  const src = read("components/RememberPrompt.tsx");
  assert.doesNotMatch(src, /role="dialog"|aria-modal/);
  const decline = src.match(/const decline = \(\) => \{[\s\S]*?\n  \};/)?.[0] ?? "";
  assert.match(decline, /localStorage\.setItem/);
  assert.doesNotMatch(decline, /document\.cookie/);
});

test("the privacy page names the cookie, its life and the email link", () => {
  const src = read("app/privacy/page.tsx");
  assert.match(src, /visitor-id/);
  assert.match(src, /13 months/);
  assert.match(src, /links your\s+email address to this browser’s visit/);
  assert.match(src, /no session\s+recordings and no heatmaps/);
});

test("no other source file sets a cookie from the page", () => {
  const { readdirSync, statSync } = require("node:fs") as typeof import("node:fs");
  const hits: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(new URL(`../${d}`, import.meta.url))) {
      const p = `${d}/${n}`;
      if (statSync(new URL(`../${p}`, import.meta.url)).isDirectory()) walk(p);
      else if (/\.(tsx?|mjs)$/.test(n) && /document\.cookie\s*=[^=]/.test(read(p))) hits.push(p);
    }
  };
  for (const d of ["app", "components", "lib"]) walk(d);
  assert.deepEqual(hits.sort(), ["components/RememberMe.tsx", "components/RememberPrompt.tsx"]);
});
