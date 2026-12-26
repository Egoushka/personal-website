import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import { ProfilePageLd } from "@/components/JsonLd";
import Journey, { type JourneyRow } from "@/components/Journey";
import Icon from "@/components/Icon";
import { site, experience, education, projects, skills, eras } from "@/lib/site";
import { topicName } from "@/lib/topics";
import { formatSpan, yearFraction, yearFractionEnd } from "@/lib/dates";
import { getTopicUsage, n } from "@/lib/readings";
import { pageMetadata } from "@/lib/metadata";

/**
 * /journey/ — the record as a time axis and as chapters.
 *
 * The CV is merged here: the same record tells its length (the chart, where
 * the gaps are visible), its eras (the chapters), its projects, skills and
 * education. The downloadable PDF stays one link away and is not the front
 * door.
 *
 * Every figure is worked out here, at build, from `experience[].start`/`end`
 * and `experience[].topics` — the fields the timeline reads. The client
 * component gets percentages and strings, and nothing else from lib/site.ts.
 */

// The axis ends today. The build clock is the only clock this site has.
const built = new Date();
const nowYear = built.getFullYear() + built.getMonth() / 12;

const roles = experience
  .map((job) => ({
    label: job.company,
    detail: job.role,
    when: formatSpan(job),
    start: yearFraction(job.start),
    // `end` is the last month worked, so the bar runs to the end of it.
    end: job.end === null ? nowYear : yearFractionEnd(job.end),
    tags: job.topics.map(topicName),
    era: eras.find((e) => e.jobs.includes(job.company))?.slug,
  }))
  .sort((x, y) => x.start - y.start);

const from = Math.floor(Math.min(...roles.map((r) => r.start)));
const to = Math.ceil(nowYear);
const pct = (v: number) => ((v - from) / (to - from)) * 100;

// The stretches with no employer at all, computed from the same dates rather
// than written down, so they cannot be quietly dropped. Half a month of slack
// absorbs floating-point noise between one role's end and the next's start.
const gaps: { start: number; end: number }[] = [];
let reach = roles[0]?.end ?? nowYear;
for (const r of roles.slice(1)) {
  if (r.start > reach + 1 / 24) gaps.push({ start: reach, end: r.start });
  reach = Math.max(reach, r.end);
}

const years = roles.reduce((sum, r) => sum + (r.end - r.start), 0);

const description = `${n(Math.floor(nowYear - from))} years on a time axis: every paid role, what it was built with, the months in between with no employer, and the CV chapters behind it.`;

export const metadata: Metadata = pageMetadata({ title: "Journey", description, path: "/journey/" });

export default function JourneyPage() {
  const rows: JourneyRow[] = roles.map((r) => ({
    label: r.label,
    detail: r.detail,
    when: r.when,
    left: pct(r.start),
    width: Math.max(pct(r.end) - pct(r.start), 1.2),
    tags: r.tags,
    era: r.era,
  }));

  const axis = {
    years: Array.from({ length: to - from + 1 }, (_, i) => ({ year: from + i, left: pct(from + i) })),
    gaps: gaps.map((g) => ({ left: pct(g.start), width: pct(g.end) - pct(g.start) })),
    now: pct(nowYear),
  };

  // Only link a skill whose hub exists: a static file server cannot redirect a
  // dangling link away, so the vocabulary is checked against the topic usage.
  const hasPage = new Set(getTopicUsage().map((t) => t.slug));

  /** A section of the record: its label in a column of its own on a wide screen. */
  const SECTION = "cv-section grid gap-4 border-b py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12";

  return (
    <Shell current="journey" className="cv">
      <ProfilePageLd />

      <PageHead
        title="Journey"
        figures={
          <>
            <span>{from} — now</span>{" "}
            <span>{n(roles.length)} roles</span>{" "}
            <span>{gaps.length} {gaps.length === 1 ? "gap" : "gaps"}</span>
          </>
        }
        lede="The record on a time axis: every paid role, the technology it used, the months in between with no employer, and the chapters, projects, skills and education behind it."
      />

      <div className="masthead-rail mb-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm" data-pagefind-body>
        <a className="link" href={`mailto:${site.email}`}>{site.email}</a>
        <a className="link" href={`https://${site.domain}`}>{site.domain}</a>
        <a className="link" href={site.github} rel="noopener">github.com/{site.githubHandle}</a>
        <a className="link" href={site.linkedin} rel="noopener">linkedin.com/in/{site.linkedinHandle}</a>
        <span className="text-muted-foreground">{site.location}</span>
        <a
          className="key key-sm"
          href="/cv.pdf"
          download="yehor-hrabovskyi-cv.pdf"
          data-umami-event="cv-save-pdf"
        >
          Download CV (PDF)
        </a>
      </div>

      <div className="rounded-xl border bg-card p-5 md:p-6">
        <Journey
          rows={rows}
          axis={axis}
          idle={`${n(roles.length)} paid roles, ${years.toFixed(1)} years of them, and the gaps in between`}
        >
          <p className="jr-note">
            <Icon name="job" /> Every bar is a date from the record and every tag a
            technology that role used. The shaded stretches are months with no
            employer, including a freelance year and two months in sales.
          </p>
        </Journey>
      </div>

      {eras.map((era) => (
        <section
          className={`${SECTION} cv-era${era.jobs.length === 0 ? " print-hide" : ""}`}
          id={era.slug}
          key={era.slug}
          data-pagefind-body
        >
          <div>
            <p className="cv-section-label screen-only lg:sticky lg:top-20">{era.years}</p>
          </div>
          <div className="min-w-0 max-w-3xl">
            <h2 className="era-title font-display text-3xl font-semibold tracking-tight">{era.title}</h2>
            {era.body.map((paragraph) => (
              <p className="era-prose mt-4 text-lg leading-relaxed text-foreground/90" key={paragraph.slice(0, 40)}>
                {paragraph}
              </p>
            ))}
            {era.obstacle && (
              <p className="era-obstacle">
                <span className="era-obstacle-label">What went wrong</span>
                {era.obstacle}
              </p>
            )}

            {experience
              .filter((job) => era.jobs.includes(job.company))
              .map((job) => (
                <div className={`job${job.resumeCompact ? " job--compact" : ""}`} key={job.company + job.start}>
                  <div className="job-head">
                    <h3 className="job-name">{job.company}</h3>
                    <span className="job-dates">{formatSpan(job, "numeric")}</span>
                  </div>
                  <p className="job-meta">
                    {[job.role, job.focus, job.location, job.mode].filter(Boolean).join(" · ")}
                  </p>
                  <ul>
                    {job.points.map((pt, j) => (
                      <li key={j}>{pt.text}</li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        </section>
      ))}

      <section className={SECTION} data-pagefind-body>
        <h2 className="cv-section-label">Projects</h2>
        <div className="min-w-0 max-w-3xl">
          {projects.map((p) => (
            <div className="job" key={p.slug}>
              <div className="job-head">
                <h3 className="job-name">
                  {p.href ? <a className="link" href={p.href} rel="noopener">{p.name}</a> : p.name}
                </h3>
                <span className="job-dates">{p.lang}</span>
              </div>
              <p className="job-meta project-stack">{p.tech.slice(0, 6).join(" · ")}</p>
              <ul><li>{p.resumeLine ?? p.summary}</li></ul>
            </div>
          ))}
        </div>
      </section>

      <section className={SECTION} data-pagefind-body>
        <h2 className="cv-section-label">
          <Link className="hover:text-foreground" prefetch={false} href="/skills/">Skills</Link>
        </h2>
        <div className="skill-groups grid gap-8 sm:grid-cols-2">
          {skills.map((group) => (
            <div className="skill-group" key={group.group}>
              <h3 className="text-sm font-semibold">{group.group}</h3>
              <dl className="mt-3 space-y-3">
                {group.items.map((skill) => (
                  <React.Fragment key={skill.name}>
                    <dt className="font-medium">
                      {skill.topic && hasPage.has(skill.topic)
                        ? <Link className="link" prefetch={false} href={`/topics/${skill.topic}/`}>{skill.name}</Link>
                        : skill.name}
                    </dt>
                    <dd className="-mt-2 text-sm leading-relaxed text-muted-foreground">{skill.now}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <section className={SECTION} data-pagefind-body>
        <h2 className="cv-section-label">Education</h2>
        <div className="min-w-0 max-w-3xl">
          {education.map((e) => (
            <div className="job edu" key={e.school}>
              <div className="job-head">
                <h3 className="job-name">{e.school}</h3>
                <span className="job-dates">{e.when}</span>
              </div>
              <p className="job-meta">{[e.degree, e.detail].filter(Boolean).join(" · ")}</p>
              <ul><li>{e.note}</li></ul>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}
