import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import ProjectCard from "@/components/ProjectCard";
import PostList from "@/components/PostList";
import { THREADS, projectsInThread, threadBySlug, threadHref } from "@/lib/project-threads";
import { getAllPosts } from "@/lib/posts";
import { pageMetadata } from "@/lib/metadata";
import { getThing } from "@/lib/things";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return THREADS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const thread = threadBySlug(slug);
  if (!thread) return {};
  return pageMetadata({
    title: thread.name,
    description: thread.blurb,
    path: threadHref(thread.slug),
  });
}

/**
 * One thread of the work: every project in it, and the posts about those
 * projects. A thread was only a filter state before this page; a static page
 * makes it linkable, findable and readable before any JavaScript runs.
 */
export default async function ThreadPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const thread = threadBySlug(slug);
  if (!thread) notFound();

  const items = projectsInThread(thread.slug);
  const slugs = new Set(items.map((p) => p.slug));
  const posts = getAllPosts().filter((p) => p.project && slugs.has(p.project));
  const others = THREADS.filter((t) => t.slug !== thread.slug);

  return (
    <Shell current="projects">
      <PageHead
        title={thread.name}
        eyebrow={<span className="text-sm text-muted-foreground">Thread</span>}
        figures={
          <>
            <span>{items.length} {items.length === 1 ? "project" : "projects"}</span>
            {posts.length > 0 && (
              <span>{posts.length} {posts.length === 1 ? "post" : "posts"}</span>
            )}
            <span><Link className="link" href="/projects/">All things</Link></span>
          </>
        }
        lede={thread.blurb}
      />

      <section className="border-t py-10" aria-labelledby="thread-projects">
        <h2 id="thread-projects" className="text-2xl font-semibold tracking-tight">Projects in this thread</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <ProjectCard
              key={p.slug}
              p={{
                slug: p.slug,
                name: p.name,
                lang: p.lang,
                shape: p.shape,
                status: p.status,
                question: getThing(p.slug)?.question ?? p.summary,
                summary: p.summary,
                repo: p.visibility === "public" && p.href ? p.href : undefined,
              }}
            />
          ))}
        </ul>
      </section>

      {posts.length > 0 && (
        <section className="border-t py-10" aria-labelledby="thread-writing">
          <h2 id="thread-writing" className="text-2xl font-semibold tracking-tight">Writing about these projects</h2>
          <PostList posts={posts} className="mt-6" />
        </section>
      )}

      <section className="border-t py-10" aria-labelledby="thread-others">
        <h2 id="thread-others" className="text-sm font-medium text-muted-foreground">Other threads</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {others.map((t) => (
            <li key={t.slug} className="rounded-xl border bg-card p-4">
              <Link prefetch={false} href={threadHref(t.slug)} className="font-medium hover:text-brand-text">
                {t.name}
              </Link>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.blurb}</p>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
