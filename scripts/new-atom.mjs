#!/usr/bin/env node
// Starts an atom (ADR 0015): `npm run atom -- <type> <thing> <slug>` writes the type's
// skeleton to content/drafts/things/<thing>/<slug>.md, dated today, in the main
// checkout from any worktree (lib/drafts.mjs). Refuses a slug that is already a draft
// or published on that thing: with the type, the slug becomes the anchor. An atom has
// no evidence pack; its evidence is its own `source`, `ref` or `story`.
import fs from "node:fs";
import path from "node:path";
import { ATOM_TYPES } from "../lib/atoms.mjs";
import { draftsDir } from "../lib/drafts.mjs";
import { projectBlock } from "../lib/evidence.mjs";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const [type, thing, slug] = process.argv.slice(2);
if (!ATOM_TYPES.includes(type) || !SLUG.test(thing ?? "") || !SLUG.test(slug ?? "") || slug === "index") {
  console.error(`usage: npm run atom -- <${ATOM_TYPES.join("|")}> <thing> <slug>  (lowercase kebab-case; <type>-<slug> becomes the anchor)`);
  process.exit(2);
}

const ROOT = process.cwd();
const isProject = projectBlock(fs.readFileSync(path.join(ROOT, "lib", "site.ts"), "utf8")).includes(`\n    slug: "${thing}",`);
if (!isProject && !fs.existsSync(path.join(ROOT, "content", "methods", `${thing}.md`))) {
  console.error(`ERROR "${thing}" is not a project in lib/site.ts or a method in content/methods`);
  process.exit(1);
}
// From a worktree the drafts are in the main checkout: print those paths whole.
const rel = (/** @type {string} */ p) => (path.relative(ROOT, p).startsWith("..") ? p : path.relative(ROOT, p));
const draft = path.join(draftsDir(ROOT), "things", thing, `${slug}.md`);
const live = path.join(ROOT, "content", "things", thing, `${slug}.md`);
const taken = [draft, live].find((p) => fs.existsSync(p));
if (taken) {
  console.error(`ERROR ${rel(taken)} already exists`);
  process.exit(1);
}

/** @type {Record<string, string[]>} */
const FIELDS = {
  update: [],
  proof: ['label: "TODO what the figure is"', 'value: "TODO"'],
  decision: ['choice: "TODO"', 'over: "TODO what lost"', 'cost: "TODO"', "status: standing"],
  question: ['question: "TODO?"', 'settles: "TODO what would answer it"', "state: open"],
};
/** @type {Record<string, string>} */
const BODY = {
  update: "TODO what happened, in one to five lines.",
  proof: "TODO what the figure means and where it stops.",
  decision: "TODO why, in a sentence or two.",
  question: "TODO what I know so far.",
};
// The local date, in the form the validator wants: "sv-SE" writes YYYY-MM-DD.
const today = new Date().toLocaleDateString("sv-SE");
const evidence = '# One of these when it states a figure, and always for a proof:\n# source: "https://…"\n# ref: "owner/repo@<sha>:path#L12"\n# story: "post-slug"';

fs.mkdirSync(path.dirname(draft), { recursive: true });
fs.writeFileSync(draft, `---\n${[`type: ${type}`, `date: "${today}"`, ...FIELDS[type], evidence].join("\n")}\n---\n${BODY[type]}\n`);

console.log(`wrote ${rel(draft)}

Next:
  1. replace every TODO; the date is the day it was true, asked or decided
  2. npm run validate -- --draft ${thing}/${slug}
  3. publish: move it to ${rel(live)}`);
