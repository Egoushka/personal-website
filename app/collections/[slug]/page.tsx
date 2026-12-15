import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import Lang from "@/components/Lang";
import { ArrowLeft } from "@/components/ui/icons";
import { pageMetadata } from "@/lib/metadata";
import { formatDate, getAllPosts } from "@/lib/posts";
import { getAllMethods } from "@/lib/methods";
import { getCollection, getCollectionSlugs } from "@/lib/collections";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return getCollectionSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getCollection(slug);
  return pageMetadata({ title: c.title, description: c.description, path: `/collections/${slug}/` });
}

/**
 * A reading path (ADR 0015): the reader's question, then the posts that answer
 * it in the order that makes sense, each with a line on why it is there. The
 * methods that hold the current advice close the page, because a post is dated
 * and a method is kept up to date.
 */
export default async function CollectionPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const c = getCollection(slug);
  const posts = getAllPosts();
  const steps = c.posts.flatMap((e) => {
    const post = posts.find((p) => p.slug === e.slug);
    return post ? [{ post, note: e.note }] : [];
  });
  const methods = getAllMethods().filter((m) => c.methods.includes(m.slug));
  const minutes = steps.reduce((sum, s) => sum + s.post.readingTime, 0);

  return (
    <Shell current="writing">
      <header className="page-head pt-10 pb-8 md:pt-14 md:pb-10">
        <Link
          prefetch={false}
          href="/writing/"
          className="inline-flex min-h-6 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Writing
        </Link>
        <h1 className="mt-5 max-w-[46rem] font-display text-4xl font-semibold tracking-tight text-balance md:text-5xl">{c.title}</h1>
        <p className="mt-5 max-w-[46rem] text-xl leading-relaxed text-muted-foreground text-pretty">{c.question}</p>
        <p className="page-figures mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
          <span>{steps.length} posts</span>
          <span>{minutes} min in all</span>
          {methods.length > 0 && <span>{methods.length} {methods.length === 1 ? "method" : "methods"}</span>}
        </p>
      </header>

      <ol className="max-w-[46rem] divide-y border-t">
        {steps.map(({ post, note }, i) => (
          <li key={post.slug} className="group relative flex gap-5 py-6">
            <span className="w-6 shrink-0 pt-1 text-sm text-muted-foreground tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight text-balance">
                <Link
                  prefetch={false}
                  href={`/writing/${post.slug}/`}
                  className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand group-hover:underline-offset-4"
                >
                  <Lang text={post.title} lang={post.cyrillic} />
                </Link>
              </h2>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed">{note}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                <span aria-hidden="true"> · </span>
                {post.readingTime} min read
              </p>
            </div>
          </li>
        ))}
      </ol>

      {methods.length > 0 && (
        <section className="mt-14 max-w-[46rem]" aria-labelledby="current-advice">
          <h2 id="current-advice" className="text-sm font-medium text-muted-foreground">
            The current advice
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Posts stay as written. These pages are kept up to date and list what changed and why.
          </p>
          <ul className="mt-4 grid gap-3">
            {methods.map((m) => (
              <li key={m.slug} className="group relative rounded-xl border p-4 transition-colors hover:border-input hover:bg-accent/40">
                <Link prefetch={false} href={`/methods/${m.slug}/`} className="font-medium after:absolute after:inset-0 after:rounded-xl">
                  {m.title}
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{m.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
