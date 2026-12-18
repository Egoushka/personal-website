/**
 * The figures that used to be typed by hand (lib/shop.ts): the newest public
 * commits, each product's last commit, recent releases, chargehand's pull
 * requests and release, and Attest's NuGet downloads.
 *
 * Every block is read from GitHub or NuGet at build time and carries the
 * moment it was read (`at`), so a page can say how old each figure is. A block
 * that cannot be read is carried over from the last deployed file with its
 * *own* old `at`, or is absent; it is never filled with a typed value.
 *
 * Public only, three ways: the repository list is public non-fork repositories
 * of the owner, a commit is read only from a repository on that list, and the
 * document holds no more than a short hash, a first line and a time.
 *
 * `collectLive` takes `fetchJson`, so tests never touch the network.
 */
import { OWNER, publicRepos } from "./now.mjs";

/** Rows the feed shows, and the most one repository may fill: one busy repository must not be the whole panel. */
export const FEED_ROWS = 6;
export const PER_REPO = 2;
/** Release rows carried in the same document, and per repository. */
export const RELEASE_ROWS = 8;
export const PER_REPO_RELEASES = 2;
const MAX_MESSAGE = 140;
export const ATTEST_ID = "Attest";
export const CHARGEHAND_REPO = "chargehand";

const SHA = /^[0-9a-f]{7,40}$/;
const REPO = /^[A-Za-z0-9._-]+$/;
const TAG = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,40}$/;

const firstLine = (s) => {
  const t = String(s ?? "").split("\n")[0].replace(/\s+/g, " ").trim();
  return t.length > MAX_MESSAGE ? `${t.slice(0, MAX_MESSAGE - 1)}…` : t;
};

/** Release bots and dependency bumps say nothing about what I shipped. */
export const isNoise = (message) =>
  /^chore(\([^)]*\))?: release /.test(message) || /^(build|chore|ci|deps?)(\([^)]*\))?: [Bb]ump /.test(message);

export function commitRow(repo, c) {
  const sha = String(c?.sha ?? "").slice(0, 7);
  const at = c?.commit?.committer?.date ?? c?.commit?.author?.date;
  const message = firstLine(c?.commit?.message);
  if (!REPO.test(repo) || !SHA.test(sha) || !message || Number.isNaN(Date.parse(at))) return null;
  return { repo, sha, message, at: new Date(at).toISOString().replace(/\.\d{3}Z$/, "Z") };
}

export function releaseRow(repo, r) {
  const tag = String(r?.tag_name ?? "").trim();
  const at = r?.published_at;
  if (!REPO.test(repo) || !TAG.test(tag) || r?.draft || !at || Number.isNaN(Date.parse(at))) return null;
  if (typeof r?.html_url !== "string" || !/^https:\/\/github\.com\//.test(r.html_url)) return null;
  const name = String(r?.name ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_MESSAGE) || tag;
  return { repo, tag, name, at: new Date(at).toISOString().replace(/\.\d{3}Z$/, "Z"), url: r.html_url };
}

const newestFirst = (a, b) => b.at.localeCompare(a.at) || a.sha.localeCompare(b.sha);
const newestRelease = (a, b) => b.at.localeCompare(a.at) || a.repo.localeCompare(b.repo) || b.tag.localeCompare(a.tag);

/** Public, non-fork repositories, the most recently pushed first. */
export function publicByPush(repos) {
  const ok = publicRepos(repos);
  return repos
    .filter((r) => ok.has(r.full_name) && !r.archived && r.pushed_at)
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
}

/**
 * The newest rows across the repositories, at most PER_REPO from each. A
 * repository whose last push is older than the row the panel would drop cannot
 * contribute, so the walk stops there: the number of reads follows the data
 * instead of a fixed list.
 */
export async function feedRows({ repos, wanted, fetchJson, rows = FEED_ROWS }) {
  const byRepo = {};
  const feed = [];
  for (const r of repos) {
    const name = r.full_name.slice(OWNER.length + 1);
    const full = feed.length >= rows ? [...feed].sort(newestFirst)[rows - 1] : null;
    if (full && !wanted.includes(name) && r.pushed_at < full.at) continue;
    let list;
    try {
      list = await fetchJson(`https://api.github.com/repos/${r.full_name}/commits?per_page=${PER_REPO + 8}&sha=${encodeURIComponent(r.default_branch || "main")}`);
    } catch {
      continue;
    }
    const mine = (Array.isArray(list) ? list : []).map((c) => commitRow(name, c)).filter((c) => c && !isNoise(c.message));
    if (mine[0]) byRepo[name] = mine[0];
    feed.push(...mine.slice(0, PER_REPO));
  }
  return { rows: feed.sort(newestFirst).slice(0, rows), byRepo };
}

/** Newest releases across the repositories, skipping drafts and pre-releases without notes. */
export async function releaseRows({ repos, fetchJson, rows = RELEASE_ROWS }) {
  const out = [];
  for (const r of repos.slice(0, 12)) {
    const name = r.full_name.slice(OWNER.length + 1);
    let list;
    try {
      list = await fetchJson(`https://api.github.com/repos/${r.full_name}/releases?per_page=${PER_REPO_RELEASES + 3}`);
    } catch {
      continue;
    }
    const mine = (Array.isArray(list) ? list : []).map((x) => releaseRow(name, x)).filter(Boolean);
    out.push(...mine.slice(0, PER_REPO_RELEASES));
  }
  return out.sort(newestRelease).slice(0, rows);
}

export async function chargehandFigures(fetchJson, at) {
  const q = encodeURIComponent(`repo:${OWNER}/${CHARGEHAND_REPO} is:pr`);
  const [search, release] = await Promise.all([
    fetchJson(`https://api.github.com/search/issues?q=${q}&per_page=1`),
    fetchJson(`https://api.github.com/repos/${OWNER}/${CHARGEHAND_REPO}/releases/latest`),
  ]);
  const version = String(release?.tag_name ?? "").replace(/^v/, "");
  if (!Number.isInteger(search?.total_count) || search.total_count < 0 || !/^\d+\.\d+\.\d+/.test(version)) throw new Error("chargehand figures malformed");
  return { at, prs: search.total_count, version };
}

export async function attestFigures(fetchJson, at) {
  const res = await fetchJson(`https://azuresearch-usnc.nuget.org/query?q=packageid:${ATTEST_ID}&prerelease=false`);
  const p = (res?.data ?? []).find((d) => d.id === ATTEST_ID);
  if (!p || !Number.isInteger(p.totalDownloads) || p.totalDownloads < 0 || typeof p.version !== "string") throw new Error("attest figures malformed");
  return { at, version: p.version, downloads: p.totalDownloads };
}

/**
 * Each block is read on its own. `previous` is the last deployed document: a
 * block that fails here comes from it, still stamped with when it was read.
 * Releases are opt-in so the existing commit-only call keeps its network shape.
 * @returns {Promise<{doc: object, errors: string[]}>}
 */
export async function collectLive({ fetchJson, wanted = [], previous = null, now = new Date(), releases = false }) {
  const at = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const errors = [];
  const old = validLive(previous) ? previous : {};
  const doc = { generated: at };

  let repoList = null;
  let feed = null;
  try {
    const raw = await fetchJson(`https://api.github.com/users/${OWNER}/repos?type=owner&sort=pushed&per_page=100`);
    repoList = publicByPush(raw);
    const { rows, byRepo } = await feedRows({ repos: repoList, wanted, fetchJson });
    if (rows.length) feed = { at, rows, latest: byRepo };
  } catch (e) {
    errors.push(`commits: ${e.message}`);
  }
  const blocks = { feed, chargehand: null, attest: null };
  if (releases) {
    blocks.releases = null;
    if (repoList) {
      try {
        const rows = await releaseRows({ repos: repoList, fetchJson });
        if (rows.length) blocks.releases = { at, rows };
      } catch (e) {
        errors.push(`releases: ${e.message}`);
      }
    }
  }
  for (const [key, read] of [["chargehand", chargehandFigures], ["attest", attestFigures]]) {
    try {
      blocks[key] = await read(fetchJson, at);
    } catch (e) {
      errors.push(`${key}: ${e.message}`);
    }
  }
  for (const key of Object.keys(blocks)) {
    const block = blocks[key] ?? old[key] ?? null;
    if (block) doc[key] = block;
  }
  return { doc, errors };
}

const isoish = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
const count = (x) => Number.isInteger(x) && x >= 0;
const rowOk = (r) => !!r && REPO.test(r.repo) && SHA.test(r.sha) && typeof r.message === "string" && r.message.length > 0 && isoish(r.at);
const releaseOk = (r) =>
  !!r && REPO.test(r.repo) && TAG.test(r.tag) && typeof r.name === "string" && r.name.length > 0 && isoish(r.at) &&
  typeof r.url === "string" && /^https:\/\/github\.com\//.test(r.url);

/** The shape every consumer may rely on; an absent block is fine, a malformed one rejects the file. */
export function validLive(d) {
  if (!d || typeof d !== "object" || !isoish(d.generated)) return false;
  if (d.feed !== undefined && !(isoish(d.feed?.at) && Array.isArray(d.feed.rows) && d.feed.rows.every(rowOk) &&
    d.feed.latest && typeof d.feed.latest === "object" && Object.values(d.feed.latest).every(rowOk))) return false;
  if (d.releases !== undefined && !(isoish(d.releases?.at) && Array.isArray(d.releases.rows) && d.releases.rows.every(releaseOk))) return false;
  if (d.chargehand !== undefined && !(isoish(d.chargehand?.at) && count(d.chargehand.prs) && /^\d+\.\d+\.\d+/.test(String(d.chargehand.version)))) return false;
  if (d.attest !== undefined && !(isoish(d.attest?.at) && count(d.attest.downloads) && typeof d.attest.version === "string")) return false;
  return true;
}
