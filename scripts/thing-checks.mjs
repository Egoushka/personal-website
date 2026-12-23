// The WB-xx assertions, run by check-build.mjs over ./out. Pure functions over
// HTML, so a test can hand them a page that breaks each rule. WB-1: the bench has
// every project, one picked, each hand linking its dossier. WB-2: every atom on its
// thing's page and in Field notes. WB-3: dates and sources. WB-4: no figure on home
// outside a thing or a product. WB-5: every published story keeps its address.
import fs from "node:fs";
import path from "node:path";
import { ATOM_TYPES, atomAnchor, parseAtom } from "../lib/atoms.mjs";

/** Every published story address on 2026-12-23. A rename needs a redirect, not an edit here. */
export const STORY_PATHS = [
  "agent-checks-added-lines",
  "attest",
  "brickyard-code-index",
  "chargehand-blind-test",
  "chronicle",
  "chronicle-vs-grep",
  "dns-is-not-access-control",
  "homelab",
  "implock",
  "limitless-after-support",
  "making-a-repo-public",
  "nytka-custody",
  "nytka-what-it-is",
  "nytka-without-a-pendant",
  "oura-platform",
  "paid-mcp-tools",
  "periscope-shared-browser",
  "recipes-cooking-journal",
  "rewrite-nobody-can-accept",
  "silent-deploys",
  "switchboard-front-door",
  "switchknife-small-libraries",
  "synapse",
  "tin-phone-functions",
];

/** The element that opens at `start`, nested ones of its kind included. */
function elementAt(html, start, tag) {
  const edge = new RegExp(`<${tag}\\b|</${tag}>`, "g");
  edge.lastIndex = start;
  let depth = 0;
  for (let m = edge.exec(html); m; m = edge.exec(html)) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index + m[0].length);
  }
  return html.slice(start);
}

const textOf = (html) => html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** The rows a page prints for atoms: `thing/slug`, its id, its HTML. */
export function atomRows(html) {
  return [...html.matchAll(/<li\b[^>]*\sdata-atom="([^"]+)"[^>]*>/g)].map((m) => ({
    key: m[1],
    id: attr(m[0], "id"),
    html: elementAt(html, m.index, "li"),
  }));
}

const keyOf = (atom) => `${atom.thing}/${atom.slug}`;
const dated = (row, atom) => new RegExp(`<time\\b[^>]*\\sdatetime="${atom.date}"`, "i").test(row.html);

/** WB-2 and WB-3 on a thing's page, given the atoms it has to show. */
export function dossierProblems(html, atoms) {
  const out = [];
  const rows = atomRows(html);
  for (const atom of atoms) {
    const anchor = atomAnchor(atom);
    const hits = rows.filter((r) => r.key === keyOf(atom));
    if (hits.length !== 1) out.push(["WB-2", `shows ${keyOf(atom)} ${hits.length} times, not once`]);
    const ids = html.split(` id="${anchor}"`).length - 1;
    if (hits.length === 1 && (hits[0].id !== anchor || ids !== 1)) out.push(["WB-2", `${keyOf(atom)} is not the one element with id="${anchor}"`]);
    if (hits.length === 1 && !dated(hits[0], atom)) out.push(["WB-3", `${keyOf(atom)} prints no <time datetime="${atom.date}">`]);
  }
  for (const r of rows) {
    if (!atoms.some((a) => keyOf(a) === r.key)) out.push(["WB-2", `shows ${r.key}, which is not an atom of this thing`]);
  }
  for (const m of html.matchAll(/<div\b[^>]*\sdata-proof="[^"]*"[^>]*>/g)) {
    const row = elementAt(html, m.index, "div");
    const at = row.search(/<span\b[^>]*\sdata-source="/);
    if (at < 0 || !textOf(elementAt(row, at, "span"))) out.push(["WB-3", `a proof prints no source: ${textOf(row).slice(0, 80)}`]);
  }
  return out;
}

/** WB-2 and WB-3 on Field notes: every atom once, linked to its anchor on its home. */
export function notesProblems(html, atoms, hrefOf) {
  const out = [];
  const rows = atomRows(html);
  for (const atom of atoms) {
    const hits = rows.filter((r) => r.key === keyOf(atom));
    if (hits.length !== 1) {
      out.push(["WB-2", `shows ${keyOf(atom)} ${hits.length} times, not once`]);
      continue;
    }
    if (!hits[0].html.includes(`href="${hrefOf(atom)}"`)) out.push(["WB-2", `${keyOf(atom)} does not link to ${hrefOf(atom)}`]);
    if (!dated(hits[0], atom)) out.push(["WB-3", `${keyOf(atom)} prints no <time datetime="${atom.date}">`]);
  }
  if (rows.length !== atoms.length) out.push(["WB-2", `has ${rows.length} rows for ${atoms.length} atoms`]);
  return out;
}

/** Classes a figure is set in, anywhere on the site. */
const FIGURE_CLASS = /\bclass="(?:[^"]*\s)?(?:figv|num|kpi|kpis|score)(?:\s[^"]*)?"/;

/**
 * The home page: one input per project with exactly one checked, a hand per
 * project that links its dossier (WB-1), and no figure outside a piece, a hand
 * or a product row (WB-4).
 */
export function homeProblems(html, slugs) {
  const out = [];
  const inputs = html.match(/<input\b[^>]*>/g)?.filter((t) => /\bclass="(?:[^"]*\s)?pick(?:\s|")/.test(t)) ?? [];
  const ids = inputs.map((t) => t.match(/\bid="pick-([^"]+)"/)?.[1]);
  for (const slug of slugs) {
    const n = ids.filter((id) => id === slug).length;
    if (n !== 1) out.push(["WB-1", `has ${n} inputs for ${slug}`]);
  }
  if (inputs.length !== slugs.length) out.push(["WB-1", `has ${inputs.length} inputs for ${slugs.length} projects`]);
  const checked = inputs.filter((t) => /\schecked\b/.test(t)).length;
  if (checked !== 1) out.push(["WB-1", `has ${checked} things picked, not one`]);
  const hands = [...html.matchAll(/<article class="hand"[^>]*aria-labelledby="hand-([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  for (const slug of slugs) {
    if (!hands.some(([, s, body]) => s === slug && body.includes(`href="/projects/${slug}/"`))) {
      out.push(["WB-1", `the hand of ${slug} is missing or does not link its dossier`]);
    }
  }
  const rest = html
    .replace(/<label class="piece[^"]*"[\s\S]*?<\/label>/g, "")
    .replace(/<article class="hand"[\s\S]*?<\/article>/g, "")
    .replace(/<details\b[^>]*\bclass="prow[^"]*"[\s\S]*?<\/details>/g, "");
  const stray = rest.match(FIGURE_CLASS);
  if (stray) out.push(["WB-4", `a figure stands outside a thing or a product: ${stray[0]}`]);
  return out;
}

/** Every atom in content/things, read with the parser the site reads them with. */
export function readAtoms(root) {
  const dir = path.join(root, "content", "things");
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      fs
        .readdirSync(path.join(dir, d.name))
        .filter((f) => f.endsWith(".md") && f !== "index.md")
        .map((f) => parseAtom(`${d.name}/${f.replace(/\.md$/, "")}`, fs.readFileSync(path.join(dir, d.name, f), "utf8"))),
    );
}

export function runThingChecks({ root, out, fail }) {
  const atoms = readAtoms(root);
  if (!atoms.length || atoms.some((a) => !ATOM_TYPES.includes(a.type))) fail("WB-2", path.join(root, "content", "things"), "no atoms, or one with no type");
  const page = (...p) => path.join(out, ...p, "index.html");
  const baseOf = (thing) => (fs.existsSync(page("projects", thing)) ? "projects" : "methods");
  const pages = (base) =>
    fs
      .readdirSync(path.join(out, base), { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== "threads" && fs.existsSync(page(base, d.name)))
      .map((d) => d.name);

  for (const base of ["projects", "methods"]) {
    for (const slug of pages(base)) {
      const file = page(base, slug);
      const own = atoms.filter((a) => a.thing === slug || (a.also ?? []).includes(slug));
      for (const [req, problem] of dossierProblems(fs.readFileSync(file, "utf8"), own)) fail(req, file, problem);
    }
  }
  for (const thing of new Set(atoms.flatMap((a) => [a.thing, ...(a.also ?? [])]))) {
    if (!fs.existsSync(page(baseOf(thing), thing))) fail("WB-2", page(baseOf(thing), thing), "a thing with atoms has no page");
  }

  const notes = page("notes");
  if (!fs.existsSync(notes)) fail("WB-2", notes, "missing");
  else {
    const hrefOf = (a) => `/${baseOf(a.thing)}/${a.thing}/#${atomAnchor(a)}`;
    for (const [req, problem] of notesProblems(fs.readFileSync(notes, "utf8"), atoms, hrefOf)) fail(req, notes, problem);
  }

  const home = path.join(out, "index.html");
  for (const [req, problem] of homeProblems(fs.readFileSync(home, "utf8"), pages("projects"))) fail(req, home, problem);

  for (const slug of STORY_PATHS) {
    if (!fs.existsSync(page("writing", slug))) fail("WB-5", page("writing", slug), "a published story has no page at its address");
  }
}
