import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import ProjectFilter from "@/components/ProjectFilter";
import { figuresOf, type ProjectRow } from "@/lib/project-rows";
import { THREADS, PROJECT_THREAD, projectsInThread } from "@/lib/project-threads";
import { site, projects } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
import { topicName } from "@/lib/topics";
import { getAllPosts } from "@/lib/posts";
import { getDocPages } from "@/lib/docs";
import { getThing } from "@/lib/things";

const description =
  "Everything on the bench, in three threads: agent tools with a boundary, personal data on a box I run, and small pieces with one job. Each thing opens with the question it asks, then the answer today and what is still open.";

export const metadata: Metadata = pageMetadata({ title: "Things", description, path: "/projects/" });

export default function Projects() {
  // Chips only for topics at least two projects carry: a chip that filters to
  // one project is a link to it wearing a button's clothes.
  const counts = new Map<string, number>();
  for (const p of projects) for (const t of p.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
  const topics = [...counts.keys()]
    .filter((slug) => counts.get(slug)! >= 2)
    .map((slug) => ({ slug, name: topicName(slug) }));

  const posts = getAllPosts();
  const rows: ProjectRow[] = projects.map((p) => ({
    slug: p.slug,
    name: p.name,
    lang: p.lang,
    shape: p.shape,
    status: p.status,
    question: getThing(p.slug)?.question ?? p.summary,
    summary: p.summary,
    visibility: p.visibility,
    repo: p.visibility === "public" && p.href ? p.href : undefined,
    posts: posts.filter((post) => post.project === p.slug).length,
    docs: getDocPages(p.slug)[0]?.href,
    thread: PROJECT_THREAD[p.slug],
    featured: !p.side,
    figures: p.side ? undefined : figuresOf(p.readings),
    topics: p.topics.map((t) => ({ slug: t, name: topicName(t) })),
  }));

  // Counted rather than written out, so the figure cannot outlive the fact.
  const running = projects.filter((p) => p.status === "running").length;
  const open = projects.filter((p) => p.visibility === "public").length;
  const threads = THREADS.map((t) => ({ slug: t.slug, name: t.name, count: projectsInThread(t.slug).length }));

  return (
    <Shell current="projects">

      <PageHead
        title="Things"
        lede={description}
        figures={
          <>
            <span>{projects.length} things</span>{" "}
            <span>{running} still running</span>{" "}
            <span>{open} with public code</span>{" "}
            <span>{THREADS.length} threads</span>{" "}
            <span><a className="link" href={site.github} rel="noopener">GitHub</a></span>
          </>
        }
      />

      <ProjectFilter projects={rows} topics={topics} threads={threads} />

      <p className="mt-12 border-t pt-6 text-sm text-muted-foreground">
        <Link prefetch={false} href="/kb/" className="link font-medium text-foreground">
          Knowledge base
        </Link>
        : reference pages generated from public data, with sources, verdicts and known gaps.
      </p>

    </Shell>
  );
}
