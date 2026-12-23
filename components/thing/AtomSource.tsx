import { Fragment } from "react";
import Link from "next/link";
import { repoOf } from "@/lib/changelog";
import { getAllPosts } from "@/lib/posts";
import { projects } from "@/lib/site";
import { sourceParts } from "@/lib/source-parts.mjs";
import type { Atom } from "@/lib/things";
import Lang from "@/components/Lang";

const PUBLIC = new Set(projects.flatMap((p) => (p.visibility === "public" ? (repoOf(p.href) ?? []) : [])));

/** A source as text, with the files and addresses it names as links. */
export function SourceText({ source }: { source: string }) {
  return sourceParts(source, (repo) => PUBLIC.has(repo)).map((p, i) =>
    p.href ? (
      <a key={i} className="link wrap-anywhere" href={p.href} rel="noopener">
        {p.text}
      </a>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    ),
  );
}

/** Where a figure came from: what counted it, then the file that holds it. */
export function Source({ source, refText }: { source?: string; refText?: string }) {
  const file = refText && !source?.includes(refText) ? refText : undefined;
  return (
    <span data-source="">
      {source && <SourceText source={source.replace(/^=\s*/, "computed as ")} />}
      {source && file && ", "}
      {file && <SourceText source={file} />}
    </span>
  );
}

/** An atom's evidence: its source, its file at a commit, the story that tells it. */
export default function AtomSource({ atom }: { atom: Atom }) {
  const story = atom.story ? getAllPosts().find((p) => p.slug === atom.story) : undefined;
  if (!atom.source && !atom.ref && !story) return null;
  return (
    <>
      {(atom.source || atom.ref) && <Source source={atom.source} refText={atom.ref} />}
      {story && (
        <>
          {(atom.source || atom.ref) && ". "}
          <span data-source="">
            Told in{" "}
            <Link className="link" prefetch={false} href={`/writing/${story.slug}/`}>
              <Lang text={story.title} lang={story.cyrillic} />
            </Link>
          </span>
        </>
      )}
    </>
  );
}
