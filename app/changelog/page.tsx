import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import ReleaseList, { ProductNav, productName } from "@/components/ReleaseList";
import { entries, getChangelog, newestTags } from "@/lib/changelog";
import { formatDay } from "@/lib/dates";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

const description =
  "Every release of every public product, newest first, with its notes: from each project's GitHub releases, read at build time.";

export const metadata: Metadata = pageMetadata({
  title: "What's new",
  description,
  path: "/changelog/",
  atomFeeds: [{ url: "/changelog.xml", title: `${site.name} — releases (Atom)` }],
});

/**
 * What shipped, across products, newest first (content/changelog/releases.json,
 * written by `npm run changelog`). A product with no release yet is named at the
 * end rather than dropped, so the list of products is complete.
 */
export default function ChangelogPage() {
  const log = getChangelog();
  const items = entries(log);
  const released = log.products.filter((p) => p.releases.length > 0);
  const unreleased = log.products.filter((p) => p.releases.length === 0);
  return (
    <Shell>
      <PageHead
        title="What's new"
        lede={
          <>
            Every release of every public product, newest first. Each product&apos;s latest release shows its notes; older ones
            fold them away. Follow along in{" "}
            <a href="/changelog.xml" className="link">
              the releases feed
            </a>
            .
          </>
        }
        figures={
          <>
            <span>{items.length} releases</span>{" "}
            <span>{released.length} products</span>{" "}
            {items[0] && <span>latest {formatDay(items[0].publishedAt)}</span>}
          </>
        }
      />
      <ProductNav products={released.map((p) => ({ slug: p.slug, count: p.releases.length }))} />
      <div className="pt-10 pb-16" data-pagefind-body>
        <ReleaseList items={items} open={newestTags(log)} />
      </div>
      {unreleased.length > 0 && (
        <section aria-labelledby="no-releases" className="border-t py-10" data-pagefind-ignore>
          <h2 id="no-releases" className="text-sm font-semibold text-muted-foreground">
            No releases yet
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {unreleased.map((p) => (
              <li key={p.slug}>
                <Link prefetch={false} href={`/changelog/${p.slug}/`} className="link inline-flex min-h-6 items-center">
                  {productName(p.slug)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
