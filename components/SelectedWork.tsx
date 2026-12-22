import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { SELECTED_WORK } from "@/lib/editorial";
import { figuresOf } from "@/lib/project-rows";
import { threadOf } from "@/lib/project-threads";
import { projects } from "@/lib/site";

/**
 * The home page's selected work: six projects across the threads, each with
 * one line on why it is worth opening and a measured reading. Server-rendered
 * from lib/site.ts, so a renamed project or a changed figure follows by itself.
 */
export default function SelectedWork({ className }: { className?: string }) {
  const items = SELECTED_WORK.flatMap(({ slug, note }) => {
    const project = projects.find((p) => p.slug === slug);
    return project ? [{ project, note }] : [];
  });

  return (
    <ul className={`grid gap-4 md:grid-cols-2 lg:grid-cols-3 ${className ?? ""}`}>
      {items.map(({ project: p, note }) => {
        const figures = figuresOf(p.readings, 2);
        const thread = threadOf(p.slug);
        return (
          <li
            key={p.slug}
            className="group relative flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-input hover:bg-accent/40"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold tracking-tight">
                <Link prefetch={false} href={`/projects/${p.slug}/`} className="after:absolute after:inset-0 after:rounded-xl">
                  {p.name}
                </Link>
              </h3>
              <StatusBadge status={p.status} className="mt-0.5" />
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {thread ? `${thread.name} · ` : ""}
              {p.lang} · {p.shape}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-foreground/90">{note}</p>
            {figures.length > 0 && (
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t pt-4">
                {figures.map((f) => (
                  <div key={f.label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{f.label}</dt>
                    <dd className="text-sm font-semibold tabular-nums wrap-anywhere">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-auto pt-4 text-sm font-medium text-foreground group-hover:text-brand-text">
              Open the project
            </p>
          </li>
        );
      })}
    </ul>
  );
}
