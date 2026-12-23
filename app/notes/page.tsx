import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import AtomFilter, { type AtomGroup } from "@/components/AtomFilter";
import Lang from "@/components/Lang";
import AtomSource from "@/components/thing/AtomSource";
import { pageMetadata } from "@/lib/metadata";
import { formatDay } from "@/lib/dates";
import { getAllPosts } from "@/lib/posts";
import { PROJECT_THREAD, THREADS } from "@/lib/project-threads";
import { atomHref, atomLine, compareAtoms, getAllAtoms, getAllThings, type Atom, type AtomType, type Thing } from "@/lib/things";

const description =
  "Small dated notes from the bench: figures with their source, decisions and what they cost, open questions and changes, by Yehor Hrabovskyi.";

export const metadata: Metadata = pageMetadata({ title: "Field notes", description, path: "/notes/" });

/** The order of the filter, which is the order of the types on a thing's page. */
const TYPES: AtomType[] = ["question", "proof", "decision", "update"];

function typeLabel(a: Atom): string {
  if (a.type === "question") return a.state === "answered" ? "Answered question" : "Open question";
  if (a.type === "decision") return a.status === "reversed" ? "Reversed decision" : "Decision";
  return a.type === "proof" ? "Proof" : "Update";
}

function NoteRow({ atom }: { atom: Atom }) {
  return (
    <li
      data-atom={`${atom.thing}/${atom.slug}`}
      data-atom-type={atom.type}
      className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[8.5rem_minmax(0,1fr)_9.5rem]"
    >
      <p className="text-xs leading-6 font-medium text-muted-foreground">{typeLabel(atom)}</p>{" "}
      <div className="min-w-0">
        <Link
          prefetch={false}
          href={atomHref(atom)}
          className="inline-block min-h-6 text-base leading-6 text-pretty hover:underline hover:decoration-brand hover:underline-offset-4"
        >
          <Lang text={atomLine(atom)} lang={atom.cyrillic} />
        </Link>
        <p className="mt-0.5 text-xs leading-6 font-medium text-pretty text-muted-foreground">
          <AtomSource atom={atom} />
        </p>
      </div>{" "}
      <time dateTime={atom.date} className="text-xs leading-6 font-medium text-muted-foreground tabular-nums sm:text-right">
        {formatDay(atom.date)}
      </time>
    </li>
  );
}

/** The projects by lane and then by name, then the methods, which have no lane. */
function byLane(a: Thing, b: Thing): number {
  const lane = (t: Thing) => (t.kind === "method" ? THREADS.length : THREADS.findIndex((x) => x.slug === PROJECT_THREAD[t.slug]));
  return lane(a) - lane(b) || a.name.localeCompare(b.name);
}

/**
 * Every atom of every thing, once, under its home (ADR 0015). A row links to the
 * atom's anchor on its thing's page, which has the rest of it.
 */
export default function FieldNotes() {
  const atoms = getAllAtoms();
  const groups: AtomGroup[] = getAllThings()
    .sort(byLane)
    .map((t) => ({
      slug: t.slug,
      name: t.name,
      href: t.href,
      rows: atoms
        .filter((a) => a.thing === t.slug)
        .sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || compareAtoms(a, b))
        .map((a) => ({ key: a.slug, type: a.type, date: a.date, node: <NoteRow key={a.slug} atom={a} /> })),
    }))
    .filter((g) => g.rows.length > 0);

  // "Open questions" only while every one of them is.
  const allOpen = atoms.every((a) => a.type !== "question" || a.state === "open");
  const NAME: Record<AtomType, string> = {
    question: allOpen ? "Open questions" : "Questions",
    proof: "Proofs",
    decision: "Decisions",
    update: "Updates",
  };
  const types = TYPES.map((type) => ({ type, name: NAME[type], count: atoms.filter((a) => a.type === type).length })).filter(
    (t) => t.count > 0,
  );

  return (
    <Shell current="notes">
      <div data-pagefind-body>
        <PageHead
          title="Field notes"
          lede="Small dated notes from the bench: figures, decisions, open questions and changes. Longer ones are stories."
          className="pb-6 md:pb-8"
        />
        <AtomFilter groups={groups} types={types} />
      </div>
      <p className="border-t py-8 text-base">
        <Link className="link inline-flex min-h-6 items-center" prefetch={false} href="/writing/">
          Stories, {getAllPosts().length}
        </Link>
      </p>
    </Shell>
  );
}
