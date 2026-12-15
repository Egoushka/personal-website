import Link from "next/link";
import { formatDate } from "@/lib/posts";
import type { MethodChange } from "@/lib/methods";

const ISSUE_BASE = "https://github.com/Egoushka/personal-website/issues/new";

/** The pre-filled issue a reader opens to propose a change to this page. */
export function proposeChangeHref(title: string, slug: string): string {
  const params = new URLSearchParams({
    template: "method-change.yml",
    title: `Method: ${title}`,
    method: `https://hrabovskyi.online/methods/${slug}/`,
  });
  return `${ISSUE_BASE}?${params.toString()}`;
}

function Evidence({ value }: { value: string }) {
  if (value.startsWith("/")) {
    return (
      <Link className="link" prefetch={false} href={value}>
        {value}
      </Link>
    );
  }
  if (/^https?:\/\//.test(value)) {
    return (
      <a className="link" href={value}>
        {value}
      </a>
    );
  }
  return <>{value}</>;
}

/**
 * What changed on a method page and why (ADR 0015): one entry per claim, newest
 * first. A method is kept current, so a reader who returns can see the
 * difference without reading a diff, and a reader who disagrees has the
 * way to propose the next entry.
 */
export default function MethodHistory({ slug, title, changes }: { slug: string; title: string; changes: MethodChange[] }) {
  return (
    <section className="mt-14" aria-labelledby="history" data-pagefind-ignore>
      <h2 id="history" className="text-sm font-medium text-muted-foreground">
        What changed and why
      </h2>
      <ol className="mt-4 grid gap-5">
        {changes.map((c) => (
          <li key={`${c.date}-${c.claim}`} className="border-l-2 pl-4">
            <p className="text-sm text-muted-foreground">
              <time dateTime={c.date}>{formatDate(c.date)}</time>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-foreground">{c.claim}</span>
            </p>
            {c.was && (
              <p className="mt-1 leading-relaxed">
                <span className="text-muted-foreground">Was: </span>
                {c.was}
              </p>
            )}
            <p className="mt-1 leading-relaxed">
              <span className="text-muted-foreground">{c.was ? "Now: " : "Added: "}</span>
              {c.now}
            </p>
            <p className="mt-1 leading-relaxed">
              <span className="text-muted-foreground">Why: </span>
              {c.why}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Evidence: <Evidence value={c.evidence} />
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm">
        <a className="link" href={proposeChangeHref(title, slug)}>
          Propose a change to this page
        </a>
        <span className="text-muted-foreground"> opens a pre-filled issue. An accepted change is added above with its reason.</span>
      </p>
    </section>
  );
}
