import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import SubscribeForm from "@/components/SubscribeForm";
import PostFilter, { type PostRow } from "@/components/PostFilter";
import { pageMetadata } from "@/lib/metadata";
import { getAllPosts, getNotes, getTopicCounts, formatDate } from "@/lib/posts";
import { projects } from "@/lib/site";
import { getReadings, n } from "@/lib/readings";
import { topicName } from "@/lib/topics";
import { getAllCollections } from "@/lib/collections";

const description =
  "Notes on backend engineering, debugging, and running a homelab on one box — by Yehor Hrabovskyi.";

export const metadata: Metadata = pageMetadata({ title: "Writing", description, path: "/writing/" });

/** A post's project as its row needs it: the slug for the link and the chip, the name to print. */
function projectOf(slug: string | undefined): PostRow["project"] {
  const project = projects.find((p) => p.slug === slug);
  return project && { slug: project.slug, name: project.name };
}

export default function WritingIndex() {
  const r = getReadings();
  const collections = getAllCollections();

  /*
    One flat list; the order is the reader's to choose. Formatting happens here
    because PostFilter is a client component and lib/posts.ts reads the filesystem.
  */
  const rows: PostRow[] = getAllPosts().map((p) => ({
    slug: p.slug,
    title: p.title,
    cyrillic: p.cyrillic,
    description: p.description,
    kind: p.kind,
    date: p.date,
    dateLabel: formatDate(p.date),
    readingTime: p.readingTime,
    wordCount: p.wordCount,
    topics: p.topics,
    project: projectOf(p.project),
  }));

  // Chips only for topics with at least two posts: one post is a link, not a filter.
  const topics = getTopicCounts().filter(({ count }) => count >= 2).map(({ topic, count }) => ({
    slug: topic,
    name: topicName(topic),
    count,
  }));

  // The same rule for projects, in the order lib/site.ts lists them. A project
  // with one post has it linked on its row and on its page already.
  const projectChips = projects
    .map((p) => ({ slug: p.slug, name: p.name, count: rows.filter((r) => r.project?.slug === p.slug).length }))
    .filter(({ count }) => count >= 2);

  // The notes are posts, listed here with the rest; /notes/ has them alone.
  // Linked once there is one: "0 notes" is true and reads as a shortfall.
  const notes = getNotes().length;

  return (
    <Shell current="writing">

      <PageHead
        title="Writing"
        lede="Notes on backend engineering, debugging, and running a homelab on one box, and mostly about the parts that went wrong."
        figures={
          <>
            <span>{r.posts} {r.posts === 1 ? "post" : "posts"}</span>{" "}
            <span>{n(r.words)} words</span>{" "}
            {r.latest && <span>latest {formatDate(r.latest.date)}</span>}{" "}
            {notes > 0 && (
              <>
                <span>
                  <Link className="link" prefetch={false} href="/notes/">
                    {notes} {notes === 1 ? "note" : "notes"}
                  </Link>
                </span>{" "}
              </>
            )}
            <span><a className="link" href="/feed.xml">RSS</a></span>
          </>
        }
      />

      <section className="border-t pt-8 pb-10" aria-labelledby="start-with-a-question">
        <h2 id="start-with-a-question" className="text-sm font-medium text-muted-foreground">
          Start with a question
        </h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {collections.map((c) => (
            <li key={c.slug} className="group relative rounded-xl border p-5 transition-colors hover:border-input hover:bg-accent/40">
              <Link
                prefetch={false}
                href={`/collections/${c.slug}/`}
                className="font-semibold tracking-tight text-balance after:absolute after:inset-0 after:rounded-xl"
              >
                {c.question}
              </Link>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{c.title}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {c.posts.length} posts{c.methods.length > 0 && <> · {c.methods.length} {c.methods.length === 1 ? "method" : "methods"}</>}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="mb-4 text-sm font-medium text-muted-foreground">All posts</h2>
      <PostFilter posts={rows} topics={topics} projects={projectChips} />

      <div className="max-w-2xl">
        <SubscribeForm from="writing" />
      </div>

    </Shell>
  );
}
