import { atomAnchor, type Atom as ParsedAtom } from "@/lib/atoms.mjs";
import { formatDay } from "@/lib/dates";
import type { Atom, ResolvedHeadline } from "@/lib/things";
import Lang from "@/components/Lang";
import StatusFig from "@/components/StatusFig";
import FigureMarks from "@/components/bench/FigureMarks";
import AtomBody from "@/components/thing/AtomBody";
import { evidence, Provenance, Row } from "@/components/thing/AtomRows";
import { Source } from "@/components/thing/AtomSource";
import { sectionHeading } from "@/components/thing/AtomSection";

type LivePick = React.ComponentProps<typeof StatusFig>["pick"];

/** The figure, its unit, and the bench's drawing of it with its scale. No drawing where a mark for each unit would not be the count. */
function Figure({ headline, name }: { headline: ResolvedHeadline; name: string }) {
  return (
    <>
      <p>
        <span className="answer-figure">
          {headline.from.kind === "live" ? (
            <StatusFig pick={headline.from.key as LivePick} fallback={headline.figure} />
          ) : (
            headline.figure
          )}
        </span>{" "}
        <span className="mt-1 block text-base leading-6 font-medium text-pretty">{headline.unit}</span>
      </p>
      <div className="mt-5 empty:hidden">
        <FigureMarks headline={headline} name={name} large />
      </div>
    </>
  );
}

/**
 * The question's answer today: one figure, its unit, its drawing and where it came
 * from. The row it came from is not under Proofs as well, so when that row is an
 * atom this is where the atom lives: its anchor, date, body and evidence. With no
 * headline the panel says so and names what is still open.
 */
export default function Answer({ name, on, headline, open }: { name: string; on: string; headline?: ResolvedHeadline; open?: Atom }) {
  const from = headline?.from;
  return (
    <section aria-labelledby="answer" className="pn answer self-start">
      <h2 id="answer" className={sectionHeading}>
        Answer today
      </h2>
      {headline && from?.kind === "proof" && (
        <ul className="mt-3">
          <Row atom={from.atom}>
            <div data-proof="">
              <Figure headline={headline} name={name} />
              <AtomBody markdown={from.atom.body} cyrillic={from.atom.cyrillic} className="mt-4" />
              <Provenance atom={from.atom} on={on} />
            </div>
          </Row>
        </ul>
      )}
      {headline && from && from.kind !== "proof" && (
        <div className="mt-3">
          <Figure headline={headline} name={name} />
          <p className={`mt-4 ${evidence}`}>
            {from.kind === "live" ? (
              <span data-source="">
                Counted on the box. On <time dateTime={from.read}>{formatDay(from.read)}</time> it was {headline.figure}.
              </span>
            ) : (
              <Source source={from.source} refText={from.ref} />
            )}
          </p>
        </div>
      )}
      {!headline && (
        <>
          <p className="mt-3 text-xl leading-7 font-semibold">Not answered yet</p>
          {open && (
            <p className="mt-1 text-base leading-6 text-pretty text-muted-foreground">
              Open:{" "}
              <a className="link" href={`#${atomAnchor(open as ParsedAtom)}`}>
                <Lang text={open.question ?? ""} lang={open.cyrillic} />
              </a>
            </p>
          )}
        </>
      )}
    </section>
  );
}
