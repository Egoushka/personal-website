import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import { SoftwareLd } from "@/components/JsonLd";
import Byline from "@/components/Byline";
import Icon from "@/components/Icon";
import Lang from "@/components/Lang";
import { Downloads } from "@/components/Measured";
import Answer from "@/components/thing/Answer";
import AtomSection, { sectionHeading } from "@/components/thing/AtomSection";
import { evidence } from "@/components/thing/AtomRows";
import StatusBadge from "@/components/StatusBadge";
import ThingHeader from "@/components/thing/ThingHeader";
import { BookOpen, FileText } from "@/components/ui/icons";
import { site, projects } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
import { getProjectMethods } from "@/lib/methods";
import { getAtoms, getHeadline, getSideProofs, getThing, getThingStories } from "@/lib/things";
import { projectsInThread, siblingsOf, threadHref, threadOf } from "@/lib/project-threads";
import { docSections, docVersion, getDocPages, getDocSource } from "@/lib/docs";
import { topicName } from "@/lib/topics";
import { cn } from "@/lib/utils";
import { getChangelog, latestRelease } from "@/lib/changelog";
import { formatDay, isoDay } from "@/lib/dates";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return {
    ...pageMetadata({
      title: project.name,
      description: project.summary,
      path: `/projects/${slug}/`,
      ownCard: true,
    }),
    keywords: project.topics,
  };
}

/** One row of the facts list. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="dossier-fact">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

const linkRow = "inline-flex min-h-6 items-center";

/**
 * A project's dossier: the question it asks, the answer today with its source,
 * what is still unknown, then the proofs, decisions and updates, each a small
 * dated piece with an anchor of its own (ADR 0015).
 *
 * The markup order is the phone's reading order. Wide screens place the same
 * sections in two columns, and a section with nothing in it is not there: a
 * thing with four readings and no atoms gets a short page, not empty panels.
 */
export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  const thing = getThing(slug);
  if (!project || !thing) notFound();
  const atoms = getAtoms(slug);
  const headline = getHeadline(slug);
  // The panel at the top shows the headline's row with its evidence, so Proofs starts at the next one.
  const proofs = getSideProofs(slug);
  const stories = getThingStories(slug);
  // The methods that name this project, from their own frontmatter (ADR 0008).
  const methods = getProjectMethods(slug);
  // Written in the tool's repository and copied here at a commit (ADR 0006).
  const docSource = getDocSource(slug);
  const docs = getDocPages(slug);
  const lead = stories.find((p) => p.slug === project.writeup);
  const latest = latestRelease(getChangelog(), slug);
  const lane = threadOf(slug);
  const siblings = siblingsOf(project, 4);

  const has = (type: string) => atoms.some((a) => a.type === type);
  const notes = has("question") || has("decision") || has("update") || latest !== undefined;
  const further = stories.length > 0 || (docSource && docs.length > 0) || methods.length > 0;

  const stands = (
    <section aria-labelledby="stands" className="min-w-0">
      <h2 id="stands" className={sectionHeading}>
        Where it stands
      </h2>
      {/* From content/things/<slug>/index.md; it names what does not exist yet, the half a reader cannot check. */}
      {thing.body && (
        <p className="mt-3 text-base leading-6 text-pretty">
          <Lang text={thing.body} lang={thing.cyrillic} />
        </p>
      )}
      <div data-pagefind-ignore className="mt-5 flex flex-wrap gap-3 empty:hidden">
        {docs.length > 0 && (
          <Link prefetch={false} href={docs[0].href} className="key key-primary">
            <BookOpen /> Read the docs
          </Link>
        )}
        {project.href && (
          <a href={project.href} rel="noopener" className="key">
            <Icon name="github" size={16} /> Source on GitHub
          </a>
        )}
        {lead && (
          <Link prefetch={false} href={`/writing/${lead.slug}/`} className="key">
            <FileText /> Read the lead story
          </Link>
        )}
        {slug === "attest" && (
          <Link prefetch={false} href="/kb/attest/" className="key">
            Identifier reference
          </Link>
        )}
      </div>
    </section>
  );
  const about = (
    <section aria-labelledby="about" className="min-w-0">
      <h2 id="about" className={sectionHeading}>
        What it is
      </h2>
      <p className="mt-3 text-base leading-6 text-pretty text-muted-foreground">
        <Lang text={project.description} lang={project.cyrillic} />
      </p>
    </section>
  );
  const facts = (
    <section aria-labelledby="glance" className="min-w-0" data-pagefind-ignore>
      <h2 id="glance" className={sectionHeading}>
        At a glance
      </h2>
      <dl className="dossier-facts">
        <Fact label="Kind">
          <span>{project.shape ? project.shape[0].toUpperCase() + project.shape.slice(1) : ""}</span>
        </Fact>
        <Fact label="Built with">{(project.tech.length ? project.tech : [project.lang]).join(", ")}</Fact>
        <Fact label="Source">
          {project.href ? (
            <a className="link" href={project.href} rel="noopener">
              {project.href.replace(/^https:\/\/(www\.)?/, "")}
            </a>
          ) : (
            "Private repository"
          )}
        </Fact>
        {project.packages && project.packages.length > 0 && (
          <Fact label={project.packages.length === 1 ? "Package" : "Packages"}>
            {project.packages.map((p, i) => (
              <span key={p.href}>
                {i > 0 && ", "}
                <a className="link" href={p.href} rel="noopener">
                  {p.name}
                </a>
              </span>
            ))}
          </Fact>
        )}
        {latest && (
          <Fact label="Release">
            <span className="font-mono">{latest.tag}</span>
          </Fact>
        )}
        {project.topics.length > 0 && (
          <Fact label="Topics">
            {project.topics.map((t, i) => (
              <span key={t}>
                {i > 0 && ", "}
                <Link className={cn("link", linkRow)} prefetch={false} href={`/topics/${t}/`}>
                  {topicName(t)}
                </Link>
              </span>
            ))}
          </Fact>
        )}
      </dl>
    </section>
  );

  return (
    <Shell current="projects">
      <SoftwareLd project={project} />
      <div data-pagefind-body>
        <ThingHeader
          name={project.name}
          status={project.status}
          question={thing.question}
          summary={project.summary}
          lane={lane && { name: lane.name, href: threadHref(lane.slug) }}
        />

        {/* Summary: a balanced two-column flow on wide screens (app/globals.css). */}
        <div className="dossier-summary">
          <Answer name={project.name} on={slug} headline={headline} open={atoms.find((a) => a.type === "question" && a.state === "open")} />
          {stands}
          {about}
          {facts}
        </div>

        {(notes || proofs.length > 0) && (
          <div className="dossier-log">
            <AtomSection type="question" on={slug} atoms={atoms} />
            <AtomSection type="proof" on={slug} proofs={proofs}>
              {/* Absent until the box publishes it. */}
              {slug === "attest" && <Downloads />}
            </AtomSection>
            <AtomSection type="decision" on={slug} atoms={atoms} />
            <AtomSection type="update" on={slug} atoms={atoms}>
              {latest && (
                <li className="py-5 first:pt-0 last:pb-0">
                  <p className="text-base leading-6 font-medium">
                    <span className="font-mono">{latest.tag}</span> released
                  </p>
                  <p className={cn("mt-2", evidence)}>
                    <time dateTime={isoDay(latest.publishedAt)}>{formatDay(latest.publishedAt)}</time>
                    {". "}
                    <Link prefetch={false} href={`/changelog/${slug}/`} className="link">
                      All releases
                    </Link>
                  </p>
                </li>
              )}
            </AtomSection>
          </div>
        )}
      </div>

      <div data-pagefind-ignore>
        {further && (
          <div className="dossier-further">
            {stories.length > 0 && (
              <section aria-labelledby="stories" className="min-w-0">
                <h2 id="stories" className={sectionHeading}>
                  Stories
                </h2>
                <ul className="dossier-stories">
                  {stories.map((p) => (
                    <li key={p.slug}>
                      <Link prefetch={false} href={`/writing/${p.slug}/`} className="link text-base leading-6 text-pretty">
                        <Lang text={p.title} lang={p.cyrillic} />
                      </Link>
                      <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
                        <time dateTime={p.date}>{formatDay(p.date)}</time>, {p.readingTime} min read
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {docSource && docs.length > 0 && (
              <section aria-labelledby="docs" className="min-w-0">
                <h2 id="docs" className={sectionHeading}>
                  Docs
                </h2>
                <dl className="dossier-docs">
                  {docSections(docs).map((s) => (
                    <div key={s.title}>
                      <dt className="text-sm leading-5 font-medium text-muted-foreground">{s.title}</dt>
                      <dd className="mt-0.5 flex flex-wrap gap-x-4">
                        {s.pages.map((d) => (
                          <Link key={d.page} prefetch={false} href={d.href} className={cn("link text-note", linkRow)}>
                            {d.title}
                          </Link>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className={cn("mt-4", evidence)}>
                  Written in the repository and copied here at <span className="font-mono">{docVersion(docSource)}</span>.
                </p>
              </section>
            )}

            {methods.length > 0 && (
              <section aria-labelledby="methods" className="min-w-0">
                <h2 id="methods" className={sectionHeading}>
                  Methods it follows
                </h2>
                <ul className="dossier-stories">
                  {methods.map((m) => (
                    <li key={m.slug}>
                      <Link prefetch={false} href={`/methods/${m.slug}/`} className="link text-base leading-6 text-pretty">
                        {m.title}
                      </Link>
                      <p className="mt-0.5 text-sm leading-5 text-pretty text-muted-foreground">{m.description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <div className="mt-16 grid gap-x-12 gap-y-12 border-t pt-12 pb-4 lg:grid-cols-2">
          {lane && siblings.length > 0 && (
            <nav aria-labelledby="lane" className="min-w-0">
              <h2 id="lane" className={sectionHeading}>
                More in {lane.name}
              </h2>
              <ul className="mt-4 space-y-3">
                {siblings.map((s) => (
                  <li key={s.slug}>
                    <div className="flex flex-wrap items-center gap-x-3">
                      <Link prefetch={false} href={`/projects/${s.slug}/`} className={cn("link", linkRow)}>
                        {s.name}
                      </Link>{" "}
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-sm leading-5 text-pretty text-muted-foreground">{getThing(s.slug)?.question ?? s.summary}</p>
                  </li>
                ))}
              </ul>
              <Link prefetch={false} href={threadHref(lane.slug)} className={cn("link mt-4 text-sm", linkRow)}>
                All {projectsInThread(lane.slug).length} in this lane
              </Link>
            </nav>
          )}

          <section aria-labelledby="contact" className="min-w-0">
            <h2 id="contact" className={sectionHeading}>
              Questions about {project.name}?
            </h2>
            <Byline title={project.name} className="mt-4" />
            {project.visibility === "private" && (
              <p className="mt-6 max-w-prose text-sm leading-6 text-muted-foreground">
                There is no code to click through for this one. Most of the rest is public on{" "}
                <a className="link" href={site.github} rel="noopener">
                  my GitHub
                </a>
                , including the two built for other people to run: Attest and chargehand.
              </p>
            )}
          </section>
        </div>
      </div>
    </Shell>
  );
}
