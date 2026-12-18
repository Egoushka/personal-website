import { test } from "node:test";
import assert from "node:assert/strict";
import { collectLive, commitRow, feedRows, isNoise, publicByPush, releaseRow, releaseRows, validLive } from "../lib/live.mjs";

const NOW = new Date("2026-12-14T12:00:00Z");
const repo = (name: string, pushed: string, extra: object = {}) => ({
  full_name: `Egoushka/${name}`, fork: false, private: false, archived: false, owner: { login: "Egoushka" },
  default_branch: "main", pushed_at: pushed, ...extra,
});
const commit = (sha: string, message: string, at: string) => ({ sha: sha.padEnd(40, "0"), commit: { message, committer: { date: at } } });

const REPOS = [
  repo("old", "2026-10-01T00:00:00Z"),
  repo("hot", "2026-12-14T11:00:00Z"),
  repo("warm", "2026-12-13T09:00:00Z"),
  repo("hidden", "2026-12-14T11:30:00Z", { private: true }),
  repo("forked", "2026-12-14T11:30:00Z", { fork: true }),
];
const COMMITS: Record<string, unknown[]> = {
  hot: [
    commit("aaaaaaa1", "feat: newest\n\nbody", "2026-12-14T11:00:00Z"),
    commit("aaaaaaa2", "chore(main): release 1.2.3", "2026-12-14T10:30:00Z"),
    commit("aaaaaaa3", "fix: second", "2026-12-14T10:00:00Z"),
    commit("aaaaaaa4", "fix: third, over the per-repo limit", "2026-12-14T09:00:00Z"),
  ],
  warm: [commit("bbbbbbb1", "docs: warm", "2026-12-13T09:00:00Z")],
  old: [commit("ccccccc1", "docs: old", "2026-12-13T09:00:00Z")],
};
const RELEASES: Record<string, unknown[]> = {
  hot: [
    { tag_name: "v1.3.0", name: "1.3.0", published_at: "2026-12-14T10:30:00Z", html_url: "https://github.com/Egoushka/hot/releases/tag/v1.3.0", draft: false },
    { tag_name: "v1.2.9", name: "", published_at: "2026-12-10T10:30:00Z", html_url: "https://github.com/Egoushka/hot/releases/tag/v1.2.9", draft: false },
    { tag_name: "v9", name: "draft", published_at: null, html_url: "https://github.com/Egoushka/hot/releases/tag/v9", draft: true },
  ],
  warm: [{ tag_name: "v0.2.0", name: "v0.2.0", published_at: "2026-12-13T08:00:00Z", html_url: "https://github.com/Egoushka/warm/releases/tag/v0.2.0" }],
};

function fake(overrides: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const fetchJson = async (url: string) => {
    calls.push(url);
    for (const [k, v] of Object.entries(overrides)) if (url.includes(k)) { if (v instanceof Error) throw v; return v; }
    if (url.includes("/users/Egoushka/repos")) return REPOS;
    const m = url.match(/repos\/Egoushka\/([^/]+)\/commits/);
    if (m) return COMMITS[m[1]] ?? [];
    const r = url.match(/repos\/Egoushka\/([^/]+)\/releases\?/);
    if (r) return RELEASES[r[1]] ?? [];
    if (url.includes("search/issues")) return { total_count: 976 };
    if (url.includes("/releases/latest")) return { tag_name: "v0.19.59" };
    if (url.includes("nuget.org")) return { data: [{ id: "Attest", version: "1.2.1", totalDownloads: 770 }] };
    throw new Error(`unexpected ${url}`);
  };
  return { fetchJson, calls };
}

test("a commit row keeps a short hash, the first line and a UTC time, nothing else", () => {
  const r = commitRow("hot", COMMITS.hot[0] as never);
  assert.deepEqual(r, { repo: "hot", sha: "aaaaaaa", message: "feat: newest", at: "2026-12-14T11:00:00Z" });
  assert.equal(commitRow("../x", COMMITS.hot[0] as never), null);
  assert.equal(commitRow("hot", { sha: "zz", commit: { message: "m", committer: { date: "2026-12-14T11:00:00Z" } } } as never), null);
  assert.equal(commitRow("hot", commit("aaaaaaa", "m", "not a date") as never), null);
});

test("release bots and dependency bumps are not shipping", () => {
  assert.equal(isNoise("chore(main): release 0.19.59"), true);
  assert.equal(isNoise("build(deps): Bump x from 1 to 2"), true);
  assert.equal(isNoise("ci: pin CodeQL actions"), false);
});

test("only public non-fork repositories are read, newest push first", () => {
  assert.deepEqual(publicByPush(REPOS as never).map((r: { full_name: string }) => r.full_name), ["Egoushka/hot", "Egoushka/warm", "Egoushka/old"]);
});

test("the feed is the newest commits, at most PER_REPO from one repository", async () => {
  const { fetchJson } = fake();
  const { rows } = await feedRows({ repos: publicByPush(REPOS as never), wanted: [], fetchJson });
  assert.deepEqual(rows.map((r: { sha: string }) => r.sha), ["aaaaaaa", "aaaaaaa", "bbbbbbb", "ccccccc"]);
  assert.equal(rows.filter((r: { repo: string }) => r.repo === "hot").length, 2);
  assert.ok(!rows.some((r: { message: string }) => /release/.test(r.message)));
});

test("a repository pushed before the panel's last row is not read at all", async () => {
  const { fetchJson, calls } = fake();
  await feedRows({ repos: publicByPush(REPOS as never), wanted: [], fetchJson, rows: 2 });
  assert.ok(!calls.some((u) => u.includes("/old/")));
});

test("a product repository is read even when it is too old for the feed", async () => {
  const { fetchJson } = fake();
  const { byRepo } = await feedRows({ repos: publicByPush(REPOS as never), wanted: ["old"], fetchJson, rows: 2 });
  assert.equal(byRepo.old.message, "docs: old");
});

test("releases carry a tag, title, time and GitHub URL, drafts dropped", () => {
  const r = releaseRow("hot", RELEASES.hot[0]);
  assert.deepEqual(r, { repo: "hot", tag: "v1.3.0", name: "1.3.0", at: "2026-12-14T10:30:00Z", url: "https://github.com/Egoushka/hot/releases/tag/v1.3.0" });
  assert.equal(releaseRow("hot", RELEASES.hot[2]), null);
  assert.equal(releaseRow("hot", { tag_name: "v1", published_at: "2026-01-01T00:00:00Z", html_url: "http://example.com/x" }), null);
  assert.equal(releaseRow("../x", RELEASES.hot[0]), null);
});

test("releaseRows keeps the newest rows, at most PER_REPO_RELEASES per repository", async () => {
  const { fetchJson } = fake();
  const rows = await releaseRows({ repos: publicByPush(REPOS as never), fetchJson });
  assert.deepEqual(rows.map((r: { tag: string }) => r.tag), ["v1.3.0", "v0.2.0", "v1.2.9"]);
});

test("collectLive stamps every block with the moment it was read", async () => {
  const { fetchJson } = fake();
  const { doc, errors } = await collectLive({ fetchJson, wanted: ["old"], now: NOW });
  assert.deepEqual(errors, []);
  assert.equal(doc.generated, "2026-12-14T12:00:00Z");
  assert.deepEqual(doc.chargehand, { at: doc.generated, prs: 976, version: "0.19.59" });
  assert.deepEqual(doc.attest, { at: doc.generated, version: "1.2.1", downloads: 770 });
  assert.equal(doc.feed!.at, doc.generated);
  assert.equal(validLive(doc), true);
});

test("collectLive with releases includes release rows", async () => {
  const { fetchJson } = fake();
  const { doc, errors } = await collectLive({ fetchJson, now: NOW, releases: true });
  assert.deepEqual(errors, []);
  assert.equal(doc.releases!.at, doc.generated);
  assert.deepEqual(doc.releases!.rows.map((r: { tag: string }) => r.tag), ["v1.3.0", "v0.2.0", "v1.2.9"]);
  assert.equal(validLive(doc), true);
});

test("a block that fails is carried from the last deploy with its own old time, never invented", async () => {
  const first = (await collectLive({ fetchJson: fake().fetchJson, now: new Date("2026-12-10T05:00:00Z") })).doc;
  const { fetchJson } = fake({ "search/issues": new Error("403 rate limited"), "nuget.org": new Error("503") });
  const { doc, errors } = await collectLive({ fetchJson, previous: first, now: NOW });
  assert.equal(errors.length, 2);
  assert.equal(doc.chargehand!.at, "2026-12-10T05:00:00Z");
  assert.equal(doc.attest!.at, "2026-12-10T05:00:00Z");
  assert.equal(doc.feed!.at, "2026-12-14T12:00:00Z");
});

test("with no source and no earlier file the blocks are absent, not zero", async () => {
  const down = async () => { throw new Error("offline"); };
  const { doc, errors } = await collectLive({ fetchJson: down, now: NOW });
  assert.equal(errors.length, 3);
  assert.deepEqual(Object.keys(doc), ["generated"]);
  assert.equal(validLive(doc), true);
});

test("a malformed answer is an error, not a figure", async () => {
  const { doc, errors } = await collectLive({ fetchJson: fake({ "search/issues": { total_count: "many" }, "/releases/latest": {}, "nuget.org": { data: [] } }).fetchJson, now: NOW });
  assert.equal(errors.length, 2);
  assert.equal(doc.chargehand, undefined);
  assert.equal(doc.attest, undefined);
});

test("validLive refuses a negative count, a bad hash and a missing stamp", () => {
  const good = { generated: "2026-12-14T12:00:00Z", chargehand: { at: "2026-12-14T12:00:00Z", prs: 1, version: "0.1.0" } };
  assert.equal(validLive(good), true);
  assert.equal(validLive({ ...good, chargehand: { ...good.chargehand, prs: -1 } }), false);
  assert.equal(validLive({ ...good, feed: { at: good.generated, rows: [{ repo: "a", sha: "xyz", message: "m", at: good.generated }], latest: {} } }), false);
  assert.equal(validLive({ ...good, releases: { at: good.generated, rows: [{ repo: "a", tag: "v1", name: "v1", at: good.generated, url: "https://github.com/Egoushka/a/releases/tag/v1" }] } }), true);
  assert.equal(validLive({ ...good, releases: { at: good.generated, rows: [{ repo: "a", tag: "v1", name: "v1", at: good.generated, url: "javascript:alert(1)" }] } }), false);
  assert.equal(validLive({ chargehand: good.chargehand }), false);
  assert.equal(validLive(null), false);
});
