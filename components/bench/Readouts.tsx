import type { Reading } from "@/lib/site";
import { sourceParts } from "@/lib/source-parts.mjs";
import type { ResolvedHeadline } from "@/lib/things";

/** A hand holds this many; the dossier has every reading with its source. */
const SHOWN = 3;
/** Three rows of ticks, the width of a cell. A larger count is not drawn, as in FigureMarks. */
const PER_ROW = 32;
const ROWS_MAX = 3;
const HEIGHT = 16;
/** In the rack up to this many units are blocks, large enough to count by eye. */
const BLOCKS = 12;

const NUMBER = String.raw`(?:≈|\$|v)?\d[\d,.]*\d|(?:≈|\$|v)?\d`;
const TOKEN = `(?:${NUMBER})(?:-[\\w.]+|k|%|×)?(?:–(?:${NUMBER}))?`;
const LEAD = new RegExp(`^(${TOKEN}(?: (?:→|of) ${TOKEN})?)(?=$|[\\s,:])`);

/** "5, instead of hundreds" is 5 and "instead of hundreds". A list ("1, 2 and 4 of 8") has no one figure in front. */
export function splitReading(value: string): { figure?: string; rest: string } {
  const figure = /^\d+, \d+ and /.test(value) ? undefined : LEAD.exec(value)?.[1];
  if (!figure) return { rest: value };
  return { figure, rest: value.slice(figure.length).replace(/^[\s,:—]+/, "") };
}

/** Two versions joined by a word ("0.1.0 to 0.1.4") and a list with its total ("1, 2 and 4 of 8") are one figure. */
const JOINED = /^(?:v?\d+(?:\.\d+)+ (?:to|and) v?\d+(?:\.\d+)+|\d+(?:, \d+)* and \d+ of \d+)(?=$|[\s,:])/;
/** What may stand before a measured figure: a currency, a score's name, a rate. */
const BEFORE = /^(?:USD|F1|every) (?=\d)/;

/**
 * A value as its figures and its words, in order and with nothing dropped, so a
 * dossier sets every figure the same way whatever the length of the value.
 */
export function figureParts(value: string): { text: string; figure: boolean }[] {
  return value.split(/(?<= · )/).flatMap((part) => {
    const before = BEFORE.exec(part)?.[0] ?? "";
    const tail = part.slice(before.length);
    const figure = JOINED.exec(tail)?.[0] ?? splitReading(tail).figure;
    if (!figure) return [{ text: part, figure: false }];
    return [
      { text: before, figure: false },
      { text: figure, figure: true },
      { text: tail.slice(figure.length), figure: false },
    ].filter((p) => p.text !== "");
  });
}

/** A count, a share or "A of B" as filled and empty ticks; anything else has no honest drawing. */
export function ticksFor(figure: string): { on: number; total: number } | undefined {
  const of = /^(\d+) of (\d+)$/.exec(figure);
  if (of) return Number(of[2]) <= PER_ROW ? { on: Number(of[1]), total: Number(of[2]) } : undefined;
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(figure);
  if (percent) return { on: Math.round(Number(percent[1]) / 4), total: 25 };
  const count = /^\d+$/.test(figure) ? Number(figure) : 0;
  return count > 0 && count <= PER_ROW * ROWS_MAX ? { on: count, total: count } : undefined;
}

/** The headline's own reading, or one that prints the same measured figure (a share or a score, not a bare count). */
function restates({ label, value }: Reading, headline?: ResolvedHeadline): boolean {
  if (!headline) return false;
  const { from, figure } = headline;
  return (from.kind === "reading" && from.label === label) || (/\d\.\d/.test(figure) && value.includes(figure));
}

function Ticks({ on, total, rack }: { on: number; total: number; rack: boolean }) {
  const pitch = rack && total <= BLOCKS ? 12 : 4;
  const rows = Math.ceil(total / PER_ROW);
  const width = Math.min(total, PER_ROW) * pitch;
  const height = (HEIGHT - 2 * (rows - 1)) / rows;
  const line = { strokeWidth: height, strokeDasharray: pitch === 4 ? "2 2" : "9 3" };
  const run = (from: number, to: number) =>
    Array.from({ length: rows }, (_, r) => {
      const [a, b] = [Math.max(from - r * PER_ROW, 0), Math.min(to - r * PER_ROW, PER_ROW)];
      return a < b ? `M${a * pitch} ${r * (height + 2) + height / 2}H${b * pitch}` : "";
    }).join("");
  return (
    <svg className="fm-svg" aria-hidden="true" viewBox={`0 0 ${width} ${HEIGHT}`} width={width} height={HEIGHT}>
      {on < total && <path className="fm-ghost" d={run(on, total)} {...line} />}
      {on > 0 && <path className={rack ? "fm-lit" : "fm-than"} d={run(0, on)} {...line} />}
    </svg>
  );
}

/**
 * The thing's other readings as small instruments: a label, the figure the value
 * leads with, and one tick for each unit of a count (each 4% of a share). In a
 * front piece's hand they are the rack, one row each on the plate; under a shelf
 * piece's drawing they are a bank of three cells. A reading that restates the
 * headline is left out. The source is the title; it names no repository.
 */
export default function Readouts({ readings, headline, rack = false }: { readings: Reading[]; headline?: ResolvedHeadline; rack?: boolean }) {
  const rows = readings.filter((r) => !restates(r, headline)).slice(0, SHOWN);
  if (rows.length === 0) return null;
  return (
    <dl className={rack ? "hand-rack" : "hand-reads"}>
      {rows.map(({ label, value, source }) => {
        const { figure, rest } = splitReading(value);
        const ticks = figure && ticksFor(figure);
        return (
          <div key={label} title={`Source: ${sourceParts(source, () => false).map((p) => p.text).join("")}`}>
            <dt>{label}</dt>
            <dd>
              {figure && <b className="read-fig">{figure}</b>} {ticks && <Ticks {...ticks} rack={rack} />} {rest && <span>{rest}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
