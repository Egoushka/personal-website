// The one check for a frontmatter date, shared by the validator and lib/atoms.mjs.
// Plain JavaScript because the validator runs under bare `node`.

/**
 * A quoted "YYYY-MM-DD" that names a real day, not in the future. Returns the
 * problem, or null.
 * @param {unknown} value
 * @param {string} latest the latest day that is not the future, "YYYY-MM-DD"
 * @returns {string | null}
 */
export function dateProblem(value, latest) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // gray-matter parses unquoted YAML dates into Date objects, which then
    // stringify differently than the string the rest of the app expects.
    return `must be a quoted "YYYY-MM-DD" string, got ${JSON.stringify(value)}`;
  }
  // Round-trip: Date.parse accepts 2026-02-31 and rolls it into March.
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    return `"${value}" is not a real date`;
  }
  if (value > latest) return `"${value}" is in the future`;
  return null;
}
