import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import rehypeSlug from "rehype-slug";
import remarkCallouts from "@/lib/callouts.mjs";
import { remarkFigures } from "@/lib/figure-remark.mjs";
import { pictureName } from "@/lib/figures.mjs";
import { prepareFigures } from "@/lib/figure-prepare";
import { hasPicture } from "@/lib/pictures";
import { highlighter, shikiOptions } from "@/lib/highlight";
import { rehypeCyrillic } from "@/lib/lang";
import { rehypeTables } from "@/lib/tables";
import type { LangSpec } from "@/lib/lang";
import { ChartFigure, DiagramFigure } from "@/components/Figure";
import Picture from "@/components/Picture";

/**
 * Markdown as the site renders it: a post's body and a project's docs, through
 * one pipeline so the two cannot drift apart — the same highlighting, headings,
 * code figures, tables, callouts and Cyrillic marking. The wrapper carries the
 * typography (`.markdown` in globals.css); this renders the parts it styles.
 *
 * `resolveHref` rewrites link targets and is only for docs, whose relative links
 * were written for the tool's repository (lib/doc-links.mjs). A post's links are
 * already site routes and pass through untouched.
 *
 * With `figures` (a post's body), ```chart and ```diagram fences and an image
 * with a title are figures (ADR 0010). A project's docs are copied from another
 * repository and may use those words for code, so there they stay code. Async
 * because diagram layout is: the figures are laid out first, and the island that
 * animates them is mounted only when the body has any.
 */
export default async function Prose({
  markdown,
  cyrillic,
  resolveHref,
  figures: withFigures = false,
  island,
  headingsFrom,
}: {
  markdown: string;
  /** One language for every Cyrillic run, or one per term (a project's `cyrillic`). */
  cyrillic?: LangSpec;
  resolveHref?: (href: string) => string;
  figures?: boolean;
  /** Mounted when the body has a figure. Passed in, not imported: a client component imported here would sit in every route that renders Prose, docs included. */
  island?: React.ReactNode;
  /**
   * For a body nested under the page's own headings (release notes under an
   * entry's `<h3>`): its top heading becomes this level, the rest keep their
   * distance, and headings get no ids or permalinks, since many bodies on one
   * page would repeat "Features" and "Bug fixes".
   */
  headingsFrom?: 2 | 3 | 4 | 5 | 6;
}) {
  const figures = withFigures ? await prepareFigures(markdown) : [];
  /*
    A heading and its permalink, as siblings: the link inside the heading would
    join the heading's accessible name ("Status, link"). The wrapper carries the
    heading's spacing; the heading keeps the id the contents list points at.
    `node` is react-markdown's hast node: spread, it prints as node="[object Object]".
  */
  const heading =
    (Tag: "h2" | "h3") =>
    ({ node: _node, children, ...props }: React.ComponentProps<"h2"> & { node?: unknown }) => (
      <div className={`heading-wrap heading-wrap--${Tag}`}>
        <Tag {...props}>{children}</Tag>
        {props.id && (
          <a className="heading-anchor" href={`#${props.id}`} data-pagefind-ignore>
            <span aria-hidden="true">#</span>
            <span className="visually-hidden">Link to this section</span>
          </a>
        )}
      </div>
    );

  const components: Components = {
    h2: heading("h2"),
    h3: heading("h3"),
    /*
      A code block is one object: a figure with a header carrying its title or
      language and the Copy button, and the code beneath it.

      The button is server-rendered inside React's tree: injected after parse,
      hydration reconciles the <pre> and strips it out. The header is a
      <figcaption> only when there is something to name; otherwise it is a plain
      box holding the button, and it goes with the button when there is no
      JavaScript.
    */
    pre: ({ node: _node, children, className, ...props }) => {
      const lang = extractLang(children, props);
      const title = typeof props["data-title" as keyof typeof props] === "string"
        ? (props["data-title" as keyof typeof props] as string)
        : null;
      const controls = (
        <>
          <button type="button" className="copy-btn" data-umami-event="code-copy">Copy</button>
          <span className="copy-status visually-hidden" role="status" />
        </>
      );
      return (
        <figure className="code not-prose">
          {title || lang ? (
            <figcaption className="code-head">
              {title && <span className="code-title">{title}</span>}
              {lang && <span className="code-lang">{lang}</span>}
              {controls}
            </figcaption>
          ) : (
            <div className="code-head code-head--bare">{controls}</div>
          )}
          {/*
            Shiki's className on the <pre> is merged, not spread over: `{...props}`
            after a literal className drops ours. tabIndex comes first so a
            scrollable block is reachable by keyboard whatever the props carry.
          */}
          <pre tabIndex={0} className={className} {...props}>
            {children}
          </pre>
        </figure>
      );
    },
  };
  if (withFigures) {
    /*
      A figure fence arrives as an empty <figure data-block="i">, the i-th block
      prepared above; an image with a caption as <figure class="post-figure">.
    */
    components.figure = ({ node: _node, children, ...props }) => {
      const block = (props as Record<string, unknown>)["data-block"];
      const fig = block === undefined ? undefined : figures[Number(block)];
      if (fig?.lang === "chart") return <ChartFigure chart={fig.chart} geo={fig.geo} n={Number(block)} />;
      if (fig?.lang === "diagram") return <DiagramFigure diagram={fig.diagram} geo={fig.geo} n={Number(block)} />;
      return <figure {...props} className="post-figure not-prose">{children}</figure>;
    };
    components.img = ({ node: _node, src, alt }) => {
      const name = typeof src === "string" ? pictureName(src) : null;
      return name && hasPicture(name)
        ? <Picture name={name} alt={alt ?? ""} className="post-image" />
        : <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" decoding="async" className="post-image" />;
    };
  }
  if (resolveHref) {
    components.a = ({ node: _node, href, ...props }) => (
      <a href={href === undefined ? undefined : resolveHref(href)} {...props} />
    );
  }

  return (
    <>
      {figures.length > 0 && island}
      <ReactMarkdown
        remarkPlugins={[
          remarkGfm,
          remarkCallouts,
          ...(headingsFrom ? [shiftHeadings(headingsFrom)] : []),
          ...(withFigures ? [remarkFigures({ block: (_b, i) => ({ hName: "figure", hProperties: { "data-block": i } }) })] : []),
        ]}
        rehypePlugins={[
          ...(headingsFrom ? [] : [rehypeSlug]),
          rehypeTables,
          [rehypeShikiFromHighlighter, highlighter, shikiOptions],
          rehypeCyrillic(cyrillic),
        ]}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </>
  );
}

/**
 * The source language, for the code block's header.
 *
 * Two shapes to handle: rehype-shiki moves the language onto the <pre> as
 * `data-language` and strips `language-*` off the <code>, while an untagged
 * fence never had one at all. Reading only the <code> className found nothing
 * on exactly the blocks that were highlighted.
 */
function extractLang(
  children: React.ReactNode,
  preProps: Record<string, unknown>,
): string | null {
  const fromPre = preProps["data-language"];
  if (typeof fromPre === "string" && fromPre && fromPre !== "text") return fromPre;

  const child = Array.isArray(children) ? children[0] : children;
  const cls = (child as { props?: { className?: string } })?.props?.className ?? "";
  const hit = /language-([\w-]+)/.exec(cls);
  return hit && hit[1] !== "text" ? hit[1] : null;
}

type MdNode = { type: string; depth?: number; children?: MdNode[] };

/** Moves every heading so the shallowest sits at `from`, capped at `<h6>`. */
function shiftHeadings(from: number) {
  return () => (tree: MdNode) => {
    const found: MdNode[] = [];
    const walk = (n: MdNode) => {
      if (n.type === "heading") found.push(n);
      n.children?.forEach(walk);
    };
    walk(tree);
    if (found.length === 0) return;
    const by = from - Math.min(...found.map((h) => h.depth!));
    for (const h of found) h.depth = Math.min(6, Math.max(1, h.depth! + by));
  };
}
