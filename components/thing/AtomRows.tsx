import { Fragment } from "react";
import Link from "next/link";
import { atomAnchor, successorAtom, type Atom as ParsedAtom } from "@/lib/atoms.mjs";
import { formatDay } from "@/lib/dates";
import { atomHref, getAllAtoms, getThing, type Atom, type Proof } from "@/lib/things";
import { cn } from "@/lib/utils";
import { figureParts } from "@/components/bench/Readouts";
import Lang from "@/components/Lang";
import AtomBody from "@/components/thing/AtomBody";
import AtomSource, { Source } from "@/components/thing/AtomSource";

/** The line under a row that says where it came from. */
export const evidence = "text-sm leading-5 text-pretty text-muted-foreground";

/** The line under a row: its date, its evidence, and its home when this page is not it. */
export function Provenance({ atom, on }: { atom: Atom; on: string }) {
  const home = atom.thing === on ? undefined : getThing(atom.thing);
  return (
    <p className={cn("mt-2", evidence)}>
      <time dateTime={atom.date}>{formatDay(atom.date)}</time>
      {(atom.source || atom.ref || atom.story) && ". "}
      <AtomSource atom={atom} />
      {home && (
        <>
          {". "}From{" "}
          <Link className="link" prefetch={false} href={atomHref(atom)}>
            {home.name}
          </Link>
        </>
      )}
    </p>
  );
}

/** The row every atom shares: the anchor other pages link to, and what WB-2 and WB-3 read. */
export function Row({ atom, children, className }: { atom: Atom; children: React.ReactNode; className?: string }) {
  return (
    <li
      id={atomAnchor(atom as ParsedAtom)}
      data-atom={`${atom.thing}/${atom.slug}`}
      data-atom-type={atom.type}
      className={cn("scroll-mt-24 py-5 first:pt-0 last:pb-0", className)}
    >
      {children}
    </li>
  );
}

const Line = ({ children }: { children: React.ReactNode }) => (
  <p className="text-base leading-6 font-medium text-pretty text-foreground">{children}</p>
);

const Term = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <p className="mt-1 text-note text-pretty text-muted-foreground">
    <span className="font-medium text-foreground">{name}:</span> {children}
  </p>
);

/** The atom that answered or reversed this one, written `slug` or `thing/slug`. */
function Successor({ of, to, label, types }: { of: Atom; to: string; label: string; types: ("proof" | "decision")[] }) {
  const hit = successorAtom(getAllAtoms() as ParsedAtom[], of.thing, to, types);
  if (!hit) return <span>{label}</span>;
  return (
    <Link className="link" prefetch={false} href={atomHref(hit)}>
      {label}
    </Link>
  );
}

export function ProofRow({ proof, on }: { proof: Proof; on: string }) {
  const value = (
    <p className="text-base leading-7 font-medium text-pretty wrap-anywhere text-foreground">
      {figureParts(proof.value).map((p, i) =>
        p.figure ? (
          <b key={i} className="font-mono text-2xl leading-8 font-figure tracking-tight tabular-nums">
            {p.text}
          </b>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </p>
  );
  const label = <p className="text-note text-muted-foreground">{proof.label}</p>;
  if (proof.kind === "proof") {
    return (
      <Row atom={proof.atom}>
        <div data-proof="">
          {value}
          {label}
          <AtomBody markdown={proof.atom.body} cyrillic={proof.atom.cyrillic} className="mt-1" />
          <Provenance atom={proof.atom} on={on} />
        </div>
      </Row>
    );
  }
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div data-proof="">
        {value}
        {label}
        <p className={cn("mt-2", evidence)}>
          <Source source={proof.source} refText={proof.ref} />
        </p>
      </div>
    </li>
  );
}

export function DecisionRow({ atom, on }: { atom: Atom; on: string }) {
  const reversed = atom.status === "reversed";
  return (
    <Row atom={atom}>
      <Line>
        {reversed && (
          <>
            <span className="text-muted-foreground">
              {atom.reversedBy ? <Successor of={atom} to={atom.reversedBy} label="Reversed" types={["decision"]} /> : "Reversed"}:
            </span>{" "}
          </>
        )}
        <span className={reversed ? "text-muted-foreground line-through" : undefined}>
          <Lang text={atom.choice ?? ""} lang={atom.cyrillic} />
        </span>
      </Line>
      {atom.over && (
        <Term name="Over">
          <Lang text={atom.over} lang={atom.cyrillic} />
        </Term>
      )}
      {atom.cost && (
        <Term name="Cost">
          <Lang text={atom.cost} lang={atom.cyrillic} />
        </Term>
      )}
      <AtomBody markdown={atom.body} cyrillic={atom.cyrillic} className="mt-2" />
      <Provenance atom={atom} on={on} />
    </Row>
  );
}

export function QuestionRow({ atom, on }: { atom: Atom; on: string }) {
  return (
    <Row atom={atom}>
      <Line>
        {atom.state === "answered" && (
          <>
            <span className="text-muted-foreground">
              {atom.answeredBy ? <Successor of={atom} to={atom.answeredBy} label="Answered" types={["proof", "decision"]} /> : "Answered"}:
            </span>{" "}
          </>
        )}
        <Lang text={atom.question ?? ""} lang={atom.cyrillic} />
      </Line>
      {atom.settles && (
        <Term name="Settled by">
          <Lang text={atom.settles} lang={atom.cyrillic} />
        </Term>
      )}
      <AtomBody markdown={atom.body} cyrillic={atom.cyrillic} className="mt-2" />
      <Provenance atom={atom} on={on} />
    </Row>
  );
}

export function UpdateRow({ atom, on }: { atom: Atom; on: string }) {
  return (
    <Row atom={atom}>
      <AtomBody markdown={atom.body} cyrillic={atom.cyrillic} className="text-foreground" />
      <Provenance atom={atom} on={on} />
    </Row>
  );
}
