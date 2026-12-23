import Link from "next/link";
import FigureMarks from "@/components/bench/FigureMarks";
import { Figure } from "@/components/bench/Piece";
import Readouts from "@/components/bench/Readouts";
import Lang from "@/components/Lang";
import { formatDay } from "@/lib/dates";
import { getAllPosts } from "@/lib/posts";
import type { Project } from "@/lib/site";
import { sourceParts } from "@/lib/source-parts.mjs";
import type { Atom, LastChange, ResolvedHeadline, Thing } from "@/lib/things";

const KIND: Record<LastChange["kind"], string> = {
  update: "Update",
  proof: "Proof",
  decision: "Decision",
  question: "Question",
  story: "Story",
  release: "Release",
  commit: "Commit",
};

/**
 * What the figure rests on, in words. The dossier has the links: here they
 * would come before the way to it. No repository counts as public, so a path
 * prints without its repository, which is what a private one needs.
 */
function From({ headline }: { headline: ResolvedHeadline }) {
  const { from, figure } = headline;
  if (from.kind === "live") {
    return (
      <>
        Counted on the box. On <time dateTime={from.read}>{formatDay(from.read)}</time> it was {figure}.
      </>
    );
  }
  const text = (source?: string) =>
    source && sourceParts(source.replace(/^=\s*/, "computed as "), () => false).map((p) => p.text).join("");
  if (from.kind === "reading") return text(from.source);
  const story = getAllPosts().find((p) => p.slug === from.atom.story);
  return (
    <>
      <time dateTime={from.atom.date}>{formatDay(from.atom.date)}</time>.{" "}
      {text(from.atom.source ?? from.atom.ref) ?? (story && (
        <>
          Told in <Lang text={story.title} lang={story.cyrillic} />
        </>
      ))}
    </>
  );
}

/** As many opening sentences of "Where it stands" as fit two lines. The dossier has the rest. */
const NOW_MAX = 110;
export function opening(body: string): string {
  const sentences = body.replace(/\s+/g, " ").trim().split(/(?<=[.!?]) /);
  let text = sentences[0];
  for (const next of sentences.slice(1)) {
    if (text.length + 1 + next.length > NOW_MAX) break;
    text += ` ${next}`;
  }
  return text;
}

/**
 * The thing in hand, as one instrument. It adds to its piece and never repeats
 * it: a front piece already shows its question, figure and drawing, so its hand
 * is a rack of the thing's other readings. A shelf piece shows only its question,
 * so its hand has the figure, the labelled drawing and the source, then a bank of
 * readings. Both end in short log rows: now, still open, last change, and for a
 * front piece what its figure rests on.
 */
export default function Hand({
  thing,
  project,
  headline,
  open,
  last,
  front,
}: {
  thing: Thing;
  project: Project;
  headline?: ResolvedHeadline;
  open?: Atom;
  last?: LastChange;
  front: boolean;
}) {
  const { slug, name, question, cyrillic, body } = thing;
  const id = `hand-${slug}`;
  const readings = project.readings ?? [];
  // The open question has its own row: as the last change it would say nothing new.
  const changed = last?.text === open?.question ? undefined : last;
  return (
    <article className="hand" aria-labelledby={id}>
      <div className="hand-in">
        <div className="hand-head">
          <div>
            <h4 id={id}>{name}</h4>
            <p className="hand-kind">{project.shape}</p>
          </div>
          <div className="hand-acts">
            <Link
              className="key key-primary"
              prefetch={false}
              href={thing.href}
              data-umami-event="bench-open"
              data-umami-event-thing={slug}
            >
              Open the dossier
            </Link>
            {project.visibility === "public" && project.href && (
              <a className="key key-ghost" href={project.href} rel="noopener">
                Source
              </a>
            )}
          </div>
        </div>
        {!front && question && (
          <p className="hand-q">
            <Lang text={question} lang={cyrillic} />
          </p>
        )}
        {front ? (
          <Readouts readings={readings} headline={headline} rack />
        ) : (
          <>
            <div className="hand-plate">
              {headline ? (
                <p className="hand-fig">
                  <b className="figv">
                    <Figure headline={headline} />
                  </b>{" "}
                  <span className="hand-unit">{headline.unit}</span>
                </p>
              ) : (
                <p className="hand-none">Not answered yet</p>
              )}
              <FigureMarks headline={headline} name={name} large />
              <p className="hand-from">{headline ? <From headline={headline} /> : "No result for this question yet, so nothing is drawn."}</p>
            </div>
            <Readouts readings={readings} headline={headline} />
          </>
        )}
        {(body || open || changed || (front && headline)) && (
          <dl className="hand-log">
            {body && (
              <div>
                <dt>Now</dt>
                <dd>
                  <Lang text={opening(body)} lang={cyrillic} />
                </dd>
              </div>
            )}
            {open && (
              <div>
                <dt>Still open</dt>
                <dd>
                  <Lang text={open.question ?? ""} lang={open.cyrillic} />
                </dd>
              </div>
            )}
            {changed && (
              <div>
                <dt>
                  Last change <time dateTime={changed.date}>{formatDay(changed.date)}</time>
                </dt>
                <dd>{`${KIND[changed.kind]}: ${changed.text}`}</dd>
              </div>
            )}
            {front && headline && (
              <div>
                <dt>Evidence</dt>
                <dd className="hand-from">
                  <From headline={headline} />
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </article>
  );
}
