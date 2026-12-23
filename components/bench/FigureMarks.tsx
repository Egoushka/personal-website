import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { ResolvedHeadline } from "@/lib/things";

/**
 * The bench's instruments: a headline figure counted out in marks. A share or a
 * score is a rule of ticks beside the one it is compared with, "A of B" is B
 * cells with A filled, a small count is that many slots wired to the one thing
 * they share, a larger count is one tick each, and a time is a strip or a ruler.
 *
 * Everything drawn comes from the figure and its unit. A count over FIELD_MAX is
 * not drawn: a sample of its marks would not be the count. The text beside it
 * carries the meaning, so a drawing is hidden from screen readers.
 */
type Row = { label: string; value: string; share: number };
export type Marks =
  | { kind: "rows"; rows: Row[]; axis: [string, string]; key: string; saved?: { from: number; label: string } }
  | { kind: "cells"; filled: number; total: number; key: string }
  | { kind: "slots"; count: number; hub: string; key: string }
  | { kind: "field"; count: number; frame?: string; key: string }
  | { kind: "days"; count: number; then?: string; key: string }
  | { kind: "ruler"; count: number; suffix: string; key: string };

const FIELD_MAX = 240;
const TIME: Record<string, string> = { s: "second", min: "minute", h: "hour", ms: "millisecond" };

/** "defects fixed in …" is a defect, "hypotheses survived" a hypothesis. */
function singular(unit: string): string {
  const plural = /^(?:[\w-]+ )?[\w-]*?s\b/.exec(unit)?.[0];
  if (!plural) return "unit";
  return plural.endsWith("theses") ? plural.replace(/es$/, "is") : plural.slice(0, -1);
}

/** What the unit compares the figure with: "against 54.2% for grep", "up from 0.773". */
function comparison(unit: string): { value: string; label: string } | undefined {
  const m = /\b(against|from) (\d+(?:\.\d+)?%?)(?: for (?:an? )?(.+))?/.exec(unit);
  return m ? { value: m[2], label: m[3] ?? (m[1] === "from" ? "before" : "compared with") } : undefined;
}

export function marksFor(figure: string, unit: string, name: string): Marks | null {
  const f = figure.trim();
  const than = comparison(unit);

  const percent = /^(\d+(?:\.\d+)?)%$/.exec(f);
  if (percent) {
    const value = Number(percent[1]);
    const axis: [string, string] = ["0", "100%"];
    const key = "One tick is 1%";
    // "82.9% fewer" leaves 17.1% of what there was: that is drawn, and the gap is dimensioned with the figure itself.
    if (/^(?:fewer|less)\b/.test(unit)) {
      const left = Math.round((100 - value) * 10) / 10;
      return {
        kind: "rows",
        rows: [
          { label: `with ${name}`, value: `${left}%`, share: left / 100 },
          { label: "without it", value: "100%", share: 1 },
        ],
        axis,
        key,
        saved: { from: left / 100, label: `${f} ${/^\w+/.exec(unit)![0]}` },
      };
    }
    const rows = [{ label: name, value: f, share: value / 100 }];
    if (than) rows.push({ ...than, share: parseFloat(than.value) / 100 });
    return { kind: "rows", rows, axis, key };
  }

  if (/^(?:0?\.\d+|1\.0+)$/.test(f)) {
    const rows = [{ label: name, value: f, share: Number(f) }];
    if (than) rows.push({ ...than, share: Number(than.value) });
    return { kind: "rows", rows, axis: ["0", "1"], key: "One tick is 0.01" };
  }

  const of = /^(\d+) of (\d+)$/.exec(f);
  if (of && Number(of[2]) <= 24) {
    return { kind: "cells", filled: Number(of[1]), total: Number(of[2]), key: `One cell is one ${singular(unit)}` };
  }

  const time = /^(\d+) (days|s|min|h|ms)$/.exec(f);
  if (time) {
    const count = Number(time[1]);
    if (time[2] === "days") {
      return count <= 31 ? { kind: "days", count, then: /\bthen (\w+)/.exec(unit)?.[1], key: "One block is one day" } : null;
    }
    return count <= 60 ? { kind: "ruler", count, suffix: time[2], key: `One tick is one ${TIME[time[2]]}` } : null;
  }

  if (!/^\d[\d,]*$/.test(f)) return null;
  const count = Number(f.replace(/,/g, ""));
  if (count < 2 || count > FIELD_MAX) return null;
  const one = /\b(?:behind|from|on) (one \w+)/.exec(unit)?.[1];
  if (count <= 12) return { kind: "slots", count, hub: one ?? name, key: `One slot is one ${singular(unit)}` };
  return { kind: "field", count, frame: one, key: `One tick is one ${singular(unit)}` };
}

const vars = (v: Record<string, number>) => v as CSSProperties;
const times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

/**
 * Vertical ticks as one dashed stroke per row, so 197 of them are a line of
 * markup and not 197 elements. Sizes are whole pixels at the drawn width.
 */
function Svg({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <svg className="fm-svg" aria-hidden="true" viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
      {children}
    </svg>
  );
}

function Rule({ share, large, lead }: { share: number; large: boolean; lead: boolean }) {
  const [width, height, ticks] = large ? [400, 24, 100] : [200, 22, 50];
  const lit = Math.round(share * ticks) * 4;
  const line = { strokeWidth: height, strokeDasharray: "2 2" };
  return (
    <Svg width={width} height={height}>
      {lit < width && <path className="fm-ghost" d={`M${lit} ${height / 2}H${width}`} {...line} />}
      {lit > 0 && <path className={lead ? "fm-lit" : "fm-than"} d={`M0 ${height / 2}H${lit}`} {...line} />}
    </Svg>
  );
}

function Field({ count, large }: { count: number; large: boolean }) {
  // Rows of fifty. Drawn large, each ten stands apart so the count can be read off.
  const rows = Math.ceil(count / 50);
  const [width, height, gap] = large ? [400, rows > 1 ? 18 : 32, 8] : [200, rows > 1 ? 9 : 24, 4];
  const y = (row: number) => row * (height + gap) + height / 2;
  const d = large
    ? times(Math.ceil(count / 10), (t) => {
        const x = (t % 5) * 83;
        return `M${x} ${y(Math.floor(t / 5))}h${Math.min(10, count - t * 10) * 7 - 2}`;
      })
    : times(rows, (r) => `M0 ${y(r)}h${Math.min(50, count - r * 50) * 4 - 2}`);
  return (
    <Svg width={width} height={rows * (height + gap) - gap}>
      <path className="fm-lit" d={d.join("")} strokeWidth={height} strokeDasharray={large ? "5 2" : "2 2"} />
    </Svg>
  );
}

function Ruler({ count, large }: { count: number; large: boolean }) {
  const [width, height] = large ? [400, 56] : [200, 36];
  const step = Math.floor((width - 2) / count);
  const d = times(count + 1, (i) => `M${i * step + 1} ${height}V${i % 10 === 0 || i === count ? 0 : i % 5 === 0 ? height / 3 : height / 1.75}`);
  return (
    <Svg width={width} height={height}>
      <path className="fm-lit" d={d.join("")} strokeWidth={2} />
    </Svg>
  );
}

/** The line under a large drawing: its two ends, with what one mark stands for between them. */
function Axis({ marks }: { marks: Marks }) {
  let ends: string[] = [];
  if (marks.kind === "rows") ends = marks.axis;
  if (marks.kind === "cells") ends = [`${marks.filled} filled`, `${marks.total - marks.filled} empty`];
  if (marks.kind === "days") ends = ["day 1", marks.then ?? `day ${marks.count}`];
  if (marks.kind === "ruler") ends = ["0", `${marks.count} ${marks.suffix}`];
  return (
    <span className="fm-axis">
      {ends[0] && <span>{ends[0]}</span>}
      <span>{marks.key}</span>
      {ends[1] && <span>{ends[1]}</span>}
    </span>
  );
}

function Drawing({ marks, large }: { marks: Marks; large: boolean }) {
  switch (marks.kind) {
    case "rows":
      return (
        <>
          {marks.rows.map((r, i) => (
            <Fragment key={r.label}>
              <span className="fm-row">
                {large && (
                  <span className="fm-label">
                    <span>{r.label}</span> <b>{r.value}</b>
                  </span>
                )}
                <Rule share={r.share} large={large} lead={i === 0} />
              </span>
              {i === 0 && marks.saved && (
                <span className="fm-saved" style={vars({ "--from": marks.saved.from })}>
                  {large && <b>{marks.saved.label}</b>}
                </span>
              )}
            </Fragment>
          ))}
        </>
      );
    case "cells":
      return (
        <>
          <span className="fm-cells">
            {times(marks.total, (i) => <i key={i} className={i < marks.filled ? "fm-on" : undefined} />)}
          </span>
        </>
      );
    case "slots":
      return (
        <>
          <span className="fm-slots">
            {times(marks.count, (i) => <i key={i}>{large && i + 1}</i>)}
          </span>
          <span className="fm-hub">{large && marks.hub}</span>
        </>
      );
    case "field":
      if (!large || !marks.frame) return <Field count={marks.count} large={large} />;
      return (
        <span className="fm-frame">
          <span className="fm-label">{marks.frame}</span>
          <Field count={marks.count} large />
        </span>
      );
    case "days":
      return (
        <>
          <span className="fm-cells fm-days">
            {times(marks.count, (i) => <i key={i} className="fm-on">{large && i + 1}</i>)}
            {marks.then && times(2, (i) => <i key={`gone-${i}`} className="fm-gone" />)}
          </span>
        </>
      );
    case "ruler":
      return (
        <>
          <Ruler count={marks.count} large={large} />
        </>
      );
  }
}

/** Small on a front piece, large with its labels and its key in the hand. */
export default function FigureMarks({ headline, name, large = false }: { headline?: ResolvedHeadline; name: string; large?: boolean }) {
  const marks = headline && marksFor(headline.figure, headline.unit, name);
  // A piece keeps the empty box: it holds the drawing's row in the rail.
  if (large && !marks) return null;
  return (
    <span className={large ? "figure-marks fm-large" : "figure-marks"} aria-hidden="true">
      {marks && <Drawing marks={marks} large={large} />}
      {large && marks && !("saved" in marks && marks.saved) && <Axis marks={marks} />}
    </span>
  );
}
