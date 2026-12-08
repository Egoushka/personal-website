import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import ReleaseList, { ProductNav, productName } from "@/components/ReleaseList";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { entries, getChangelog } from "@/lib/changelog";
import { formatDay } from "@/lib/dates";
import { pageMetadata } from "@/lib/metadata";
import { site, projects } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return getChangelog().products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getChangelog().products.find((p) => p.slug === slug);
  if (!product) return {};
  const name = productName(slug);
  return {
    ...pageMetadata({
      title: `What's new in ${name}`,
      description: `Every release of ${name}, newest first, with its notes, from ${product.repo} on GitHub.`,
      path: `/changelog/${slug}/`,
      atomFeeds: [{ url: "/changelog.xml", title: `${site.name} — releases (Atom)` }],
    }),
    // An empty page is a placeholder, not something to find in a search engine.
    ...(product.releases.length === 0 ? { robots: { index: false } } : {}),
  };
}

/** One product's releases; every one unfolded, since there is only one product to read. */
export default async function ProductChangelogPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const log = getChangelog();
  const product = log.products.find((p) => p.slug === slug);
  if (!product) notFound();
  const name = productName(slug);
  const items = entries(log, slug);
  const hasProjectPage = projects.some((p) => p.slug === slug);
  const released = log.products.filter((p) => p.releases.length > 0);
  return (
    <Shell>
      <Breadcrumb className="pt-8 md:pt-10" data-pagefind-ignore>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/changelog/">What&apos;s new</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageHead
        className="pt-6 md:pt-8"
        title={`What's new in ${name}`}
        lede={
          <>
            Every release of {name}, newest first, from{" "}
            <a href={`https://github.com/${product.repo}/releases`} rel="noopener" className="link">
              its GitHub releases
            </a>
            .
            {hasProjectPage && (
              <>
                {" "}
                What it is:{" "}
                <Link prefetch={false} href={`/projects/${slug}/`} className="link">
                  the {name} page
                </Link>
                .
              </>
            )}
          </>
        }
        figures={
          items.length > 0 ? (
            <>
              <span>{items.length} releases</span>{" "}
              <span>latest {formatDay(items[0].publishedAt)}</span>{" "}
              <span>first {formatDay(items.at(-1)!.publishedAt)}</span>
            </>
          ) : undefined
        }
      />
      <ProductNav products={released.map((p) => ({ slug: p.slug, count: p.releases.length }))} current={slug} />
      {items.length > 0 ? (
        <div className="pt-10 pb-16" data-pagefind-body>
          <ReleaseList items={items} open={new Set(items.map((r) => `${r.slug}@${r.tag}`))} showProduct={false} />
        </div>
      ) : (
        <p className="max-w-2xl pt-10 pb-16 text-muted-foreground">
          {name} has not published a release yet. When it does, it will be listed here and in{" "}
          <a href="/changelog.xml" className="link">
            the releases feed
          </a>
          .
        </p>
      )}
    </Shell>
  );
}
