import { test } from "node:test";
import assert from "node:assert/strict";
import * as esbuild from "esbuild";

// PostEnhancements ships in every post's first-load JS (the R-24 budget in
// scripts/smoke.mjs), so a handler only docs pages use loads on its first click.
test("Copy as Markdown is a lazy import, not part of every post's first-load JS", async () => {
  const entry = "components/PostEnhancements.tsx";
  const { metafile } = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    splitting: true,
    format: "esm",
    jsx: "automatic",
    external: ["react", "react/*"],
    outdir: "unused",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  const chunks = metafile.outputs;
  const main = Object.keys(chunks).find((name) => chunks[name].entryPoint === entry)!;
  // What the browser fetches up front: the entry chunk and everything it imports statically.
  const firstLoad = new Set([main]);
  for (const name of firstLoad) {
    for (const i of chunks[name].imports) if (i.kind !== "dynamic-import" && !i.external) firstLoad.add(i.path);
  }
  const sources = (names: Iterable<string>) => [...names].flatMap((name) => Object.keys(chunks[name].inputs));
  assert.ok(sources(firstLoad).includes(entry));
  assert.ok(!sources(firstLoad).includes("lib/copy-page.ts"), "lib/copy-page.ts is in the first-load JS");
  const later = Object.keys(chunks).filter((name) => !firstLoad.has(name));
  assert.ok(sources(later).includes("lib/copy-page.ts"), "lib/copy-page.ts loads on the first click");
});
