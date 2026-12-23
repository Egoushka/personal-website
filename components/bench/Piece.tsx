import FigureMarks from "@/components/bench/FigureMarks";
import StatusFig, { type StatusPick } from "@/components/StatusFig";
import { Glyph, STATUS_WORD, type Status } from "@/components/thing/StatusGlyph";
import Lang from "@/components/Lang";
import type { CyrillicLang } from "@/lib/lang";
import type { ResolvedHeadline } from "@/lib/things";

/** The figure of a headline, live where the box counts it. */
export function Figure({ headline }: { headline: ResolvedHeadline }) {
  const { from, figure } = headline;
  return from.kind === "live" ? <StatusFig pick={from.key as StatusPick} fallback={figure} /> : figure;
}

/**
 * One thing on the bench: the label of its radio, so its text is the radio's
 * name. A front piece leads with its question, then the answer drawn from its
 * own value, and signs off with its name and state (the order is CSS: the name
 * comes first for a screen reader). A shelf piece is one row: glyph, name,
 * and the question it is there to answer.
 */
export default function Piece({
  slug,
  name,
  status,
  question,
  lang,
  headline,
  front,
  checked,
}: {
  slug: string;
  name: string;
  status: Status;
  question?: string;
  lang?: CyrillicLang;
  headline?: ResolvedHeadline;
  front: boolean;
  checked?: boolean;
}) {
  return (
    <label className={front ? "piece piece-front" : "piece piece-shelf"} htmlFor={`pick-${slug}`}>
      <input className="pick" type="radio" name="bench" id={`pick-${slug}`} defaultChecked={checked} />
      {front ? (
        <>
          <span className="piece-head">
            <span className="piece-name">
              <Glyph status={status} />
              <span>{name}</span>
            </span>{" "}
            <span className="piece-status">{STATUS_WORD[status]}</span>
          </span>
          {question && (
            <span className="piece-q">
              <Lang text={question} lang={lang} />
            </span>
          )}
          <FigureMarks headline={headline} name={name} />
          {headline ? (
            <span className="piece-answer">
              <b className="figv">
                <Figure headline={headline} />
              </b>{" "}
              <span className="piece-unit">{headline.unit}</span>
            </span>
          ) : (
            <span className="piece-none">Not answered yet</span>
          )}
        </>
      ) : (
        <>
          <span className="piece-name">
            <Glyph status={status} />
            <span>{name}</span>
            <span className="visually-hidden">{STATUS_WORD[status]}, </span>
          </span>{" "}
          {question && (
            <span className="piece-ask">
              <Lang text={question} lang={lang} />
            </span>
          )}{" "}
          <span className="visually-hidden">{headline ? `${headline.figure} ${headline.unit}` : "Not answered yet"}</span>
        </>
      )}
    </label>
  );
}
