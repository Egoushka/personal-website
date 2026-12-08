// Writes what agents read into ./out, after `next build` (`npm run agent`, run by
// `npm run build`): /llms.txt, /llms-full.txt, and a Markdown file beside every
// docs page and post. The content comes from the same lib/ readers the pages use,
// so a page and its Markdown cannot disagree. Run with tsx: lib/ is TypeScript.
//
//   node --import tsx scripts/agent-files.mjs
import fs from "node:fs";
import path from "node:path";
import { site, projects } from "../lib/site.ts";
import { getAllPosts, getPost } from "../lib/posts.ts";
import { getDocPage, getDocProjects } from "../lib/docs.ts";
import { docMarkdown, fullPath, llmsFullTxt, llmsTxt, mdPath, postMarkdown } from "../lib/agent-docs.mjs";

const OUT = path.join(process.cwd(), "out");
if (!fs.existsSync(OUT)) {
  console.error("agent-files: ./out does not exist; run `next build` first");
  process.exit(1);
}
const origin = site.url;

const write = (urlPath, text) => {
  const file = path.join(OUT, urlPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

const docProjects = getDocProjects();
const bySlug = new Map(projects.map((p) => [p.slug, p]));
const pageMd = new Map();
for (const d of docProjects) {
  const project = bySlug.get(d.slug);
  if (!project) continue;
  for (const meta of d.pages) {
    const md = docMarkdown({ origin, project, source: d.source, page: meta, body: getDocPage(d.slug, meta.page).content });
    pageMd.set(`${d.slug}/${meta.page}`, md);
    write(mdPath(meta.href), md);
  }
}

const posts = getAllPosts();
for (const meta of posts) write(`writing/${meta.slug}.md`, postMarkdown({ origin, post: { ...meta, body: getPost(meta.slug).content } }));

const model = {
  origin,
  title: `${site.name}: projects, docs and writing`,
  summary: `${site.description} Open-source developer tools for AI coding agents and MCP, each with its own docs.`,
  products: projects
    .filter((p) => p.visibility === "public")
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      summary: p.summary,
      pages: docProjects.find((d) => d.slug === p.slug)?.pages ?? [],
    })),
  posts,
};
write("llms.txt", llmsTxt(model));
write("llms-full.txt", llmsFullTxt(model, (slug, page) => pageMd.get(`${slug}/${page}`) ?? ""));
for (const p of model.products.filter((q) => q.pages.length)) {
  write(fullPath(p.slug), llmsFullTxt(model, (slug, page) => pageMd.get(`${slug}/${page}`) ?? "", p.slug));
}
console.log(`agent-files: llms.txt, llms-full.txt, ${pageMd.size} docs pages and ${posts.length} posts as Markdown`);
