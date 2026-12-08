/**
 * What shipped across the public products, from each repository's GitHub
 * releases. `npm run changelog` writes content/changelog/releases.json; the
 * build only reads it, so a static export never calls GitHub.
 *
 * Pure functions here; the file read is `getChangelog()`, the one fs touch.
 */
import fs from "node:fs";
import path from "node:path";

export type Release = {
  tag: string;
  name: string;
  /** ISO timestamp from GitHub, UTC. Pages print the day only. */
  publishedAt: string;
  url: string;
  prerelease: boolean;
  /** The release notes as GitHub holds them, whitespace-trimmed. Markdown. */
  body: string;
};

export type ProductReleases = {
  slug: string;
  repo: string;
  /** Newest first. Empty for a product that has not published a release. */
  releases: Release[];
  /** Present, and only, when `releases` is empty: the data says so rather than dropping the product. */
  note?: "no releases yet";
};

export type Changelog = { products: ProductReleases[] };

export type Entry = Release & { slug: string; repo: string };

/** The subset of GitHub's release object this reads. */
export type GitHubRelease = {
  tag_name: string;
  name: string | null;
  published_at: string | null;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
  body: string | null;
};

const FILE = path.join(process.cwd(), "content", "changelog", "releases.json");

let cached: Changelog | undefined;
export function getChangelog(): Changelog {
  cached ??= JSON.parse(fs.readFileSync(FILE, "utf8")) as Changelog;
  return cached;
}

/** `https://github.com/owner/repo` → `owner/repo`; anything else is not a GitHub repository. */
export function repoOf(href: string): string | null {
  const hit = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)\/?$/.exec(href);
  return hit ? `${hit[1]}/${hit[2]}` : null;
}

/** Newest first; a tie (two releases in one second) falls back to the tag, descending. */
export function byNewest(a: { publishedAt: string; tag: string }, b: { publishedAt: string; tag: string }): number {
  if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
  return b.tag.localeCompare(a.tag, "en", { numeric: true });
}

/** GitHub's release list as the file stores it: drafts are not releases, the rest newest first. */
export function toReleases(raw: GitHubRelease[]): Release[] {
  return raw
    .filter((r) => !r.draft && r.published_at)
    .map((r) => ({
      tag: r.tag_name,
      name: (r.name ?? "").trim() || r.tag_name,
      publishedAt: r.published_at!,
      url: r.html_url,
      prerelease: r.prerelease,
      body: (r.body ?? "").trim(),
    }))
    .sort(byNewest);
}

/** One product's record, with the "no releases yet" note when there is nothing to list. */
export function productRecord(slug: string, repo: string, releases: Release[]): ProductReleases {
  return releases.length > 0 ? { slug, repo, releases } : { slug, repo, releases: [], note: "no releases yet" };
}

/** Every release of every product (or of one), newest first. */
export function entries(log: Changelog, slug?: string): Entry[] {
  return log.products
    .filter((p) => slug === undefined || p.slug === slug)
    .flatMap((p) => p.releases.map((r) => ({ ...r, slug: p.slug, repo: p.repo })))
    .sort(byNewest);
}

/** Consecutive entries by UTC month, `"2026-12"`, in the order given. */
export function groupByMonth<T extends { publishedAt: string }>(list: T[]): { month: string; items: T[] }[] {
  const groups: { month: string; items: T[] }[] = [];
  for (const item of list) {
    const month = item.publishedAt.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
}

export function latestRelease(log: Changelog, slug: string): Release | undefined {
  return log.products.find((p) => p.slug === slug)?.releases[0];
}

/** The tag of each product's newest release: the entries shown open, the rest folded. */
export function newestTags(log: Changelog): Set<string> {
  return new Set(log.products.flatMap((p) => (p.releases[0] ? [`${p.slug}@${p.releases[0].tag}`] : [])));
}

/**
 * The notes as a page shows them: a release tool's first line is often a
 * heading that repeats the version (`## [0.19.41](…compare…) (2026-12-07)`),
 * which the entry's own header already says. That heading goes; nothing else.
 */
export function notesForDisplay(body: string, tag: string): string {
  const version = tag.replace(/^v/, "");
  const lines = body.split("\n");
  const first = lines.findIndex((l) => l.trim() !== "");
  if (first === -1) return "";
  if (/^#{1,6}\s/.test(lines[first]) && version && lines[first].includes(version)) {
    return lines.slice(first + 1).join("\n").trim();
  }
  return body;
}

/**
 * A link in release notes was written for GitHub: `/owner/repo/pull/1` or
 * `#section` means GitHub's page, not this site's. Resolved against the
 * release's own URL, so it works on a page here and in a feed reader.
 */
export function resolveReleaseHref(href: string, releaseUrl: string): string {
  try {
    return new URL(href, releaseUrl).toString();
  } catch {
    return href;
  }
}
