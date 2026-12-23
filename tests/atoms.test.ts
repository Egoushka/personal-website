import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LIMITS,
  atomAnchor,
  atomProblems,
  atomText,
  parseAtom,
  parseThing,
  sentenceCount,
  thingProblems,
  type AtomContext,
} from "../lib/atoms.mjs";

const SHA = "a0b7ed04f0db2dd658bc8b568484218e5ee378fc";
type Fields = Record<string, unknown>;

/** A file with this frontmatter: `undefined` leaves a field out, and JSON is YAML. */
const file = (data: Fields, body: string) =>
  `---\n${Object.entries(data)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join("\n")}\n---\n${body}\n`;

const VALID: Record<string, { data: Fields; body: string }> = {
  update: { data: { type: "update", date: "2026-06-02" }, body: "Moved it to a new box." },
  proof: {
    data: { type: "proof", date: "2026-06-02", label: "Recall", value: "0.75", story: "measured" },
    body: "Over 16 cases. It says nothing about another repository.",
  },
  decision: {
    data: { type: "decision", date: "2026-06-02", choice: "One file", over: "A service", cost: "One index each", status: "standing" },
    body: "Nothing has to be running.",
  },
  question: {
    data: { type: "question", date: "2026-06-02", question: "Does it hold?", settles: "A second run", state: "open" },
    body: "I have not run it again.",
  },
};

const context = (): AtomContext => ({
  latest: "2026-06-10",
  things: new Map([
    ["open-thing", { kind: "project", private: false }],
    ["shut-thing", { kind: "project", private: true }],
    ["a-method", { kind: "method", private: false }],
  ]),
  atoms: [
    parseAtom("open-thing/recall", file(VALID.proof.data, VALID.proof.body)),
    parseAtom("open-thing/other-choice", file(VALID.decision.data, VALID.decision.body)),
    parseAtom("a-method/shared", file({ ...VALID.update.data, also: ["open-thing"] }, VALID.update.body)),
    parseAtom("a-method/answer", file({ ...VALID.proof.data, label: "Reply", value: "yes", also: ["open-thing"] }, "One run.")),
  ],
  readings: [{ project: "open-thing", label: "Tests", value: "97, 0 failed", source: "dotnet test, 12 projects" }],
  stories: new Map([["measured", "Recall was 0.75 over 16 cases, 0.8125 across candidates."]]),
});

const problems = (type: string, change: Fields = {}, body?: string, slug = "open-thing/mine") =>
  atomProblems(parseAtom(slug, file({ ...VALID[type].data, ...change }, body ?? VALID[type].body)), context());

const passes = (type: string, change?: Fields, body?: string, slug?: string) =>
  assert.deepEqual(problems(type, change, body, slug), [], `${type} ${JSON.stringify(change)}`);
const fails = (match: RegExp, type: string, change?: Fields, body?: string, slug?: string) => {
  const found = problems(type, change, body, slug);
  assert.ok(found.some((p) => match.test(p)), `${type} ${JSON.stringify(change)}: wanted ${match}, got ${JSON.stringify(found)}`);
};

test("atoms: one of each type passes, and its anchor is its type and slug", () => {
  for (const type of Object.keys(VALID)) passes(type);
  assert.equal(atomAnchor(parseAtom("open-thing/mine", file(VALID.decision.data, "x"))), "decision-mine");
  assert.equal(parseAtom("open-thing/mine", file(VALID.proof.data, "x")).thing, "open-thing");
});

test("atoms: type, home, slug and fields", () => {
  fails(/type must be one of/, "update", { type: "note" });
  fails(/not a project in lib\/site\.ts or a method/, "update", {}, undefined, "nowhere/mine");
  fails(/kebab-case/, "update", {}, undefined, "open-thing/Not_Kebab");
  passes("update", {}, undefined, "a-method/mine");
  fails(/"title" is not a field/, "update", { title: "A title" });
  fails(/"topics" is not a field/, "decision", { topics: ["mcp"] });
  fails(/"label" is not a field of a question/, "question", { label: "Recall" });
});

test("atoms: date is a quoted real day that is not in the future", () => {
  passes("update", { date: "2026-06-10" });
  fails(/date is required/, "update", { date: undefined });
  fails(/not a real date/, "update", { date: "2026-02-31" });
  fails(/in the future/, "update", { date: "2026-06-11" });
  const unquoted = parseAtom("open-thing/mine", "---\ntype: update\ndate: 2026-06-02\n---\nMoved.\n");
  assert.ok(atomProblems(unquoted, context()).some((p) => /must be a quoted/.test(p)));
});

test("atoms: also names other things, once each, and anchors stay unique on every page", () => {
  passes("update", { also: ["a-method"] });
  fails(/must be a list/, "update", { also: "a-method" });
  fails(/its own home/, "update", { also: ["open-thing"] });
  fails(/not a project or a method/, "update", { also: ["nowhere"] });
  fails(/names a thing twice/, "update", { also: ["a-method", "a-method"] });
  fails(/is also a-method\/shared/, "update", {}, undefined, "open-thing/shared");
});

test("atoms: an update is at most five lines and sixty words, with no heading", () => {
  passes("update", {}, Array(LIMITS.updateWords).fill("word").join(" "));
  fails(/61 words/, "update", {}, Array(LIMITS.updateWords + 1).fill("word").join(" "));
  passes("update", {}, "a\nb\nc\nd\ne");
  fails(/6 lines/, "update", {}, "a\nb\nc\nd\ne\nf");
  fails(/has a heading/, "update", {}, "## News\n\nMoved.");
  fails(/body is empty/, "update", {}, "");
});

test("atoms: a proof has a short label and value, one to three sentences, and a label of its own", () => {
  fails(/label is required/, "proof", { label: undefined });
  fails(/value is required/, "proof", { value: undefined });
  passes("proof", { label: "x".repeat(LIMITS.label) });
  fails(/label is 49 characters/, "proof", { label: "x".repeat(LIMITS.label + 1) });
  passes("proof", { value: "x".repeat(LIMITS.value) });
  fails(/value is 25 characters/, "proof", { value: "x".repeat(LIMITS.value + 1) });
  passes("proof", {}, "One. Two. Three.");
  fails(/4 sentences/, "proof", {}, "One. Two. Three. Four.");
  fails(/also a reading of open-thing/, "proof", { label: "Tests" });
  passes("proof", { label: "Tests" }, undefined, "a-method/mine");
  fails(/also a reading of open-thing/, "proof", { label: "Tests", also: ["open-thing"] }, undefined, "a-method/mine");
});

test("atoms: a decision names what lost and what it costs, and a reversed one what replaced it", () => {
  for (const key of ["choice", "over", "cost"]) fails(new RegExp(`${key} is required`), "decision", { [key]: undefined });
  fails(/status must be/, "decision", { status: "maybe" });
  passes("decision", { status: "reversed", reversedBy: "other-choice" });
  fails(/reversedBy is required/, "decision", { status: "reversed" });
  fails(/reversedBy "recall" is not a decision/, "decision", { status: "reversed", reversedBy: "recall" });
  fails(/reversedBy is only for/, "decision", { reversedBy: "other-choice" });
});

test("atoms: a question ends in a question mark, says what settles it, and an answered one points at its answer", () => {
  fails(/question is required/, "question", { question: undefined });
  fails(/question mark/, "question", { question: "It holds." });
  fails(/settles is required/, "question", { settles: undefined });
  fails(/state must be/, "question", { state: "closed" });
  passes("question", { state: "answered", answeredBy: "recall" });
  passes("question", { state: "answered", answeredBy: "other-choice" });
  passes("question", { state: "answered", answeredBy: "answer" }, undefined, "open-thing/mine");
  passes("question", { state: "answered", answeredBy: "a-method/answer" }, undefined, "a-method/mine");
  fails(/answeredBy is required/, "question", { state: "answered" });
  fails(/answeredBy "shared" is not a proof or decision/, "question", { state: "answered", answeredBy: "shared" });
  fails(/answeredBy "nowhere\/answer" is not a proof or decision/, "question", { state: "answered", answeredBy: "nowhere/answer" });
  fails(/answeredBy is only for/, "question", { answeredBy: "recall" });
});

test("atoms: a private thing's question and unit are checked for repository traces too", () => {
  const ctx = {
    ...context(),
    atoms: [
      ...context().atoms,
      parseAtom("shut-thing/mine", file({ ...VALID.proof.data, source: "https://example.com/run" }, "One run.")),
    ],
  };
  const question = parseThing(
    "shut-thing",
    `---\nquestion: "Does it name o/tool.cs?"\nheadline:\n  from: "proof:mine"\n  figure: "1"\n  unit: "one run"\n---\nIt waits.\n`,
  );
  assert.ok(thingProblems(question, ctx).some((p) => p.includes("repository path")));
  const unit = parseThing(
    "shut-thing",
    `---\nquestion: "Does it work?"\nheadline:\n  from: "proof:mine"\n  figure: "1"\n  unit: "in o/tool.cs"\n---\nIt waits.\n`,
  );
  assert.ok(thingProblems(unit, ctx).some((p) => p.includes("repository path")));
  const linked = parseThing(
    "shut-thing",
    `---\nquestion: "Does it work?"\nheadline:\n  from: "proof:mine"\n  figure: "1"\n  unit: "one run"\n---\nSee [the repo](https://github.com/o/tool).\n`,
  );
  assert.ok(thingProblems(linked, ctx).some((p) => p.includes("repository URL")));
});

test("atoms: successor pointers resolve by allowed type even when slugs repeat across things", () => {
  const question = parseAtom(
    "open-thing/speed",
    file({ ...VALID.question.data, state: "answered", answeredBy: "speed" }, "Mine."),
  );
  const proof = parseAtom(
    "a-method/speed",
    file({ ...VALID.proof.data, label: "Reply", value: "1", also: ["open-thing"] }, "One run."),
  );
  assert.deepEqual(atomProblems(question, { ...context(), atoms: [question, proof] }), []);
  assert.deepEqual(atomProblems(question, { ...context(), atoms: [proof, question] }), []);
});

test("atoms: Cyrillic text declares its language", () => {
  passes("update", { cyrillic: "uk" }, "The word is ок.");
  fails(/needs `cyrillic/, "update", {}, "The word is ок.");
  fails(/must be "uk" or "ru"/, "update", { cyrillic: "bg" });
});

test("atoms: a figure needs evidence, and a proof always does", () => {
  const source = "https://example.com/run";
  fails(/states 12, so it needs/, "update", {}, "Moved 12 services.");
  passes("update", { source }, "Moved 12 services.");
  fails(/states 12, so it needs/, "decision", { cost: "12 minutes a day" });
  fails(/states 12, so it needs/, "question", { settles: "12 more runs" });
  fails(/a proof needs a source, a ref or a story/, "proof", { story: undefined });
  passes("proof", { story: undefined, source });
  passes("proof", { story: undefined, ref: `owner/repo@${SHA}:docs/eval.md#L3-9` });
  fails(/source must be a non-empty string/, "proof", { source: "" });
});

test("atoms: a source is a URL, a file at a commit, a formula or a dated command", () => {
  for (const source of ["https://example.com/run", `owner/repo@${SHA}:docs/eval.md#L3`, "make eval, 2026-06-01", "= 3 / 4"]) {
    passes("proof", { story: undefined, source });
  }
  fails(/is not an https URL/, "proof", { source: "I remember it" });
  fails(/is not an https URL/, "proof", { source: "http://example.com/run" });
  fails(/source = 1 \/ 4 gives 0\.25/, "proof", { story: undefined, source: "= 1 / 4" });
  fails(/only for a proof/, "update", { source: "= 3 / 4" });
  fails(/ref "docs\/eval\.md" is not/, "proof", { ref: "docs/eval.md" });
});

test("atoms: a story backs only the numbers it states", () => {
  passes("proof", {}, "0.8125 across the whole list.");
  fails(/story "nothing" has no/, "proof", { story: "nothing" });
  fails(/states 17, which is not in the story/, "proof", {}, "Over 17 cases.");
  fails(/states 0\.8, which is not in the story/, "proof", { value: "0.8" });
  passes("proof", { source: "make eval, 2026-06-01" }, "Over 17 cases.");
  fails(/states 17, which is not in the story/, "proof", { source: "= 3 / 4" }, "Over 17 cases.");
});

test("atoms: a private project gives away nothing about its repository", () => {
  const shut = "shut-thing/mine";
  passes("proof", {}, undefined, shut);
  passes("proof", { source: "the research log, read 2026-06-01" }, undefined, shut);
  fails(/no ref/, "proof", { ref: `owner/repo@${SHA}:docs/eval.md` }, undefined, shut);
  fails(/a repository URL/, "proof", { source: "https://github.com/owner/repo" }, undefined, shut);
  fails(/a repository path at a commit/, "proof", { source: `owner/repo@${SHA}:docs/eval.md` }, undefined, shut);
  fails(/a repository path/, "update", {}, "See eval/RESULTS.md.", shut);
  fails(/a commit/, "update", {}, "Fixed in 8a71946aac.", shut);
  passes("update", { source: "https://github.com/owner/repo" }, "See eval/RESULTS.md.");
});

test("atoms: sentences are counted by the space after a stop, and the text is every field a reader sees", () => {
  assert.equal(sentenceCount("Version 0.1.0 is on nuget.org. It works."), 2);
  assert.equal(sentenceCount(""), 0);
  const text = atomText(parseAtom("open-thing/mine", file(VALID.decision.data, "See [the log](/writing/x/).")));
  for (const said of ["One file", "A service", "One index each", "See the log."]) assert.ok(text.includes(said), said);
});

// ── index.md ─────────────────────────────────────────────────────────────────

const INDEX = {
  question: "Does it hold?",
  headline: { from: "proof:recall", figure: "0.75", unit: "recall over 16 cases" },
  bench: true,
};
const index = (change: Fields = {}, body = "It runs. One user.", slug = "open-thing") =>
  thingProblems(parseThing(slug, file({ ...INDEX, ...change }, body)), context());
const headline = (change: Fields) => index({ headline: { ...INDEX.headline, ...change } });
const has = (found: string[], match: RegExp) => assert.ok(found.some((p) => match.test(p)), `wanted ${match}, got ${JSON.stringify(found)}`);

test("things: a question, a place where it stands, and nothing else", () => {
  assert.deepEqual(index(), []);
  assert.deepEqual(index({ headline: undefined, bench: undefined }), []);
  has(index({ question: undefined }), /question is required/);
  has(index({ question: "It holds." }), /question mark/);
  assert.deepEqual(index({ question: `${"x".repeat(LIMITS.question - 1)}?` }), []);
  has(index({ question: `${"x".repeat(LIMITS.question)}?` }), /91 characters/);
  has(index({ bench: "yes" }), /bench must be true or false/);
  has(index({ phase: "v0" }), /"phase" is not a field/);
  has(index({}, ""), /body is empty/);
  assert.deepEqual(index({}, "One. Two. Three. Four."), []);
  has(index({}, "One. Two. Three. Four. Five."), /5 sentences/);
  has(index({}, "## Now\n\nIt runs."), /has a heading/);
  has(index({}, "The word is ок."), /needs `cyrillic/);
  assert.deepEqual(index({ cyrillic: "uk" }, "The word is ок."), []);
  has(index({}, undefined, "nowhere"), /not a project/);
  has(index({ headline: undefined }, undefined, "a-method"), /folder holds atoms and no index\.md/);
  has(index({ headline: undefined }, "See eval/RESULTS.md.", "shut-thing"), /a repository path/);
});

test("things: a headline names a figure that exists on the same thing", () => {
  assert.deepEqual(headline({ from: "reading:Tests", figure: "97", unit: "tests in 12 projects" }), []);
  has(headline({ from: "proof:nothing" }), /is not a proof, a reading or a live figure/);
  has(headline({ from: "reading:Nothing" }), /is not a proof, a reading or a live figure/);
  has(headline({ from: "live:stars" }), /is not a proof, a reading or a live figure/);
  has(headline({ figure: "0.7" }), /"0\.7" is not in "0\.75"/);
  has(headline({ figure: undefined }), /figure is required/);
  has(headline({ figure: "0123456789" }), /10 characters, max 9/);
  has(headline({ unit: undefined }), /unit is required/);
  has(headline({ unit: "x".repeat(LIMITS.unit + 1) }), /61 characters/);
  has(headline({ unit: "recall over 99 cases" }), /states 99/);
  has(index({ headline: "0.75" }), /must hold from, figure and unit/);
});

test("things: a live headline carries the value last read and its day", () => {
  const live = { from: "live:containers", figure: undefined, unit: "containers" };
  assert.deepEqual(headline({ ...live, fallback: { value: "186", read: "2026-06-01" } }), []);
  has(headline(live), /fallback needs a value and the day/);
  has(headline({ ...live, fallback: { value: "186", read: "2026-06-11" } }), /in the future/);
  has(headline({ ...live, figure: "18", fallback: { value: "186", read: "2026-06-01" } }), /must be the fallback's value/);
  has(headline({ fallback: { value: "186", read: "2026-06-01" } }), /only for a live figure/);
});
