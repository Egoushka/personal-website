import { site, experience, skills } from "@/lib/site";
import { topicName } from "@/lib/topics";
import type { PostMeta } from "@/lib/posts";
import type { Project } from "@/lib/site";
import type { DocPageMeta, DocSource } from "@/lib/docs";

/**
 * Structured data. Rendered as a plain <script type="application/ld+json"> — no
 * client JS, it is inert markup that only crawlers read.
 *
 * dangerouslySetInnerHTML is the documented way to emit JSON-LD in React.
 * JSON.stringify does not escape `<`, so a `</script>` in any string would end
 * the element early; `\u003c` is the same character to a JSON parser.
 */
function Ld({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const personId = `${site.url}/#person`;
const siteId = `${site.url}/#website`;

/** `knowsAbout`, from the curated skills list, so the structured data says exactly what the CV says. */
function knowsAbout(): string[] {
  return skills.flatMap((group) => group.items.map((skill) => skill.name));
}

/** Enough of the Person to stand alone in any page's graph; the @id joins them up. */
function personNode() {
  return {
    "@type": "Person",
    "@id": personId,
    name: site.name,
    url: site.url,
    sameAs: [site.github, site.linkedin],
  };
}

/** The whole Person: the home page and the CV, the two pages that are about him. */
function fullPerson() {
  const current = experience.find((j) => j.end === null);
  return {
    ...personNode(),
    email: `mailto:${site.email}`,
    jobTitle: site.role,
    description: site.description,
    knowsAbout: knowsAbout(),
    ...(current && { worksFor: { "@type": "Organization", name: current.company } }),
  };
}

/** Homepage: who this is, and what site it is. */
export function PersonAndSiteLd() {
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          fullPerson(),
          {
            "@type": "WebSite",
            "@id": siteId,
            url: site.url,
            name: site.name,
            description: site.description,
            inLanguage: "en",
            publisher: { "@id": personId },
          },
        ],
      }}
    />
  );
}

export function BlogPostingLd({ post }: { post: PostMeta }) {
  const url = `${site.url}/writing/${post.slug}/`;
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BlogPosting",
            "@id": url,
            headline: post.title,
            description: post.description,
            url,
            datePublished: post.date,
            dateModified: post.updated ?? post.date,
            keywords: post.topics.map(topicName),
            wordCount: post.wordCount,
            timeRequired: `PT${post.readingTime}M`,
            inLanguage: "en",
            image: `${url}opengraph-image`,
            author: { "@id": personId },
            publisher: { "@id": personId },
            isPartOf: { "@id": siteId },
            mainEntityOfPage: url,
          },
          personNode(),
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${site.url}/` },
              { "@type": "ListItem", position: 2, name: "Writing", item: `${site.url}/writing/` },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          },
        ],
      }}
    />
  );
}

/** A product's repository as schema.org sees it: what it is, where the code is, in what language. */
function softwareNode(project: Project) {
  const url = `${site.url}/projects/${project.slug}/`;
  return {
    "@type": "SoftwareSourceCode",
    "@id": `${url}#software`,
    name: project.name,
    description: project.summary,
    url,
    ...(project.visibility === "public" && project.href && { codeRepository: project.href }),
    programmingLanguage: project.lang,
    author: { "@id": personId },
    isPartOf: { "@id": siteId },
  };
}

export function SoftwareLd({ project }: { project: Project }) {
  const url = `${site.url}/projects/${project.slug}/`;
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          softwareNode(project),
          personNode(),
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${site.url}/` },
              { "@type": "ListItem", position: 2, name: "Projects", item: `${site.url}/projects/` },
              { "@type": "ListItem", position: 3, name: project.name, item: url },
            ],
          },
        ],
      }}
    />
  );
}

/** One docs page: a TechArticle about the product, dated by the commit it is a copy of. */
export function DocArticleLd({ project, page, source }: { project: Project; page: DocPageMeta; source: DocSource }) {
  const url = `${site.url}${page.href}`;
  const base = `${site.url}/projects/${project.slug}/`;
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TechArticle",
            "@id": url,
            headline: page.title,
            description: page.description,
            url,
            dateModified: source.pulled,
            inLanguage: "en",
            about: { "@id": `${base}#software` },
            author: { "@id": personId },
            publisher: { "@id": personId },
            isPartOf: { "@id": siteId },
            mainEntityOfPage: url,
          },
          softwareNode(project),
          personNode(),
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${site.url}/` },
              { "@type": "ListItem", position: 2, name: "Docs", item: `${site.url}/docs/` },
              { "@type": "ListItem", position: 3, name: project.name, item: `${base}docs/` },
              { "@type": "ListItem", position: 4, name: page.title, item: url },
            ],
          },
        ],
      }}
    />
  );
}

/** One KB page: a CollectionPage for hubs and a TechArticle for leaves, with the shared breadcrumb and Person. */
export function KbPageLd({
  kind,
  path,
  name,
  description,
  crumbs,
  lastmod,
  repo,
  commit,
}: {
  kind: "root" | "set" | "country" | "leaf";
  path: string;
  name: string;
  description: string;
  crumbs: { name: string; href: string }[];
  lastmod: string;
  repo: string;
  commit: string;
}) {
  const url = `${site.url}${path}`;
  const page =
    kind === "leaf"
      ? {
          "@type": "TechArticle",
          "@id": url,
          headline: name,
          description,
          url,
          dateModified: lastmod,
          isBasedOn: `https://github.com/${repo}/tree/${commit}`,
          author: { "@id": personId },
          publisher: { "@id": personId },
          isPartOf: { "@id": siteId },
          mainEntityOfPage: url,
          inLanguage: "en",
        }
      : {
          "@type": "CollectionPage",
          "@id": url,
          name,
          description,
          url,
          dateModified: lastmod,
          isPartOf: { "@id": siteId },
          mainEntityOfPage: url,
          inLanguage: "en",
        };
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          page,
          personNode(),
          {
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((crumb, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: crumb.name,
              item: `${site.url}${crumb.href}`,
            })),
          },
        ],
      }}
    />
  );
}

export function ProfilePageLd() {
  return (
    <Ld
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ProfilePage",
            "@id": `${site.url}/journey/`,
            url: `${site.url}/journey/`,
            name: `Journey — ${site.name}`,
            mainEntity: { "@id": personId },
          },
          fullPerson(),
        ],
      }}
    />
  );
}
