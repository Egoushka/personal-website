"use client";

import { useState } from "react";
import Link from "next/link";
import { chip, chipCount, segment, segmentButton } from "@/components/ui/toggle";
import type { AtomType } from "@/lib/things";

/**
 * Field notes, with the type and the thing as filters over them.
 *
 * Every row is server-rendered and arrives as a finished node, so the page is a
 * complete list before any JavaScript runs: this only hides rows and reorders
 * the groups. It gets a row's type and date to do that with, and never its text.
 * With JS off the controls are hidden by CSS and every row is there, by thing.
 */
export type AtomGroup = {
  slug: string;
  name: string;
  href: string;
  /** In the order of the thing's own page. */
  rows: { key: string; type: AtomType; date: string; node: React.ReactNode }[];
};

type Order = "thing" | "changed";

const ORDERS: { key: Order; label: string }[] = [
  { key: "thing", label: "By thing" },
  { key: "changed", label: "Last changed" },
];

const newest = (g: AtomGroup) => g.rows.reduce((max, r) => (r.date > max ? r.date : max), "");

export default function AtomFilter({
  groups,
  types,
}: {
  groups: AtomGroup[];
  types: { type: AtomType; name: string; count: number }[];
}) {
  const [active, setActive] = useState<AtomType[]>([]);
  const [thing, setThing] = useState("");
  const [order, setOrder] = useState<Order>("thing");

  const kept = groups
    .filter((g) => thing === "" || g.slug === thing)
    .map((g) => ({ ...g, rows: g.rows.filter((r) => active.length === 0 || active.includes(r.type)) }))
    .filter((g) => g.rows.length > 0);
  // sort() is stable, so two things changed on one day keep the order of the lanes.
  const shown =
    order === "thing"
      ? kept
      : kept
          .map((g) => ({ ...g, rows: [...g.rows].sort((a, b) => b.date.localeCompare(a.date)) }))
          .sort((a, b) => newest(b).localeCompare(newest(a)));

  const total = groups.reduce((sum, g) => sum + g.rows.length, 0);
  const count = shown.reduce((sum, g) => sum + g.rows.length, 0);
  const toggle = (type: AtomType) => setActive((a) => (a.includes(type) ? a.filter((x) => x !== type) : [...a, type]));

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b pb-6" data-pagefind-ignore>
        <ul className="filter-bar flex flex-wrap gap-2" aria-label="Filter by type">
          <li>
            <button type="button" className={chip} aria-pressed={active.length === 0} onClick={() => setActive([])}>
              All <span className={chipCount}>{total}</span>
            </button>
          </li>
          {types.map((t) => (
            <li key={t.type}>
              <button
                type="button"
                className={chip}
                aria-pressed={active.includes(t.type)}
                data-umami-event="filter-notes"
                data-umami-event-to={t.type}
                onClick={() => toggle(t.type)}
              >
                {t.name} <span className={chipCount}>{t.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="filter-row flex min-w-0 items-center gap-2">
          <label htmlFor="filter-thing" className="text-sm text-muted-foreground">
            Thing
          </label>
          <select
            id="filter-thing"
            value={thing}
            onChange={(e) => setThing(e.target.value)}
            className="h-8 max-w-56 min-w-0 cursor-pointer rounded-lg border border-input bg-background px-2 text-sm text-foreground"
          >
            <option value="">All</option>
            {groups.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sort-bar flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Order</span>
          <div role="group" aria-label="Order of the things" className={segment}>
            {ORDERS.map((o) => (
              <button key={o.key} type="button" className={segmentButton} aria-pressed={order === o.key} onClick={() => setOrder(o.key)}>
                {o.label}
              </button>
            ))}
          </div>
          <span className="visually-hidden" aria-live="polite">
            {count === total ? `${total} notes` : `${count} of ${total} notes`}
          </span>
        </div>
      </div>

      {shown.map((g) => (
        <section key={g.slug} className="border-b py-6 last:border-b-0" aria-labelledby={`thing-${g.slug}`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 id={`thing-${g.slug}`} className="text-subtitle font-semibold text-balance">
              <Link prefetch={false} href={g.href} className="inline-block min-h-6 hover:underline hover:underline-offset-4">
                {g.name}
              </Link>
            </h2>{" "}
            <p className="shrink-0 text-xs leading-4 font-medium text-muted-foreground tabular-nums">
              {g.rows.length} {g.rows.length === 1 ? "note" : "notes"}
            </p>
          </div>
          <ul className="mt-3 divide-y">{g.rows.map((r) => r.node)}</ul>
        </section>
      ))}

      {count === 0 && <p className="py-10 text-muted-foreground">Nothing matches that filter.</p>}
    </>
  );
}
