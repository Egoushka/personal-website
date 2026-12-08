// How a post body is read, shared by lib/posts.ts (the site) and
// scripts/validate-content.mjs (the gate). Plain JavaScript because the validator
// runs under bare `node`; one module so the two cannot disagree about what a word
// or a heading id is.
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";

const parser = unified().use(remarkParse).use(remarkGfm);

/**
 * The markdown as the renderer sees it: GFM, so a `## ` line inside a fence is
 * code and a table is a table.
 * @param {string} markdown
 * @returns {import("mdast").Root}
 */
export function parseMarkdown(markdown) {
  return parser.parse(markdown);
}

// Nodes whose children are inline: those join without a space, so `**state**ful`
// is one word. Every other container separates its children.
const INLINE_PARENTS = new Set([
  "paragraph", "heading", "tableCell", "emphasis", "strong", "delete", "link", "linkReference",
]);

/** @param {any} node @returns {string} */
function prose(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  if (!node.children) return " "; // code, html, images, breaks: not prose
  const sep = INLINE_PARENTS.has(node.type) ? "" : " ";
  return sep + node.children.map(prose).join(sep) + sep;
}

/**
 * Words of prose: text and inline code only. Fenced code, raw HTML, URLs and
 * markdown syntax are not words someone reads.
 * @param {import("mdast").Root} tree
 */
export function countWords(tree) {
  return prose(tree).split(/\s+/).filter(Boolean).length;
}

/**
 * The prose as one string — what countWords counts. The validator looks for
 * Cyrillic here: a code block is code, and lib/lang.ts leaves it alone.
 * @param {import("mdast").Root} tree
 */
export function proseText(tree) {
  return prose(tree);
}

// The ids come from the renderer's own pipeline: remark-rehype as react-markdown
// runs it (raw HTML kept as `raw` nodes, shown as text) and then rehype-slug.
// rehype-slug's text reader skips `raw` nodes, so a heading like `## cannot
// start '<program>'` is shown with `<program>` but slugged without it; slugging
// the mdast text, which holds the html node, gave a different id.
const slugPipeline = unified().use(remarkRehype, { allowDangerousHtml: true }).use(rehypeSlug);

/** @param {any} node @returns {string} what the browser shows: text and raw html */
function shownText(node) {
  if (node.type === "text" || node.type === "raw") return node.value;
  return node.children ? node.children.map(shownText).join("") : "";
}

/**
 * Every heading in document order, with the id rehype-slug gives it on the page.
 * Every heading goes through the slugger, not only the ones kept, because
 * github-slugger numbers repeats (`setup`, `setup-1`) across all of them.
 * @param {import("mdast").Root} tree
 * @returns {{ depth: number, id: string, text: string }[]}
 */
export function headings(tree) {
  const hast = slugPipeline.runSync(tree);
  /** @type {{ depth: number, id: string, text: string }[]} */
  const out = [];
  /** @param {any} node */
  const walk = (node) => {
    if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
      const id = String(node.properties?.id ?? "");
      // remark-rehype's own footnote heading, not one the author wrote
      if (id !== "footnote-label") out.push({ depth: Number(node.tagName[1]), id, text: shownText(node) });
    } else if (node.children) node.children.forEach(walk);
  };
  walk(hast);
  return out;
}
