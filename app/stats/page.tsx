import type { Metadata } from "next";
import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import StatsPanel from "@/components/StatsPanel";
import { getStats } from "@/lib/stats";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

const description =
  "Every public repository of mine with its GitHub views, visitor-days, clones, stars and downloads, summed from daily snapshots so the count outlives GitHub's 14-day window. Private repositories are not listed.";

export const metadata: Metadata = pageMetadata({ title: "Repository stats", description, path: "/stats/" });

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * One row per public, non-archived repository, from public/stats.json (scripts/stats.mjs); the summary panel above it reads the same file.
 * A repo with nothing to show says why; zero is a figure, not a gap. Visitors is the sum of each day's unique visitors, so one
 * person on three days counts three times. Clones are mostly CI, agents and crawlers.
 */
export default function StatsPage() {
  const s = getStats();
  const rows = s?.all_repos;
  return (
    <Shell>
      <PageHead
        title="Repository stats"
        lede={
          <>
            Every public repository with what GitHub reports about it, counted by a daily job that saves the traffic GitHub forgets
            after 14 days. Each figure says what it shows and what it does not: downloads include my own CI.
          </>
        }
        figures={
          s && rows ? (
            <>
              <span>{rows.length} public repos</span>
              <span>{fmt(s.views ?? 0)} views</span>
              <span>{fmt(s.visitors ?? 0)} visitor-days</span>
              <span>counting since {s.since ?? "the first snapshot"}</span>
              <span>read {s.generated.slice(0, 10)}</span>
            </>
          ) : undefined
        }
      />
      <div className="mb-8">
        <StatsPanel />
      </div>
      {rows ? (
        <>
          <div className="table-scroll" role="region" aria-label="Per-repository statistics" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Repository</th>
                  <th scope="col">Views</th>
                  <th scope="col">Visitor-days</th>
                  <th scope="col">Clones</th>
                  <th scope="col">Stars</th>
                  <th scope="col">Downloads</th>
                  <th scope="col">Since</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const dl = r.release_downloads + r.packages.reduce((a, p) => a + p.downloads, 0);
                  return (
                    <tr key={r.name}>
                      <td className="whitespace-nowrap">
                        <a href={`${site.github}/${r.name}`} rel="noopener" className="text-brand-text underline underline-offset-4">
                          {r.name}
                        </a>
                      </td>
                      {r.no_data ? (
                        <td colSpan={3}>no data: {r.no_data}</td>
                      ) : (
                        <>
                          <td>{fmt(r.views)}</td>
                          <td>{fmt(r.visitors)}</td>
                          <td>{r.clones === null ? `no data: ${r.clones_no_data}` : fmt(r.clones)}</td>
                        </>
                      )}
                      <td>{fmt(r.stars)}</td>
                      <td>
                        {dl > 0 ? fmt(dl) : "none published"}
                        {r.packages.length > 0 && (
                          <small className="block text-muted-foreground">
                            {r.packages.map((p) => `${p.id} ${fmt(p.downloads)}`).join(", ")}
                          </small>
                        )}
                      </td>
                      <td>{r.since ?? "no traffic yet"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Visitor-days is the sum of each day&apos;s unique visitors, so one person on three days counts three times. Clones are
            mostly CI, agents and crawlers, not people. Downloads are GitHub release assets plus NuGet packages that name the repo
            (my own CI restores included); no package of mine is on npm. Archived repositories and private ones are not listed.
            {s?.forks && s.forks.length > 0 && (
              <>
                {" "}
                Public forks of other people&apos;s projects ({s.forks.map((f) => f.name).join(", ")}) have no figures here: the
                traffic is on their code, not mine.
              </>
            )}
          </p>
        </>
      ) : (
        <p className="text-muted-foreground">
          The statistics file was not available when this page was built, so it shows nothing instead of guessing. The repositories
          are at{" "}
          <a href={site.github} rel="noopener" className="text-brand-text underline underline-offset-4">
            github.com/Egoushka
          </a>
          .
        </p>
      )}
    </Shell>
  );
}
