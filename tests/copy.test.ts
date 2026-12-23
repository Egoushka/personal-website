import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

// Site copy only: posts, docs and guides are prose the owner writes as content.
const SCAN_DIRS = ["app", "components", "lib"];
const EXT = /\.(ts|tsx|mjs)$/;
const LIST = path.join(process.cwd(), "content", "copy-banned-phrases.txt");

function bannedPhrases(): string[] {
  return fs
    .readFileSync(LIST, "utf8")
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type Hit = { phrase: string; context: string };

function findBanned(text: string, phrases: string[]): Hit[] {
  const hits: Hit[] = [];
  for (const phrase of phrases) {
    const pattern = new RegExp(escapeRe(phrase).replace(/\s+/g, "\\s+"), "gi");
    for (const m of text.matchAll(pattern)) {
      const at = m.index ?? 0;
      const context = text.slice(Math.max(0, at - 50), at + m[0].length + 50).replace(/\s+/g, " ");
      hits.push({ phrase, context });
    }
  }
  return hits;
}

// esbuild strips comments and compiles JSX text / string literals into JS
// strings, so what is scanned is the copy that can reach a page, not the code
// comments around it.
function compiledCopy(source: string, file = "copy.tsx"): string {
  const loader = file.endsWith(".tsx") ? "tsx" : file.endsWith(".ts") ? "ts" : "js";
  return transformSync(source, {
    loader,
    jsx: "automatic",
    format: "esm",
    target: "esnext",
    legalComments: "none",
    minifyWhitespace: true,
  }).code;
}

function copyFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (EXT.test(entry.name)) out.push(full);
    }
  };
  for (const dir of SCAN_DIRS) walk(path.join(process.cwd(), dir));
  return out.sort();
}

test("copy: the banned phrase list exists and has entries", () => {
  const phrases = bannedPhrases();
  assert.ok(phrases.length > 0, "content/copy-banned-phrases.txt has no phrases");
});

test("copy: the scanner reads rendered text and ignores comments", () => {
  const phrases = ["counted from", "by hand"];
  assert.equal(findBanned(compiledCopy("const x = <p>counted from public sources</p>;"), phrases).length, 1);
  assert.equal(findBanned(compiledCopy('const x = "written BY   HAND";'), phrases).length, 1);
  assert.equal(findBanned(compiledCopy("// counted from a comment\nconst x = 1;"), phrases).length, 0);
  assert.equal(findBanned(compiledCopy("/* by hand */\nconst x = 1;"), phrases).length, 0);
  assert.equal(findBanned(compiledCopy("const x = [{ a: 1, // by hand\n b: 2 }];"), phrases).length, 0);
});

test("copy: no banned phrase appears in site copy", () => {
  const phrases = bannedPhrases();
  const failures: string[] = [];
  for (const file of copyFiles()) {
    const rel = path.relative(process.cwd(), file);
    for (const hit of findBanned(compiledCopy(fs.readFileSync(file, "utf8"), file), phrases)) {
      failures.push(`${rel}: "${hit.phrase}" — ${hit.context}`);
    }
  }
  assert.deepEqual(failures, [], `banned phrases in site copy:\n${failures.join("\n")}`);
});

test("copy: no banned phrase appears in a thing or an atom", () => {
  const phrases = bannedPhrases();
  const root = path.join(process.cwd(), "content", "things");
  const failures = fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".md"))
    .sort()
    .flatMap((f) => findBanned(fs.readFileSync(path.join(root, f), "utf8"), phrases).map((hit) => `${f}: "${hit.phrase}" — ${hit.context}`));
  assert.deepEqual(failures, [], `banned phrases in things:\n${failures.join("\n")}`);
});
