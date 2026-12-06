import Link from "next/link";
import { getStats } from "@/lib/stats";
import { BarChart3 } from "@/components/ui/icons";

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Public counts from `ws stats`, the one GitHub collector: stars, NuGet and release downloads.
 * Views are the repo views GitHub reports (14-day window), summed from the daily snapshots; referrers and paths are the
 * owner's and are not in the file this reads. The full per-repo table is /stats/.
 */
export default function StatsPanel() {
  const s = getStats();
  if (!s) return null;
  const day = s.generated.slice(0, 10);
  const max = Math.max(1, ...s.packages.map((p) => p.downloads));
  return (
    <section className="pn wide" style={{ "--c": 12 } as React.CSSProperties} aria-labelledby="stats-h">
      <div className="pn-head">
        <h2 id="stats-h">
          <BarChart3 aria-hidden="true" /> What people pull
        </h2>
        <span className="chip">read {day}</span>
      </div>
      <div className="pn-body">
        <div className={`kpis ${s.views === undefined ? "kpis-3" : "kpis-4"}`}>
          {s.views !== undefined && (
            <div className="kpi">
              <span>repo views</span>
              <span className="figv">{fmt(s.views)}</span>
              <em>
                {fmt(s.visitors ?? 0)} visitor-days since {s.since ?? "the first snapshot"}
              </em>
            </div>
          )}
          <div className="kpi">
            <span>NuGet downloads</span>
            <span className="figv">{fmt(s.package_downloads)}</span>
            <em>all counted, my own CI restores included</em>
          </div>
          <div className="kpi">
            <span>release downloads</span>
            <span className="figv">{fmt(s.release_downloads)}</span>
            <em>GitHub release assets</em>
          </div>
          <div className="kpi">
            <span>stars across {s.repos} public repos</span>
            <span className="figv">{fmt(s.stars)}</span>
            <em>{s.top_repos.map((r) => r.name).join(", ") || "none yet"}</em>
          </div>
        </div>
        <div className="bars bars-wide mt-4">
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
          {s.all_repos && (
            <>
              <Link href="/stats/" prefetch={false}>
                every repo
              </Link>
              {" · "}
            </>
          )}
          <a href="https://github.com/Egoushka" rel="noopener">
            all activity
          </a>
        </span>
      </div>
    </section>
  );
}
