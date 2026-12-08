import { mdPath } from "./agent-docs.mjs";
import { site } from "./site";
import type { DocSource } from "./docs";

/**
 * What a docs page offers an agent or a reporter: its Markdown file, a prompt
 * that opens an assistant on that file, and a GitHub issue that already knows
 * which page and which commit it is about. All plain links, so they work
 * without JavaScript; only "Copy as Markdown" needs the browser.
 */
export function docActionUrls(source: DocSource, href: string, title: string, product: string) {
  const page = `${site.url}${href}`;
  const md = mdPath(href);
  const prompt = `Read ${site.url}${md} so I can ask questions about the ${product} docs page "${title}".`;
  const issue = new URLSearchParams({
    title: `docs: ${title}`,
    labels: "documentation",
    body: [
      `Page: ${page}`,
      `Copy of: ${source.repo} at ${source.commit.slice(0, 7)}`,
      "",
      "**What is wrong, unclear or missing?**",
      "",
      "",
      "**What did you expect to find?**",
      "",
    ].join("\n"),
  });
  return {
    md,
    chatgpt: `https://chatgpt.com/?${new URLSearchParams({ q: prompt })}`,
    claude: `https://claude.ai/new?${new URLSearchParams({ q: prompt })}`,
    issue: `https://github.com/${source.repo}/issues/new?${issue}`,
  };
}
