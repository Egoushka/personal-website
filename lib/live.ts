import fs from "node:fs";
import path from "node:path";
import { validLive, type CommitRow, type LiveDoc, type ReleaseRow } from "./live.mjs";
import { getAllPosts } from "./posts";

export type { CommitRow, LiveDoc, ReleaseRow };

export type ShippedKind = "commit" | "release" | "post";

export type ShippedItem = {
  kind: ShippedKind;
  /** UTC day, YYYY-MM-DD. */
  date: string;
  /** Full ISO timestamp. */
  at: string;
  title: string;
  href: string;
  repo?: string;
};

export type PostLite = { slug: string; title: string; date: string; updated?: string };

/**
 * Build time only: public/live.json is written by scripts/live.mjs (public
 * GitHub commits, releases, and the aggregate figures). Absent or malformed
 * means an empty remote half, never an error.
 */
export function getLive(): LiveDoc | null {
  try {
    const doc = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "live.json"), "utf8"));
    return validLive(doc) ? doc : null;
  } catch {
    return null;
  }
}

/**
 * One shipped feed from the live document and the site's own posts. Pure so
 * tests can pass a fixture document and a fixed clock; no network.
 */
export function buildShipped({
  live,
  posts = [],
  now = new Date(),
  days = 30,
  limit = 40,
}: {
  live: LiveDoc | null;
  posts?: PostLite[];
  now?: Date;
  days?: number;
  limit?: number;
}): ShippedItem[] {
  const since = new Date(now.getTime() - days * 864e5).toISOString().slice(0, 10);
  const items: ShippedItem[] = [];

  for (const r of live?.feed?.rows ?? []) {
    if (r.at.slice(0, 10) < since) continue;
    items.push({
      kind: "commit",
      date: r.at.slice(0, 10),
      at: r.at,
      title: r.message,
      href: `https://github.com/Egoushka/${r.repo}/commit/${r.sha}`,
      repo: r.repo,
    });
  }
  for (const r of live?.releases?.rows ?? []) {
    if (r.at.slice(0, 10) < since) continue;
    items.push({
      kind: "release",
      date: r.at.slice(0, 10),
      at: r.at,
      title: r.name && r.name !== r.tag ? `${r.tag} — ${r.name}` : r.tag,
      href: r.url,
      repo: r.repo,
    });
  }
  for (const p of posts) {
    const day = (p.updated ?? p.date).slice(0, 10);
    if (day < since) continue;
    items.push({
      kind: "post",
      date: p.date.slice(0, 10),
      at: `${p.date.slice(0, 10)}T00:00:00Z`,
      title: p.title,
      href: `/writing/${p.slug}/`,
    });
  }

  return items
    .sort((a, b) => b.at.localeCompare(a.at) || a.href.localeCompare(b.href))
    .slice(0, limit);
}

export function getShipped(now = new Date()): ShippedItem[] {
  return buildShipped({ live: getLive(), posts: getAllPosts() as PostLite[], now });
}
