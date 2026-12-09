import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CLASSES, readPrivateTerms, scanText } from "../lib/kb/private-patterns.mjs";
import { rolloutProblems } from "../lib/kb/rollout.mjs";

// One planted string per class, each built from parts so this file does not itself trip the guard.
const PLANTED: Record<string, string> = {
  "home-path-linux": ["", "home", "someone", "x.txt"].join("/"),
  "home-path-macos": ["", "Users", "someone", "x.txt"].join("/"),
  "home-path-windows": "C:\\" + "Users\\someone",
  "work-segment": "see wo" + "rk/employer-repo",
  ipv4: [10, 20, 30, 40].join("."),
  key: "gh" + "p_" + "a".repeat(36),
  "private-key": "-----BEGIN " + "RSA PRIVATE KEY-----",
};

test("kb guard: every class catches a planted string, and the test plants every class", () => {
  assert.deepEqual(Object.keys(PLANTED).sort(), Object.keys(CLASSES).sort());
  for (const [name, planted] of Object.entries(PLANTED)) {
    const classes = scanText(`line ${planted} end`).map((h) => h.class);
    assert.ok(classes.includes(name), `${name} not caught`);
  }
});

test("kb guard: values that are not secrets or addresses do not trip it", () => {
  const clean = [
    "version 1.2.3.4 of the tool",
    "pkg@8.0.0.1",
    "range 192.0.2.7 and 198.51.100.9 and 203.0.113.250 are documentation",
    "net 10.0.0.0",
    "a checksum " + "f".repeat(64),
    "a VAT number DE123456789 and BE0123456749",
    "300.1.1.1 is not an address",
    "the artwork/ folder and homework/ notes",
  ].join("\n");
  assert.deepEqual(scanText(clean), []);
});

test("kb guard: layer two reads one regex per line from .private-terms", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kb-terms-"));
  const file = path.join(dir, ".private-terms");
  fs.writeFileSync(file, "# comment\n\nsecret-?codename\n");
  const terms = readPrivateTerms(file);
  assert.equal(terms.length, 1);
  assert.deepEqual(scanText("about Secret-Codename today", terms).map((h) => h.class), ["private-terms"]);
  assert.deepEqual(readPrivateTerms(path.join(dir, "absent")), []);
});

test("kb rollout record: a batch after the first needs an extend line for the one before", () => {
  const two = { attest: { kinds: ["vat", "ssn"] } };
  assert.deepEqual(rolloutProblems({ attest: { kinds: ["vat"] } }, ""), []);
  assert.deepEqual(rolloutProblems({}, ""), []);
  assert.equal(rolloutProblems(two, "# only a comment").length, 1);
  assert.equal(rolloutProblems(two, "2026-12-09 attest/vat hold").length, 1);
  assert.deepEqual(rolloutProblems(two, "2026-12-09 attest/vat extend"), []);
  assert.equal(rolloutProblems(two, "not a line\n2026-12-09 attest/vat extend").length, 1);
});
