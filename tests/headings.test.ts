import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { headings, parseMarkdown } from "../lib/markdown.mjs";

// What a reader's browser gets: the Prose pipeline's own ids, read back from the HTML.
function renderedIds(markdown: string): string[] {
  const html = renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug] }, markdown),
  );
  return [...html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]*)"/g)].map((m) => m[1]);
}

test("headings: every table-of-contents id is the id the rendered heading carries", () => {
  const md = [
    "## error IMPL001: No implement.lock entry for '<id>'",
    "## cannot start the model command '<program>'",
    "## server asked for asset '<asset>': this limiter only allows '<asset>'",
    "## `engine <name>` is not available",
    "## Setup",
    "## Setup",
    "### **Bold** and _em_ and [a link](https://example.com)",
    "## ![alt text](x.png) after an image",
    "## <kbd>Ctrl</kbd> + C",
    "## What's new? (v2.0): a/b & c",
    "",
    "```",
    "## not a heading",
    "```",
  ].join("\n");
  const ids = headings(parseMarkdown(md)).map((h) => h.id);
  assert.equal(ids.length, 10);
  assert.deepEqual(ids, renderedIds(md));
  assert.equal(ids[0], "error-impl001-no-implementlock-entry-for-");
  assert.equal(ids[5], "setup-1");
});
