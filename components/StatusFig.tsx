"use client";

import { useStatus } from "@/lib/status";

export type StatusPick = "downloads" | "containers" | "uptime";

/**
 * One figure that is the dated value until /status.json answers, then the live
 * one. A missing or stale file keeps the dated value, so the figure never goes
 * blank and never claims to be fresher than it is. `data-live` marks a figure the
 * live document supplied: on the bench its thing's state glyph pulses once.
 */
export default function StatusFig({ pick, fallback }: { pick: StatusPick; fallback: string }) {
  const s = useStatus();
  let live: string | undefined;
  if (s) {
    if (pick === "downloads" && s.package) live = String(s.package.downloads);
    if (pick === "containers") live = String(s.containers);
    if (pick === "uptime") live = `${s.uptimeDays} d`;
  }
  return <span data-live={live === undefined ? undefined : ""}>{live ?? fallback}</span>;
}
