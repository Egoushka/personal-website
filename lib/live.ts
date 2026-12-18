import fs from "node:fs";
import path from "node:path";
import { getAllPosts } from "./posts";
import { entries, getChangelog } from "./changelog";
import { MAX_ITEMS, WINDOW_DAYS, postItems, sinceDate, sortItems, validNow } from "./now.mjs";

export type FeedItem = {
  kind: "merged" | "release" | "nuget" | "post";
  /** YYYY-MM-DD. */
  date: string;
  repo: string;
  title: string;
  href: string;
};

export type Feed = {
  /** When the remote half was read, ISO; null when no source answered. */
  generated: string | null;
  since: string;
  /** Merged PRs in the window, as GitHub counts them (the list below is capped). */
  mergedPrs: number;
  counts: { release: number; nuget: number; post: number };
  items: FeedItem[];
};

/**
 * The one feed: /now/, /changelog/ and /lab/'s tiles folded into a single
 * page (website-rework slice 3). Build time only: public/live.json is written
 * by scripts/live.mjs (GitHub, NuGet); releases come from
 * content/changelog/releases.json, the complete per-product history, so a
 * release is never also counted from GitHub's events feed — one source per
 * fact, not two. Posts come from content/posts. Absent or malformed means an
 * empty remote half, never an error.
 */
export function getFeed(buildDate = new Date()): Feed {
  let remote: { generated: string | null; since: string | null; mergedPrs: number; items: FeedItem[] } = {
    generated: null, since: null, mergedPrs: 0, items: [],
  };
  try {
    const doc = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "live.json"), "utf8"));
    if (validNow({ ...doc, generated: doc.generated ?? "" }) && doc.generated) remote = doc;
  } catch {}
  const since = sinceDate(buildDate, WINDOW_DAYS);
  const posts = postItems(getAllPosts(), since) as FeedItem[];
  const releases: FeedItem[] = entries(getChangelog())
    .filter((r) => r.publishedAt.slice(0, 10) >= since)
    .map((r) => ({
      kind: "release",
      date: r.publishedAt.slice(0, 10),
      repo: r.slug,
      title: r.name !== r.tag && !r.name.includes(r.tag.replace(/^v/, "")) ? r.name : r.tag,
      href: r.url,
    }));
  const remoteWithoutReleases = remote.items.filter((i) => i.date >= since && i.kind !== "release");
  const all = sortItems([...remoteWithoutReleases, ...releases, ...posts]) as FeedItem[];
  const count = (k: FeedItem["kind"]) => all.filter((i) => i.kind === k).length;
  return {
    generated: remote.generated,
    since,
    mergedPrs: remote.mergedPrs,
    counts: { release: count("release"), nuget: count("nuget"), post: count("post") },
    items: all.slice(0, MAX_ITEMS),
  };
}
