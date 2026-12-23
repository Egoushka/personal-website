import { test } from "node:test";
import assert from "node:assert/strict";
import { atomRows, dossierProblems, homeProblems, notesProblems, readAtoms, STORY_PATHS } from "../scripts/thing-checks.mjs";
import { sourceParts } from "../lib/source-parts.mjs";

const proof = { thing: "tool", slug: "score", type: "proof", date: "2026-12-01" };
const question = { thing: "other", slug: "why", type: "question", date: "2026-12-02", also: ["tool"] };
const atoms = [proof, question];

const source = '<span data-source="">the <a href="#">log</a></span>';
const row = (a: typeof proof, inner = "") =>
  `<li id="${a.type}-${a.slug}" data-atom="${a.thing}/${a.slug}" class="x"><ul><li>nested</li></ul>${inner}<time dateTime="${a.date}">a day</time></li>`;
const proofRow = row(proof, `<div data-proof=""><div>9</div>${source}</div>`);
const reading = `<li><div data-proof=""><p>2 MB</p>${source}</div></li>`;
const page = proofRow + reading + row(question);
const reqs = (found: string[][]) => found.map(([req]) => req);

test("WB-2 and WB-3: a dossier with every atom, date and source passes", () => {
  assert.deepEqual(dossierProblems(page, atoms), []);
  assert.deepEqual(atomRows(page).map((r) => r.key), ["tool/score", "other/why"]);
});

test("WB-2: an atom missing, repeated, without its anchor or not of this thing fails", () => {
  assert.deepEqual(reqs(dossierProblems(proofRow, atoms)), ["WB-2"]);
  assert.ok(reqs(dossierProblems(page + proofRow, atoms)).includes("WB-2"));
  assert.deepEqual(reqs(dossierProblems(page.replace('id="proof-score"', 'id="score"'), atoms)), ["WB-2"]);
  assert.deepEqual(reqs(dossierProblems(page, [proof])), ["WB-2"]);
});

test("WB-3: an atom without its date, or a proof or reading without a source, fails", () => {
  assert.deepEqual(reqs(dossierProblems(page.replace('dateTime="2026-12-02"', 'dateTime="2026-12-03"'), atoms)), ["WB-3"]);
  assert.deepEqual(reqs(dossierProblems(proofRow.replace(source, "") + row(question), atoms)), ["WB-3"]);
  assert.deepEqual(reqs(dossierProblems(page.replace(reading, reading.replace(source, '<span data-source=""></span>')), atoms)), ["WB-3"]);
});

test("WB-2 and WB-3: Field notes has every atom once, dated, linked to its home's anchor", () => {
  const href = (a: { thing: string; type: string; slug: string }) => `/projects/${a.thing}/#${a.type}-${a.slug}`;
  const li = (a: typeof proof) => `<li data-atom="${a.thing}/${a.slug}"><a href="${href(a)}">x</a><time datetime="${a.date}"></time></li>`;
  const html = li(proof) + li(question);
  assert.deepEqual(notesProblems(html, atoms, href), []);
  assert.ok(reqs(notesProblems(li(proof), atoms, href)).includes("WB-2"));
  assert.deepEqual(reqs(notesProblems(html.replace("#proof-score", ""), atoms, href)), ["WB-2"]);
  assert.deepEqual(reqs(notesProblems(html.replace('datetime="2026-12-01"', ""), atoms, href)), ["WB-3"]);
});

test("the checks read the site's own atoms and 24 fixed story addresses", () => {
  assert.ok(readAtoms(process.cwd()).length > 0);
  assert.equal(new Set(STORY_PATHS).size, 24);
});

test("a source links a public file at its commit and an https URL, and nothing else", () => {
  const isPublic = (repo: string) => repo === "o/tool";
  assert.deepEqual(sourceParts("make eval, o/tool@abcdef123:docs/a.md#L4, see https://www.nuget.org/x/.", isPublic), [
    { text: "make eval, " },
    { text: "docs/a.md at abcdef1", href: "https://github.com/o/tool/blob/abcdef123/docs/a.md#L4" },
    { text: ", see " },
    { text: "nuget.org/x", href: "https://www.nuget.org/x/" },
    { text: "." },
  ]);
  assert.deepEqual(sourceParts("o/secret@abcdef123:a.md", isPublic), [{ text: "a.md at abcdef1", href: undefined }]);
});

const bench = (slug: string, on = false) =>
  `<input class="pick" type="radio" id="pick-${slug}" name="bench"${on ? ' checked=""' : ""}/><label class="piece piece-front" for="pick-${slug}"><b class="figv">9</b></label>` +
  `<article class="hand" aria-labelledby="hand-${slug}"><b class="figv">9</b><a href="/projects/${slug}/">Open the dossier</a></article>`;

test("WB-1: one input and one hand per project, one picked, each hand linking its dossier", () => {
  const html = bench("a", true) + bench("b");
  assert.deepEqual(homeProblems(html, ["a", "b"]), []);
  assert.ok(reqs(homeProblems(html, ["a", "b", "c"])).includes("WB-1"), "a project not on the bench");
  assert.deepEqual(reqs(homeProblems(bench("a") + bench("b"), ["a", "b"])), ["WB-1"], "none picked");
  assert.deepEqual(reqs(homeProblems(bench("a", true) + bench("b", true), ["a", "b"])), ["WB-1"], "two picked");
  assert.deepEqual(reqs(homeProblems(html.replace('href="/projects/b/"', 'href="/shop/"'), ["a", "b"])), ["WB-1"]);
});

test("WB-4: a figure on the home page belongs to a thing or a product", () => {
  const product = '<details name="products" class="prow"><span class="num">4 MB</span></details>';
  assert.deepEqual(homeProblems(bench("a", true) + product, ["a"]), []);
  assert.deepEqual(reqs(homeProblems(bench("a", true) + '<b class="figv">1,204</b>', ["a"])), ["WB-4"]);
  assert.deepEqual(reqs(homeProblems(bench("a", true) + '<div class="kpi"></div>', ["a"])), ["WB-4"]);
});
