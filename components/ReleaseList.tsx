import Link from "next/link";
import Prose from "@/components/Prose";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRight, ChevronRight } from "@/components/ui/icons";
import { groupByMonth, notesForDisplay, resolveReleaseHref, type Entry } from "@/lib/changelog";
import { formatDay, formatMonthOf, isoDay } from "@/lib/dates";
import { projects } from "@/lib/site";

const nameOf = (slug: string) => projects.find((p) => p.slug === slug)?.name ?? slug;

/**
 * Releases by month, newest first. Each product's newest release shows its
 * notes; older ones fold them into a `<details>`, so a product that releases
 * daily reads as a list of versions rather than a wall of notes, and nothing
 * needs JavaScript to open. `showProduct` is off on a product's own page,
 * where every row would repeat its name.
 */
export default function ReleaseList({
  items,
  open,
  showProduct = true,
}: {
  items: Entry[];
  /** `slug@tag` of the entries shown unfolded. */
  open: Set<string>;
  showProduct?: boolean;
}) {
  return (
    <div className="flex flex-col gap-14">
      {groupByMonth(items).map((group) => (
        <section key={group.month} aria-labelledby={`m-${group.month}`}>
          <h2 id={`m-${group.month}`} className="border-b pb-3 text-sm font-semibold text-muted-foreground">
            {formatMonthOf(group.month + "-01")}
          </h2>
          <ol className="divide-y">
            {group.items.map((r) => (
              <li key={`${r.slug}@${r.tag}`}>
                <Release entry={r} unfolded={open.has(`${r.slug}@${r.tag}`)} showProduct={showProduct} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Release({ entry: r, unfolded, showProduct }: { entry: Entry; unfolded: boolean; showProduct: boolean }) {
  const notes = notesForDisplay(r.body, r.tag);
  const changes = (notes.match(/^\s*[-*+]\s/gm) ?? []).length;
  const title = r.name !== r.tag && !r.name.includes(r.tag.replace(/^v/, "")) ? r.name : null;
  const body = notes ? (
    <div className="prose markdown release-notes max-w-none text-[15px] [overflow-wrap:anywhere]">
      <Prose markdown={notes} cyrillic={projects.find((p) => p.slug === r.slug)?.cyrillic} headingsFrom={4} resolveHref={(href) => resolveReleaseHref(href, r.url)} />
    </div>
  ) : (
    <p className="text-sm text-muted-foreground">No notes were written for this release.</p>
  );

  return (
    <article className={`grid gap-x-8 gap-y-3 md:grid-cols-[11rem_minmax(0,1fr)] ${unfolded || !notes ? "py-6" : "py-4"}`}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm md:flex-col md:gap-1.5">
        <time dateTime={isoDay(r.publishedAt)} className="text-muted-foreground tabular-nums">
          {formatDay(r.publishedAt)}
        </time>{" "}
        {r.prerelease && <Badge variant="outline">Pre-release</Badge>}
      </div>
      <div className="min-w-0">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="flex flex-wrap items-baseline gap-x-2.5 text-lg font-semibold">
            {showProduct && (
              <>
                <Link prefetch={false} href={`/changelog/${r.slug}/`} className="decoration-brand underline-offset-4 hover:underline">
                  {nameOf(r.slug)}
                </Link>{" "}
              </>
            )}
            <span className="font-mono text-[15px] font-normal">{r.tag}</span>
          </h3>{" "}
          <a href={r.url} rel="noopener" className="inline-flex min-h-6 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            On GitHub<span className="visually-hidden">: {nameOf(r.slug)} {r.tag}</span>
            <ArrowUpRight className="size-3.5" />
          </a>
        </header>
        {title && <p className="mt-1 text-muted-foreground">{title}</p>}
        <div className="mt-3">
          {unfolded || !notes ? (
            body
          ) : (
            <details className="group">
              <summary className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
                <ChevronRight className="size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
                Release notes
                {changes > 0 && <span className="font-normal tabular-nums"><span aria-hidden="true">·</span> {changes} {changes === 1 ? "change" : "changes"}</span>}
              </summary>
              <div className="mt-3">{body}</div>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Every product with releases, as links to its own page; the current one is
 * marked. Plain links, not the `/writing/` filter chips: those are hidden
 * without JavaScript, and these are pages.
 */
export function ProductNav({ products, current }: { products: { slug: string; count: number }[]; current?: string }) {
  return (
    <nav aria-label="Products" data-pagefind-ignore>
      <ul className="flex flex-wrap gap-2">
        <li>
          <ProductLink href="/changelog/" current={current === undefined}>
            All products
          </ProductLink>
        </li>
        {products.map((p) => (
          <li key={p.slug}>
            <ProductLink href={`/changelog/${p.slug}/`} current={current === p.slug}>
              {nameOf(p.slug)}{" "}
              <span className="text-xs text-muted-foreground tabular-nums">{p.count}</span>
            </ProductLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ProductLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  return (
    <Link
      prefetch={false}
      href={href}
      aria-current={current ? "page" : undefined}
      className={
        current
          ? "inline-flex min-h-8 items-center gap-2 rounded-md border border-brand bg-accent px-3 text-sm font-medium text-foreground"
          : "inline-flex min-h-8 items-center gap-2 rounded-md border border-input px-3 text-sm text-foreground transition-colors hover:bg-accent"
      }
    >
      {children}
    </Link>
  );
}

export { nameOf as productName };
