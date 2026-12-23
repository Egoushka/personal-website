import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import matter from "gray-matter";
import { ATOM_TYPES } from "../lib/atoms.mjs";

const SITE_TS = 'export const projects: Project[] = [\n  {\n    slug: "chronicle",\n  },\n];\n';

test("atom: a skeleton of each type in the drafts, which only needs its TODOs replaced", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "new-atom-"));
  const run = (script: string, ...args: string[]) =>
    spawnSync(process.execPath, [path.resolve("scripts", script), ...args], { cwd: dir, encoding: "utf8" });
  const atom = (...args: string[]) => run("new-atom.mjs", ...args);
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  try {
    write("lib/site.ts", SITE_TS);
    write("lib/topics.ts", fs.readFileSync("lib/topics.ts", "utf8"));
    write("lib/highlight.ts", fs.readFileSync("lib/highlight.ts", "utf8"));
    write("content/things/chronicle/index.md", '---\nquestion: "Does it work?"\n---\nIt runs.\n');

    assert.equal(atom("note", "chronicle", "x").status, 2, "an unknown type is a usage error");
    assert.equal(atom("proof", "chronicle", "Not_Kebab").status, 2);
    assert.equal(atom("proof", "chronicle", "index").status, 2, "index.md is the thing itself");
    assert.match(atom("proof", "nowhere", "x").stderr, /not a project .* or a method/);

    for (const type of ATOM_TYPES) {
      const made = atom(type, "chronicle", `a-${type}`);
      assert.equal(made.status, 0, made.stderr);
      const { data } = matter(fs.readFileSync(path.join(dir, "content/drafts/things/chronicle", `a-${type}.md`), "utf8"));
      assert.equal(data.type, type);
      assert.equal(data.date, new Date().toLocaleDateString("sv-SE"));
    }
    assert.equal(atom("update", "chronicle", "a-update").status, 1, "an existing draft is never overwritten");
    write("content/things/chronicle/out.md", "---\n---\n");
    assert.match(atom("update", "chronicle", "out").stderr, /content\/things\/chronicle\/out\.md already exists/);
    fs.rmSync(path.join(dir, "content/things/chronicle/out.md"));

    // The validator reads the drafts only when asked, and says what is left to do.
    const drafts = run("validate-content.mjs", "--drafts");
    assert.match(drafts.stderr, /things\/chronicle\/a-decision\.md: still has a TODO/);
    assert.match(drafts.stderr, /things\/chronicle\/a-proof\.md: a proof needs a source/);
    assert.doesNotMatch(run("validate-content.mjs").stderr, /content\/drafts/);
    const one = run("validate-content.mjs", "--draft", "chronicle/a-decision");
    assert.match(one.stderr, /a-decision/);
    assert.doesNotMatch(one.stderr, /a-proof/);
    assert.match(run("validate-content.mjs", "--draft", "chronicle/none").stderr, /no content\/drafts\/things\/chronicle\/none\.md/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("validate: things and atoms are checked in place, with the links to them", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "things-"));
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  const errors = () => spawnSync(process.execPath, [path.resolve("scripts/validate-content.mjs")], { cwd: dir, encoding: "utf8" }).stderr;
  try {
    write("lib/site.ts", SITE_TS);
    write("lib/topics.ts", fs.readFileSync("lib/topics.ts", "utf8"));
    write("lib/highlight.ts", fs.readFileSync("lib/highlight.ts", "utf8"));
    write("content/things/chronicle/moved.md", '---\ntype: update\ndate: "2026-01-02"\n---\nMoved, see [this](/projects/chronicle/#update-moved).\n');
    assert.match(errors(), /content\/things\/chronicle\/index\.md: missing/);

    write("content/things/chronicle/index.md", '---\nquestion: "Does it work?"\n---\nIt runs.\n');
    assert.doesNotMatch(errors(), /content\/things/);

    write("content/things/loose.md", "Loose.\n");
    write("content/things/chronicle/bad.md", '---\ntype: update\ndate: "2026-01-02"\n---\nTODO [a](/projects/chronicle/#update-gone) [b](#update-moved)\n');
    const found = errors();
    assert.match(found, /content\/things\/loose\.md: an atom goes in its thing's folder/);
    assert.match(found, /bad\.md: still has a TODO/);
    assert.match(found, /#update-gone but that project has no such atom/);
    assert.match(found, /links to "#update-moved": the text shows on more than one page/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
