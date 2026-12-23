import { refsIn } from "./evidence.mjs";

/**
 * A source line split into text and links, for the pages and the agent Markdown.
 * A link is a public repository's file at its commit, or an https URL. A
 * repository the caller does not know as public stays text, so a private one is
 * never linked.
 *
 * @typedef {{ text: string, href?: string }} SourcePart
 */

/**
 * The file on GitHub, at the commit, with its line range.
 * @param {{ repo: string, sha: string, path: string, from?: number, to?: number }} ref
 */
export function refHref({ repo, sha, path, from, to }) {
  const lines = from === undefined ? "" : to === undefined || to === from ? `#L${from}` : `#L${from}-L${to}`;
  return `https://github.com/${repo}/blob/${sha}/${path}${lines}`;
}

/** @param {{ sha: string, path: string }} ref */
export const refLabel = ({ sha, path }) => `${path} at ${sha.slice(0, 7)}`;

/** A source as a reader sees it: a `= formula` is described, not printed raw. */
export const sourceText = (/** @type {string} */ source) => source.replace(/^=\s*/, "computed as ");

/**
 * @param {string} source
 * @param {(repo: string) => boolean} isPublic
 * @returns {SourcePart[]}
 */
export function sourceParts(source, isPublic) {
  /** @type {{ at: number, length: number, part: SourcePart }[]} */
  const found = [];
  let from = 0;
  for (const ref of refsIn(source)) {
    const at = source.indexOf(ref.text, from);
    from = at + ref.text.length;
    found.push({ at, length: ref.text.length, part: { text: refLabel(ref), href: isPublic(ref.repo) ? refHref(ref) : undefined } });
  }
  for (const m of source.matchAll(/https:\/\/[^\s)>,;]+/g)) {
    const url = m[0].replace(/[.:]+$/, "");
    if (found.some((f) => m.index < f.at + f.length && f.at < m.index + url.length)) continue;
    found.push({ at: m.index, length: url.length, part: { text: url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""), href: url } });
  }
  found.sort((a, b) => a.at - b.at);

  /** @type {SourcePart[]} */
  const parts = [];
  let done = 0;
  for (const { at, length, part } of found) {
    if (at > done) parts.push({ text: source.slice(done, at) });
    parts.push(part);
    done = at + length;
  }
  if (done < source.length) parts.push({ text: source.slice(done) });
  return parts;
}
