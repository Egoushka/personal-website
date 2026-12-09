// The knowledge-base build budget as a rule over two measured builds on one machine.
// Nothing here is a typed number: every limit is read off the baseline build (spec,
// "The budget is a rule over two builds"). Pure, so tests can pass and fail it.

/** @typedef {{ seconds: number, pages: number, htmlSizes: number[], htmlOutsideProjectsSizes: number[], pagefindBytes: number, indexedPages: number }} Build */

export const median = (values) => {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * @param {Build} baseline the build with no KB set enabled
 * @param {Build} withKb the build with the sets enabled
 * @param {number[]} kbHtmlSizes html bytes of every page under /kb in the second build
 * @returns {{ ok: boolean, items: { id: string, ok: boolean, actual: number, limit: number, detail: string }[], problems: string[] }}
 */
export function judgeBudget(baseline, withKb, kbHtmlSizes) {
  const kbPages = kbHtmlSizes.length;
  if (kbPages === 0) return { ok: false, items: [], problems: ["no KB pages were built: nothing to measure"] };
  const problems = [];
  for (const [name, b] of [["baseline", baseline], ["with-kb", withKb]]) {
    if (!(b.seconds > 0) || !(b.pages > 0)) problems.push(`${name} build has no timing or no pages`);
  }
  if (!(baseline.indexedPages > 0)) problems.push("baseline build indexed no pages");
  if (problems.length) return { ok: false, items: [], problems };

  const marginalSeconds = (withKb.seconds - baseline.seconds) / kbPages;
  const baselineSeconds = baseline.seconds / baseline.pages;
  const kbMedian = median(kbHtmlSizes);
  const baselineMedian = median(baseline.htmlOutsideProjectsSizes);
  const newIndexed = withKb.indexedPages - baseline.indexedPages;
  const marginalBytes = newIndexed > 0 ? (withKb.pagefindBytes - baseline.pagefindBytes) / newIndexed : 0;
  const baselineBytes = baseline.pagefindBytes / baseline.indexedPages;

  const items = [
    { id: "build-seconds", ok: marginalSeconds <= baselineSeconds, actual: marginalSeconds, limit: baselineSeconds, detail: "marginal next build seconds per KB page vs baseline seconds per generated page" },
    { id: "html-median", ok: kbMedian <= baselineMedian, actual: kbMedian, limit: baselineMedian, detail: "median KB html bytes vs baseline median html bytes outside /projects" },
    { id: "pagefind-bytes", ok: marginalBytes <= baselineBytes, actual: marginalBytes, limit: baselineBytes, detail: "marginal pagefind bytes per newly indexed page vs baseline bytes per indexed page" },
  ];
  return { ok: items.every((i) => i.ok), items, problems: [] };
}
