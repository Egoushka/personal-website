import fs from "node:fs";
import path from "node:path";
import {
  ATOM_TYPES,
  atomAnchor,
  belongsTo,
  headlineTarget,
  parseAtom,
  parseThing,
  type Atom as ParsedAtom,
  type AtomType,
  type Headline,
  type ReadingRow,
} from "./atoms.mjs";
import { latestRelease, repoOf, type Changelog } from "./changelog";
import type { CyrillicLang } from "./lang";
import type { LiveDoc } from "./live.mjs";
import { getAllMethods } from "./methods";
import { getAllPosts, getProjectPosts, type PostMeta } from "./posts";
import { PROJECT_THREAD, THREADS } from "./project-threads";
import { projects, type Project } from "./site";

/**
 * Things and the atoms attached to them (ADR 0015).
 *
 * A thing is a project in lib/site.ts or a method in content/methods; they share
 * one slug namespace. Its living fields are content/things/<thing>/index.md, and
 * each atom is a file beside it. The rules are lib/atoms.mjs, run by
 * scripts/validate-content.mjs; this reads the files as they are.
 *
 * Reads the filesystem: never import it from a client component.
 */
const THINGS_DIR = path.join(process.cwd(), "content", "things");

export type Atom = Omit<ParsedAtom, "data">;
export type { AtomType, Headline };

export type Thing = {
  slug: string;
  kind: "project" | "method";
  name: string;
  href: string;
  /** What the thing asks. A method has none: its title is the rule. */
  question?: string;
  headline?: Headline;
  /** In front on the bench, three per thread. */
  bench: boolean;
  cyrillic?: CyrillicLang;
  /** Where it stands. A method's own file is its body, so this is empty. */
  body: string;
};

/** A row under Proofs: a dated proof atom, or a reading from lib/site.ts, which has a source and no date. */
export type Proof =
  | { kind: "proof"; label: string; value: string; atom: Atom }
  | { kind: "reading"; label: string; value: string; source: string; ref?: string };

export type ResolvedHeadline = {
  figure: string;
  unit: string;
  /** What the figure comes from: one of the thing's proofs, or a live aggregate. */
  from: Proof | { kind: "live"; key: string; read: string };
};

export type LastChange = {
  /** `YYYY-MM-DD`. */
  date: string;
  kind: AtomType | "story" | "release" | "commit";
  text: string;
  href: string;
};

export type ChangeInputs = { changelog: Changelog; live: LiveDoc | null };

function toThing(p: Project): Thing {
  const { question, headline, bench, cyrillic, body } = parseThing(
    p.slug,
    fs.readFileSync(path.join(THINGS_DIR, p.slug, "index.md"), "utf8"),
  );
  return { slug: p.slug, kind: "project", name: p.name, href: `/projects/${p.slug}/`, question, headline, bench, cyrillic, body };
}

/** Every thing: the projects in the order of lib/site.ts, then the methods in theirs. */
export function getAllThings(): Thing[] {
  return [
    ...projects.map(toThing),
    ...getAllMethods().map(
      (m): Thing => ({ slug: m.slug, kind: "method", name: m.title, href: `/methods/${m.slug}/`, bench: false, body: "" }),
    ),
  ];
}

export function getThing(slug: string): Thing | undefined {
  const project = projects.find((p) => p.slug === slug);
  return project ? toThing(project) : getAllThings().find((t) => t.slug === slug);
}

/** Open before answered, standing before reversed; everything else is level. */
const settled = (a: Atom) => Number(a.state === "answered" || a.status === "reversed");

/** By type, then what still holds, then newest, then slug, so the order never depends on the directory listing. */
export function compareAtoms(a: Atom, b: Atom): number {
  return (
    ATOM_TYPES.indexOf(a.type) - ATOM_TYPES.indexOf(b.type) ||
    settled(a) - settled(b) ||
    b.date.localeCompare(a.date) ||
    a.slug.localeCompare(b.slug)
  );
}

/** Every atom once, under its home. */
export function getAllAtoms(): Atom[] {
  if (!fs.existsSync(THINGS_DIR)) return [];
  return fs
    .readdirSync(THINGS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      fs
        .readdirSync(path.join(THINGS_DIR, d.name))
        .filter((f) => f.endsWith(".md") && f !== "index.md")
        .map((f): Atom => {
          const { data: _data, ...atom } = parseAtom(
            `${d.name}/${f.replace(/\.md$/, "")}`,
            fs.readFileSync(path.join(THINGS_DIR, d.name, f), "utf8"),
          );
          return atom;
        }),
    )
    .sort((a, b) => a.thing.localeCompare(b.thing) || compareAtoms(a, b));
}

/** The atoms a thing shows: its own and those that name it in `also`. */
export function getAtoms(slug: string): Atom[] {
  return getAllAtoms()
    .filter((a) => belongsTo(a as ParsedAtom, slug))
    .sort(compareAtoms);
}

/** Where an atom lives: on its home's page, whichever page shows it. */
export function atomHref(atom: Atom): string {
  const base = projects.some((p) => p.slug === atom.thing) ? "projects" : "methods";
  return `/${base}/${atom.thing}/#${atomAnchor(atom)}`;
}

/** A project's stories, its write-up first; a method's, in the order it names them. */
export function getThingStories(slug: string): PostMeta[] {
  const project = projects.find((p) => p.slug === slug);
  if (project) return getProjectPosts(slug, project.writeup);
  const named = getAllMethods().find((m) => m.slug === slug)?.posts ?? [];
  const posts = getAllPosts();
  return named.flatMap((s) => posts.find((p) => p.slug === s) ?? []);
}

const readingsOf = (slug: string) => projects.find((p) => p.slug === slug)?.readings ?? [];

const proofOf = (atom: Atom): Proof => ({ kind: "proof", label: atom.label ?? "", value: atom.value ?? "", atom });

/** The headline's proof first, then proof atoms newest first, then the readings in file order. */
export function getProofs(slug: string): Proof[] {
  const all: Proof[] = [
    ...getAtoms(slug).filter((a) => a.type === "proof").map(proofOf),
    ...readingsOf(slug).map(({ label, value, source, ref }): Proof => ({ kind: "reading", label, value, source, ref })),
  ];
  // A label is on one proof only: the validator refuses a proof atom named like a reading.
  const from = getHeadline(slug)?.from;
  const isLead = (p: Proof) => from !== undefined && from.kind === p.kind && "label" in from && from.label === p.label;
  return [...all.filter(isLead), ...all.filter((p) => !isLead(p))];
}

/** Every proof row except the one Answer today already shows with its evidence. */
export function getSideProofs(slug: string): Proof[] {
  const from = getHeadline(slug)?.from;
  return getProofs(slug).filter((p) => !(from && from.kind === p.kind && "label" in from && from.label === p.label));
}

/** The figure in front, with what it comes from, or undefined while the question has no answer. */
export function getHeadline(slug: string): ResolvedHeadline | undefined {
  const headline = getThing(slug)?.headline;
  if (!headline) return undefined;
  const rows: ReadingRow[] = readingsOf(slug).map((r) => ({ project: slug, label: r.label, value: r.value, source: r.source }));
  const target = headlineTarget(slug, headline.from, { atoms: getAtoms(slug) as ParsedAtom[], readings: rows });
  if (!target) throw new Error(`content/things/${slug}/index.md: headline.from "${headline.from}" names nothing`);
  const { figure, unit } = headline;
  if (target.kind === "live") return { figure, unit, from: { kind: "live", key: target.key, read: headline.fallback?.read ?? "" } };
  if (target.kind === "proof") return { figure, unit, from: proofOf(target.atom) };
  const { label, value, source } = target.reading;
  return { figure, unit, from: { kind: "reading", label, value, source, ref: readingsOf(slug).find((r) => r.label === label)?.ref } };
}

/** What an atom says in one line. */
export function atomLine(a: Atom): string {
  if (a.type === "proof") return `${a.label}: ${a.value}`;
  return a.choice ?? a.question ?? a.body.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
}

/**
 * The newest thing that happened to a thing: an atom, a story, a release or a
 * commit. The changelog and the live document are arguments and there is no
 * clock, so the same input gives the same answer. A release or a commit belongs
 * to a thing through the repository in `Project.href`; a private project uses
 * its atoms and stories only. On one day, what was written about the thing wins
 * over what was pushed to it.
 */
export function lastChange(slug: string, { changelog, live }: ChangeInputs): LastChange | undefined {
  const found: LastChange[] = [
    ...getAtoms(slug).map((a) => ({ date: a.date, kind: a.type, text: atomLine(a), href: atomHref(a) })),
    ...getThingStories(slug).map((p) => ({
      date: p.updated ?? p.date,
      kind: "story" as const,
      text: p.title,
      href: `/writing/${p.slug}/`,
    })),
  ];
  const project = projects.find((p) => p.slug === slug);
  const repo = project?.visibility === "public" ? repoOf(project.href) : null;
  if (repo) {
    const release = latestRelease(changelog, slug);
    if (release) found.push({ date: release.publishedAt.slice(0, 10), kind: "release", text: release.name || release.tag, href: release.url });
    const commit = live?.feed?.latest[repo.split("/")[1]];
    if (commit) {
      found.push({ date: commit.at.slice(0, 10), kind: "commit", text: commit.message, href: `https://github.com/${repo}/commit/${commit.sha}` });
    }
  }
  // sort() is stable, so on one day the order above decides.
  return found.sort((a, b) => b.date.localeCompare(a.date))[0];
}

export type Lane = { thread: (typeof THREADS)[number]; front: Thing[]; shelf: Thing[] };

/** Every project in its thread's lane: the three with `bench: true` in front, the rest on the shelf. */
export function getBench(): Lane[] {
  const order = Object.keys(PROJECT_THREAD);
  const things = projects.map(toThing).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  return THREADS.map((thread) => {
    const own = things.filter((t) => PROJECT_THREAD[t.slug] === thread.slug);
    return { thread, front: own.filter((t) => t.bench), shelf: own.filter((t) => !t.bench) };
  });
}
