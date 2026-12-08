// The thin-page rule (spec: "The thin-page rule (computed, no threshold)").
// A leaf is indexable iff its verdict is Full or FormatOnly, it has at least one
// evidence field, and its fingerprint is unique among all leaves.

export const INDEXABLE_VERDICTS = ["Full", "FormatOnly"];

/** Native N/F/P support present, as a count of y. */
const nativeCount = (nfp) => [...nfp].filter((c) => c === "y").length;

/** Evidence fields a leaf holds beyond its name and verdict. */
export function evidenceFields(row) {
  const fields = [];
  if (row.sources.length > 0) fields.push("sources");
  if (row.gaps.length > 0) fields.push("gaps");
  if (nativeCount(row.nfp) > 0) fields.push("nfp");
  if (row.rev > 1) fields.push("rev"); // derive: spec rule 2, "a revision above 1"; 1 is the initial revision
  return fields;
}

/** Leaves sharing this string differ only by name. */
export function fingerprint(row) {
  return JSON.stringify([
    row.verdict,
    row.sources.map((s) => `${s.authority}@${s.host} ${s.kind}`).sort(),
    [...row.gaps].sort(),
    row.nfp,
    row.rev,
  ]);
}

/**
 * Marks every row.
 * @param {any[]} rows parsed COVERAGE.md rows
 * @returns {{ id: string, evidence: string[], fingerprint: string, groupSize: number, indexable: boolean, reasons: string[] }[]}
 */
export function judgeLeaves(rows) {
  const sizes = new Map();
  for (const row of rows) {
    const key = fingerprint(row);
    sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  return rows.map((row) => {
    const key = fingerprint(row);
    const evidence = evidenceFields(row);
    const groupSize = sizes.get(key);
    const reasons = [];
    if (!INDEXABLE_VERDICTS.includes(row.verdict)) reasons.push("verdict");
    if (evidence.length < 1) reasons.push("no-evidence"); // derive: spec rule 2, zero evidence fields is the definition of a swapped noun
    if (groupSize > 1) reasons.push("shared-fingerprint"); // derive: spec rule 3, unique means a group of one
    return { id: row.id, evidence, fingerprint: key, groupSize, indexable: reasons.length === 0, reasons };
  });
}
