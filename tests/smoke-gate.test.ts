// The browser smoke test waits for host admission before it launches a browser (inc-mxzewi9z-niok).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/smoke.mjs", import.meta.url));

// Runs the script with a fake heavy-slot first on PATH and no browsers to launch; returns what the fake was called with.
function run(extra: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "smoke-gate-"));
  const log = join(dir, "args");
  writeFileSync(join(dir, "heavy-slot"), `#!/bin/sh\necho "gated=$SMOKE_GATED $@" > "${log}"\nexit 7\n`);
  chmodSync(join(dir, "heavy-slot"), 0o755);
  const env = { ...process.env, PATH: `${dir}:${process.env.PATH}`, PLAYWRIGHT_BROWSERS_PATH: dir, BASE_URL: "http://127.0.0.1:1", HEAVY_SLOT_HELD: "", SMOKE_GATED: "", CI: "", ...extra };
  const r = spawnSync(process.execPath, [script], { cwd: dir, env, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stderr: r.stderr, call: existsSync(log) ? readFileSync(log, "utf8") : "" };
}

test("smoke re-runs itself under heavy-slot and marks the re-run", () => {
  const r = run({});
  assert.equal(r.status, 7, r.stderr);
  assert.match(r.call, /^gated=1 --name website-smoke -- .*smoke\.mjs/);
});

test("a marked re-run, a held slot and CI do not ask heavy-slot again", () => {
  for (const extra of [{ SMOKE_GATED: "1" }, { HEAVY_SLOT_HELD: "1" }, { CI: "true" }] as Record<string, string>[]) assert.equal(run(extra).call, "", JSON.stringify(extra));
});
