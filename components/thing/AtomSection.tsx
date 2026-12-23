import type { Atom, AtomType, Proof } from "@/lib/things";
import { DecisionRow, ProofRow, QuestionRow, UpdateRow } from "@/components/thing/AtomRows";

/** On a dossier, `.dossier-log` lays sections out by `data-type`. */

export const SECTION: Record<AtomType, { id: string; title: string }> = {
  question: { id: "questions", title: "Still open" },
  proof: { id: "proofs", title: "Proofs" },
  decision: { id: "decisions", title: "Decisions" },
  update: { id: "updates", title: "Updates" },
};

export const sectionHeading = "text-xl leading-7 font-semibold tracking-tight";

/**
 * One kind of atom on a thing's page, or nothing when there is none. The rows
 * arrive in the order lib/things.ts gives them, so what still holds comes before
 * what was answered or reversed. `children` are rows of the same list that are
 * not atoms: a release, a figure read in the browser.
 */
export default function AtomSection({
  type,
  on,
  atoms = [],
  proofs = [],
  children,
}: {
  type: AtomType;
  /** The thing whose page this is: an atom from another one names its home. */
  on: string;
  atoms?: Atom[];
  proofs?: Proof[];
  children?: React.ReactNode;
}) {
  const rows = atoms.filter((a) => a.type === type);
  if (rows.length === 0 && proofs.length === 0 && !children) return null;
  const { id, title } = SECTION[type];
  // Every question on the page is answered: "Still open" would say the opposite.
  const heading = type === "question" && rows.every((a) => a.state === "answered") ? "Answered" : title;
  return (
    <section aria-labelledby={id} data-type={type} className="min-w-0">
      <h2 id={id} className={sectionHeading}>
        {heading}
      </h2>
      <ul className="mt-4 divide-y">
        {proofs.map((p) => (
          <ProofRow key={`${p.kind}-${p.label}`} proof={p} on={on} />
        ))}
        {type !== "proof" &&
          rows.map((a) => {
            const Row = type === "decision" ? DecisionRow : type === "question" ? QuestionRow : UpdateRow;
            return <Row key={`${a.thing}/${a.slug}`} atom={a} on={on} />;
          })}
        {children}
      </ul>
    </section>
  );
}
