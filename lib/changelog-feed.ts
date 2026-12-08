import { Feed } from "feed";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import { site, projects } from "./site";
import { entries, resolveReleaseHref, type Changelog } from "./changelog";

type HastNode = { type: string; properties?: Record<string, unknown>; children?: HastNode[] };

/** Every href and src resolved against the release's page: a feed reader has no base URL. */
function releaseLinks(releaseUrl: string) {
  return () => (tree: HastNode) => {
    const visit = (node: HastNode) => {
      for (const attr of ["href", "src"] as const) {
        const value = node.properties?.[attr];
        if (typeof value === "string") node.properties![attr] = resolveReleaseHref(value, releaseUrl);
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

/**
 * Release notes as HTML for a feed reader: the posts feed's pipeline (lib/feed.ts)
 * without figures, which release notes do not use, and with links resolved
 * against GitHub, where the notes were written. Raw HTML in the notes is dropped,
 * as remark-rehype does by default.
 */
export function releaseHtml(markdown: string, releaseUrl: string): string {
  return String(
    unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(releaseLinks(releaseUrl)).use(rehypeStringify).processSync(markdown),
  );
}

const nameOf = (slug: string) => projects.find((p) => p.slug === slug)?.name ?? slug;

/** /changelog.xml: every release of every public product, newest first, in Atom. */
export function buildChangelogFeed(log: Changelog): Feed {
  const items = entries(log);
  const author = { name: site.name, email: site.email, link: site.url };
  const feed = new Feed({
    title: `${site.name}: what's new`,
    description: "Releases across the public products, from each project's GitHub releases.",
    id: `${site.url}/changelog/`,
    link: `${site.url}/changelog/`,
    language: "en",
    copyright: `© ${new Date().getFullYear()} ${site.name}`,
    updated: items[0] ? new Date(items[0].publishedAt) : undefined,
    feedLinks: { atom: `${site.url}/changelog.xml` },
    author,
  });
  for (const r of items) {
    const name = nameOf(r.slug);
    feed.addItem({
      title: `${name} ${r.tag}`,
      id: r.url,
      link: r.url,
      content: r.body ? releaseHtml(r.body, r.url) : `<p>No notes were written for this release.</p>`,
      date: new Date(r.publishedAt),
      published: new Date(r.publishedAt),
      category: [{ name }],
      author: [author],
    });
  }
  return feed;
}
