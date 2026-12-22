import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { THREADS, projectsInThread, threadHref } from "@/lib/project-threads";

/**
 * Every project on the site, arranged in the three threads the work follows.
 * A visitor who does not know what to filter by can read one paragraph per
 * thread and see every name in one place; the project pages carry the detail.
 * All links are server-rendered, so the list is complete before any JS runs.
 */
export default function ProjectThreads({ className }: { className?: string }) {
  return (
    <ul className={`grid gap-4 lg:grid-cols-3 ${className ?? ""}`}>
      {THREADS.map((thread) => {
        const items = projectsInThread(thread.slug);
        return (
          <li
            key={thread.slug}
            id={`thread-${thread.slug}`}
            className="flex flex-col rounded-xl border bg-card p-5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-lg font-semibold tracking-tight">
                <Link prefetch={false} href={threadHref(thread.slug)} className="hover:text-brand-text">
                  {thread.name}
                </Link>
              </h3>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {items.length} {items.length === 1 ? "project" : "projects"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{thread.blurb}</p>
            <ul className="mt-4 divide-y border-t">
              {items.map((p) => (
                <li key={p.slug} className="flex items-baseline justify-between gap-3 py-2">
                  <Link
                    prefetch={false}
                    href={`/projects/${p.slug}/`}
                    className="min-w-0 text-sm font-medium transition-colors hover:text-brand-text"
                  >
                    {p.name}
                  </Link>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
