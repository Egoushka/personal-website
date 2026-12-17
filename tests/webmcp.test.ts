import { test } from "node:test";
import assert from "node:assert/strict";
import { buildManifest, buildPosts, STATUS_MAX_AGE_HOURS } from "../lib/webmcp";
import { MAX_AGE_HOURS } from "../lib/status";
import { getAllSlugs } from "../lib/posts";
import { ALL_TOPICS } from "../lib/topics";
import * as web from "../public/webmcp.js";
const { tools, register, plain } = web as any;

const m = buildManifest();
const NOW = Date.parse("2026-09-27T12:00:00Z");
const calls: string[] = [];
const env = {
  json: async (u: string) => {
    calls.push(u);
    if (u === "/webmcp-posts.json") return buildPosts();
    if (u === "/status.json") return { generated: new Date(NOW - 36e5).toISOString(), containers: 3 };
    return m;
  },
  search: async (q: string, n: number) => (q === "none" ? null : [{ title: "a", url: "u", excerpt: "e" }, { title: "b", url: "v", excerpt: "f" }].slice(0, n)),
  now: () => NOW,
};
const tool = (name: string) => tools(m, env).find((t: { name: string }) => t.name === name);
// What the agent gets: the platform JSON-serializes whatever `execute` resolves to.
const served = async (t: { execute: (a?: object) => unknown }, args?: object) => JSON.parse(JSON.stringify(await t.execute(args)));
const run = async (name: string, args?: object) => served(tool(name), args);

test("the manifest is built from the posts and topics, and the status age matches the pages", () => {
  assert.deepEqual(m.posts.map((p) => p.slug).sort(), getAllSlugs().sort());
  assert.deepEqual(m.topics.map((t) => t.slug), ALL_TOPICS);
  assert.equal(STATUS_MAX_AGE_HOURS, MAX_AGE_HOURS);
  assert.ok(m.posts.every((p) => p.url.startsWith("http") && p.url.endsWith("/")));
});

test("five tools, all read-only, names legal for the spec", () => {
  const ts = tools(m, env);
  assert.deepEqual(ts.map((t: { name: string }) => t.name), ["search_site", "list_posts", "get_post", "get_status", "contact"]);
  for (const t of ts) {
    assert.match(t.name, /^[A-Za-z0-9_.-]{1,128}$/);
    assert.ok(t.description && t.annotations.readOnlyHint === true);
  }
});

test("list_posts filters by kind and topic", async () => {
  assert.equal((await run("list_posts")).length, m.posts.length);
  const kind = m.posts.find((p) => p.kind)!.kind;
  assert.ok((await run("list_posts", { kind })).every((p: { kind: string }) => p.kind === kind));
  assert.deepEqual(await run("list_posts", { topic: "no-such" }), []);
});

test("get_post returns markdown or plain text, and an error for an unknown slug", async () => {
  const slug = m.posts[0].slug;
  const md = await run("get_post", { slug });
  assert.equal(md.body, buildPosts()[slug]);
  const txt = await run("get_post", { slug, format: "text" });
  assert.ok(!/^#{1,6}\s/m.test(txt.body) && !txt.body.includes("```"));
  assert.match((await run("get_post", { slug: "nope" })).error, /No post/);
});

test("plain strips links, headings and fences", () => {
  assert.equal(plain("## Hi\n[a **b**](/x) `c`\n```js\nx\n```"), "Hi\na b c\n\nx");
});

test("get_status is unavailable when stale or missing", async () => {
  assert.equal((await run("get_status")).containers, 3);
  const stale = { ...env, json: async () => ({ generated: new Date(NOW - 49 * 36e5).toISOString() }) };
  assert.equal((await served(tools(m, stale).find((t: { name: string }) => t.name === "get_status"))).available, false);
  const gone = { ...env, json: async () => { throw new Error("404"); } };
  assert.equal((await served(tools(m, gone).find((t: { name: string }) => t.name === "get_status"))).available, false);
});

test("search_site caps results and reports a missing index", async () => {
  assert.equal((await run("search_site", { query: "x", limit: 1 })).length, 1);
  assert.match((await run("search_site", { query: "none", limit: 2 })).error, /not available/);
});

test("contact sends nothing: it returns the address and a prefilled mailto", async () => {
  const c = await run("contact", { subject: "Hi there", message: "a&b" });
  assert.equal(c.sent, false);
  assert.equal(c.mailto, `mailto:${m.contact.email}?subject=Hi%20there&body=a%26b`);
});

test("register registers every tool and survives a refused one", async () => {
  const got: string[] = [];
  await register({ registerTool: async (t: { name: string }) => { if (t.name === "list_posts") throw new Error("dup"); got.push(t.name); } }, env);
  assert.equal(got.length, 4);
});

// The JSON Schema subset the tools use: type, enum, properties, required, items, anyOf.
function conforms(v: unknown, s: any): boolean {
  if (s.anyOf) return s.anyOf.some((x: any) => conforms(v, x));
  if (s.enum && !s.enum.includes(v)) return false;
  const kind = Array.isArray(v) ? "array" : v === null ? "null" : Number.isInteger(v) ? "integer" : typeof v;
  if (s.type && s.type !== kind && !(s.type === "number" && kind === "integer")) return false;
  if (kind === "array" && s.items) return (v as unknown[]).every((x) => conforms(x, s.items));
  if (kind === "object") {
    const o = v as Record<string, unknown>;
    if ((s.required ?? []).some((k: string) => !(k in o))) return false;
    return Object.entries(s.properties ?? {}).every(([k, ps]) => !(k in o) || conforms(o[k], ps));
  }
  return true;
}

test("every input property is described and every tool declares the shape it returns", () => {
  for (const t of tools(m, env)) {
    for (const [k, p] of Object.entries(t.inputSchema.properties ?? {})) assert.ok((p as any).description, `${t.name}.${k} has no description`);
    assert.ok(t.outputSchema, `${t.name} has no outputSchema`);
  }
});

test("what each tool returns conforms to its outputSchema, errors included", async () => {
  const slug = m.posts[0].slug;
  const stale = { ...env, now: () => NOW + 1e12 };
  const cases: [string, object | undefined, typeof env][] = [
    ["search_site", { query: "x", limit: 2 }, env],
    ["search_site", { query: "none", limit: 2 }, env],
    ["list_posts", {}, env],
    ["get_post", { slug }, env],
    ["get_post", { slug, format: "text" }, env],
    ["get_post", { slug: "nope" }, env],
    ["get_status", undefined, env],
    ["get_status", undefined, stale],
    ["contact", { subject: "s", message: "m" }, env],
  ];
  for (const [name, args, e] of cases) {
    const t = tools(m, e).find((x: { name: string }) => x.name === name);
    const out = await served(t, args);
    assert.notEqual(typeof out, "string", `${name} returns a pre-serialized string; the platform serializes it again`);
    assert.ok(conforms(out, t.outputSchema), `${name}(${JSON.stringify(args)}) does not match its outputSchema: ${JSON.stringify(out).slice(0, 200)}`);
  }
});
