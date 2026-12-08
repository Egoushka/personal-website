import Link from "next/link";
import { getStats } from "@/lib/stats";
import { BarChart3 } from "@/components/ui/icons";

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Public counts from `ws stats`, the one GitHub collector: stars, NuGet and release downloads.
 * Views are the repo views GitHub reports (14-day window), summed from the daily snapshots; referrers and paths are the
 * owner's and are not in the file this reads. It heads /stats/, above the per-repo table.
 * Each figure says what it does and does not show: NuGet counts every restore and has no field that
 * separates my own CI from anyone else's, so that total is labelled as an upper bound on outside use.
 * Stars stay in the table, not up here: a bookmark is not a use.
 */
export default function StatsPanel() {
  const s = getStats();
  if (!s) return null;
  const day = s.generated.slice(0, 10);
  const max = Math.max(1, ...s.packages.map((p) => p.downloads));
  return (
    <section className="pn" aria-labelledby="stats-h">
      <div className="pn-head">
        <h2 id="stats-h">
          <BarChart3 aria-hidden="true" /> What people pull
        </h2>
        <span className="chip">read {day}</span>
      </div>
      <div className="pn-body">
        <div className={`kpis ${s.views === undefined ? "" : "kpis-3"}`}>
          {s.views !== undefined && (
            <div className="kpi">
              <span>repo page views on GitHub</span>
              <span className="figv">{fmt(s.views)}</span>
              <em>
                how often the code was looked at: {fmt(s.visitors ?? 0)} visitor-days since {s.since ?? "the first snapshot"}, one
                person on three days counts three times
              </em>
            </div>
          )}
          <div className="kpi">
            <span>NuGet package downloads</span>
            <span className="figv">{fmt(s.package_downloads)}</span>
            <em>
              includes my own CI restores, which NuGet does not separate: an upper bound on use by others, not a count of
              users
            </em>
          </div>
          <div className="kpi">
            <span>release downloads</span>
            <span className="figv">{fmt(s.release_downloads)}</span>
            <em>binaries fetched from GitHub releases, mine included</em>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Downloads per package, CI restores included in each: good for comparing my packages with each other, not with
          anyone else's.
        </p>
        <div className="bars bars-wide mt-2">
          {s.packages.map((p) => (
            <div className="bar-r" key={p.id}>
              <span>{p.id}</span>
              <span className="bar-t">
                <i style={{ "--w": `${(p.downloads / max) * 100}%` } as React.CSSProperties} />
              </span>
              <span className="bar-v num">{fmt(p.downloads)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="pn-foot">
        <span>NuGet and GitHub, public repositories, read {day}</span>
        <span>
          <a href="https://github.com/Egoushka" rel="noopener">
            all activity
          </a>
        </span>
      </div>
    </section>
  );
}
