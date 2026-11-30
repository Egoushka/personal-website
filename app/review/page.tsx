import type { Metadata } from "next";
import Shell from "@/components/Shell";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

const description =
  "A written review of how your .NET application talks to SQL Server: at least 10 numbered findings with evidence, the top three as patches, a fixed price.";

/** Draft offer page: not linked from the nav, not in the sitemap, not indexable. Copy: scratch/2026-11-15-offer-proposal.md section 10. */
export const metadata: Metadata = {
  ...pageMetadata({ title: "EF Core and SQL Server Query Review", description, path: "/review/" }),
  robots: { index: false, follow: false },
};

const subject = encodeURIComponent("EF Core review");

const GET = [
  "A report with at least 10 numbered findings. Each has the evidence (query text, plan or timing, code location), the effort and the fix.",
  "A findings register as a CSV you can drop into your tracker.",
  "The top three findings as patches against your branch.",
  "A 60-minute debrief, and 30 days of written questions.",
];

const NOT = [
  "Rewriting or implementing fixes beyond the top three patches, retainers, on-call.",
  "Architecture, security, front-end, infrastructure or cloud-cost review.",
  "Anything that needs production write access or production data. I read code, a staging copy or anonymised query statistics.",
  "Databases other than SQL Server, and Dapper-only applications, in this first version.",
  "A promised speedup. The guarantee is on the count and the evidence, not on your timings.",
];

const STEPS = [
  "You email what is slow and your .NET and SQL Server versions.",
  "I reply within 2 working days and say whether it fits.",
  "We sign a one-page order form and a mutual NDA.",
  "You give read-only access.",
  "You get the report, then the debrief.",
];

const FAQ: { q: string; a: string }[] = [
  { q: "Do you need production data?", a: "No. Read-only access to code, a staging copy or anonymised query statistics is enough." },
  { q: "Is this a hire?", a: "No. It is a report with a fixed deliverable and a fixed date. You buy the report, not my time." },
  { q: "What if you find fewer than 10 findings?", a: "You are refunded in full." },
  { q: "Why is this paid?", a: "A review of code and a database I have not seen takes about 14 senior hours (an estimate), and the result is a report a lead, investor or auditor can rely on because a third party wrote it. The checklist alone is free." },
  { q: "Why this price?", a: "It is 1,500 USD flat. I'm at the low end because I'm new at this. I estimate about 14 hours of work per review; that is an estimate, not a measurement." },
  { q: "Can you fix it?", a: "The top three come as patches. Anything beyond that is a separate quote." },
];

export default function Review() {
  return (
    <Shell>
      <header className="hero hero-slim">
        <div>
          <h1>EF Core and SQL Server Query Review</h1>
          <p className="lede">
            A written review of how your .NET application talks to SQL Server. At least 10 numbered findings with
            evidence, the top three as patches, in 10 working days, for a fixed price. Fewer than 10 and you are
            refunded.
          </p>
          <p className="lede">
            <strong>Draft.</strong> This page is not open for orders yet; the order form and terms are still being
            checked, the terms have not been read by a lawyer, and the sample report and the free checklist will be linked here
            before it opens. Not legal advice.
          </p>
        </div>
      </header>

      <section className="pn" aria-labelledby="who-h">
        <div className="pn-head"><h2 id="who-h">Who it is for</h2></div>
        <p className="p-4">
          A team running EF Core on SQL Server that has slow pages, timeouts or deadlocks and nobody who reads query
          plans. Not for PostgreSQL, Dapper-only applications or infrastructure reviews.
        </p>
      </section>

      <section className="pn" aria-labelledby="get-h">
        <div className="pn-head"><h2 id="get-h">What you get</h2></div>
        <ul className="list-disc space-y-2 p-4 pl-8">{GET.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="pn" aria-labelledby="not-h">
        <div className="pn-head"><h2 id="not-h">What I do not do</h2></div>
        <ul className="list-disc space-y-2 p-4 pl-8">{NOT.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="pn" aria-labelledby="price-h">
        <div className="pn-head"><h2 id="price-h">Price</h2></div>
        <p className="p-4">
          1,500 USD, flat, excluding VAT where it applies. 50% on order, 50% on delivery, by invoice and bank
          transfer in USD or EUR (Payoneer if you prefer). No discount, no deadline.
        </p>
      </section>

      <section className="pn" aria-labelledby="how-h">
        <div className="pn-head"><h2 id="how-h">How it works</h2></div>
        <ol className="list-decimal space-y-2 p-4 pl-8">{STEPS.map((t) => <li key={t}>{t}</li>)}</ol>
      </section>

      <section className="pn" aria-labelledby="free-h">
        <div className="pn-head"><h2 id="free-h">Free first</h2></div>
        <p className="p-4">
          The checklist of EF Core and SQL Server query smells, with the scripts to find them, will be free and public
          before this page opens, so a team can start alone. The review is for when you want a second pair of eyes and a report a lead can hand to anyone.
        </p>
      </section>

      <section className="pn" aria-labelledby="terms-h">
        <div className="pn-head"><h2 id="terms-h">Terms in plain words</h2></div>
        <p className="p-4">
          Liability is capped at the fee. You own the report. Methods and scripts stay with me. Everything you share is
          confidential and deleted 30 days after delivery. The full order form and NDA are sent with my first reply.
        </p>
      </section>

      <section className="pn" aria-labelledby="faq-h">
        <div className="pn-head"><h2 id="faq-h">Questions</h2></div>
        <dl className="space-y-3 p-4">
          {FAQ.map((f) => (
            <div key={f.q}>
              <dt className="font-medium">{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="p-4">
        <a className="link" href={`mailto:${site.email}?subject=${subject}`}>Email about a review</a>
      </p>
      <div className="pb-16" />
    </Shell>
  );
}
