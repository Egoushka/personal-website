import Link from "next/link";
import Hand from "@/components/bench/Hand";
import Piece from "@/components/bench/Piece";
import { Glyph, STATUS_WORD, type Status } from "@/components/thing/StatusGlyph";
import { getChangelog } from "@/lib/changelog";
import { getLive } from "@/lib/live";
import { projects } from "@/lib/site";
import { getAtoms, getBench, getHeadline, lastChange, type Thing } from "@/lib/things";

/**
 * The home page's bench: every project in its thread's lane. Picking one
 * puts it in hand.
 *
 * A native radio group: each thing wraps its input, piece and hand, and CSS
 * shows the hand whose input is checked (".thing:has(.pick:checked) .hand" in
 * app/globals.css). It works with no JavaScript, the arrow keys move between
 * pieces, and Tab goes from a piece to its hand. All the hands are in the HTML,
 * so each holds only what it needs.
 */
export default function Bench() {
  const inputs = { changelog: getChangelog(), live: getLive() };
  const lanes = getBench();
  const first = lanes[0].front[0].slug;

  const thing = (t: Thing, front: boolean) => {
    const { slug, name, question, cyrillic } = t;
    const project = projects.find((p) => p.slug === slug)!;
    const headline = getHeadline(slug);
    const open = getAtoms(slug).find((a) => a.type === "question" && a.state !== "answered");
    return (
      <div key={slug} className={front ? "thing thing-front" : "thing thing-shelf"}>
        <Piece
          slug={slug}
          name={name}
          status={project.status}
          question={question}
          lang={cyrillic}
          headline={headline}
          front={front}
          checked={slug === first}
        />
        <Hand thing={t} project={project} headline={headline} open={open} last={lastChange(slug, inputs)} front={front} />
      </div>
    );
  };

  return (
    <section aria-labelledby="bench-h" data-pagefind-ignore>
      <div className="bench-head">
        <h2 id="bench-h">The bench</h2>
        <ul>
          {(Object.keys(STATUS_WORD) as Status[]).map((s) => (
            <li key={s}>
              <Glyph status={s} /> {STATUS_WORD[s]}
            </li>
          ))}
        </ul>
      </div>
      <fieldset className="bench">
        <legend className="visually-hidden">Pick a thing</legend>
        {lanes.map(({ thread, front, shelf }) => (
          <section key={thread.slug} className="lane" aria-labelledby={`lane-${thread.slug}`}>
            <div className="lane-head">
              <h3 id={`lane-${thread.slug}`}>{thread.name}</h3>
              <span className="lane-count">{front.length + shelf.length} things</span>
            </div>
            <div className="lane-front">{front.map((t) => thing(t, true))}</div>
            {shelf.length > 0 && <div className="lane-shelf">{shelf.map((t) => thing(t, false))}</div>}
          </section>
        ))}
      </fieldset>
      <p className="bench-foot">
        <Link className="link" prefetch={false} href="/projects/">
          All {projects.length} things as a list
        </Link>{" "}
        <Link className="link" prefetch={false} href="/shipped/">
          Everything that shipped
        </Link>{" "}
        <Link className="link" prefetch={false} href="/writing/">
          All stories
        </Link>
      </p>
    </section>
  );
}
