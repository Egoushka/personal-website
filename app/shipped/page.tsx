import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import ShippedFeed from "@/components/ShippedFeed";
import { getLive, getShipped } from "@/lib/live";
import { formatDate } from "@/lib/posts";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

const description =
  "What shipped in the last thirty days: public commits, releases and posts, each dated and linked to its source.";

export const metadata: Metadata = pageMetadata({ title: "Shipped", description, path: "/shipped/" });

/**
 * The full shipped feed. The home page shows the newest few; this is every
 * row in one place. The build reads public/live.json (scripts/live.mjs) and
 * adds the site's posts.
 */
export default function ShippedPage() {
  const live = getLive();
  const items = getShipped();
  const counts = {
    commit: items.filter((i) => i.kind === "commit").length,
    release: items.filter((i) => i.kind === "release").length,
    post: items.filter((i) => i.kind === "post").length,
  };
  const figures = [
    counts.commit > 0 && `${counts.commit} ${counts.commit === 1 ? "commit" : "commits"}`,
    counts.release > 0 && `${counts.release} ${counts.release === 1 ? "release" : "releases"}`,
    counts.post > 0 && `${counts.post} ${counts.post === 1 ? "post" : "posts"}`,
    live?.generated && `read ${formatDate(live.generated.slice(0, 10))}`,
  ].filter(Boolean) as string[];

  return (
    <Shell>
      <PageHead
        title="Shipped"
        lede={
          <>
            What shipped in the last thirty days: public commits, releases and posts. Each row is dated and links to its
            source. Traffic and download totals are on{" "}
            <Link prefetch={false} href="/stats/" className="text-brand-text underline underline-offset-4">
              Statistics
            </Link>
            .
          </>
        }
        figures={
          figures.length > 0 ? (
            <>
              {figures.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </>
          ) : undefined
        }
      />
      <div className="max-w-3xl">
        {items.length > 0 ? (
          <ShippedFeed items={items} />
        ) : (
          <p className="text-muted-foreground">
            No source answered when this page was built, so this list is empty. The work is at{" "}
            <a href={site.github} rel="noopener" className="text-brand-text underline underline-offset-4">
              github.com/Egoushka
            </a>
            .
          </p>
        )}
      </div>
    </Shell>
  );
}
