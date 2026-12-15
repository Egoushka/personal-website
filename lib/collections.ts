import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * Collections: a reader's question and the posts and methods that answer it, in
 * reading order (ADR 0015).
 *
 * A post is dated and stays as written. A collection is the way in: it starts
 * from what a reader wants to do, says why each post comes where it does, and
 * lists the methods that hold the current advice. A post may sit in more than
 * one. The rules are scripts/validate-content.mjs; this reads the files as they are.
 *
 * Reads the filesystem: never import it from a client component.
 */
const COLLECTIONS_DIR = path.join(process.cwd(), "content", "collections");

export type CollectionEntry = {
  /** Slug of a published post. */
  slug: string;
  /** Why this post comes here, in a line the reader can use to skip or stop. */
  note: string;
};

export type CollectionMeta = {
  slug: string;
  title: string;
  /** The reader's own question, in the first person. */
  question: string;
  /** Up to 160 characters, for the search snippet and the card. */
  description: string;
  /** In reading order. */
  posts: CollectionEntry[];
  /** Slugs of methods that hold the current advice for this question. */
  methods: string[];
};

export type Collection = CollectionMeta & { content: string };

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

const entriesOf = (value: unknown): CollectionEntry[] =>
  Array.isArray(value)
    ? value.map((e) => {
        const o = (e && typeof e === "object" ? e : {}) as Record<string, unknown>;
        return { slug: String(o.slug ?? ""), note: String(o.note ?? "") };
      })
    : [];

/** One collection's file, parsed as-is: a file the validator would reject still reads. */
export function parseCollection(slug: string, raw: string): Collection {
  const { data, content } = matter(raw);
  return {
    slug,
    title: String(data.title ?? slug),
    question: String(data.question ?? ""),
    description: String(data.description ?? ""),
    posts: entriesOf(data.posts),
    methods: strings(data.methods),
    content,
  };
}

export function getCollectionSlugs(): string[] {
  if (!fs.existsSync(COLLECTIONS_DIR)) return [];
  return fs
    .readdirSync(COLLECTIONS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

export function getCollection(slug: string): Collection {
  return parseCollection(slug, fs.readFileSync(path.join(COLLECTIONS_DIR, `${slug}.md`), "utf8"));
}

/** The longer path first: it covers more of the site, so it is the better way in. Then by title. */
export function byLength(a: CollectionMeta, b: CollectionMeta): number {
  return b.posts.length - a.posts.length || a.title.localeCompare(b.title) || a.slug.localeCompare(b.slug);
}

export function getAllCollections(): Collection[] {
  return getCollectionSlugs().map(getCollection).sort(byLength);
}

/** The collections a post sits in, for the "Part of" line under it. */
export function collectionsOf(post: string, all: CollectionMeta[]): CollectionMeta[] {
  return all.filter((c) => c.posts.some((e) => e.slug === post));
}

export function getPostCollections(post: string): CollectionMeta[] {
  return collectionsOf(post, getAllCollections());
}

/**
 * The post after `post` in `collection`, or undefined at the end of the path or
 * when the post is not in it. Pure, so tests can hand it a collection.
 */
export function nextInPath(collection: CollectionMeta, post: string): CollectionEntry | undefined {
  const i = collection.posts.findIndex((e) => e.slug === post);
  return i === -1 ? undefined : collection.posts[i + 1];
}
