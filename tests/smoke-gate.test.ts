// The browser smoke test waits for host admission before it launches a browser (inc-mxzewi9z-niok).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("smoke re-runs itself under heavy-slot when the host has one and no outer gate holds a slot", () => {
  const dir = mkdtempSync(join(tmpdir(), "smoke-gate-"));
  const log = join(dir, "args");
  writeFileSync(join(dir, "heavy-slot"), `#!/bin/sh\necho "$@" > "${log}"\nexit 7\n`);
  chmodSync(join(dir, "heavy-slot"), 0o755);
  const script = fileURLToPath(new URL("../scripts/smoke.mjs", import.meta.url));
  const env = { ...process.env, PATH: `${dir}:${process.env.PATH}`, HEAVY_SLOT_HELD: "", CI: "" };
  const r = spawnSync(process.execPath, [script], { env, encoding: "utf8", timeout: 60_000 });
  assert.equal(r.status, 7, r.stderr);
  assert.match(readFileSync(log, "utf8"), /^--name website-smoke -- .*smoke\.mjs/);
});
