import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Runs scripts/caddy-test.sh against a stub `curl` that answers 404 to every
 * request, so each check prints what it expected. No Caddy and no network.
 */
export function runCaddyTestOffline(base = "http://caddy.invalid") {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), "caddy-stub-"));
  try {
    fs.writeFileSync(
      path.join(bin, "curl"),
      '#!/usr/bin/env bash\nwhile [ $# -gt 0 ]; do case "$1" in -o|-D) : >"$2"; shift ;; esac; shift; done\nprintf "404 "\n',
      { mode: 0o755 },
    );
    const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, BASE_URL: base, EXPECT_REV: "" };
    const r = spawnSync("bash", ["scripts/caddy-test.sh"], { env, encoding: "utf8", timeout: 60_000 });
    return { base, status: r.status, out: r.stdout };
  } finally {
    fs.rmSync(bin, { recursive: true, force: true });
  }
}
