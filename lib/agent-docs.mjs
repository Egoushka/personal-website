// What this site hands to an agent instead of HTML: /llms.txt, /llms-full.txt and
// one Markdown file per docs page, post and public project's dossier. Pure functions over a model that
// scripts/agent-files.mjs builds from the same data the pages render, so the
// two cannot say different things. Plain JavaScript: the build script and the
// tests both import it.
import { docLinkUrl } from "./doc-links.mjs";
import { sourceParts, sourceText } from "./source-parts.mjs";

/** `…/docs/quickstart/` → `…/docs/quickstart.md`; the docs root → `…/docs/index.md`. */
export function mdPath(/** @type {string} */ href) {
  const clean = href.replace(/\/$/, "");
  return href.endsWith("/docs/") ? `${clean}/index.md` : `${clean}.md`;
}

/** One product's whole docs in one file: what fits an agent's context, where the site's does not. */
export function fullPath(/** @type {string} */ slug) {
  return `/projects/${slug}/docs/llms-full.txt`;
}

/**
 * Rewrites every link and reference definition outside code so it is absolute:
 * a docs page's relative links resolve the way the site resolves them
 * (lib/doc-links.mjs), and a root-relative link gets the origin.
 * @param {string} markdown
 * @param {(href: string) => string} resolve
 */
export function absoluteLinks(markdown, resolve) {
  let fence = null;
  return markdown
    .split("\n")
    .map((line) => {
      const open = /^\s*(`{3,}|~{3,})/.exec(line);
      if (open) {
        if (!fence) fence = open[1];
        else if (line.trim().startsWith(fence)) fence = null;
        return line;
      }
      if (fence) return line;
      // Inline code stays as written: split on backtick spans.
      return line
        .split(/(`[^`]*`)/)
        .map((part, i) =>
          i % 2
            ? part
            : part
                .replace(/(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (_, a, href, c) => a + resolve(href) + c)
                .replace(/^(\s{0,3}\[[^\]]+\]:\s*)(\S+)/, (_, a, href) => a + resolve(href)),
        )
        .join("");
    })
    .join("\n");
}

/** A docs page as Markdown, standing alone: where it is from, then the body with absolute links. */
export function docMarkdown({ origin, project, source, page, body }) {
  const url = `${origin}${page.href}`;
  const resolve = (href) => {
    const out = docLinkUrl(href, { project: project.slug, repo: source.repo, commit: source.commit, dir: source.path });
    return out.startsWith("/") ? origin + out : out.startsWith("#") ? url + out : out;
  };
  return [
    `# ${page.title}`,
    "",
    `> ${page.description}`,
    "",
    `- Product: ${project.name} (${origin}/projects/${project.slug}/)`,
    `- Page: ${url}`,
    `- Source: https://github.com/${source.repo}/blob/${source.commit}/${source.path}/${page.page}.md (commit ${source.commit.slice(0, 7)}, pulled ${source.pulled})`,
    "",
    absoluteLinks(body.trim(), resolve),
    "",
  ].join("\n");
}

/** A post as Markdown. */
export function postMarkdown({ origin, post }) {
  return [
    `# ${post.title}`,
    "",
    `> ${post.description}`,
    "",
    `- Page: ${origin}/writing/${post.slug}/`,
    `- Published: ${post.date}${post.updated ? `, updated ${post.updated}` : ""}`,
    "",
    absoluteLinks(post.body.trim(), (href) => (href.startsWith("/") && !href.startsWith("//") ? origin + href : href)),
    "",
  ].join("\n");
}

/** A private project's dossier is a page only: it gets no Markdown file and no line in llms.txt. */
export function dossierProjects(projects) {
  return projects.filter((p) => p.visibility === "public");
}

/** The order of a dossier's page, with the headings it prints. */
const ATOM_SECTIONS = [
  ["question", "Open questions"],
  ["proof", "Proofs"],
  ["decision", "Decisions"],
  ["update", "Updates"],
];

/**
 * A project's dossier as Markdown: the question, the answer today with its
 * source, where it stands, then every atom, reading and story its page shows.
 * `proofs` is lib/things.ts `getSideProofs()`, so a reading sits beside a proof
 * atom here as it does on the page, without the headline row already above.
 * @param {{ origin: string, project: { slug: string, name: string, status: string, summary: string, description: string }, thing: any,
 *   headline?: any, atoms: any[], proofs: any[], stories: any[], isPublic: (repo: string) => boolean }} m
 */
export function thingMarkdown({ origin, project, thing, headline, atoms, proofs, stories, isPublic }) {
  const url = `${origin}/projects/${project.slug}/`;
  const link = (/** @type {string} */ href) => (href.startsWith("/") && !href.startsWith("//") ? origin + href : href);
  const source = (/** @type {string | undefined} */ text) =>
    text ? sourceParts(sourceText(text), isPublic).map((p) => (p.href ? `[${p.text}](${p.href})` : p.text)).join("") : "";
  const evidence = (/** @type {{ source?: string, ref?: string, story?: string }} */ from) => {
    const story = stories.find((s) => s.slug === from.story);
    const file = from.ref && !from.source?.includes(from.ref) ? from.ref : undefined;
    return [source(from.source), source(file), from.story ? `[${story?.title ?? "the story"}](${origin}/writing/${from.story}.md)` : ""]
      .filter(Boolean)
      .join(", ");
  };
  const atomLines = (/** @type {any} */ a) => {
    const state = a.state === "answered" ? " (answered)" : a.status === "reversed" ? " (reversed)" : "";
    const first = a.type === "proof" ? `${a.label}: ${a.value}` : (a.choice ?? a.question ?? a.body);
    const from = evidence(a);
    return [
      `- **${a.date}**${state} ${first.replace(/\s*\n\s*/g, " ")}`,
      a.settles && `  - Settled by: ${a.settles}`,
      a.over && `  - Over: ${a.over}`,
      a.cost && `  - Cost: ${a.cost}`,
      a.type !== "update" && a.body && `  - ${a.body.replace(/\s*\n\s*/g, " ")}`,
      from && `  - Source: ${from}`,
    ].filter(Boolean);
  };

  const out = [`# ${project.name}`, "", `> ${thing.question ?? project.summary}`, "", `- Page: ${url}`, `- Status: ${project.status}`, ""];
  out.push("## Answer today", "");
  if (headline) {
    const { from } = headline;
    const said =
      from.kind === "live"
        ? `counted on the box, ${from.read}`
        : from.kind === "proof"
          ? `${from.atom.date}, ${evidence(from.atom)}`
          : evidence({ source: from.source, ref: from.ref });
    out.push(`${headline.figure} ${headline.unit}`, "");
    if (from.kind === "proof" && from.atom.body) out.push(from.atom.body.replace(/\s*\n\s*/g, " ").trim(), "");
    out.push(`Source: ${said}`, "");
  } else {
    out.push("Not answered yet.", "");
  }
  if (thing.body) out.push("## Where it stands", "", thing.body.trim(), "");
  out.push("## What it is", "", project.description, "");
  for (const [type, title] of ATOM_SECTIONS) {
    const rows =
      type === "proof"
        ? proofs.flatMap((p) =>
            p.kind === "proof" ? atomLines(p.atom) : [`- ${p.label}: ${p.value}`, `  - Source: ${evidence({ source: p.source, ref: p.ref })}`],
          )
        : atoms.filter((a) => a.type === type).flatMap(atomLines);
    if (rows.length) out.push(`## ${title}`, "", ...rows, "");
  }
  if (stories.length) {
    out.push("## Stories", "", ...stories.map((s) => `- [${s.title}](${origin}/writing/${s.slug}.md), ${s.date}`), "");
  }
  return absoluteLinks(out.join("\n"), link);
}

/**
 * The index an agent reads first (https://llmstxt.org): H1, a blockquote, then
 * H2 sections of `- [title](url): note` lines. Every docs page and every post
 * is listed with its Markdown URL, so a crawler never has to parse HTML.
 * @param {{ origin: string, title: string, summary: string, products: any[], posts: any[], dossiers?: { slug: string, name: string, line: string }[] }} m
 */
export function llmsTxt(m) {
  const out = [`# ${m.title}`, "", `> ${m.summary}`, ""];
  out.push(
    "Every page below is plain Markdown. Any docs page, post or public project's dossier is also served as Markdown at its own URL with `.md` instead of the trailing slash, or at the HTML URL with the header `Accept: text/markdown`. `/llms-full.txt` is the whole docs set in one file.",
    "",
    "## Products",
    "",
  );
  for (const p of m.products) {
    const docs = p.pages.length
      ? ` Docs: ${p.pages.length} pages, all in one file at ${m.origin}${fullPath(p.slug)}.`
      : "";
    out.push(`- [${p.name}](${m.origin}/projects/${p.slug}/): ${p.summary}${docs}`);
  }
  for (const p of m.products.filter((q) => q.pages.length)) {
    out.push("", `## ${p.name} docs`, "");
    for (const d of p.pages) out.push(`- [${d.title}](${m.origin}${mdPath(d.href)}): ${d.description}`);
  }
  if (m.dossiers?.length) {
    out.push("", "## Dossiers", "");
    for (const d of m.dossiers) out.push(`- [${d.name}](${m.origin}/projects/${d.slug}.md): ${d.line}`);
  }
  if (m.posts.length) {
    out.push("", "## Writing", "");
    for (const post of m.posts) out.push(`- [${post.title}](${m.origin}/writing/${post.slug}.md): ${post.description}`);
  }
  out.push(
    "",
    "## Optional",
    "",
    `- [Everything in one file](${m.origin}/llms-full.txt): every docs page, in reading order`,
    `- [Sitemap](${m.origin}/sitemap.xml)`,
    `- [Atom feed of posts](${m.origin}/atom.xml)`,
    "",
  );
  return out.join("\n");
}

/** Every docs page, concatenated with a rule between them, for a model that wants it in one read. */
export function llmsFullTxt(m, /** @type {(slug: string, page: string) => string} */ pageMarkdown, /** @type {string | undefined} */ only = undefined) {
  const products = only ? m.products.filter((p) => p.slug === only) : m.products;
  const name = only ? products[0].name : m.title;
  const out = [`# ${name}: full documentation`, "", `> ${only ? products[0].summary : m.summary}`, ""];
  for (const p of products)
    for (const d of p.pages) out.push("---", "", pageMarkdown(p.slug, d.page).trimEnd(), "");
  return out.join("\n");
}
