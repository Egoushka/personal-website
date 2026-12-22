import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import { pageMetadata } from "@/lib/metadata";
import { getTopicUsage } from "@/lib/readings";
import { TOPICS, isTopic, topicName } from "@/lib/topics";

const description =
  "Every topic on the site: posts, projects and work gathered by subject.";

export const metadata: Metadata = pageMetadata({
  title: "Topics",
  description,
  path: "/topics/",
});

export default function TopicsIndex() {
  const usage = getTopicUsage();

  return (
    <Shell>
      <PageHead
        title="Topics"
        lede={description}
        figures={<span>{usage.length} topics with pages</span>}
      />

      <ul className="grid gap-4 border-t py-10 sm:grid-cols-2">
        {usage.map((topic) => (
          <li key={topic.slug} className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold tracking-tight">
              <Link prefetch={false} href={`/topics/${topic.slug}/`} className="link">
                {topicName(topic.slug)}
              </Link>
            </h2>
            {isTopic(topic.slug) && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{TOPICS[topic.slug].blurb}</p>
            )}
            <p className="mt-3 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
              {topic.posts > 0 && <span>{topic.posts} {topic.posts === 1 ? "post" : "posts"}</span>}
              {topic.projects > 0 && <span>{topic.projects} {topic.projects === 1 ? "project" : "projects"}</span>}
              {topic.jobs > 0 && <span>{topic.jobs} {topic.jobs === 1 ? "role" : "roles"}</span>}
            </p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
