import { getLevelset } from "@/lib/levelset";
import { utc } from "@/lib/levelset.mjs";
import { Check, Minus, X } from "@/components/ui/icons";

const LABEL = { ok: "passes", fail: "fails", na: "not applicable" } as const;
const ICON = { ok: "sci sci-ok", fail: "sci sci-no", na: "sci sci-na" } as const;

/**
 * Levelset's reading of the live site, made by the Deploy workflow (daily and on every push) and read from
 * public/levelset.json at build. The reading is of the site live before this build, so it lags one deploy.
 * No reading: the panel says so and lists nothing; there is no typed-in fallback (ADR 0002).
 */
export default function SelfCheckPanel() {
  const l = getLevelset();
  const counted = l ? l.rows.filter((r) => r.state !== "na") : [];
  return (
    <section className="pn wide" style={{ "--c": 12 } as React.CSSProperties} aria-labelledby="check-h">
      <div className="pn-head">
        <h2 id="check-h">This site, checked the way the checker will check yours</h2>
        <span className="chip">{l ? "computed by Levelset" : "no reading"}</span>
      </div>
      {!l ? (
        <p className="text-sm text-muted-foreground">No Levelset reading in this build.</p>
      ) : (
        <>
          <div className="score">
            <b>{l.reading.report.score}/100</b>
            <span className="text-sm text-muted-foreground">
              grade {l.reading.report.grade}; {counted.filter((r) => r.state === "ok").length} of the {counted.length} checks that apply
              pass{l.rows.length > counted.length ? `, ${l.rows.length - counted.length} do not apply here` : ""}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{utc(l.reading.at)}</span>
          </div>
          <ul className="sc">
            {l.rows.map((c) => (
              <li key={c.name}>
                <span className={ICON[c.state]}>
                  {c.state === "na" ? <Minus aria-hidden="true" /> : c.state === "ok" ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                  <span className="visually-hidden">{LABEL[c.state]}</span>
                </span>
                <b>{c.name}</b>
                <code className="num truncate text-xs">{c.target}</code>
                <span className="num text-xs">{c.code}</span>
                <span className="col-span-4 text-xs text-muted-foreground">{c.note}</span>
                {c.fix ? <span className="col-span-4 text-xs text-muted-foreground">Levelset&apos;s fix: {c.fix}</span> : null}
              </li>
            ))}
          </ul>
          {l.others.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Also counted in the score:{" "}
              {l.others.map((o, i) => (
                <span key={`${o.id}-${o.severity}`}>
                  {i > 0 && "; "}
                  <code>{o.id}</code> {o.severity}
                  {o.count > 1 ? ` ×${o.count}` : ""} ({o.message})
                </span>
              ))}
              .
            </p>
          )}
        </>
      )}
      <div className="pn-foot">
        <span>
          <a href={`https://github.com/${l?.reading.levelset.repo ?? "Egoushka/levelset"}`}>Levelset</a>: public repo, hosted service not deployed
        </span>
        {l && (
          <span className="tabular-nums">
            checked the live site
            {l.reading.levelset.sha ? ` with ${l.reading.levelset.sha.slice(0, 7)}` : ""}
            {l.reading.run ? (
              <>
                {", "}
                <a href={l.reading.run}>run</a>
              </>
            ) : null}
          </span>
        )}
      </div>
    </section>
  );
}
