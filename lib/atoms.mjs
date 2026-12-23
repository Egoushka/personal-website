// Things and atoms (ADR 0015): what content/things/<thing>/index.md and
// content/things/<thing>/<atom>.md hold, and what is wrong with one. Pure: the
// validator, lib/things.ts and the tests hand in the text and the context, and
// nothing here reads a file or a clock. Plain JavaScript for the same reason as
// lib/post-kinds.mjs: the validator runs under bare `node`.
import matter from "gray-matter";
import { derivedProblem, figures, missingNumber, refProblem, refsIn } from "./evidence.mjs";
import { dateProblem } from "./iso-date.mjs";
import { countWords, headings, parseMarkdown, proseText } from "./markdown.mjs";

/**
 * - `update`: something that happened, in a few lines.
 * - `proof`: one figure, what it means and where it stops.
 * - `decision`: a choice, what lost, and what it costs.
 * - `question`: something unknown, and what would answer it.
 * @typedef {"update" | "proof" | "decision" | "question"} AtomType
 * @type {readonly AtomType[]}
 */
export const ATOM_TYPES = ["update", "proof", "decision", "question"];

/** The aggregates `headline.from: "live:<key>"` can name. */
export const LIVE_KEYS = ["containers", "downloads"];

export const LIMITS = {
  question: 90,
  figure: 9,
  unit: 60,
  label: 48,
  value: 24,
  updateWords: 60,
  updateLines: 5,
  proofSentences: 3,
  bodySentences: 4,
};

const COMMON = ["type", "date", "also", "source", "ref", "story", "cyrillic"];
/** @type {Record<AtomType, string[]>} */
const FIELDS = {
  update: [],
  proof: ["label", "value"],
  decision: ["choice", "over", "cost", "status", "reversedBy"],
  question: ["question", "settles", "state", "answeredBy"],
};
const INDEX_FIELDS = ["question", "headline", "bench", "cyrillic"];
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CYRILLIC = /[\u0400-\u04FF]/;

/**
 * @typedef {{
 *   slug: string, thing: string, type: AtomType, date: string, also: string[],
 *   source?: string, ref?: string, story?: string, cyrillic?: "uk" | "ru",
 *   label?: string, value?: string,
 *   choice?: string, over?: string, cost?: string, status?: "standing" | "reversed", reversedBy?: string,
 *   question?: string, settles?: string, state?: "open" | "answered", answeredBy?: string,
 *   body: string, data: Record<string, any>,
 * }} Atom
 * @typedef {{ from: string, figure: string, unit: string, fallback?: { value: string, read: string } }} Headline
 * @typedef {{
 *   slug: string, question: string, headline?: Headline, bench: boolean,
 *   cyrillic?: "uk" | "ru", body: string, data: Record<string, any>,
 * }} ThingIndex
 * @typedef {{ project: string, label: string, value: string, source: string }} ReadingRow
 * @typedef {{
 *   latest: string,
 *   things: Map<string, { kind: "project" | "method", private: boolean }>,
 *   atoms: Atom[],
 *   readings: ReadingRow[],
 *   stories: Map<string, string>,
 * }} AtomContext `latest` is the last day that is not the future; a story's text includes its title and description
 */

/** @param {unknown} v */
const text = (v) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
/** @param {unknown} v @returns {any} */
const scalar = (v) => (v === undefined || v === null ? undefined : String(v));

/**
 * One atom's file, read as it is: an atom `atomProblems` would reject still parses.
 * @param {string} slug "<thing>/<atom>", its path under content/things without the extension
 * @param {string} raw
 * @returns {Atom}
 */
export function parseAtom(slug, raw) {
  const { data, content } = matter(raw);
  const [thing, name] = slug.split("/");
  /** @type {Atom} */
  const atom = {
    slug: name ?? "",
    thing,
    type: data.type,
    date: String(data.date ?? ""),
    also: Array.isArray(data.also) ? data.also.map(String) : [],
    body: content.trim(),
    data,
  };
  for (const key of [...COMMON.slice(3), ...Object.values(FIELDS).flat()]) {
    if (scalar(data[key]) !== undefined) /** @type {any} */ (atom)[key] = scalar(data[key]);
  }
  return atom;
}

/**
 * A thing's index.md, read as it is.
 * @param {string} slug
 * @param {string} raw
 * @returns {ThingIndex}
 */
export function parseThing(slug, raw) {
  const { data, content } = matter(raw);
  const h = data.headline;
  return {
    slug,
    question: String(data.question ?? ""),
    ...(h && typeof h === "object"
      ? {
          headline: {
            from: String(h.from ?? ""),
            // A live figure is the one last read until the page loads a newer one.
            figure: String(h.figure ?? h.fallback?.value ?? ""),
            unit: String(h.unit ?? ""),
            ...(h.fallback ? { fallback: { value: String(h.fallback.value ?? ""), read: String(h.fallback.read ?? "") } } : {}),
          },
        }
      : {}),
    bench: data.bench === true,
    ...(data.cyrillic ? { cyrillic: data.cyrillic } : {}),
    body: content.trim(),
    data,
  };
}

/** The id an atom has on a page. @param {{ type: string, slug: string }} atom */
export function atomAnchor(atom) {
  return `${atom.type}-${atom.slug}`;
}

/** Whether an atom shows on a thing's page: at home there, or through `also`. @param {Atom} atom @param {string} thing */
export function belongsTo(atom, thing) {
  return atom.thing === thing || atom.also.includes(thing);
}

/**
 * The atom a successor pointer names, written `slug` (on this thing) or
 * `thing/slug`. One rule for the validator and the pages.
 * @param {Atom[]} atoms
 * @param {string} fromThing
 * @param {string} ref
 * @param {readonly AtomType[]} [types]
 * @returns {Atom | null}
 */
export function successorAtom(atoms, fromThing, ref, types = ATOM_TYPES) {
  const [thing, slug] = ref.includes("/") ? ref.split("/", 2) : [fromThing, ref];
  return atoms.find((a) => a.slug === slug && types.includes(a.type) && belongsTo(a, thing)) ?? null;
}

/** Everything an atom says, as one string: the fields a reader sees and the body. @param {Atom} atom */
export function atomText(atom) {
  const said = [atom.label, atom.value, atom.choice, atom.over, atom.cost, atom.question, atom.settles, proseText(parseMarkdown(atom.body)).trim()];
  return said.filter(Boolean).join(". ");
}

/**
 * Sentences in a run of prose. A full stop inside `0.1.0` or `nuget.org` has no
 * space after it, so it does not end one.
 * @param {string} prose
 */
export function sentenceCount(prose) {
  return prose.trim() === "" ? 0 : prose.trim().split(/(?<=[.!?]["'”’)]*)\s+(?=\S)/).length;
}

/**
 * What a headline's `from` names on its own thing, or null.
 * @param {string} thing
 * @param {string} from
 * @param {{ atoms: Atom[], readings: ReadingRow[] }} ctx
 * @returns {{ kind: "proof", atom: Atom } | { kind: "reading", reading: ReadingRow } | { kind: "live", key: string } | null}
 */
export function headlineTarget(thing, from, { atoms, readings }) {
  const [, kind, name] = from.match(/^(proof|reading|live):(.+)$/) ?? [];
  if (kind === "proof") {
    const atom = atoms.find((a) => a.type === "proof" && a.slug === name && belongsTo(a, thing));
    return atom ? { kind, atom } : null;
  }
  if (kind === "reading") {
    const reading = readings.find((r) => r.project === thing && r.label === name);
    return reading ? { kind, reading } : null;
  }
  return kind === "live" && LIVE_KEYS.includes(name) ? { kind, key: name } : null;
}

/** @param {unknown} value @param {string} said */
function cyrillicProblem(value, said) {
  if (value !== undefined && value !== "uk" && value !== "ru") return `cyrillic must be "uk" or "ru", got ${JSON.stringify(value)}`;
  if (value === undefined && CYRILLIC.test(said)) return 'has Cyrillic text, so it needs `cyrillic: "uk"` or `"ru"`';
  return null;
}

/**
 * What a private project's text or source gives away about its repository, or null.
 * @param {string} said
 */
function repositoryTrace(said) {
  if (refsIn(said).length > 0) return "a repository path at a commit";
  if (/\b(?:github|gitlab|githubusercontent)\.com\b/i.test(said)) return "a repository URL";
  if (/(?:^|[\s(`"])[\w.-]+\/[\w./-]*\.[a-z]{1,5}\b/i.test(said.replace(/https?:\/\/\S+/g, ""))) return "a repository path";
  if (/\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/.test(said)) return "a commit";
  return null;
}

/** @param {string} source @param {Atom} atom */
function sourceProblem(source, atom) {
  if (source.startsWith("=")) {
    if (atom.type !== "proof") return "a `= formula` is only for a proof, whose value it gives";
    return derivedProblem(source.slice(1), atom.value ?? "");
  }
  if (/^https:\/\/\S+$/.test(source) || refsIn(source)[0]?.text === source) return null;
  if (/\b\d{4}-\d{2}(-\d{2})?\b/.test(source)) return null;
  return `"${source}" is not an https URL, an owner/repo@<sha>:path, a \`= formula\`, or a named command with its date`;
}

/**
 * Everything wrong with one atom, each as a sentence the validator prints after
 * the file's name.
 * @param {Atom} atom
 * @param {AtomContext} ctx
 * @returns {string[]}
 */
export function atomProblems(atom, ctx) {
  /** @type {string[]} */
  const out = [];
  const { data } = atom;
  const home = ctx.things.get(atom.thing);
  if (!home) out.push(`"${atom.thing}" is not a project in lib/site.ts or a method in content/methods`);
  if (!SLUG.test(atom.slug)) out.push(`slug "${atom.slug}" must be lowercase kebab-case: it becomes the anchor`);
  if (!ATOM_TYPES.includes(atom.type)) {
    return [...out, `type must be one of ${ATOM_TYPES.join(", ")}, got ${JSON.stringify(data.type)}`];
  }
  const allowed = [...COMMON, ...FIELDS[atom.type]];
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) out.push(`"${key}" is not a field of a ${atom.type}`);
  }
  const badDate = data.date === undefined ? "is required" : dateProblem(data.date, ctx.latest);
  if (badDate) out.push(`date ${badDate}`);

  if (data.also !== undefined) {
    if (!Array.isArray(data.also) || data.also.some((/** @type {unknown} */ s) => typeof s !== "string")) {
      out.push("also must be a list of thing slugs");
    } else {
      if (new Set(data.also).size !== data.also.length) out.push("also names a thing twice");
      for (const s of data.also) {
        if (s === atom.thing) out.push(`also names "${s}", its own home`);
        else if (!ctx.things.has(s)) out.push(`also names "${s}", which is not a project or a method`);
      }
    }
  }
  for (const thing of [atom.thing, ...atom.also]) {
    const twin = ctx.atoms.find(
      (a) => atomAnchor(a) === atomAnchor(atom) && belongsTo(a, thing) && (a.thing !== atom.thing || a.slug !== atom.slug),
    );
    if (twin) out.push(`#${atomAnchor(atom)} on ${thing} is also ${twin.thing}/${twin.slug}`);
  }

  // The type's own fields.
  const need = (/** @type {string[]} */ ...keys) => {
    for (const key of keys) if (!text(data[key])) out.push(`${key} is required, as a quoted string`);
  };
  /** @param {string} key @param {AtomType[]} types */
  const pointer = (key, types) => {
    const name = text(data[key]);
    const hit = name ? successorAtom(ctx.atoms, atom.thing, name, types) : null;
    if (!name) out.push(`${key} is required: the ${types.join(" or ")} atom`);
    else if (!hit || hit.thing === atom.thing && hit.slug === atom.slug) {
      out.push(`${key} "${name}" is not a ${types.join(" or ")} on ${atom.thing}`);
    }
  };
  const tree = parseMarkdown(atom.body);
  const prose = proseText(tree).trim();
  if (!prose) out.push("body is empty");
  if (headings(tree).length > 0) out.push("body has a heading: an atom has none");

  if (atom.type === "update") {
    const words = countWords(tree);
    const lines = atom.body.split("\n").filter((l) => l.trim()).length;
    if (words > LIMITS.updateWords) out.push(`body is ${words} words, max ${LIMITS.updateWords}`);
    if (lines > LIMITS.updateLines) out.push(`body is ${lines} lines, max ${LIMITS.updateLines}`);
  }
  if (atom.type === "proof") {
    need("label", "value");
    if ((atom.label ?? "").length > LIMITS.label) out.push(`label is ${atom.label?.length} characters, max ${LIMITS.label}`);
    if ((atom.value ?? "").length > LIMITS.value) out.push(`value is ${atom.value?.length} characters, max ${LIMITS.value}`);
    if (sentenceCount(prose) > LIMITS.proofSentences) out.push(`body is ${sentenceCount(prose)} sentences, max ${LIMITS.proofSentences}`);
    for (const thing of [atom.thing, ...atom.also]) {
      if (ctx.readings.some((r) => r.project === thing && r.label === atom.label)) {
        out.push(`label "${atom.label}" is also a reading of ${thing} in lib/site.ts: keep one`);
      }
    }
  }
  if (atom.type === "decision") {
    need("choice", "over", "cost");
    if (data.status !== "standing" && data.status !== "reversed") out.push(`status must be "standing" or "reversed", got ${JSON.stringify(data.status)}`);
    if (data.status === "reversed") pointer("reversedBy", ["decision"]);
    else if (data.reversedBy !== undefined) out.push("reversedBy is only for a reversed decision");
  }
  if (atom.type === "question") {
    need("question", "settles");
    if (atom.question && !atom.question.endsWith("?")) out.push("question must end with a question mark");
    if (data.state !== "open" && data.state !== "answered") out.push(`state must be "open" or "answered", got ${JSON.stringify(data.state)}`);
    if (data.state === "answered") pointer("answeredBy", ["proof", "decision"]);
    else if (data.answeredBy !== undefined) out.push("answeredBy is only for an answered question");
  }

  const said = atomText(atom);
  const badCyrillic = cyrillicProblem(data.cyrillic, said);
  if (badCyrillic) out.push(badCyrillic);

  // Evidence.
  for (const key of ["source", "ref", "story"]) {
    if (data[key] !== undefined && !text(data[key])) out.push(`${key} must be a non-empty string`);
  }
  const { source, ref, story } = atom;
  if (!source && !ref && !story) {
    const [first] = figures(said);
    if (atom.type === "proof") out.push("a proof needs a source, a ref or a story");
    else if (first) out.push(`states ${first.raw}, so it needs a source, a ref or a story`);
  }
  if (source) {
    const bad = sourceProblem(source, atom);
    if (bad) out.push(`source ${bad}`);
  }
  if (ref) {
    const bad = refProblem(ref);
    if (bad) out.push(`ref ${bad}`);
  }
  if (story) {
    const told = ctx.stories.get(story);
    if (told === undefined) out.push(`story "${story}" has no content/posts/${story}.md`);
    // A source or a ref of its own is the evidence for what the story does not say;
    // a formula answers for the value alone.
    else if (!ref && (!source || source.startsWith("="))) {
      const claimed = source ? said.replace(atom.value ?? "", "") : said;
      const missing = missingNumber(claimed, told);
      if (missing) out.push(`states ${missing}, which is not in the story "${story}"`);
    }
  }
  if (home?.private) {
    if (ref) out.push(`${atom.thing} is private: no ref`);
    const trace = repositoryTrace(`${source ?? ""}\n${atom.body}\n${said}`);
    if (trace) out.push(`${atom.thing} is private, and this names ${trace}`);
  }
  return out;
}

/**
 * Everything wrong with a thing's index.md.
 * @param {ThingIndex} index
 * @param {AtomContext} ctx
 * @returns {string[]}
 */
export function thingProblems(index, ctx) {
  /** @type {string[]} */
  const out = [];
  const { data, slug } = index;
  const thing = ctx.things.get(slug);
  if (!thing) out.push(`"${slug}" is not a project in lib/site.ts or a method in content/methods`);
  if (thing?.kind === "method") out.push("a method's own file is its body: its folder holds atoms and no index.md");
  for (const key of Object.keys(data)) {
    if (!INDEX_FIELDS.includes(key)) out.push(`"${key}" is not a field of a thing`);
  }

  if (!text(data.question)) out.push("question is required, as a quoted string");
  else {
    if (index.question.length > LIMITS.question) out.push(`question is ${index.question.length} characters, max ${LIMITS.question}`);
    if (!index.question.endsWith("?")) out.push("question must end with a question mark");
  }
  if (data.bench !== undefined && typeof data.bench !== "boolean") out.push(`bench must be true or false, got ${JSON.stringify(data.bench)}`);

  const tree = parseMarkdown(index.body);
  const prose = proseText(tree).trim();
  const sentences = sentenceCount(prose);
  if (sentences === 0) out.push("body is empty: say where it stands");
  if (sentences > LIMITS.bodySentences) out.push(`body is ${sentences} sentences, max ${LIMITS.bodySentences}`);
  if (headings(tree).length > 0) out.push("body has a heading: where it stands is one paragraph");

  if (data.headline !== undefined) out.push(...headlineProblems(index, ctx));

  const badCyrillic = cyrillicProblem(data.cyrillic, `${index.question} ${index.headline?.unit ?? ""} ${prose}`);
  if (badCyrillic) out.push(badCyrillic);
  const trace = thing?.private ? repositoryTrace(`${index.question}\n${index.headline?.unit ?? ""}\n${index.body}`) : null;
  if (trace) out.push(`${slug} is private, and this names ${trace}`);
  return out;
}

/** @param {ThingIndex} index @param {AtomContext} ctx */
function headlineProblems({ slug, headline, data }, ctx) {
  /** @type {string[]} */
  const out = [];
  if (!headline) return ["headline must hold from, figure and unit"];
  const { from, figure, unit, fallback } = headline;
  const live = from.startsWith("live:");
  if (figure.length > LIMITS.figure) out.push(`headline.figure "${figure}" is ${figure.length} characters, max ${LIMITS.figure}`);
  if (!unit) out.push("headline.unit is required");
  if (unit.length > LIMITS.unit) out.push(`headline.unit is ${unit.length} characters, max ${LIMITS.unit}`);

  const target = headlineTarget(slug, from, ctx);
  if (!target) {
    return [...out, `headline.from "${from}" is not a proof, a reading or a live figure of ${slug} (proof:<atom>, reading:<label>, live:<${LIVE_KEYS.join("|")}>)`];
  }
  if (live) {
    if (!text(data.headline.fallback?.value) || !fallback) out.push("headline.fallback needs a value and the day it was read");
    else {
      const bad = dateProblem(data.headline.fallback.read, ctx.latest);
      if (bad) out.push(`headline.fallback.read ${bad}`);
      if (figure !== fallback.value) out.push("headline.figure must be the fallback's value, or left out");
    }
  } else if (fallback) out.push("headline.fallback is only for a live figure");
  if (!figure) return [...out, "headline.figure is required"];

  const value = target.kind === "proof" ? (target.atom.value ?? "") : target.kind === "reading" ? target.reading.value : figure;
  if (!value.includes(figure) || missingNumber(figure, value)) out.push(`headline.figure "${figure}" is not in "${value}"`);
  const near =
    target.kind === "proof"
      ? `${atomText(target.atom)} ${target.atom.source ?? ""} ${ctx.stories.get(target.atom.story ?? "") ?? ""}`
      : target.kind === "reading"
        ? `${value} ${target.reading.source}`
        : value;
  const missing = missingNumber(unit, near);
  if (missing) out.push(`headline.unit states ${missing}, which is not in what ${from} says`);
  return out;
}
