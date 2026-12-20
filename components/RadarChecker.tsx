"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkManifest, type RadarHit } from "@/lib/radar-check";
import type { RadarEntry } from "@/lib/radar";

type Entry = Pick<RadarEntry, "name" | "ring" | "quadrant" | "reason" | "result" | "since" | "affects">;

const RING_TONE: Record<string, string> = {
  adopt: "text-success",
  trial: "text-info",
  assess: "text-warning",
  hold: "text-muted-foreground",
};

/**
 * Paste or choose a manifest; matching happens entirely in this tab. There is
 * no fetch here, so the page's `connect-src 'self'` policy holds unchanged.
 */
export default function RadarChecker({ entries }: { entries: Entry[] }) {
  const [text, setText] = useState("");
  const [filename, setFilename] = useState("");
  const result = useMemo(() => (text.trim() ? checkManifest(text, filename, entries) : null), [text, filename, entries]);
  // One count per page view, once a manifest is recognised. The file text
  // never leaves the tab; only its kind and how many packages and hits it had.
  const reported = useRef(false);
  useEffect(() => {
    if (!result || result.kind === "unknown" || reported.current) return;
    reported.current = true;
    (window as unknown as { waymark?: { track: (n: string, d?: Record<string, string | number>) => void } }).waymark?.track(
      "radar-check",
      { kind: result.kind, packages: result.packages.length, hits: result.hits.length },
    );
  }, [result]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFilename(file.name);
    setText(await file.text());
  };

  return (
    <section className="rounded-xl border bg-card p-5 md:p-6" aria-labelledby="radar-check-h">
      <h2 id="radar-check-h" className="font-display text-2xl font-semibold tracking-tight">
        Does this apply to me?
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Paste a <code>.csproj</code>, <code>package.json</code>, <code>package-lock.json</code> or{" "}
        <code>compose.yaml</code>. The match runs in your browser; nothing is sent anywhere.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm font-medium transition-colors hover:bg-accent">
          Choose a file
          <input
            type="file"
            className="sr-only"
            accept=".csproj,.props,.targets,.json,.yaml,.yml"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </label>
        {filename && <span className="text-xs text-muted-foreground">{filename}</span>}
        {text && (
          <button
            type="button"
            className="inline-flex min-h-8 items-center rounded-md border border-input px-3 text-sm transition-colors hover:bg-accent"
            onClick={() => {
              setText("");
              setFilename("");
            }}
          >
            Clear
          </button>
        )}
      </div>
      <label className="mt-4 block text-sm font-medium" htmlFor="radar-paste">
        Or paste the file
      </label>
      <textarea
        id="radar-paste"
        value={text}
        onChange={(e) => {
          setFilename("");
          setText(e.target.value);
        }}
        rows={7}
        spellCheck={false}
        placeholder={'<PackageReference Include="Some.Package" Version="1.2.3" />'}
        className="mt-1.5 w-full rounded-md border border-input bg-background p-3 font-mono text-xs"
      />
      {result && (
        <div className="mt-4" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            Read {result.packages.length} {result.packages.length === 1 ? "package" : "packages"}
            {result.kind !== "unknown" ? ` from a ${result.kind} manifest` : ""}.
            {result.hits.length === 0
              ? " Nothing on the radar applies to this stack."
              : ` ${result.hits.length} radar ${result.hits.length === 1 ? "entry applies" : "entries apply"}.`}
          </p>
          {result.kind === "unknown" && (
            <p className="mt-1 text-sm text-muted-foreground">
              Could not recognise that file. Paste XML (.csproj), JSON (package.json) or YAML (compose.yaml).
            </p>
          )}
          {result.hits.length > 0 && (
            <ul className="mt-3 grid gap-3">
              {result.hits.map((h: RadarHit) => (
                <li key={`${h.entry.name}:${h.affect.name}:${h.installed.version}`} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 className="font-semibold">{h.entry.name}</h3>
                    <span className={`text-xs font-medium ${RING_TONE[h.entry.ring] ?? ""}`}>
                      {h.entry.ring} · {h.entry.quadrant}
                    </span>
                  </div>
                  <p className="mt-1 text-sm">
                    You have <code>{h.installed.name}</code> {h.installed.version}; fixed in {h.affect.fixed}.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">{h.affect.fix}</p>
                  {h.entry.result && <p className="mt-2 text-xs text-muted-foreground">{h.entry.result}</p>}
                </li>
              ))}
            </ul>
          )}
          {result.kind !== "unknown" && result.packages.length > 0 && result.hits.length === 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Entries without <code>affects</code> cannot be checked automatically; they stay listed below.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
