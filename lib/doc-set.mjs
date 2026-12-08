// The doc set every public product owes a visitor (ADR 0006 says where the docs
// are written; this says what they must cover). One required page per question a
// stranger asks, found by file name so the check is the same offline in this
// repository and in the tool's own checkout (`npm run docs:check`):
//
//   what is it            index.md
//   install, first run    quickstart.md
//   configuration         configuration.md, or reference.md
//   troubleshooting       troubleshooting.md
//
// Where to report is not a page: every docs page and project page carries a link
// to the product's issue form that names the page and the commit, so it cannot be
// forgotten (components/DocActions.tsx).
export const DOC_SET = [
  { id: "overview", label: "what it is", files: ["index"] },
  { id: "quickstart", label: "install and first run", files: ["quickstart"] },
  { id: "configuration", label: "configuration", files: ["configuration", "reference"] },
  { id: "troubleshooting", label: "troubleshooting", files: ["troubleshooting"] },
];

/**
 * What a docs directory is missing from the set.
 * @param {{ page: string, content: string }[]} pages
 * @returns {{ id: string, label: string, problem: string }[]}
 */
export function docSetGaps(pages) {
  const gaps = [];
  for (const need of DOC_SET) {
    const found = pages.find((p) => need.files.includes(p.page));
    if (!found) {
      gaps.push({ id: need.id, label: need.label, problem: `no ${need.files.map((f) => `${f}.md`).join(" or ")}` });
    } else if (need.id !== "overview" && !/^#{2,3} \S/m.test(found.content)) {
      // A page with no heading under it is a stub; each section is one thing a reader looks for.
      gaps.push({ id: need.id, label: need.label, problem: `${found.page}.md has no sections (## headings)` });
    }
  }
  return gaps;
}

/**
 * A product's gaps after its waivers. A waiver is a gap someone has promised to
 * close, with the issue that tracks it; one for a gap that no longer exists is
 * itself an error, so the list cannot rot.
 * @param {{ id: string }[]} gaps
 * @param {Record<string, { why: string, issue: string }> | undefined} waived keyed by DOC_SET id
 */
export function applyWaivers(gaps, waived = {}) {
  const open = gaps.filter((g) => !(g.id in waived));
  const stale = Object.keys(waived).filter((id) => !gaps.some((g) => g.id === id));
  const bad = Object.entries(waived).filter(([id, w]) => !DOC_SET.some((d) => d.id === id) || !w?.why || !w?.issue);
  return { open, stale, bad: bad.map(([id]) => id) };
}
