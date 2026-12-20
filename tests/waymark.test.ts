import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  VISITOR_COOKIE,
  WAYMARK_OFF_COOKIE,
  WAYMARK_REMEMBER,
  readVisitorId,
  visitorCookie,
} from "../lib/waymark";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const GOOD = "3f0c8a52-9b7e-4c1d-8a47-1d2e3f405162";

test("the visitor cookie is read only when it holds a well-formed id", () => {
  assert.equal(readVisitorId(`theme=dark; ${VISITOR_COOKIE}=${GOOD}; a=1`), GOOD);
  assert.equal(readVisitorId(`${VISITOR_COOKIE}=${GOOD}`), GOOD);
  assert.equal(readVisitorId(""), null);
  assert.equal(readVisitorId(`${VISITOR_COOKIE}=not-an-id`), null);
  assert.equal(readVisitorId(`x-${VISITOR_COOKIE}=${GOOD}`), null);
});

test("opting in writes a first-party, secure, 13-month cookie and opting out removes it", () => {
  const on = visitorCookie(GOOD);
  assert.match(on, new RegExp(`^${VISITOR_COOKIE}=${GOOD}; Max-Age=34128000; Path=/; SameSite=Lax; Secure$`));
  assert.match(visitorCookie(null), /Max-Age=0/);
});

test("the inline script introduces a remembered visitor to Waymark and does nothing otherwise", () => {
  const run = (cookie: string) => {
    const calls: string[] = [];
    const win: Record<string, unknown> = { waymark: { identify: (id: string) => calls.push(id) } };
    const listeners: Array<() => void> = [];
    new Function("window", "document", "addEventListener", WAYMARK_REMEMBER)(win, { cookie, readyState: "loading" }, (_: string, f: () => void) => listeners.push(f));
    listeners.forEach((f) => f());
    return calls;
  };
  assert.deepEqual(run(`${VISITOR_COOKIE}=${GOOD}`), [GOOD]);
  assert.deepEqual(run("theme=dark"), []);
});

test("the layout loads the first-party Waymark tracker and no Umami script or recorder", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /<script defer src="\/track\.js" \/>/);
  assert.match(layout, /WAYMARK_REMEMBER/);
  assert.doesNotMatch(layout, /\/s\/script\.js|\/s\/recorder\.js|umami\.lab|umamiBeforeSend/);
});

test("the Caddyfile sets the Waymark opt-out cookie and drops nothing else", async () => {
  const caddy = read("deploy/Caddyfile");
  assert.match(caddy, new RegExp(`handle /waymark-off\\*[\\s\\S]*?Set-Cookie "${WAYMARK_OFF_COOKIE}=1;`));
  assert.doesNotMatch(caddy, /handle \/umami-off/);
});

test("the first-visit prompt stays hidden for either opt-out cookie", () => {
  const src = read("components/RememberPrompt.tsx");
  assert.match(src, new RegExp(WAYMARK_OFF_COOKIE));
  assert.match(src, /umami-off/);
  assert.match(src, /CHOICE_KEY/);
});
