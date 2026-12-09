// Reads Attest's generated docs/COVERAGE.md. The table is regex-level: a column
// change upstream throws here, so kb:pull and kb:verify fail loudly (spec, risk 3).

export const COLUMNS = ["Id", "Name", "Kind", "Country", "Coverage", "Sources", "Verified", "Rev", "N/F/P", "Gaps"];

/** Attest's kind column mapped to the URL slug the spec uses. */
export const KIND_SLUGS = {
  PersonalId: "nationalid",
  PersonalTaxCode: "taxcode",
  CompanyNumber: "company",
  Vat: "vat",
  PostalCode: "postalcode",
};

const SOURCE_KINDS = new Set(["A", "L", "O", "R", "S"]);

/** `Authority@host K; Authority@host K` -> [{ authority, host, kind }]. */
export function parseSources(cell) {
  const text = cell.trim();
  if (!text) return [];
  return text.split(";").map((part) => {
    const m = /^(.*)@([^@\s]+) ([A-Z])$/.exec(part.trim());
    if (!m || !SOURCE_KINDS.has(m[3])) throw new Error(`COVERAGE.md: cannot read the source "${part.trim()}"`);
    return { authority: m[1], host: m[2], kind: m[3] };
  });
}

function parseRow(line, number) {
  const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  if (cells.length !== COLUMNS.length) {
    throw new Error(`COVERAGE.md line ${number}: ${cells.length} columns, expected ${COLUMNS.length}`);
  }
  const [id, name, kind, country, verdict, sources, verified, rev, nfp, gaps] = cells;
  if (!/^[a-z0-9]+(\.[a-z0-9]+)?$/.test(id)) throw new Error(`COVERAGE.md line ${number}: odd id "${id}"`);
  if (!/^[0-9]+$/.test(rev)) throw new Error(`COVERAGE.md line ${number}: revision "${rev}" is not a number`);
  if (!/^[y-]{3}$/.test(nfp)) throw new Error(`COVERAGE.md line ${number}: N/F/P "${nfp}" is not three of y or -`);
  return {
    id,
    name,
    kind,
    country: country || null,
    verdict,
    sources: parseSources(sources),
    verified: verified === "null" ? null : verified,
    rev: Number(rev),
    nfp,
    gaps: gaps ? gaps.split(/[,\s]+/).filter(Boolean) : [],
  };
}

/** The table rows plus the counts COVERAGE.md states in its own header. */
export function parseCoverage(text) {
  const lines = text.split("\n");
  const head = lines.findIndex((l) => l.startsWith("| Id |"));
  if (head < 0) throw new Error("COVERAGE.md: no table header");
  const headCells = lines[head].replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  if (headCells.join("|") !== COLUMNS.join("|")) {
    throw new Error(`COVERAGE.md: columns changed upstream (${headCells.join(", ")})`);
  }
  const rows = [];
  for (let i = head + 2; i < lines.length && lines[i].startsWith("|"); i++) rows.push(parseRow(lines[i], i + 1));
  const ids = new Set(rows.map((r) => r.id));
  if (ids.size !== rows.length) throw new Error("COVERAGE.md: duplicate ids");
  const stated = /^- Types: (\d+)/m.exec(text);
  const coverage = /^- Coverage: (.+)$/m.exec(text);
  const header = {
    types: stated ? Number(stated[1]) : null,
    verdicts: coverage ? Object.fromEntries([...coverage[1].matchAll(/(\w+) (\d+)/g)].map((m) => [m[1], Number(m[2])])) : null,
  };
  if (header.types !== null && header.types !== rows.length) {
    throw new Error(`COVERAGE.md states ${header.types} types but the table has ${rows.length}`);
  }
  return { rows, header };
}
